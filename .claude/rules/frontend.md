---
paths:
  - "frontend/**"
---

# Frontend

- Read `frontend/INuStore.Web/AGENTS.md` before frontend work; its `README.md` traces the request flow.
- Vite (`http://localhost:5173`) proxies `/api/` to `API_PROXY_TARGET` from `.env`.
- Server data goes through TanStack Query, the session through `useAuthStore`, authenticated calls through
  `authenticatedRequest`.
- There is no test runner or typecheck. Format only the files you touch.
