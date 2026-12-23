import assert from "node:assert/strict";
import { test } from "node:test";
import { migrationChecksum, recordedMigrationStatus } from "../src/db/migration-checksum.ts";

test("accepts only identical migration SQL with LF or CRLF line endings", () => {
  const lf = "CREATE TABLE t (id int);\nINSERT INTO t VALUES (1);\n";
  const crlf = lf.replace(/\n/g, "\r\n");
  assert.equal(recordedMigrationStatus(lf, migrationChecksum(lf)), "exact");
  assert.equal(recordedMigrationStatus(crlf, migrationChecksum(lf)), "line-endings");
  assert.equal(recordedMigrationStatus(lf, migrationChecksum(crlf)), "line-endings");
});

test("refuses changed SQL, including altered whitespace beyond line endings", () => {
  const sql = "CREATE TABLE t (id int);\n";
  assert.equal(recordedMigrationStatus(sql.replace("int", "text"), migrationChecksum(sql)), "changed");
  assert.equal(recordedMigrationStatus(sql.replace("t (", "t  ("), migrationChecksum(sql)), "changed");
});
