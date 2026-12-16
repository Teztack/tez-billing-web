# Tezretail Web — architecture

This file is yours: describe the product here. Shared rules: [CONVENTIONS.md](CONVENTIONS.md).

## Layers

`app/` (routes only) → `features/` (screens) → `components/` (generic, no API) · `api/` (one folder per backend
zone) → `hooks/` (React Query) · `context/` · `lib/` · `theme/` (the only place for colours). `bun run test:arch`
enforces the direction of imports.

## Data

Server components call the API directly (`API_URL`) for fast, indexable pages. The browser calls `/api/*`, which
Next rewrites to the API, so the session cookie stays same-site. Errors from the API keep its shape
(`ApiError` with `code` and `requestId`) all the way to the screen.

## Tenancy

`src/middleware.ts` maps the host to a tenant (`acme.example.com` → `/acme/…`, custom domains through
`GET /api/resolve-host`) and rewrites the path into `app/[tenant]/…`; the browser URL never changes, so one
tenant's pages can't be reached from another's host.

## Mocks

`src/mocks/handlers.ts` (MSW) is the mock API for unit tests, `bun run dev:mock` and Playwright/Lighthouse
(`src/mocks/server.ts` serves it on a port). Keep it in step with the API's `openapi.snapshot.json`.
