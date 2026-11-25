# Phase 5 — admin catalogue and old-site import review

## Admin tools

The existing admin dashboard supports products, categories, subcategories, inventory, orders, shipments, customers, coupons, enquiries and activity. Product editing now exposes SKU, brand, grade, capacity, size, specifications and source URL, preserving those values when an item is edited. Active products require an SKU, HSN code and GST rate; variant price and stock are validated before saving.

The Products tab shows a read-only report of the saved old-site catalogue before the bulk CSV importer. The CSV importer checks each row for required fields and duplicate slugs or SKUs before submitting any rows.

## Old-site import

The source snapshot contains 24 public feed records and 23 unique reviewed products. The current [missing-field report](backend/data/old-site/missing-fields.md) shows **0 ready to import**. Every reviewed product lacks approved SKU, HSN code, GST rate, INR price and stock. No values were invented and no database import was run.

The backend import gate now requires these fields, writes HSN and GST to imported products, and regenerates the report before checking readiness. `npm run catalog:report` refreshes the report without overwriting review edits. `npm run catalog:apply` refuses an incomplete batch before connecting to the database. Existing product records are not overwritten.

The live old-site shop returned HTTP 403 from this environment, so this phase uses the saved WooCommerce source at `backend/data/old-site/woocommerce-products.json`. Refresh the source and repeat review when access is available.

## Verification

- Backend build, `catalog:report` and all 6 backend tests pass.
- Frontend lint and production build pass.
- A dry run of apply with the current review stopped with “23 products have missing required fields; no database changes made.”
