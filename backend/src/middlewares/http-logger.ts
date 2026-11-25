
import morgan from "morgan";
import { logger } from "../config/logger.js";

morgan.token("safe-path", req => req.url?.split("?", 1)[0] ?? "-");

export const httpLogger = morgan(
  ":method :safe-path :status :response-time ms",
  {
    skip: (req, res) => ["/api/v1/health", "/api/v1/ready"].includes(req.url?.split("?", 1)[0] ?? "") && res.statusCode < 400,
    stream: {
      write: (message: string) => {
        logger.info(message.trim());
      },
    },
  },
);
