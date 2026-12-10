# Voucher Log Viewer

Web tool to turn raw voucher logs into readable JSON and a voucher table.

Paste a log like:

```
__CONTENT__:   "checkVoucherRs": {"voucherInfo":[{...}]}Hide
```

and get pretty-printed JSON plus a table of `msisdn`, type, price, effective,
expiration and balance. Fully client-side, no backend.

## Stack

Vite + React + TypeScript + Tailwind CSS v4, tested with Vitest.

## Development

```sh
npm install
npm run dev
```

## Checks

```sh
npm test
npm run lint
npm run build
```

## Deploy to Cloudflare Pages

Git integration:

1. Push this repo to GitHub.
2. In Cloudflare Pages choose **Connect to Git** and select the repo.
3. Framework preset: **Vite**.
4. Build command: `npm run build`.
5. Build output directory: `dist`.

Every push to the production branch deploys; other branches get preview URLs.

Manual deploy alternative:

```sh
npm run build
npx wrangler pages deploy dist --project-name=<project-name>
```

## Design

See `docs/specs/2026-12-10-voucher-log-viewer-design.md`.
