# Voucher Log Viewer - Design Spec

Date: 2026-12-10
Status: Approved (implemented)
Location: `C:\Users\Asani\Downloads\LG Sinarmas\tools`

## Purpose

A static web page that turns a raw voucher log line into readable output:

- Pretty-printed JSON (indent 2) with a copy button.
- A voucher table: `msisdn | voucherTypeCode | voucherPrice | effectiveDate | expirationDate | voucherBalance`.

## Scope

In scope:

- Single log input at a time.
- Tabs `JSON` and `Voucher`.
- UI in Indonesian and English (toggle).
- Light theme by default, with a dark mode toggle.
- msisdn shown as-is (no redaction).

Out of scope (for now):

- Batch input, history, CSV export, validation highlighting, filtering, totals.

## Example input shape

```
__CONTENT__:   "checkVoucherRs": {"voucherInfo":[{...}]}Hide
```

The payload is not always a complete JSON document: it may be a bare key/value
pair wrapped by `__CONTENT__:` and a trailing `Hide`/`Show`, and quotes may be
escaped.

## Parser (`src/lib/parse.ts`)

`parseLog(input): { json, vouchers, error }`

1. Trim input. Blank input returns `{ json: null, vouchers: [], error: null }`.
2. Strip the `__CONTENT__:` prefix (case-insensitive, tolerant of `CONTENT:`).
3. Strip a trailing `Hide` or `Show`.
4. If the payload does not start with `{`, wrap it as `{ <payload> }`.
5. Try `JSON.parse`; on failure, unescape `\"` and `\\` and retry.
6. Find `voucherInfo` array: first at `checkVoucherRs.voucherInfo`, otherwise
   recursively by key name.
7. Return parsed JSON and vouchers. On total failure return the last JSON error.

## Architecture

- Vite + React + TypeScript + Tailwind CSS v4 (`@tailwindcss/vite`).
- No routing, no backend, no Pages Functions. Fully client-side.
- State lives in `App.tsx`: raw input, active tab, language, theme.
- Input is debounced 300 ms before parsing.
- Theme persisted to `localStorage`, defaults to system preference.
- Pure parser module, unit tested with Vitest.

## Components

| File | Responsibility |
| --- | --- |
| `src/App.tsx` | Layout (two panels), state, tab logic, theme/lang effects |
| `src/components/Header.tsx` | Title, theme toggle, language toggle |
| `src/components/InputPanel.tsx` | Textarea, Sample, Clear |
| `src/components/JsonView.tsx` | Pretty JSON, copy button |
| `src/components/VoucherTable.tsx` | Voucher table |
| `src/components/States.tsx` | Empty and error states |
| `src/i18n.ts` | ID/EN string dictionary |
| `src/sample.ts` | Sample log |

## Layout

Two panels on desktop (input left, output right), stacked on mobile.
Header spans the top with theme and language toggles.

## Error Handling & States

- No input: empty state with hint and Sample hint.
- Parse failure: error state with the JSON error message; textarea keeps the text.
- Valid JSON without vouchers: JSON tab works; Voucher tab shows "no voucher data".
- Missing voucher fields render as `-`.

## Visual Direction

Light default: warm white background, bordered cards, single indigo accent,
Inter for UI and JetBrains Mono for JSON. Dark mode: zinc-based dark surfaces
with AA contrast. No gradients, no emoji.

## Testing

Vitest unit tests for `parseLog`:

- Sample log parses to 8 vouchers, with spot checks on type code and balance.
- Blank input.
- Plain JSON object without prefix.
- Escaped quotes.
- Nested `voucherInfo`.
- Valid JSON without voucherInfo.
- Broken payload reports an error.

Manual checks: theme toggle, language toggle, copy, responsive layout.

## Deployment

Cloudflare Pages through Git integration:

1. Push to GitHub.
2. Cloudflare Pages → Connect to Git → select repo.
3. Framework preset: Vite.
4. Build command: `npm run build`.
5. Output directory: `dist`.

Every push to the production branch deploys; other branches produce preview URLs.

## Implementation Order

1. Scaffold Vite + React + TS + Tailwind.
2. `parse.ts` + tests green.
3. UI components, i18n, theme.
4. Build and manual check.
5. Push to GitHub and connect Cloudflare Pages.
