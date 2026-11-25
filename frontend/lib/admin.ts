import { api } from "./api";

export type AdminOverviewData = {
  orders: number; pending: number; capturedOnlinePaise: number; deliveredCodValuePaise: number;
  products: number; customers: number; lowStockVariants: number; newEnquiries: number; shipmentReviews: number;
  dailyOnlinePaid: { day: string; valuePaise: number }[];
};
export const fetchAdminOverview = async () => (await api<{ data: AdminOverviewData }>("/admin/overview")).data;

export type InventoryRow = { variantId: string; productId: string; productName: string; variantName: string; sku: string | null; stock: number; price: number; isActive: boolean };
export const fetchInventory = async () => (await api<{ data: InventoryRow[] }>("/admin/inventory")).data;
export const adjustInventory = async (variantId: string, stock: number, expectedStock: number, reason: string) => (await api<{ data: { variantId: string; stock: number } }>(`/admin/inventory/${variantId}`, { method: "PATCH", body: { stock, expectedStock, reason } })).data;

export type CustomerRow = { id: string; firstName: string; lastName: string | null; email: string; phone: string; createdAt: string; orderCount: number; nonCancelledOrderValuePaise: number };
export const fetchCustomers = async (search = "") => (await api<{ data: CustomerRow[] }>(`/admin/customers?search=${encodeURIComponent(search)}`)).data;

export type AdminShipment = { orderId: string; shipmentStatus: string; shiprocketShipmentId: number | null; awbCode: string | null; providerMessage: string | null; customer: string; orderStatus: string; createdAt: string };
export const fetchAdminShipments = async () => (await api<{ data: AdminShipment[] }>("/admin/shipments")).data;

export type AuditRow = { id: string; actorId: string | null; actorEmail: string | null; action: string; target: string; details: Record<string, string | number | boolean | null>; createdAt: string };
export const fetchAdminAudit = async () => (await api<{ data: AuditRow[] }>("/admin/audit")).data;

export type Coupon = { code: string; kind: "percent" | "fixed"; value: number; minSubtotal: number; maxDiscount: number | null; startsAt: string | null; expiresAt: string | null; usageLimit: number | null; usedCount: number; isActive: boolean; createdAt: string };
export type CouponInput = { code: string; kind: "percent" | "fixed"; value: number; minSubtotal: number; maxDiscount: number | null; startsAt: string | null; expiresAt: string | null; usageLimit: number | null; isActive: boolean };
export const fetchCoupons = async () => (await api<{ data: Coupon[] }>("/admin/coupons")).data;
export const createCoupon = async (body: CouponInput) => (await api<{ data: Coupon }>("/admin/coupons", { method: "POST", body })).data;
export const updateCoupon = async (code: string, body: Partial<CouponInput>) => (await api<{ data: Coupon }>(`/admin/coupons/${encodeURIComponent(code)}`, { method: "PATCH", body })).data;

export type Enquiry = { id: string; type: string; name: string; company: string | null; phone: string; email: string | null; city: string | null; product: string | null; quantity: string | null; message: string | null; source: string | null; status: string; notes: string | null; repeatCount: number; createdAt: string };
export type EnquiryInbox = { rows: Enquiry[]; counts: Record<string, number>; statuses: string[]; types: string[] };
export const fetchEnquiries = async (status = "") => (await api<{ data: EnquiryInbox }>(`/enquiries${status ? `?status=${encodeURIComponent(status)}` : ""}`)).data;
export const updateEnquiry = async (id: string, body: { status?: string; notes?: string }) => (await api<{ data: Enquiry }>(`/enquiries/${id}`, { method: "PATCH", body })).data;
