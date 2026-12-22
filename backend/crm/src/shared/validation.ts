export function validationFailed(issues: { path: PropertyKey[]; message: string }[]) {
  return {
    success: false as const,
    message: "Validation failed",
    errors: issues.map((i) => ({ field: i.path.join("."), message: i.message })),
  };
}
