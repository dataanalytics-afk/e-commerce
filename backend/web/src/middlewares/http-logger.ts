
import morgan from "morgan";
import { logger } from "../config/logger.js";

morgan.token("safe-path", req => req.url?.split("?", 1)[0] ?? "-");

const stream = { write: (message: string) => logger.info(message.trim()) };

// The immediate entry shows requests even when a handler hangs or the client disconnects.
// Do not log query strings, headers, or bodies (they can contain credentials).
export const httpLogger = [
  morgan("incoming :method :safe-path", { immediate: true, stream }),
  morgan("completed :method :safe-path :status :response-time ms", { stream }),
];
