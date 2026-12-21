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

Local and live are kept apart by Vite's modes:

| | Env file | API | Database |
| --- | --- | --- | --- |
| `npm run dev` | `.env.development` (`VITE_APP_ENV=local`) | `/api/v1`, passed to `http://localhost:3000` | your local one |
| `npm run build`, Vercel | `.env.production` (`VITE_APP_ENV=production`) | `https://api.omensalimited.com/api/v1` | the live one |

Both files are committed (nothing in them is secret). Anywhere but the live site, a **LOCAL** badge
shows in the corner. To point the dev server at another backend, set `OMENSA_API_PROXY_TARGET` in
`.env.development.local` (git-ignored).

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
  shared series (or are typed to match a paper book), customers are suggested as you type, and
  each item's description suggests from the catalogue (the diary's range, Omensa's supplier items
  and every description invoiced): words in any order, "160 flange" or "2 1/2 gi", best matches
  first, by keyboard or touch. A product fills in the last price it was sold at. Long
  descriptions wrap so they can be read in full. Save, or save and print.
  Unsaved changes are never lost to a stray click.
- **Register** (`/invoices`): search by number, customer, phone or item; filter by type, status
  and period; totals for whatever is shown; CSV export.
- **A document**: print or save as PDF, record a payment, convert a pro forma to an invoice,
  duplicate, void (admins), its payments, and its history of who did what.
- **Official receipts** (`/receipts`): "Record payment" on an invoice takes all of its balance or
  part, by cash, Mobile Money, bank transfer or cheque, and issues a numbered receipt that prints
  on A5 (half an A4 sheet) in the invoice's letterhead. The invoice is marked paid once its
  receipts cover it. The register searches receipt and invoice numbers, customers and references,
  with the total received; admins can void a receipt.
- **VAT**: a "Charge VAT" switch on each invoice (off unless the company default says otherwise)
  adds GETFund 2.5%, NHIL 2.5% and VAT 15%, each on the value before tax, and the document
  prints them line by line after "Total excluding tax". **VAT returns** (`/vat`) adds up each
  month by the date invoices carry, with what's due to GRA and by when (the last working day of
  the next month), the invoices behind each month, and a CSV for the accountant. Pro formas and
  void invoices don't count.
- **Staff & signatures** (`/staff`, admins): add staff, correct their details, upload or replace
  each person's signature (a photo or scan is cropped, cleaned to a transparent background and
  sized for the backend), and choose who authorises new invoices. Someone who only signs can be
  kept as a "signatory only" who can't sign in. Signatures live with each account in the
  database, so they print on invoices and receipts wherever the app is opened. Staff manage
  their own signature from the menu.

## Conventions

- Money is GHS in **pesewas** (integers), as the API keeps it: GH₵ 1,990.00 is `199000`. Fields
  show cedis; `src/lib/money.ts` converts and computes totals by the server's own rule.
- Dates are calendar days, `"2026-10-20"`.
- Layered data flow, as in the AdBox dashboard: axios client (`src/api`) → feature `api.ts`
  (responses checked with zod) → TanStack Query hooks (`hooks.ts`) → pages and components.
- Feature folders under `src/features/` (`auth`, `dashboard`, `invoices`, `receipts`,
  `vat`, `catalogue`, `settings`), each exporting its public pieces from `index.ts`. Shared UI is in
  `src/components/ui`, the shell in `src/components/layout` and `src/layouts`.
- The printed documents are `src/features/invoices/document/` (A4) and
  `src/features/receipts/document/` (A5 landscape); `src/components/print/` scales their preview
  and renders the copy a print shows, with its page size.
- The invoice's stylesheet is the one from `Omensa-Invoice.html`, scoped to `.omx-doc`; items
  flow over as many A4 sheets as they need, and printing shows only the document.
- Works on phones: every screen fits a 360 px screen without sideways scrolling, touch targets
  are at least 40 px, fields use 16 px text (so iOS doesn't zoom in), and the editor switches
  between form and preview.
- Brand: Omensa red `#C10B0B` and ink `#1A1A18` on warm neutrals, Montserrat, light and dark
  themes (`src/styles/index.css`). The logo is vector (`src/components/brand/OmensaLogo.tsx`);
  product photos come from the Omensa diary (`src/assets/products/`).
