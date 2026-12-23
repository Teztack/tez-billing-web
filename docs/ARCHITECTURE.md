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

## Screens: dialogs, tables, tabs (ADR-0004)

- Create and edit forms open in `Modal` (centred, or `side="right"` as a sheet for long forms), never stacked on
  the page. A dialog's submit button sits in its `footer` with `form={formId}`; on success the dialog closes and
  `useToast()` says what happened. Destructive actions confirm in `ConfirmDialog`.
- A dialog a link can open uses the URL (`useUrlDialog("new")`, or a key in `useUrlState`): the old `/…/new`
  routes redirect to `?new=1` on their list.
- Lists are `Table`s with `TableLink` on the row's main cell (the whole row opens it), `Pagination` in the
  table's `footer` (page in the URL), `TableSkeleton` while loading, and row actions in a `Menu`. Lists the API
  sends whole are paged with `pageOfRows` (`lib/paging.ts`).
- The parts of a page are `Tabs` (`?tab=`). Long forms inside a sheet use `FormSection`; a `Card` inside a dialog
  drops its frame by itself.
- Motion animates opacity and transform only (under 200 ms) and respects reduced motion (`StaffProviders`). Unit
  tests skip animations and stand in for Next's router (`src/tests/setup.ts`).
- The frame is a slim icon rail (opens on hover or focus) and a top bar with search anything (`CommandPalette`,
  Ctrl+K), the main action and the account menu. Home (`/dashboard`) is the start screen after sign-in.
- Every search box suggests records while typing (`SuggestSearch` with a source from
  `features/shared/search-sources.ts`); the scan box suggests items and can use the camera (`CameraScan`).
- Forms start from the last values used on this computer (`useRemembered`, `lastUsed`); dropdowns with many
  choices are `Combobox` (searchable, with "Add …" where a new one can be made on the spot).
