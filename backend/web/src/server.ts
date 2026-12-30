import { app } from "./app.js";
import { env } from "./config/env.js";

import { startOrdersScheduler, stopOrdersScheduler } from "./modules/website/orders/orders.scheduler.js";
import {  pool } from "./config/database.js";
import { startKeepAlive } from "./keep-alive.js";


 
const server = app.listen(env.PORT, () => {
    console.log(`Server is running on port ${env.PORT}`);
    console.log(`Health: http://localhost:${env.PORT}/api/v1/health`);


    stopKeepAlive = startKeepAlive(env.PORT);


    startOrdersScheduler();
});

let stopKeepAlive: (() => void) | undefined;
let shuttingDown = false;

function gracefulShutdown(signal: string) {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    shuttingDown = true;
    stopKeepAlive?.();

    stopOrdersScheduler();

    server.close((error) => {
        if (error) console.error("Error while closing the server:", error);
        void pool.end().then(() => {
            process.exitCode = error ? 1 : 0;
        }).catch((dbError) => {
            console.error("Error while closing the database pool:", dbError);
            process.exitCode = 1;
        });
    });
}


process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
