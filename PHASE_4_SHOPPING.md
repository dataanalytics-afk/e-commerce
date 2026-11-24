# Phase 4 — shopping and vehicle finder

## Implemented

- Live `/shop` catalogue: search with product-name suggestions, category/subcategory selection, brand/grade/capacity/size and INR price filters, name/newest/price sorting, and 12-item pagination. Filters use only fields present on live products.
- Existing cart, saved address book, account checkout and server-side price/stock calculation remain in use.
- Guest checkout accepts delivery/contact details, validates an Indian 6-digit PIN format, places a pending order, and opens a private guest order page. The browser stores a random order access token; the database stores only its SHA-256 hash. Guest orders do **not** reserve inventory until staff moves them to processing, limiting anonymous stock holds. Account orders continue to reserve immediately.
- The vehicle finder now takes make, model and year and has a typed fitment mapping for oil grade, battery size and tyre size. No vehicle records were supplied, so `frontend/data/vehicle-fitments.json` is empty. The finder explicitly reports no verified match and opens a prefilled Oltimo enquiry instead of inventing fitments.

## Before deploying the backend

Apply `backend/src/db/migrations/0014_guest_orders.sql` to the intended database before starting the updated API:

```bash
cd backend
npm run db:apply -- src/db/migrations/0014_guest_orders.sql
```

The migration permits guest orders without a user account and creates a separate guest access table. Phase 3's `0013_product_catalogue_fields.sql` must also have been applied before running this backend version.

## Data and integration still required

- Approved make/model/year fitment records with their source and exact oil, battery and tyre specifications. Add only verified records to `frontend/data/vehicle-fitments.json` (or migrate them to an admin-managed table in Phase 6).
- Carrier-backed PIN serviceability and shipping charges. Phase 4 checks PIN format only; the checkout says delivery and charges will be confirmed. Shiprocket or Delhivery integration belongs to Phase 5.
- Online payment and order email/WhatsApp notifications belong to Phase 5. Current orders are pending and unpaid.
- Guest order access remains in the browser used for checkout until notifications and account linking are added. A different browser cannot open the order without its private token.
- The source-only lubricant pages from Phase 3 show “Price on request.” Their products are not sellable in `/shop` until approved prices, SKUs and stock are imported.
