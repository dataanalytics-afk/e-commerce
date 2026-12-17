import { app } from "./app.js";
import { env } from "./config/env.js";
import { startMisScheduler, stopMisScheduler } from "./modules/mis/jobs.service.js";
import { processOrderNotifications } from "./modules/orders/notifications.service.js";
import { expireUnpaidOnlineOrders } from "./modules/orders/orders.service.js";
import {  pool } from "./config/database.js";


 
const server = app.listen(env.PORT, () => {
    console.log(`Server is running on port ${env.PORT}`);
    console.log(`Health: http://localhost:${env.PORT}/api/v1/health`);


    if (env.RENDER_EXTERNAL_URL) {
        scheduleKeepAlive();
        console.log("Render keep-alive enabled (5-minute interval)");
    } else {
        console.warn("RENDER_EXTERNAL_URL is not set; Render keep-alive is disabled");
    }

    startMisScheduler();
    void processOrderNotifications().catch(console.error);
    void expireUnpaidOnlineOrders().catch(console.error);
});

const notificationTimer = setInterval(() => { void processOrderNotifications().catch(console.error); }, 60_000);
const expiryTimer = setInterval(() => { void expireUnpaidOnlineOrders().catch(console.error); }, 60_000);

const KEEP_ALIVE_INTERVAL_MS = 5 * 60 * 1000;
let keepAliveTimer: ReturnType<typeof setTimeout> | undefined;
let shuttingDown = false;

function scheduleKeepAlive() {
    keepAliveTimer = setTimeout(async () => {
        try {
            const response = await fetch(
                `${env.RENDER_EXTERNAL_URL}/api/v1/health`,
                { signal: AbortSignal.timeout(30_000) },
            );
            await response.text();
            if (!response.ok) {
                throw new Error(`Health check returned HTTP ${response.status}`);
            }
            console.log("Render keep-alive ping succeeded");
        } catch (error) {
            console.error("Render keep-alive ping failed:", error);
        } finally {
            if (!shuttingDown) scheduleKeepAlive();
        }
    }, KEEP_ALIVE_INTERVAL_MS);
}

function gracefulShutdown(signal: string) {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    shuttingDown = true;
    if (keepAliveTimer) clearTimeout(keepAliveTimer);
    stopMisScheduler();
    clearInterval(notificationTimer);
    clearInterval(expiryTimer);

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
