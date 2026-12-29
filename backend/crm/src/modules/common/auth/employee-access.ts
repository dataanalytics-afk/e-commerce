export function canEmployeeSignIn(status: string | null | undefined): boolean {
  return status === "active";
}

export function mayDiscardEmployeeReference(schema: string, parent: string, table: string): boolean {
  return schema === "public" && parent === "users" && (table === "refresh_tokens" || table === "employees");
}
