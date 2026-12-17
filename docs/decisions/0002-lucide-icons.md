# ADR-0002: Lucide icons (lucide-react)

- Status: accepted (needs a `lucide-react` entry in tez-forge `stack.json`)
- Date: 2026-12-17

## Context

The store wants a modern billing UI: an icon sidebar, inputs with leading icons, icon buttons (print, hold, delete).
The tez stack has no icon library. The web app uses the shadcn template, whose standard icon set is Lucide.

## Decision

Add `lucide-react` (ISC licence). Screens import icons only through `src/components/ui/icons.ts`, which re-exports the
icons we use under our own names, so the set can be swapped in one file and only used icons are bundled.
Decorative icons are `aria-hidden`; icon-only buttons always have an accessible label.

## Consequences

- One small dependency to keep updated (`bun run test:security` audits it).
- Consistent line icons that match shadcn components; tree-shaken, so the bundle grows only by the icons used.

## Alternatives considered

- react-icons — very large catalogue of mixed styles; the store chose Lucide for a consistent look.
- Hand-drawn SVGs — no dependency, but slow to grow and inconsistent.
