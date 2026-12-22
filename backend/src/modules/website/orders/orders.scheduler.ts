import { processOrderNotifications } from "./services/notifications.service.js";
import { expireUnpaidOnlineOrders } from "./services/orders.service.js";

let notificationTimer: ReturnType<typeof setInterval> | undefined;
let expiryTimer: ReturnType<typeof setInterval> | undefined;

export function startOrdersScheduler() {
  void processOrderNotifications().catch(console.error);
  void expireUnpaidOnlineOrders().catch(console.error);

  notificationTimer = setInterval(() => {
    void processOrderNotifications().catch(console.error);
  }, 60_000);
  expiryTimer = setInterval(() => {
    void expireUnpaidOnlineOrders().catch(console.error);
  }, 60_000);
}

export function stopOrdersScheduler() {
  if (notificationTimer) {
    clearInterval(notificationTimer);
    notificationTimer = undefined;
  }
  if (expiryTimer) {
    clearInterval(expiryTimer);
    expiryTimer = undefined;
  }
}
