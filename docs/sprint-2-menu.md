# Sprint 2 — Menu decisions (2026-12-29)

Agreed with Hussien via grill-with-docs, two rounds:

1. One category per item, no subcategories.
2. Ingredients are shared; each item links ingredients as default (removable)
   or paid extras with their own price.
3. Removing a default ingredient does not reduce the price.
4. Item images deferred; imageUrl column ready, upload decided before Sprint 4.
5. Sizes are separate items (single/double), no variants in v1.
6. isAvailable toggle hides an item from customers instantly.
7. Archive, never delete; a category archives only when it has no active items.
8. Admin/manager edit menu and prices (price changes audited);
   cashier may only toggle availability.

Money is stored as integer cents (priceCents) — never floats.
