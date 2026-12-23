# ADR-0004: Forms in dialogs, animated with Motion

- Status: accepted (needs a `motion` entry in tez-forge `stack.json`)
- Date: 2026-12-23

## Context

The back office grew one card per form, stacked down each page: a customer page held the ledger, the payment form
and the credit settings one below the other, and most lists showed only their first page. Staff scrolled to find the
form they needed and lost the list while filling it in. The owner asked for forms in modals, tabs for the parts of a
page, real tables with paging, a grouped sidebar, and interactive animation.

## Decision

- **Every create and edit form opens in a dialog** (`Modal`), centred for short forms and as a side sheet
  (`side="right"`) for long ones (a purchase, a new style). Lists and detail pages stay in view behind it. The old
  `/…/new` URLs still work: they open the list with its dialog open (`?new=1`), so links and bookmarks keep working.
- **Destructive actions confirm in a dialog** (`ConfirmDialog`), with the reason field inside when one is needed.
- **Detail pages use tabs** (`Tabs`, still URL-driven: `?tab=…`) instead of one long column of cards.
- **Lists are tables with paging** (`Pagination` under every paged `Table`), and row actions go in a `Menu`.
- **Results are announced with toasts** (`useToast`, `role="status"`) when a dialog closes on success.
- **Animation uses `motion@14.14.0`** (MIT, the framer-motion package), pinned. Dialogs, sheets, menus, toasts, the
  tab indicator and page entrances animate `opacity` and `transform` only, under 200 ms, ease-out. `MotionConfig
  reducedMotion="user"` turns movement off for people who ask their system for less motion.
- **The sidebar is grouped** (Sell, Customers, Stock, Money) with Help, Settings and the signed-in person at its foot
  and "Powered by Teztack" at the very bottom. On phones it becomes a top bar with a menu button that opens it as a
  sheet.

## Consequences

- About 35 KB more JavaScript (gzipped) on staff pages; the public store site does not load it.
- Dialogs are native `<dialog>` elements opened with `showModal()`, so focus stays inside, Escape closes and the page
  behind is inert without extra code; Motion only animates them in and out.
- e2e journeys open dialogs before filling forms; the `a11y` suite checks pages with a dialog open too.
