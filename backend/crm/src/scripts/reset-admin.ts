import { randomBytes } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import argon2 from "argon2";
import { and, eq } from "drizzle-orm";
import { db, pool } from "../config/database.js";
import { employees, users } from "../modules/common/users/users.schema.js";
import { roles } from "../modules/common/roles/roles.schema.js";
import { refreshTokens } from "../modules/common/auth/refresh-tokens.schema.js";
import { passwordSchema } from "../shared/password.js";

async function main() {
  const args = process.argv.slice(2);
  const requestedCode = args[0]?.startsWith("--") ? undefined : args[0];
  const codeFlag = args.indexOf("--set-code");
  const newCode = codeFlag < 0 ? undefined : args[codeFlag + 1];
  const passwordPrompt = args.includes("--password-prompt");
  if (codeFlag >= 0 && (!newCode || !/^[a-zA-Z0-9_-]{3,64}$/.test(newCode))) {
    throw new Error("--set-code requires an ID of 3–64 letters, numbers, hyphens or underscores");
  }
  if (codeFlag >= 0 && !passwordPrompt) throw new Error("Changing an employee ID requires --password-prompt");
  const admins = await db.select({ userId: users.id, employeeCode: employees.employeeCode, firstName: employees.firstName, lastName: employees.lastName })
    .from(employees)
    .innerJoin(users, eq(employees.userId, users.id))
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(and(eq(users.userType, "crm"), eq(roles.name, "admin")));

  if (admins.length === 0) {
    throw new Error("No CRM admin employee found. Apply web-owned database migrations first: npm run db:migrate from the backend root.");
  }
  if (!requestedCode && admins.length !== 1) {
    console.error("Multiple CRM admins found. Re-run with one employee ID after --:");
    for (const admin of admins) console.error(`  ${admin.employeeCode} — ${[admin.firstName, admin.lastName].filter(Boolean).join(" ")}`);
    process.exitCode = 1;
    return;
  }
  const admin = requestedCode ? admins.find((candidate) => candidate.employeeCode === requestedCode) : admins[0];
  if (!admin) throw new Error("No CRM admin has that employee ID. No password was changed.");

  let password: string;
  if (passwordPrompt) {
    if (!process.stdin.isTTY) throw new Error("A local interactive terminal is required for the hidden password prompt");
    const silent = new Writable({ write(_chunk, _encoding, done) { done(); } });
    const prompt = createInterface({ input: process.stdin, output: silent, terminal: true });
    try {
      process.stdout.write("New password (hidden): ");
      password = await prompt.question("");
      process.stdout.write("\nConfirm password (hidden): ");
      const confirmation = await prompt.question("");
      process.stdout.write("\n");
      if (password !== confirmation) throw new Error("Passwords do not match. No changes made.");
      const valid = passwordSchema.safeParse(password);
            if (!valid.success) throw new Error(`${valid.error.issues[0].message}. No changes made.`);
    } finally { prompt.close(); }
  } else {
    password = `Aa1!${randomBytes(24).toString("base64url")}`;
  }
  const passwordHash = await argon2.hash(password);
  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, admin.userId));
    if (newCode) await tx.update(employees).set({ employeeCode: newCode }).where(eq(employees.userId, admin.userId));
    await tx.delete(refreshTokens).where(eq(refreshTokens.userId, admin.userId));
  });

  console.log(`CRM admin employee ID: ${newCode ?? admin.employeeCode}`);
  if (!passwordPrompt) console.log(`New password (shown once): ${password}`);
  console.log("Sign in to the CRM with these credentials. Store the password securely.");
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : "Admin recovery failed");
  process.exitCode = 1;
} finally {
  await pool.end();
}
