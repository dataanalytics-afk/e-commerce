/** Account orders reserve at placement; guest orders reserve when staff processes them. */
export function isStockReserved(order: { userId: string | null; status: "pending" | "processing" | "shipped" | "delivered" | "cancelled" }): boolean {
  return order.userId ? order.status !== "cancelled" : order.status !== "pending" && order.status !== "cancelled";
}
