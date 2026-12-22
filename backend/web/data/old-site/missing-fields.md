# Old-site product import review

Source: `backend/data/old-site/woocommerce-products.json`
Products: 23
Ready to import: 0

The public feed contains 24 records; one repeated HydroZYP-68 name was deduplicated. The old feed uses USD and zero prices. Zero is treated as **missing**, never as a selling price. No stock, SKU, HSN code or GST rate is published.

| Product | Missing required fields | Other details to verify |
| --- | --- | --- |
| UTTO Plus – Universal Tractor Transmission Oil | SKU, HSN code, GST rate, INR price, stock | grade, capacity, size |
| UTTO Plus – Universal Tractor Transmission Oil (5 Litre) | SKU, HSN code, GST rate, INR price, stock | grade, size |
| UTTO Plus – Transmission Oil for Tractors | SKU, HSN code, GST rate, INR price, stock | grade, capacity, size |
| ELASTO 710 Industrial Oil – 210 Litre | SKU, HSN code, GST rate, INR price, stock | grade, size |
| RPO 245 Industrial Oil – 210 Litre Drum | SKU, HSN code, GST rate, INR price, stock | grade, size |
| Oxyblue Diesel Exhaust Fluid (AUS 32) – 20 Litre | SKU, HSN code, GST rate, INR price, stock | grade, size |
| Oxyblue Diesel Exhaust Fluid (AUS 32) – 10 Litre | SKU, HSN code, GST rate, INR price, stock | grade, size |
| HydrOil-68 Hydraulic Oil – ISO VG 68 | SKU, HSN code, GST rate, INR price, stock | capacity, size |
| HYD AW-46 Hydraulic Oil – 210 LTR Drum | SKU, HSN code, GST rate, INR price, stock | size |
| HydroZYP-68 Hydraulic Oil – ISO VG 68 | SKU, HSN code, GST rate, INR price, stock | capacity, size |
| OE-OIL Hydro ZYP-68 Hydraulic Oil – 210 LTR Drum | SKU, HSN code, GST rate, INR price, stock | grade, size |
| Golden Globe Long Life Coolant – 1 Litre | SKU, HSN code, GST rate, INR price, stock | grade, size |
| Diesel Exhaust Fluid (AUS 32) – 5 Litre | SKU, HSN code, GST rate, INR price, stock | grade, size |
| OLTI-CUT 39 Water Soluble Cutting Fluid – 20 LTR | SKU, HSN code, GST rate, INR price, stock | grade, size |
| 20W50 CNG Green Engine Oil – 20 LTR | SKU, HSN code, GST rate, INR price, stock | size |
| ATF/TQ Automatic Transmission Fluid – 1L | SKU, HSN code, GST rate, INR price, stock | grade, size |
| AP-3 Grease 18KG \| Multi Purpose Complex Grease | SKU, HSN code, GST rate, INR price, stock | grade, size |
| TranSynth-5 75W90 Synthetic Transmission Oil – 2.5L | SKU, HSN code, GST rate, INR price, stock | size |
| RoadSport 15W-50 Synthetic Bike Engine Oil – 2.5L | SKU, HSN code, GST rate, INR price, stock | size |
| 15W-40 CH4 Diesel Engine Oil – 210 LTR Drum | SKU, HSN code, GST rate, INR price, stock | size |
| OE-OIL GOLD 15W-40 Diesel Engine Oil – 6 Litres | SKU, HSN code, GST rate, INR price, stock | size |
| TURBOZYP 15W-40 Diesel Engine Oil – 15 Litres | SKU, HSN code, GST rate, INR price, stock | size |
| KNOX 5W-30 Fully Synthetic Engine Oil – 3.5L | SKU, HSN code, GST rate, INR price, stock | size |

Fill `products.review.json` with approved SKU, HSN code, GST rate, INR price in paise, and stock before `catalog:apply`. The import refuses to write while any required field is missing. Use `catalog:report` to refresh this report without overwriting manual review edits.
