import type { RequestHandler } from "express";
import type { ZodTypeAny } from "zod";

export interface ValidatedData {
  body?: unknown;
  query?: unknown;
  params?: unknown;
}

declare global {
  namespace Express {
    interface Request {
      validated?: ValidatedData;
    }
  }
}

export interface ValidateSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

export function validate(schemas: ValidateSchemas): RequestHandler {
  return (req, res, next) => {
    const errors: { field: string; message: string }[] = [];
    const validated: ValidatedData = {};

    for (const part of ["body", "query", "params"] as const) {
      const schema = schemas[part];
      if (!schema) continue;
      const result = schema.safeParse(req[part]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          const path = issue.path.join(".");
          errors.push({
            field: path ? `${part}.${path}` : part,
            message: issue.message,
          });
        }
      } else {
        validated[part] = result.data;
      }
    }

    if (errors.length > 0) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors,
      });
      return;
    }

    req.validated = validated;
    next();
  };
}
