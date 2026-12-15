# Kitebeam Partners

A partner and affiliate portal for a SaaS that sells through agencies. Agencies get referral links, see their funnel and commission, move up tiers, send white-label reports to their clients and get paid every month. The partner manager approves new agencies, sets commission tiers and sees how much revenue partners bring in.

**Live demo:** https://vaibhav-kumar-dev.github.io/kitebeam-partner-portal/

> Demo with made-up data. Kitebeam, every agency, client and person here is invented. Domains use the reserved `.example` ending.

![Agency partner view](screenshots/partner.png)

## What it does

**For agency partners**
- Commission this month, next payout date and lifetime earnings
- Tier progress (Silver 20%, Gold 25%, Platinum 30%) and how many more paying clients the next tier needs
- Referral funnel from link clicks to free trials to paid clients
- Referral links per campaign, with click counts and a one-click copy
- Every referred client with plan, status and the partner's monthly share
- White-label audit report in the agency's own name and colour, ready to print or save as PDF
- Payout history, including payouts under $50 that roll over to the next month

**For the partner manager**
- Partner-sourced revenue and its share of new monthly revenue
- Leaderboard of agencies by tier, paying clients and monthly revenue
- Application queue with a fit score, approve or decline
- Commission tier editor with checks on the rates

![White-label report](screenshots/white-label-report.png)

## How commission works

| Rule | Where |
| --- | --- |
| Tier comes from the number of active paying clients | `shared/commission.ts` `tierFor` |
| Commission is a share of each paid invoice for the first 24 months | `commissionForInvoice` |
| Refunds come in as negative invoices and claw back commission | `commissionForInvoice` |
| Payouts under $50 roll over to the next month | `payoutFor` |
| Stripe webhooks are checked with the signing secret and stored once, so a repeated webhook never pays twice | `verifySignature`, `server/db.ts` `recordInvoice` |

## Stack

- **Frontend:** React 19, TypeScript, Vite. No UI library.
- **Backend:** Node 22 with `node:http` and the built-in `node:sqlite`, so the API has no npm dependencies. Node runs the TypeScript files directly.
- **Tests:** `node:test` for tiers, the 24-month limit, refunds, payout roll-over, webhook signatures and link building.
- **Shared code:** the API and the in-browser demo use the same files in `shared/`.

![Partner manager view](screenshots/manager.png)

## Run it

```bash
npm install
npm test                 # 7 commission and webhook tests
npm run server           # API on http://localhost:8787
VITE_API_URL=http://localhost:8787 npm run dev
```

Without `VITE_API_URL` the app runs on made-up data in the browser. That is what the GitHub Pages demo does. `npm run build` writes the Pages build to `docs/`.

## API

| Method | Path | Use |
| --- | --- | --- |
| GET | `/api/partners/:id/dashboard` | Everything on the partner screen |
| POST | `/api/partners/:id/links` | Create a campaign link |
| GET | `/r/:code` | Referral redirect: counts the click and sets a 90-day cookie |
| POST | `/api/stripe/webhook` | `invoice.paid` adds commission, `charge.refunded` claws it back |
| GET | `/api/admin/overview` | Program numbers, leaderboard, applications with fit score |
| POST | `/api/admin/applications/:id/decision` | Approve or decline an agency |
| PUT | `/api/admin/tiers` | Save commission tiers |

![Applications](screenshots/applications.png)

Built by Vaibhav Kumar.
