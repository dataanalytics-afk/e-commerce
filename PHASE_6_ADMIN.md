# Phase 6: admin panel

The admin dashboard now has overview, products, categories, orders, inventory, customers, shipments, coupons, enquiries, and activity views. The new admin APIs require an authenticated account with the `role:manage` permission; the standard seeded admin role has this permission.

## Deploy

Run these SQL migrations on the backend database, in order, before deploying this code:

```powershell
cd backend
npm run db:apply -- src/db/migrations/0019_admin_audit.sql
npm run db:apply -- src/db/migrations/0020_coupons.sql
```

The SQL migration files are outside Drizzle's migration journal, so `db:migrate` does not apply them. Apply any older pending migrations first. Restart the backend after applying the migrations, then deploy the frontend. No new environment variables are needed.

## Admin workflows

- **Overview:** Counts orders and pending work. The online amount is captured payments only; the COD amount is the value of delivered COD orders, not confirmed cash collected. The 14-day chart uses captured online payments in India time.
- **Inventory:** Shows variant stock. An adjustment requires a reason and checks that stock has not changed since the page loaded. The audit record and adjustment are saved together.
- **Customers:** Search registered customers and view noncancelled order count and value. Guest orders do not appear as customer accounts.
- **Shipments:** Review shipments, AWBs and provider errors. Create or retry shipment actions from the order page after checking any ambiguous provider result.
- **Coupons:** Create percent or fixed discounts, set limits and dates, and activate or deactivate codes. The checkout quote is informational; the final price and quota are checked inside the order transaction. Limited-use coupons require a signed-in customer. Amount fields in the admin form are in rupees and stored in paise.
- **Enquiries:** Review and update bulk order, dealership and contact requests with status and internal notes.
- **Activity:** Shows recent admin changes. Stock and coupon actions are written in the same transaction as the change. Existing product, category, order and enquiry mutations are logged after successful responses, so a logging failure will not undo those earlier changes. Passwords and request bodies are not stored.

The coupon discount is allocated across order items before GST is split for a tax invoice. The invoice and payment amount both use the discounted order total.

## Validation

Run `npm run build` in both `backend` and `frontend`. Verify coupon and inventory workflows against a migrated staging database before enabling them in production.
