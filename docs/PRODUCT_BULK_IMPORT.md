# Webi Universal Product CSV Import

Use the Admin Dashboard → Bulk Product Manager.

1. Download the CSV template.
2. Add one product per row. `name` and `category` are required.
3. Keep the header names unchanged. Use UTF-8 CSV.
4. Separate multiple `flags` with semicolons (`;`).
5. Use full http(s) URLs for image and retailer links.
6. Upload the CSV and review the preview. Rows marked duplicate or invalid are skipped.
7. Confirm the import. Imports are insert-only; existing products are never updated or deleted.
8. Export all products to create a backup or spreadsheet working copy.

Limits: 2 MB and 5,000 rows per upload. Large files should be split into smaller CSV batches.

Supported fields: `catalog_key,name,brand,category,price,image,retailer_url,amazon_url,flipkart_url,rank,rating,ram,storage,battery,display,processor,camera,front_camera,tag,flags`.

If `catalog_key` is blank, Webi generates one from category, brand and product name. Duplicate checks use catalogue key and the normalized name/brand/category combination.
