# InvoiceFlow Web

A React client for [InvoiceFlow](https://github.com/ulohprecious475-salem/invoiceflow), an invoicing and payments API (NestJS, Prisma, PostgreSQL).

**Live demo:** https://invoiceflow-web-j4qb.onrender.com
**API docs:** https://invoiceflow-2-bocs.onrender.com/docs

Both run on Render's free tier. The first request after a quiet period can take up to a minute while the API wakes up.

## What you can do

- Browse invoices, with paging and status badges
- Create an invoice with several line items and a live VAT estimate
- Open an invoice to see line items, payments and its status history
- Pay an invoice from a payer wallet to a recipient wallet
- Simulate the payment provider confirming or failing a payment
- Create businesses and wallets, and fund wallets

## Try it

1. Open **New invoice**, enter a new invoice number, a due date and a line item, then create it.
2. On the invoice page, click **Pay invoice**. The payment stays `PROCESSING`.
3. Click **Simulate confirmation**. The invoice becomes `PAID`.
4. Create another invoice and click **Simulate failure** on its payment. The payer's funds are reversed and the invoice stays `ISSUED`.

## Notes

- **All money is simulated.** No real payments are made.
- **There is no login.** The API is open, so anyone can use the demo.
- **Demo mode is on.** The simulate buttons call demo-only endpoints (`/demo/payments/:id/settle` and `/fail`). These sign a provider event on the server and send it through the real webhook pipeline, so signature checks, event storage and idempotency still run. They exist only when the API has `DEMO_MODE=true`. A browser can't hold the real webhook secret.
- **Amounts are in kobo** in the API and shown in naira here.
- **Idempotency keys** are generated per form with `crypto.randomUUID()` and reused on retries, so a double click can't create two payments.

## Run locally

Requires Node 20 or later and the API running (see the API repo).

```bash
npm install
cp .env.example .env
npm run dev
```

`.env.example` sets `VITE_API_URL=http://localhost:3000`. The value is read at build time, so restart the dev server after changing it.

## Stack

React, TypeScript, Vite, Tailwind CSS, React Router. Deployed as a static site on Render.