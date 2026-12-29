# Sprint 3 — Tables & QR (decisions 2026-12-29)

1. Table: unique number, optional name, capacity, status AVAILABLE/OCCUPIED/RESERVED/OUT_OF_SERVICE, archive not delete.
2. QR per table with long secret token; admin/manager can rotate, old QR dies immediately.
3. Table session required before ordering; opened when guests sit, closed after payment.
4. Waiter/cashier/admin/manager open and close sessions; kitchen cannot.
5. Bulk create tables with sequential numbers.
6. Staff screen: color-coded cards, open/close session, QR view/print.
7. QR opens /t/<token>; Sprint 3 shows table number page, Sprint 4 becomes customer menu.
8. Admin/manager manage tables and QR; waiter/cashier sessions only.
