import { pool } from "../../../config/database.js";
import { AppError } from "../../../shared/errors.js";
import { employeeManager, getEmployeeDetails } from "./users.service.js";
import { validateFile, type FileKind } from "./employee-files.validation.js";

export async function authorizeEmployeeFile(employeeUserId: string, actorId: string, write: boolean) {
  if (write || actorId !== employeeUserId) {
    const role = await employeeManager(actorId);
    const target = await getEmployeeDetails(employeeUserId);
    if (write && target.employeeCode === "admin001" && role !== "admin") {
      throw new AppError("Only an administrator can manage the super administrator", 403);
    }
  } else {
    await getEmployeeDetails(employeeUserId);
  }
}

interface FileRow {
  id: string;
  kind: FileKind;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: Date;
}
const metadata = "id, kind, filename, mime_type AS \"mimeType\", size_bytes AS \"sizeBytes\", created_at AS \"createdAt\"";

export async function listEmployeeFiles(employeeUserId: string) {
  const result = await pool.query<FileRow>(`SELECT ${metadata} FROM employee_files WHERE employee_id = (SELECT id FROM employees WHERE user_id = $1) ORDER BY created_at DESC`, [employeeUserId]);
  return result.rows;
}

export async function uploadEmployeeFile(employeeUserId: string, actorId: string, kind: FileKind, filename: string, claimedMime: string, contents: Buffer) {
  const mime = validateFile(contents, kind, claimedMime);
  if (kind === "photo") {
    const existing = await pool.query("SELECT 1 FROM employee_files WHERE employee_id = (SELECT id FROM employees WHERE user_id = $1) AND kind = 'photo'", [employeeUserId]);
    if (existing.rowCount) throw new AppError("Remove the existing photo before uploading another", 409);
  }
  try {
    const result = await pool.query<FileRow>(`INSERT INTO employee_files (employee_id, kind, filename, mime_type, contents, size_bytes, uploaded_by)
      VALUES ((SELECT id FROM employees WHERE user_id = $1), $2, $3, $4, $5, $6, $7) RETURNING ${metadata}`,
    [employeeUserId, kind, filename, mime, contents, contents.length, actorId]);
    return result.rows[0];
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "23505") throw new AppError("Remove the existing photo before uploading another", 409);
    throw error;
  }
}


export async function readEmployeeFile(employeeUserId: string, fileId: string) {
  const result = await pool.query<FileRow & { contents: Buffer }>(`SELECT ${metadata}, contents FROM employee_files
    WHERE id = $1 AND employee_id = (SELECT id FROM employees WHERE user_id = $2)`, [fileId, employeeUserId]);
  if (!result.rows[0]) throw new AppError("File not found", 404);
  return result.rows[0];
}

export async function removeEmployeeFile(employeeUserId: string, fileId: string) {
  const result = await pool.query("DELETE FROM employee_files WHERE id = $1 AND employee_id = (SELECT id FROM employees WHERE user_id = $2) RETURNING id", [fileId, employeeUserId]);
  if (!result.rowCount) throw new AppError("File not found", 404);
}
