# AGENTS.md

Project memory for agents working in this repo.

## What this project is

Voucher Log Viewer: a static web tool that turns raw voucher logs into
readable, pretty-printed JSON and a voucher table.

- Location: `C:\Users\Asani\Downloads\LG Sinarmas\tools`
- Fully client-side. No backend, no routing, no Cloudflare Pages Functions.
- Deployed as static assets to Cloudflare Pages (Git integration).

## Stack

- Vite 8 + React 19 + TypeScript 7
- Tailwind CSS v4 via `@tailwindcss/vite` (config lives in `src/index.css` with `@theme`)
- Vitest 5 for unit tests
- oxlint for linting

## Commands

```sh
npm install      # install deps
npm run dev      # local dev server
npm test         # vitest run
npm run lint     # oxlint
npm run build    # tsc -b && vite build  -> dist/
```

Always run `npm test`, `npm run lint` and `npm run build` before claiming work is done.

## Layout

```
index.html
vite.config.ts          # react + tailwind plugins
vitest.config.ts
src/
  main.tsx
  App.tsx               # layout, state (raw, tab, lang, theme), debounce
  i18n.ts               # ID/EN string dictionary (no i18n library)
  sample.ts             # sample raw log
  index.css             # Tailwind import, @theme fonts, dark variant
  lib/
    parse.ts            # pure parser: parseLog(input) -> { json, vouchers, error }
    parse.test.ts       # unit tests for the parser
  components/
    Header.tsx          # title, theme toggle, language toggle
    InputPanel.tsx      # textarea, Sample, Clear
    JsonView.tsx        # pretty JSON + copy
    VoucherTable.tsx    # voucher table
    States.tsx          # EmptyState, ErrorState
docs/specs/
  2026-12-10-voucher-log-viewer-design.md
```

## Product decisions (locked)

- Single log input at a time (no batch).
- Output tabs: `JSON` and `Voucher`.
- UI language: Indonesian and English, toggle. Default `id`.
- Theme: light by default, dark mode toggle, persisted in `localStorage`,
  initial value from system preference.
- msisdn / subscriberNo shown as-is. No redaction.
- Out of scope for now: batch, history, CSV export, validation highlighting,
  filtering, totals.

## Parser behavior (`src/lib/parse.ts`)

Input looks like:

```
__CONTENT__:   "checkVoucherRs": {"voucherInfo":[{...}]}Hide
```

Steps: trim -> strip `__CONTENT__:` prefix -> strip trailing `Hide`/`Show` ->
wrap `{ ... }` if not starting with `{` -> `JSON.parse` -> on failure unescape
`\"`/`\\` and retry -> find `voucherInfo` (recursive by key). Return
`{ json, vouchers, error }`. Blank input returns all-null/empty with no error.

Keep the parser pure and unit-tested. Add a test for every behavior change.

## Conventions

- TypeScript strict. No `any` unless unavoidable.
- Tailwind utility classes only; no separate CSS component files.
- Dark mode via the `dark` class on `<html>` (custom variant in `index.css`).
- Strings go through `src/i18n.ts`, both `id` and `en` updated together.
- No code comments unless asked.
- Do not commit unless the user asks.

## Git

- Local repo initialized, default branch `master`.
- No remote configured yet. Deploy target is Cloudflare Pages via Git.

## Deploy

1. Push to GitHub.
2. Cloudflare Pages -> Connect to Git -> select repo.
3. Framework preset Vite, build `npm run build`, output `dist`.

## Session log

### 2026-12-10

- Brainstormed and approved the design (see `docs/specs/2026-12-10-voucher-log-viewer-design.md`).
- Scaffolded Vite + React + TS, added Tailwind v4 and Vitest.
- Implemented parser, UI components, i18n, theme toggle, sample log.
- 7 parser tests pass; lint and build clean.
- Initial commit on `master`.
