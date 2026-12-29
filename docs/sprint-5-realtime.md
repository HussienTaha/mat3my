# Sprint 5 — Kitchen realtime + customer tracking (decisions 2026-12-29)

1. Socket.IO: new orders and status changes pushed live; polling removed.
2. Kitchen screen: NEW/PREPARING only, big cards, sound on new order.
3. Customer live tracking: received -> preparing -> ready -> served.
4. Staff socket auth by JWT; customer tracks own order by tracking token.
5. Kitchen wait timer, yellow 10m, red 20m.
6. Waiter marks SERVED; customer sees served message.
7. Reconnect refetches latest state.
8. Multiple orders per table, each tracked separately.
