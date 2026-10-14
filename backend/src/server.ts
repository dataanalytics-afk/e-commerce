import { app } from "./app.js";
import { env } from "./config/env.js";


 
const server = app.listen(env.PORT, () => {
    console.log(`Server is running on port ${env.PORT}`);
    console.log(`Health: http://localhost:${env.PORT}/api/v1/health`);
});

function gracefulShutdown(signal: string) {
    console.log(`Received ${signal}. Shutting down gracefully...`);

    server.close((error) => {
        console.error("Error while closing the server:", error);
        process.exitCode = 1;
        return;
    })

    process.exitCode = 0;
}


process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));