# Phase 5: payments, shipping, invoices and order updates

This phase is implemented in code. No production database migration, provider configuration, live payment, shipment, or message was performed by this commit.

## Database rollout

Apply the hand written migrations in order on the backend database before deploying this backend. The previous catalogue and guest order migrations must also be present:

```powershell
cd backend
npm run db:apply -- src/db/migrations/0013_product_catalogue_fields.sql
npm run db:apply -- src/db/migrations/0014_guest_orders.sql
npm run db:apply -- src/db/migrations/0015_payments.sql
npm run db:apply -- src/db/migrations/0016_tax_invoices.sql
npm run db:apply -- src/db/migrations/0017_order_notifications.sql
npm run db:apply -- src/db/migrations/0018_shipments.sql
```

The `db:migrate` command does not run these hand written files. Check the database migration history first and skip files already applied. Test against a staging database before production. Existing order items have no tax snapshot and cannot be issued an invoice through this flow.

## Product data and pricing

Set a verified HSN code and GST percentage on every sellable product in the admin product form or CSV import. New checkout requests are rejected when either field is missing. Prices are treated as **GST inclusive**; the order captures HSN, GST rate, name, quantity and price for each line.

`SHIPPING_INCLUDED_IN_PRICES=true` is an explicit business decision: item prices then include delivery and the customer is not charged a separate shipping amount. When this is false, COD requests can still be recorded provisionally, but final GST invoice issue and Shiprocket handoff are disabled. Online payment is unavailable. Set it only after the owner confirms the pricing policy.

## Razorpay

Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in the backend environment. Start with Razorpay **Test mode**. Configure the `payment.captured` webhook at:

`https://<backend-host>/api/v1/payments/razorpay/webhook`

The backend creates Razorpay orders from the stored amount in paise. The browser never supplies the charge amount. Checkout response signature and raw webhook signature are verified, and the backend fetches the payment from Razorpay before marking it paid. Duplicate captures are idempotent. An unpaid online order expires after 30 minutes and releases reserved stock. A capture received after cancellation is marked `refund_required` for manual review; there is no automatic refund.

Online checkout also requires Shiprocket credentials and a serviceable delivery PIN. The order page opens Razorpay Checkout. UPI, cards and netbanking depend on methods enabled in the Razorpay account; this code does not override account settings.

## Shiprocket

Create a Shiprocket API user and set `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`, `SHIPPING_ORIGIN_PIN`, `SHIPROCKET_PICKUP_LOCATION`, and a reasonable `SHIPPING_DEFAULT_WEIGHT_KG`. The checkout serviceability check is informational until actual parcel dimensions are entered. When all-in pricing is enabled, the server checks serviceability before accepting an order.

For fulfilment, staff moves the order to **processing**, issues the GST invoice, enters the real destination and parcel measurements on the order page, and creates the custom order in Shiprocket. A failed/ambiguous provider response leaves the local shipment in **review**. Staff must inspect Shiprocket before retrying; the app will not create a second shipment automatically. Assign a courier and AWB in Shiprocket, then copy the AWB into the order page to mark it shipped. Pickup requests, labels, provider tracking sync and automated delivery confirmation are not implemented.

## GST invoice

Configure seller name, address, GSTIN, state code and name, signatory name, and a base64 PNG/JPEG authorized signature through the `GST_*` variables in `.env.example`. Keep the signature value secret. Admin enters the buyer destination state name/code and optional buyer GSTIN when issuing. The destination name must appear in the order address. The invoice stores an immutable snapshot, uses a unique serial number, splits GST into CGST/SGST or IGST, and renders a PDF for the order owner or guest token holder.

The current PDF assumes no separately charged shipping, discount, cess, reverse charge, or e-invoicing requirement. Before issuing real tax documents, have the accountant verify the invoice format, HSN and rates, signature method, e-invoicing applicability and seller details. The invoice issue endpoint refuses incomplete source data.

## Notifications

Order placement, payment capture and status changes enqueue email updates. Existing Brevo or SMTP backend settings send them. A customer may separately opt in to WhatsApp at checkout. To enable WhatsApp, set the `WHATSAPP_*` variables and obtain an approved transactional template with **two body parameters**: short order ID, then status. The worker retries failed messages and records the outcome in `order_notifications`; an unconfigured channel stays pending. Duplicate events use unique order/event/channel keys.

## Verification and limits

`npm run build` passes in backend and frontend, frontend lint passes, and backend unit tests cover signature verification, GST rounding and stock reservation. External provider calls, database migrations and full checkout were not exercised without staging credentials and sample products. Product prices, stock, verified tax data, seller settings and provider credentials are prerequisites for a live transaction.
