# Sprint 7 — Inventory & recipes (decisions 2026-12-29)

1. Ingredient carries unit, stock qty, min qty, unit cost.
2. Recipe qty on menu item ingredient link.
3. Order deducts modified recipe in one transaction; removed not deducted, extras deducted.
4. Stock is tracking-only (changed 2026-12-29 by Hussien): insufficient stock never blocks an order; quantity may go negative and low-stock alerts flag it.
5. Every stock change recorded as movement with reason/order.
6. Cancel before preparing restores stock.
7. Low stock alerts.
8. Inventory screen with receive/waste/edit + pagination.
