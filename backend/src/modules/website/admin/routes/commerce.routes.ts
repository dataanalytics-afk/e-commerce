import { Router } from "express";
import { and, count, desc, eq, gte, ilike, lte, ne, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../../../config/database.js";
import { authenticate, requirePermission } from "../../../../middlewares/auth.middleware.js";
import { enquiries } from "../../../common/enquiries/enquiries.schema.js";
import { orders } from "../../orders/orders.schema.js";
import { shipments } from "../../orders/shipments.schema.js";
import { productVariants } from "../../products/product-variants.schema.js";
import { products } from "../../products/products.schema.js";
import { roles } from "../../../common/roles/roles.schema.js";
import { users } from "../../../common/users/users.schema.js";
import { adminAudit } from "../audit.schema.js";
import { OrderError } from "../../../../shared/errors.js";
import { coupons } from "../coupons.schema.js";

const router = Router();
router.use(authenticate);

router.get("/overview", requirePermission("user:read"), async (_req, res, next) => {
  try {
    const since = new Date(Date.now() - 14 * 86_400_000);
    const [[totals], [productCount], [customerCount], [lowStock], [newEnquiries], [shipmentReviews], daily] = await Promise.all([
      db.select({
        orders: count(),
        pending: sql<number>`count(*) filter (where ${orders.status} in ('pending', 'processing'))`,
        capturedOnlinePaise: sql<string>`coalesce(sum(${orders.total}) filter (where ${orders.paymentMethod} = 'online' and ${orders.paymentStatus} = 'paid'), 0)`,
        deliveredCodValuePaise: sql<string>`coalesce(sum(${orders.total}) filter (where ${orders.paymentMethod} = 'cod' and ${orders.status} = 'delivered'), 0)`,
      }).from(orders),
      db.select({ value: count() }).from(products),
      db.select({ value: count() }).from(users).innerJoin(roles, eq(users.roleId, roles.id)).where(eq(roles.name, "customer")),
      db.select({ value: count() }).from(productVariants).where(lte(productVariants.stock, 5)),
      db.select({ value: count() }).from(enquiries).where(eq(enquiries.status, "new")),
      db.select({ value: count() }).from(shipments).where(eq(shipments.status, "review")),
      db.select({ day: sql<string>`to_char(${orders.paidAt} at time zone 'Asia/Kolkata', 'YYYY-MM-DD')`, value: sql<string>`coalesce(sum(${orders.total}), 0)` })
        .from(orders).where(and(eq(orders.paymentMethod, "online"), eq(orders.paymentStatus, "paid"), gte(orders.paidAt, since)))
        .groupBy(sql`to_char(${orders.paidAt} at time zone 'Asia/Kolkata', 'YYYY-MM-DD')`)
        .orderBy(sql`to_char(${orders.paidAt} at time zone 'Asia/Kolkata', 'YYYY-MM-DD')`),
    ]);
    res.json({ success: true, data: {
      orders: totals.orders, pending: Number(totals.pending),
      capturedOnlinePaise: Number(totals.capturedOnlinePaise), deliveredCodValuePaise: Number(totals.deliveredCodValuePaise),
      products: productCount.value, customers: customerCount.value, lowStockVariants: lowStock.value,
      newEnquiries: newEnquiries.value, shipmentReviews: shipmentReviews.value,
      dailyOnlinePaid: daily.map(row => ({ day: row.day, valuePaise: Number(row.value) })),
    } });
  } catch (error) { next(error); }
});

router.get("/inventory", requirePermission("product:read"), async (_req, res, next) => {
  try {
    const rows = await db.select({
      variantId: productVariants.id, productId: products.id, productName: products.name,
      variantName: productVariants.name, sku: products.sku, stock: productVariants.stock,
      price: productVariants.price, isActive: products.isActive,
    }).from(productVariants).innerJoin(products, eq(productVariants.productId, products.id))
      .orderBy(productVariants.stock, products.name).limit(1000);
    res.json({ success: true, data: rows });
  } catch (error) { next(error); }
});

const stockSchema = z.object({ stock: z.number().int().min(0).max(1_000_000), expectedStock: z.number().int().min(0), reason: z.string().trim().min(3).max(200) });
router.patch("/inventory/:variantId", requirePermission("product:update"), async (req, res, next) => {
  try {
    const parsed = stockSchema.safeParse(req.body);
    if (!parsed.success) throw new OrderError("Enter a valid stock count, current count, and reason", 400);
    const variantId = String(req.params.variantId);
    if (!z.uuid().safeParse(variantId).success) throw new OrderError("Variant not found", 404);
    const row = await db.transaction(async tx => {
      const [current] = await tx.select().from(productVariants).where(eq(productVariants.id, variantId)).limit(1).for("update");
      if (!current) throw new OrderError("Variant not found", 404);
      if (current.stock !== parsed.data.expectedStock) throw new OrderError("Stock changed since this page loaded. Refresh before adjusting it.", 409);
      const [updated] = await tx.update(productVariants).set({ stock: parsed.data.stock, updatedAt: new Date() }).where(eq(productVariants.id, variantId)).returning();
      await tx.insert(adminAudit).values({ actorId: req.user!.id, action: "inventory.adjust", target: variantId, details: { before: current.stock, after: updated.stock, reason: parsed.data.reason } });
      return updated;
    });
    res.json({ success: true, data: { variantId: row.id, stock: row.stock } });
  } catch (error) { next(error); }
});

router.get("/customers", requirePermission("user:read"), async (req, res, next) => {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 80) : "";
    const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
    const people = await db.select({ id: users.id, firstName: users.firstName, lastName: users.lastName, email: users.email, phone: users.phone, createdAt: users.createdAt })
      .from(users).innerJoin(roles, eq(users.roleId, roles.id))
      .where(and(eq(roles.name, "customer"), search ? or(ilike(users.email, pattern), ilike(users.firstName, pattern), ilike(users.lastName, pattern), ilike(users.phone, pattern)) : undefined))
      .orderBy(desc(users.createdAt)).limit(500);
    const summary = await db.select({ userId: orders.userId, orderCount: count(), orderValuePaise: sql<string>`coalesce(sum(${orders.total}), 0)` })
      .from(orders).where(ne(orders.status, "cancelled")).groupBy(orders.userId);
    const byId = new Map(summary.map(row => [row.userId, row]));
    res.json({ success: true, data: people.map(person => ({ ...person, orderCount: byId.get(person.id)?.orderCount ?? 0, nonCancelledOrderValuePaise: Number(byId.get(person.id)?.orderValuePaise ?? 0) })) });
  } catch (error) { next(error); }
});

router.get("/shipments", requirePermission("order:read"), async (_req, res, next) => {
  try {
    const rows = await db.select({ orderId: shipments.orderId, shipmentStatus: shipments.status, shiprocketShipmentId: shipments.shiprocketShipmentId, awbCode: shipments.awbCode, providerMessage: shipments.providerMessage, customer: orders.shippingName, orderStatus: orders.status, createdAt: shipments.createdAt })
      .from(shipments).innerJoin(orders, eq(shipments.orderId, orders.id)).orderBy(desc(shipments.createdAt)).limit(500);
    res.json({ success: true, data: rows });
  } catch (error) { next(error); }
});

router.get("/audit", requirePermission("role:manage"), async (_req, res, next) => {
  try {
    const rows = await db.select({ id: adminAudit.id, actorId: adminAudit.actorId, actorEmail: users.email, action: adminAudit.action, target: adminAudit.target, details: adminAudit.details, createdAt: adminAudit.createdAt })
      .from(adminAudit).leftJoin(users, eq(adminAudit.actorId, users.id)).orderBy(desc(adminAudit.createdAt)).limit(200);
    res.json({ success: true, data: rows });
  } catch (error) { next(error); }
});

const couponCode = z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,32}$/);
const couponBase = z.object({
  kind: z.enum(["percent", "fixed"]),
  value: z.number().int().positive().max(100_000_000),
  minSubtotal: z.number().int().min(0).max(100_000_000).default(0),
  maxDiscount: z.number().int().positive().nullable().default(null),
  startsAt: z.coerce.date().nullable().default(null),
  expiresAt: z.coerce.date().nullable().default(null),
  usageLimit: z.number().int().positive().nullable().default(null),
  isActive: z.boolean().default(true),
});
const couponShape = couponBase.refine(value => value.kind !== "percent" || value.value <= 90, "Percentage must be 1 to 90")
  .refine(value => !value.startsAt || !value.expiresAt || value.startsAt < value.expiresAt, "End date must follow start date");

router.get("/coupons", requirePermission("role:manage"), async (_req, res, next) => {
  try { res.json({ success: true, data: await db.select().from(coupons).orderBy(desc(coupons.createdAt)).limit(500) }); }
  catch (error) { next(error); }
});

router.post("/coupons", requirePermission("role:manage"), async (req, res, next) => {
  try {
    const parsed = couponShape.and(z.object({ code: couponCode })).safeParse(req.body);
    if (!parsed.success) throw new OrderError(parsed.error.issues[0]?.message ?? "Invalid coupon", 400);
    const { code, ...value } = parsed.data;
    const row = await db.transaction(async tx => {
      const [created] = await tx.insert(coupons).values({ code, ...value }).onConflictDoNothing().returning();
      if (!created) throw new OrderError("Coupon code already exists", 409);
      await tx.insert(adminAudit).values({ actorId: req.user!.id, action: "coupon.create", target: code, details: { kind: value.kind, value: value.value } });
      return created;
    });
    res.status(201).json({ success: true, data: row });
  } catch (error) { next(error); }
});

router.patch("/coupons/:code", requirePermission("role:manage"), async (req, res, next) => {
  try {
    const code = couponCode.safeParse(String(req.params.code));
    const parsed = couponBase.partial().safeParse(req.body);
    if (!code.success || !parsed.success || Object.keys(parsed.data).length === 0) throw new OrderError("Invalid coupon update", 400);
    const row = await db.transaction(async tx => {
      const [current] = await tx.select().from(coupons).where(eq(coupons.code, code.data)).limit(1).for("update");
      if (!current) throw new OrderError("Coupon not found", 404);
      const merged = couponShape.safeParse({ ...current, ...parsed.data });
      if (!merged.success) throw new OrderError(merged.error.issues[0]?.message ?? "Invalid coupon", 400);
      const [updated] = await tx.update(coupons).set({ ...parsed.data, updatedAt: new Date() }).where(eq(coupons.code, code.data)).returning();
      await tx.insert(adminAudit).values({ actorId: req.user!.id, action: "coupon.update", target: code.data, details: { activeBefore: current.isActive, activeAfter: updated.isActive } });
      return updated;
    });
    res.json({ success: true, data: row });
  } catch (error) { next(error); }
});

export default router;
