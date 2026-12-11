# AGENTS.md

Project memory for agents working in this repo.

## What this project is

Log Viewer: a static web tool that turns raw voucher logs into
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
    parse.ts            # parseInput dispatcher + voucher parser (parseLog)
    parseLogDump.ts     # numbered log-dump parser (parseLogDump, isLogDump)
    analyze.ts          # timeline analysis: filters data, grouping, summary, error stats
    types.ts            # shared Voucher type
    parse.test.ts
    parseLogDump.test.ts
    analyze.test.ts
  components/
    Header.tsx          # title, theme toggle, language toggle
    InputPanel.tsx      # textarea, Sample, Sample dump, Clear
    JsonView.tsx        # pretty JSON + copy + wrap toggle
    TimelineView.tsx    # timeline with search/level/thread/logger filters and grouping
    SummaryPanel.tsx    # transaction summary table (request, msisdn, type, price, response, duration)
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

## Two input formats

`parseInput(input)` in `src/lib/parse.ts` dispatches:

1. **Voucher log** (single wrapped JSON): `__CONTENT__: "checkVoucherRs": {...} Hide`.
   Parsed by `parseLog`. Output has `json` and `vouchers`.
2. **Numbered log dump** (`isLogDump` true, two or more entries):
   ```
   <no>
   DD-MM HH:MM:SS.mmm
   __CONTENT__:<line>
   ```
   Parsed by `parseLogDump` (`src/lib/parseLogDump.ts`).

Log-dump rules:

- Each entry becomes a timeline item. Spring Boot lines (`TS LEVEL pid --- [app] [thread] logger : message`)
  become entries with `level`, `thread`, `logger`, `message`.
- Consecutive JSON fragment lines are merged into one block. A preceding Spring line
  ending in `{` (e.g. `SOA-REQ::[msisdn]:{`) contributes the opening brace to the block.
- The timeline is sorted by timestamp (chronological across interleaved threads),
  with original order as tie-breaker.
- `insertVoucherList` objects are collected as vouchers (deduped, `msisdn` falls back to `roMsisdn`).
- Unparsable blocks are kept with an `error` field, never dropped.
- UI shows a `Timeline` tab in addition to `JSON` and `Voucher` for dumps.

## Conventions

- TypeScript strict. No `any` unless unavoidable.
- Tailwind utility classes only; no separate CSS component files.
- Dark mode via the `dark` class on `<html>` (custom variant in `index.css`).
- Strings go through `src/i18n.ts`, both `id` and `en` updated together.
- No code comments unless asked.
- Do not commit unless the user asks.

## Git

- Remote: `https://github.com/mr-awe-dev/Log-Viewer.git`
- Branch `main`, tracks `origin/main`.

## Deploy

- Live at https://log-viewer-eft.pages.dev (Cloudflare Pages project `log-viewer`).
- Deployed by direct upload; account ID `6a6ffc1906dc17b4f7a5e4666ba76f80`:
  ```powershell
  $env:CLOUDFLARE_API_TOKEN = "<token from the user>"
  $env:CLOUDFLARE_ACCOUNT_ID = "6a6ffc1906dc17b4f7a5e4666ba76f80"
  npm run build
  npx wrangler@latest pages deploy dist --project-name log-viewer --branch main
  ```
- The API token comes from the user per deploy; never write it to files.
- `workers.dev` is blocked by the user's ISP; `pages.dev` is reachable.
- Auto-deploy: `.github/workflows/deploy.yml` runs test/lint/build on push to
  `main` and deploys when repo secrets `CLOUDFLARE_API_TOKEN` and
  `CLOUDFLARE_ACCOUNT_ID` are set. (Pages Git integration is not connected.)
- GitHub Actions secrets configured; verifying the first automated deployment.

## Session log

### 2026-12-10 (deploy)

- Pushed the repo to GitHub (`mr-awe-dev/Log-Viewer`, branch `main`).
- Created Cloudflare Pages project `log-viewer` via API and deployed `dist` with
  wrangler direct upload: https://log-viewer-eft.pages.dev (deployment `a2d8f0c6`, success).
- Verified HTTP 200 both direct-to-Cloudflare and through the local ISP DNS.

### 2026-12-11

- Dump entries may have signed numbers (`-21`, `0`, `+1`) and time-only received
  lines (`11:58:11.016`): `NUMBER_RE` and `RECEIVED_RE` relaxed.
- Block prefix now keeps the JSON fragment on the preceding Spring line
  (`{"XBOXResponse": {`), not just a lone `{`.
- 39 tests pass; lint and build clean.

### 2026-12-11 (summary sources)

- Transaction summary is no longer voucher-only: `buildSummary` walks blocks and
  entry payloads with `walkSource`, collecting rows from `insertVoucherList`
  (source `Inject`), `voucherInfo` (`List`), `sellVoucherIrRq` (`IR`), callback
  `param` pairs (`Callback`) and any other object with voucher fields (`JSON`).
- Rows are deduped by `requestId|msisdn|voucherTypeCode`; HTTP envelopes are not
  descended into. Summary table gained a Source column.
- 40 tests pass; lint and build clean.
- Cloudflare Pages project connected to GitHub; verifying auto-deploy on push.
### 2026-12-10

- Brainstormed and approved the design (see `docs/specs/2026-12-10-voucher-log-viewer-design.md`).
- Scaffolded Vite + React + TS, added Tailwind v4 and Vitest.
- Implemented parser, UI components, i18n, theme toggle, sample log.
- 7 parser tests pass; lint and build clean.
- Initial commit on `master`.

### 2026-12-10 (later)

- Added numbered log-dump support: `parseLogDump`, `isLogDump`, `parseInput` dispatcher.
- JSON blocks merged (including opening brace on a preceding Spring line), timeline
  sorted by timestamp, vouchers extracted from `insertVoucherList`, Timeline tab added.
- `SAMPLE_DUMP` added with "Contoh dump" button.
- 14 tests pass (7 voucher + 7 dump); lint and build clean.

### 2026-12-10 (analysis features)

- Timeline now has search + level/thread/logger filters and optional grouping by
  Request ID or MSISDN (`src/lib/analyze.ts`, `groupTimeline`).
- Transaction summary panel (`buildSummary`): request ID, msisdn, voucher type,
  price, response code/status (paired by msisdn, else by time span), duration.
- WARN/ERROR banner with counts and "jump to first error" (`errorStats`).
- Blocks now carry their thread, so thread filtering includes JSON blocks.
- 26 tests pass; lint and build clean.

### 2026-12-10 (troubleshooting aids)

- Stack traces folded into a `trace` timeline item (`foldStackTraces`): consecutive
  `at ...` / `Caused by:` / `Suppressed:` / `... N more` entries attach to the nearest
  preceding ERROR/WARN/exception entry of the same thread. Rendered as a collapsible row.
- "Hanya masalah" toggle (`isProblem`): shows only ERROR/WARN entries, traces and failed blocks.
- Click-to-focus: group headers and summary Request ID/MSISDN cells fill the search box.
- Raw log panel can be hidden/shown from the header; output panel expands to full width.
- 29 tests pass; lint and build clean.

### 2026-12-10 (analysis depth)

- Time deltas between consecutive timeline items (`deltaMap`, amber from 500 ms).
- Entry categories (`categoryOf`): SOA, HTTP, SQL, KPI, Callback, Publish - badge plus
  a Category filter.
- HTTP calls panel (`buildHttpCalls`, `HttpCallsPanel`): endpoint, status, duration,
  error colour from `http-client-log` payloads.
- Error context toggle: around each problem item, 8 preceding items shown dimmed.
- Duplicate JSON blocks marked (`duplicateOf`) and collapsed by default.
- Raw input persisted to `localStorage['lastLog']` (local only, may contain MSISDN).
- 33 tests pass; lint and build clean.

### 2026-12-10 (error navigation)

- Error navigation: prev/next problem buttons in the banner plus `n`/`p` keyboard
  shortcuts (ignored while typing in inputs/selects).
- Slow filter: `≥ 500 ms / 1 s / 5 s`; keeps each slow item and its predecessor
  (`slowItems`). Delta chips use the unfiltered base deltas.
- Error groups panel (`buildErrorGroups`, `ErrorGroupsPanel`): ERROR/WARN messages
  and trace titles grouped with counts, sorted by frequency, click to scroll.
- Logger filter removed from the UI.
- 35 tests pass; lint and build clean.

### 2026-12-10 (entries without number line)

- Bug: a dump entry shaped `DD-MM HH:MM:SS.mmm` + `__CONTENT__:...` (no leading
  number line) fell through to the voucher parser and showed "Gagal membaca log".
- `splitEntries` now accepts the received-time-only header (number auto-assigned),
  `isLogDump` accepts one or more entries, and `collectVouchers` also reads
  `voucherInfo` so voucher logs with a timestamp line still fill the Voucher tab.
- 38 tests pass; lint and build clean.

## Dev server gotcha

On this machine, the Vite dev server's in-memory transform cache has gone stale
more than once: the browser keeps rendering old components even though files on
disk changed and HMR logged updates. Restarting the dev server (kill the vite
process, `npm run dev` again) fixes it. Do that before debugging "my change is
not showing" as an app bug.
