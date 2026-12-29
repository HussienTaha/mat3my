# Sprint 6 — Payments, invoices, shifts (decisions 2026-12-29)

1. Session invoice gathers non-cancelled orders; paying closes session and frees table.
2. Tax 14% + service 12% defaults, editable settings, server-side cents math.
3. Cash/card manual now; provider fields ready for Sprint 10; split payments allowed.
4. Discount: cashier up to 10%, above that admin/manager; audit logged with reason.
5. Cashier shift with opening cash; closing counted cash vs expected difference.
6. Cannot close session with unpaid invoice; cannot close shift with open invoices (n/a: invoices created paid).
7. Cancel paid invoice: admin/manager with reason, audit logged.
8. Cashier screen with occupied tables and live bills.
