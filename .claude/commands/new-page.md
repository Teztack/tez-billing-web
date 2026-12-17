---
description: Add a page the way this repo does it
argument-hint: <path> <what it shows>
---

Add the page: $ARGUMENTS

1. Route file only in `src/app/…/page.tsx`: read params, load data (server: `{ baseUrl: serverEnv().API_URL }`), export
   metadata with `pageMetadata()`, render a feature.
2. Screen in `src/features/<area>/<Name>.tsx` built from `src/components/ui` and `@/assets/icons`, following
   `docs/DESIGN.md` (PageHeader, one primary action, designed loading/empty/error states).
3. API call in `src/api/<zone>/<name>.api.ts`; client-side data through a hook in `src/hooks/use-<name>.ts`.
4. Mock it in `src/mocks/handlers.ts` (unit tests and `bun run dev:mock` use it).
5. Tests: component test next to the feature; e2e journey in `e2e/` if users depend on it; add the path to the
   a11y list and, if public, to `tez.config.ts → lighthouse.paths`.
6. `tez check --full` (bundle budget, a11y and Lighthouse included).
