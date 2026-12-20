# omensa_invoice

The Omensa Limited invoicing dashboard: make invoices and pro formas, print them on the Omensa
letterhead, and find any document again. It is the web front end of
`INVOICES_BACKEND/omensa_invoice` and replaces the single-file `Omensa-Invoice.html`, whose
printed layout it keeps exactly.

React 19 · TypeScript · Vite · Tailwind CSS v4 · Radix primitives · TanStack Query · React Router.

## Run it

The dashboard needs the backend. In `INVOICES_BACKEND/omensa_invoice` (see its README for the
database and first admin):

```bash
npm run start:dev          # API on http://localhost:3000
```

Then here:

```bash
npm install
npm run dev                # http://localhost:5173
```

The dev server sends `/api` to `http://localhost:3000`. To use another server, set
`OMENSA_API_PROXY_TARGET` in `.env.local`; for a production build served apart from the API, set
`VITE_API_URL` (see `.env.example`).

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Type-check, then build to `dist/` |
| `npm run typecheck` | Type-check only |
| `npm run lint` | oxlint |
| `npm run preview` | Serve the built `dist/` |

## What's in it

- **Sign in** with a staff account. Tokens are kept in this browser; an expired one is refreshed
  without interrupting work, and every tab stays signed in.
- **Dashboard**: invoiced this month, outstanding, collected and open pro formas; invoiced per
  month over six months; invoices awaiting payment; recent documents; and the product range,
  each opening the documents that sold it.
- **New invoice / New pro forma**: the editor with a live A4 preview. Numbers come from the one
  shared series (or are typed to match a paper book), customers and products are suggested as
  you type, and a product fills in the last price it was sold at. Save, or save and print.
  Unsaved changes are never lost to a stray click.
- **Register** (`/invoices`): search by number, customer, phone or item; filter by type, status
  and period; totals for whatever is shown; CSV export.
- **A document**: print or save as PDF, mark paid or unpaid, convert a pro forma to an invoice,
  duplicate, void (admins), and its history of who did what.

## Conventions

- Money is GHS in **pesewas** (integers), as the API keeps it: GH₵ 1,990.00 is `199000`. Fields
  show cedis; `src/lib/money.ts` converts and computes totals by the server's own rule.
- Dates are calendar days, `"2026-10-20"`.
- Layered data flow, as in the AdBox dashboard: axios client (`src/api`) → feature `api.ts`
  (responses checked with zod) → TanStack Query hooks (`hooks.ts`) → pages and components.
- Feature folders under `src/features/` (`auth`, `dashboard`, `invoices`, `catalogue`,
  `settings`), each exporting its public pieces from `index.ts`. Shared UI is in
  `src/components/ui`, the shell in `src/components/layout` and `src/layouts`.
- The printed document is `src/features/invoices/document/`. Its stylesheet is the one from
  `Omensa-Invoice.html`, scoped to `.omx-doc`; items flow over as many A4 sheets as they need,
  and printing shows only the document.
- Brand: Omensa red `#C10B0B` and ink `#1A1A18` on warm neutrals, Montserrat, light and dark
  themes (`src/styles/index.css`). The logo is vector (`src/components/brand/OmensaLogo.tsx`);
  product photos come from the Omensa diary (`src/assets/products/`).
