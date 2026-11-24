import { api } from "./api";

export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type OrderItem = {
  id: string;
  productId: string | null;
  variantId: string | null;
  productName: string;
  variantName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

export type Order = {
  id: string;
  userId: string | null;
  status: OrderStatus;
  total: number;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
};

export type CreateOrderBody = {
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  notes?: string;
  items: { variantId: string; quantity: number }[];
};

export async function placeOrder(body: CreateOrderBody): Promise<Order> {
  const res = await api<{ success: boolean; data: Order }>("/orders", {
    method: "POST",
    body,
  });
  return res.data;
}

export async function placeGuestOrder(body: CreateOrderBody & { email: string }): Promise<Order> {
  const res = await api<{ success: boolean; data: { order: Order; accessToken: string } }>("/orders/guest", { method: "POST", body, skipAuth: true });
  localStorage.setItem(`oltimo_guest_order_${res.data.order.id}`, res.data.accessToken);
  return res.data.order;
}

export async function fetchGuestOrder(id: string): Promise<Order> {
  const token = localStorage.getItem(`oltimo_guest_order_${id}`);
  if (!token) throw new Error("This browser does not have access to that guest order.");
  const res = await api<{ success: boolean; data: Order }>(`/orders/guest/${encodeURIComponent(id)}`, { skipAuth: true, headers: { "x-guest-order-token": token } });
  return res.data;
}

export async function fetchMyOrders(): Promise<Order[]> {
  const res = await api<{ success: boolean; data: Order[] }>("/orders/me");
  return res.data;
}

export async function fetchAllOrders(): Promise<Order[]> {
  const res = await api<{ success: boolean; data: Order[] }>("/orders");
  return res.data;
}

export async function fetchOrderById(id: string): Promise<Order> {
  const res = await api<{ success: boolean; data: Order }>(`/orders/${id}`);
  return res.data;
}

/** Customer cancels their own pending order (stock goes back) */
export async function cancelMyOrder(id: string): Promise<Order> {
  const res = await api<{ success: boolean; data: Order }>(`/orders/${id}/cancel`, { method: "POST" });
  return res.data;
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus,
): Promise<Order> {
  const res = await api<{ success: boolean; data: Order }>(
    `/orders/${id}/status`,
    { method: "PATCH", body: { status } },
  );
  return res.data;
}

export function statusColor(status: OrderStatus) {
  switch (status) {
    case "delivered":
      return "bg-green-50 text-green-700";
    case "shipped":
      return "bg-blue-50 text-blue-700";
    case "processing":
      return "bg-amber-50 text-amber-700";
    case "cancelled":
      return "bg-red-50 text-red-700";
    default:
      return "bg-gray-100 text-gray-600";
  }
}
