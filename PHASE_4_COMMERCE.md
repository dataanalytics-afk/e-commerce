# Phase 4 — product purchase and fulfillment

## Implemented flow

Product detail pages and variant cards feed a persistent cart. The detail page checks quantities already in the cart against displayed stock. Account and guest checkout support cash on delivery; account checkout can offer Razorpay when the required provider and delivery settings are configured. Both checkout forms request a fresh server quote before ordering. If the total changed, the buyer must review it and submit again. Orders reserve account stock, enforce quantity and tax data, record discounts, and expose customer/admin order pages. Guest orders use a browser-held access token.

The order lifecycle now permits pending → processing → shipped → delivered. Shipment dispatch requires the Shiprocket AWB action; the generic admin status control cannot skip that step. Pending and processing orders can be cancelled if unpaid and uninvoiced. A cancelled order may be reopened to pending by an admin. Invoiced cancellations require a credit-note review.

Invoice PDF downloads now use the same access-token refresh path as other authenticated API requests. Checkout labels distinguish an all-in order total from an items-only total when delivery charges are not included.

## External setup for live transactions

This worktree's backend environment does not currently configure Razorpay, Shiprocket, all-in delivery pricing or GST seller/signature values. Online payment, courier creation and GST invoice issuance therefore cannot be exercised live here. The existing services intentionally block those actions until valid settings are provided. Use `backend/.env.example` and `DEPLOYMENT.md` to configure them; do not commit credentials.

## Verification

- Backend TypeScript build and all six backend tests pass, including lifecycle, stock, Razorpay signature and inclusive GST calculations.
- Frontend lint and production build pass.
- Provider sandbox payments, real courier bookings and signed invoice PDFs still require the external settings above and a controlled end-to-end test before launch.
