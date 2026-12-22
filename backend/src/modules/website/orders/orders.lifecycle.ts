export type LifecycleStatus = "pending" | "processing" | "shipped" | "delivered" | "cancelled";

const next: Record<LifecycleStatus, LifecycleStatus[]> = {
  pending: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: ["pending"],
};

export function canChangeOrderStatus(current: LifecycleStatus, target: LifecycleStatus, dispatch = false) {
  if (current === target) return true;
  return next[current].includes(target) && (target !== "shipped" || dispatch);
}
