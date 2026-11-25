# Phase 3 — category selection and listings

The shop picker opens dedicated Lubricants, Batteries and Tyres routes. Category switching remains available in the site header and on every category page.

The Lubricants route has two deliberately separate listings:

- Live store products from the API, with filters, sorting, stock, variant selection and Add to cart. Filters appear in a mobile bottom sheet.
- Products published on Oltimo's existing site, with search, grade and pack-size filters, sorting and pagination. These have no verified price or stock, so cards link to details and a quote request.

Batteries and Tyres show clearly labelled illustrative catalogue previews and enquiry actions until verified models, sizes, prices and stock are supplied. Selecting either category cannot accidentally show products from another category.

## Verification

- `npm.cmd run lint` and `npm.cmd run build` pass.
- Mobile interaction and performance measurements are part of the Phase 6 audit.
