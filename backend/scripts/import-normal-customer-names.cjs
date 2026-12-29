// One-time, repeat-safe import of the user-provided normal customer list.
// Run without --apply to preview; only --apply writes to the connected CRM database.
const fs = require('node:fs');
const path = require('node:path');
const { parse } = require('dotenv');
const { Client } = require('pg');

const source = path.resolve(__dirname, '../data/normal-customers-2026-12-29.txt');
const entries = fs.readFileSync(source, 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
const normalize = (s) => s.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-US');
const unique = new Map();
const repeats = [];
const review = [];
for (const entry of entries) {
  if (entry.length < 2) { review.push(entry); continue; }
  const key = normalize(entry);
  if (unique.has(key)) repeats.push(entry);
  else unique.set(key, entry);
}
const local = parse(fs.readFileSync(path.resolve(__dirname, '../.env')));
const url = process.env.DATABASE_URL || local.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is missing');
const apply = process.argv.includes('--apply');

async function main() {
  const db = new Client({ connectionString: url, connectionTimeoutMillis: 5000 });
  await db.connect();
  try {
    await db.query('BEGIN');
    await db.query('SELECT pg_advisory_xact_lock(825310, 20261229)');
    const migration = await db.query("SELECT name FROM app_schema_migrations WHERE name IN ('0041_customer_type', '0042_customer_type_requirements')");
    if (migration.rowCount !== 2) throw new Error('Apply migrations 0041 and 0042 before importing');
    const old = await db.query('SELECT id, customer_name, company_name, customer_type FROM crm_customers');
    const existing = new Map();
    for (const row of old.rows) for (const value of [row.company_name, row.customer_name]) {
      if (value) existing.set(normalize(value), row);
    }
    const already = [];
    const inserts = [];
    for (const [key, name] of unique) {
      if (existing.has(key)) already.push({ name, id: existing.get(key).id, customerType: existing.get(key).customer_type, companyName: existing.get(key).company_name, customerName: existing.get(key).customer_name });
      else inserts.push(name);
    }
    console.log(JSON.stringify({ mode: apply ? 'apply' : 'preview', totalLines: entries.length, distinctValidNames: unique.size, repeatsInList: repeats.length, review, existingMatches: already, toInsert: inserts.length }, null, 2));
    console.log('Repeated list entries:', repeats.join(' | ') || 'none');
    if (apply) {
      // All records are explicitly Normal. No invented contact person, contact number,
      // address, convertedBy, or assigned employee is inserted.
      const toClassify = already.filter(({ name, customerType, companyName }) => customerType === null && companyName && normalize(companyName) === normalize(name));
      for (const customer of toClassify) {
        await db.query("UPDATE crm_customers SET customer_type = 'normal', updated_at = now() WHERE id = $1 AND customer_type IS NULL", [customer.id]);
      }
      const inserted = await db.query("INSERT INTO crm_customers (company_name, customer_type) SELECT name, 'normal' FROM unnest($1::text[]) AS names(name) RETURNING id", [inserts]);
      if (inserted.rowCount !== inserts.length) throw new Error('Inserted count differs from preview; transaction rolled back');
      await db.query('COMMIT');
      console.log(`Inserted ${inserted.rowCount}; classified ${toClassify.length} existing customer; skipped ${already.length} existing matches and ${repeats.length} repeated list entries. Needs review: ${review.join(', ') || 'none'}.`);
    } else {
      await db.query('ROLLBACK');
    }
  } catch (error) {
    await db.query('ROLLBACK').catch(() => {});
    throw error;
  } finally { await db.end(); }
}
main().catch((error) => { console.error('Import failed:', error.code || error.message); process.exitCode = 1; });
