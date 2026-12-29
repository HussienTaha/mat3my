# Deployment plan (server + domain)

Current version is tested locally first, then deployed to a server with a domain.

## Production checklist
- PostgreSQL database on the server, DATABASE_URL in backend .env (never commit .env).
- Strong JWT_SECRET, NODE_ENV=production so cookies are secure.
- Build backend (npm run build) and frontend (npm run build), serve frontend build behind the domain.
- Reverse proxy (Nginx/Caddy) with HTTPS; proxy /api, /uploads, /socket.io (websocket upgrade).
- VITE_PUBLIC_ORIGIN=https://your-domain so table QR codes point to the domain.
- Item images: local uploads folder on the server first; move to cloud storage when scaling.
- Daily pg_dump backup kept off-server.
- Online payment gateway is Sprint 10, after deployment basics are stable.
