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
  hsnCode: string | null;
  gstRate: number | null;
  variantName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  lineDiscount: number;
};

export type Order = {
  id: string;
  userId: string | null;
  status: OrderStatus;
  total: number;
  couponCode: string | null;
  discountTotal: number;
  paymentMethod: "manual" | "cod" | "online";
  paymentStatus: "pending" | "paid" | "refund_required";
  paidAt?: string | null;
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
  paymentMethod?: "cod" | "online";
  whatsappOptIn?: boolean;
  couponCode?: string;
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

export async function quoteOrder(items: CreateOrderBody["items"], couponCode: string, guest = false) {
  const res = await api<{ data: { subtotal: number; discount: number; total: number; couponCode: string | null } }>("/orders/quote", { method: "POST", body: { items, couponCode, guest }, skipAuth: true });
  return res.data;
}

export async function checkDelivery(pin: string, cod: boolean) {
  const res = await api<{ data: { serviceable: boolean; couriers: { name: string; estimatedRateRupees: number | null; estimatedDelivery: string | null }[] } }>(`/orders/shipping/serviceability?pin=${encodeURIComponent(pin)}&cod=${cod}`, { skipAuth: true });
  return res.data;
}

export async function fetchCheckoutConfig() {
  const res = await api<{ data: { onlineAvailable: boolean; shippingIncluded: boolean } }>("/orders/checkout/config", { skipAuth: true });
  return res.data;
}

export async function startPayment(id: string) {
  const res = await api<{ data: { keyId: string; gatewayOrderId: string; amount: number; currency: string } }>(`/orders/${id}/payment/initiate`, { method: "POST" });
  return res.data;
}

export async function confirmPayment(id: string, response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) {
  const res = await api<{ data: Order }>(`/orders/${id}/payment/verify`, { method: "POST", body: response });
  return res.data;
}

export async function issueInvoice(id: string, buyerStateCode: string, buyerStateName: string, buyerGstin?: string) {
  return api<{ data: { number: string; issuedAt: string } }>(`/orders/${id}/invoice`, { method: "POST", body: { buyerStateCode, buyerStateName, ...(buyerGstin ? { buyerGstin } : {}) } });
}

export async function downloadInvoice(id: string, guest = false) {
  const token = guest ? localStorage.getItem(`oltimo_guest_order_${id}`) : localStorage.getItem("oltimo_token");
  if (!token) throw new Error("Order access is missing. Please sign in again.");
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders/${guest ? "guest/" : ""}${encodeURIComponent(id)}/invoice`, {
    headers: guest ? { "x-guest-order-token": token } : { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || "Invoice is not available yet");
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `oltimo-invoice-${id.slice(0, 8)}.pdf`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export type Shipment = {
  orderId: string;
  status: "creating" | "created" | "review" | "shipped";
  shiprocketOrderId: number | null;
  shiprocketShipmentId: number | null;
  awbCode: string | null;
  providerMessage: string | null;
};

export async function fetchShipment(id: string): Promise<Shipment | null> {
  const res = await api<{ data: Shipment | null }>(`/orders/${id}/shipment`);
  return res.data;
}

export async function createShipment(id: string, details: { city: string; state: string; pincode: string; weightKg: number; lengthCm: number; breadthCm: number; heightCm: number }): Promise<Shipment> {
  const res = await api<{ data: Shipment }>(`/orders/${id}/shipment`, { method: "POST", body: details });
  return res.data;
}

export async function recordAwb(id: string, awb: string): Promise<Shipment> {
  const res = await api<{ data: Shipment }>(`/orders/${id}/shipment/awb`, { method: "POST", body: { awb } });
  return res.data;
}

export type OrderNotification = { channel: string; eventKey: string; status: string; attempts: number; sentAt: string | null; lastError: string | null };
export async function fetchOrderNotifications(id: string): Promise<OrderNotification[]> {
  const res = await api<{ data: OrderNotification[] }>(`/orders/${id}/notifications`);
  return res.data;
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
