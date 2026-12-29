# Sprint 1 — Auth & Staff decisions (2026-12-29)

Agreed with Hussien via grill-with-docs, two rounds:

1. Login: username + password for everyone; email optional on profile.
2. Quick PIN (4 digits, hashed) for cashier/waiter/kitchen on shared devices.
3. Roles: ADMIN, MANAGER, CASHIER, WAITER, KITCHEN. Each role sees only its screens.
4. First admin: seed script reading ADMIN_USERNAME/ADMIN_PASSWORD from backend/.env.
5. Session: access token 15 minutes, refresh token 7 days in httpOnly cookie,
   rotated on every use, logout revokes it server-side.
6. Staff who leave are disabled, never deleted (history/reports stay intact).
7. No email password reset; admin/manager resets, user must change on next login.
8. Audit log from day one for sensitive staff actions.

Manager limits: cannot create/edit/reset ADMIN accounts, cannot change own role/status.
