# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

StringBox is a racquet restringing booking site (Next.js 14, Pages Router, JavaScript, Tailwind). Customers book by post or drop-off, pay by card (Stripe) or bank transfer, and follow their order on a private tracking page. The owner runs everything from a password-protected order board at `/admin`. Currency is GBP and dates are UK time.

## Commands

```bash
npm install
cp .env.example .env.local   # then fill in; .env.example documents every variable
npm run dev                  # http://localhost:3000
npm run build
npm run lint
npm run test:orders          # end-to-end order loop against a RUNNING site (start npm run dev first)
```

`scripts/order-loop.mjs` is the only test suite. Jest is installed but there are no Jest tests. The script drives a whole order through the HTTP API (book, pay, advance through every status, drop-off, reschedule, cancel, track-my-order) and prints PASS, FAIL or SKIP per step. Options:
- `--base <url>` tests another site.
- `--email <addr>` sends the test orders to that address.
- `--keep` leaves the test orders in the database.
- `--env .env.production.local` points the test at the hosted database.

It reads its settings from `.env.local`. **If `RESEND_API_KEY` is set there, the run sends real emails**, including to `OWNER_EMAIL`.

## Architecture

All business logic is in `src/lib/`. Pages and API routes under `src/pages/` are thin wrappers around it. `src/app/` holds only `globals.css` and assets; routing uses the Pages Router.

- **Database (`db.js`)**: libSQL client. With no `DATABASE_URL` it uses a local file `.data/stringbox.db` (`STRINGBOX_DB` overrides the path). With `DATABASE_URL` and `DATABASE_AUTH_TOKEN` it uses a hosted Turso database. Tables are created on first use. Schema changes are made by adding a column to `SCHEMA` **and** to `LATER_COLUMNS`; there is no migration tool. `getDb().prepare(sql).all/get/run` imitates the better-sqlite3 API, but every call is async. The client is cached on `globalThis`.
- **Tables**: `orders` (one row per booking), `events` (status history; this drives the customer's timeline) and `outbox` (every email ever produced).
- **Order lifecycle (`orders.js`)**: status goes `booked → received → strung → returned`, or `cancelled`. Payment is tracked separately in `paid_at` and `paid_via`, because the money and the racquet can arrive in either order. `PAYMENT_TIMING` sets where payment blocks progress. With `upfront`, an order must be paid before it can be marked `strung`. With `when-ready`, it must be paid before it can be marked `returned`. `markPaid` updates the row only `WHERE paid_at IS NULL`, so a Stripe webhook and the customer's return to the site can arrive together safely.
- **Prices (`pricing.js`)**: prices are always calculated on the server with `quote()`; amounts from the browser are never trusted. Discounts are applied in this order: multi-racquet discount (`NEXT_PUBLIC_MULTI_RACQUET_DISCOUNT`), then a promo code (`promos.js`, from `PROMO_CODES`). Both apply to the string price only, never to return postage. The prices in `pricing.js` are still placeholders that the owner has not confirmed.
- **Scheduling (`schedule.js`)**: daily capacity is counted in racquets (`DAILY_CAPACITY` on each of the `WORK_DAYS`). Drop-off customers book a specific day. A posted racquet is given the first day with room when it is marked `received`. The owner can reschedule an order to any day, even a full one. Dates are `YYYY-MM-DD` strings in Europe/London time.
- **Emails (`email.js`)**: `sendStatusEmails(order, base, kind)` writes the plain-text emails for each status change to `outbox`. It also sends them through Resend, but only when `RESEND_API_KEY` is set. New bookings also email the owner. `/dev/outbox` shows the outbox; in production only a signed-in admin can open it.
- **Stripe (`stripe.js`, `api/orders/[ref]/checkout.js`, `api/stripe/webhook.js`)**: card payment turns on only when `STRIPE_SECRET_KEY` is set. Without it the site offers bank transfer only. Payment goes through Stripe's hosted Checkout, using the amount stored on the order. Both the webhook (which reads the raw body, `bodyParser: false`) and the customer's return page mark the order paid, after `sessionPaysOrder` confirms the ref, the currency and the exact amount.
- **Customer access**: each order has a random `token`, and the tracking page is `/order/<ref>?t=<token>`. `/track` finds an order from its reference plus the customer's email.
- **Admin (`adminAuth.js`)**: there is a single `ADMIN_PASSWORD`. The login cookie is an HMAC of that password, so changing the password signs everyone out. Admin actions all go through `POST /api/admin/orders/[ref]` with an `action`: `paid`, `cancel`, `reschedule`, or none, which advances the status. With `CALENDAR_KEY` set, `/api/calendar.ics` serves a private, read-only calendar feed.
- **Business details (`business.js`)**: the trader name, postal address, drop-off info and emails all come from environment variables and never from the repository. Bank transfer is offered only when all three `BANK_*` variables are set; otherwise customers pay by card (Stripe), or in cash at drop-off. Copy about how to pay goes through `payWords(card, bank)`.
- **Consent at booking**: `createOrder` refuses a booking unless `agree` is true. The tick box records agreement to the terms and the customer's request for work to start within the 14-day cancellation period (UK Consumer Contracts Regulations).
- **Abuse protection (`rateLimit.js`)**: a rate limiter kept in memory, so it is per server instance and turned off in development. Forms also have a hidden `website` field that only bots fill in.
- **Build-time values**: `src/pages/index.js` uses `getStaticProps`, so `PAYMENT_TIMING` and whether card payment is on are fixed into the home page at build time. Changing either needs a rebuild.
- **Preview mode**: `NEXT_PUBLIC_DEMO=1` shows a preview banner, keeps the draft note on `/terms` and `/privacy`, and sends `noindex` headers (`next.config.mjs`).

## Deployment

The site is currently deployed to Vercel as the `stringbox-demo` project, a preview only. The Vercel project stores no environment variables. Its settings live in the gitignored `.env.preview.local`, and each deploy passes every one of them as `vercel deploy --prod --yes -e KEY=VALUE -b KEY=VALUE ...`. Any Next.js host that runs server routes will work, together with a hosted libSQL (Turso) database. Vercel's Hobby plan is for non-commercial use only. Before launch, these need setting: a strong `ADMIN_PASSWORD`, the real business details, `SITE_URL` (used in email links), `RESEND_API_KEY` with a verified sending domain, live Stripe keys and webhook secret, and `CALENDAR_KEY`. The owner must also approve `/terms` and `/privacy`.
