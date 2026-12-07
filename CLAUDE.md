# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

StringBox is a racquet restringing booking site (Next.js 15, Pages Router, JavaScript, Tailwind). Customers book by post or drop-off, pay by card (Stripe) or bank transfer, and follow their order on a private tracking page. The owner runs everything from a password-protected order board at `/admin`. Currency is GBP and dates are UK time.

## Commands

```bash
npm install
cp .env.example .env.local   # then fill in; .env.example documents every variable
npm run dev                  # http://localhost:3000
npm run build
npm run lint
npm run test:orders          # end-to-end order loop against a RUNNING site (start npm run dev first)
# Safe local test run (no real emails, throwaway DB): start the dev server and the test, both with
#   RESEND_API_KEY= STRINGBOX_DB=/tmp/some-test.db
```

`scripts/order-loop.mjs` is the only test suite. Jest is installed but there are no Jest tests. The script drives a whole order through the HTTP API (book, pay, advance through every status, drop-off, reschedule, cancel, track-my-order) and prints PASS, FAIL or SKIP per step. Options:
- `--base <url>` tests another site.
- `--email <addr>` sends the test orders to that address.
- `--keep` leaves the test orders in the database.
- `--env .env.production.local` points the test at the hosted database.

It reads its settings from `.env.local`. **If `RESEND_API_KEY` is set there, the run sends real emails**, including to `OWNER_EMAIL`.

## Architecture

All business logic is in `src/lib/`. Pages and API routes under `src/pages/` are thin wrappers around it. `src/app/` holds only `globals.css` and assets; routing uses the Pages Router.

- **Database (`db.js`)**: libSQL client. With no `DATABASE_URL` it uses a local file `.data/stringbox.db` (`STRINGBOX_DB` overrides the path). With `DATABASE_URL` and `DATABASE_AUTH_TOKEN` it uses a hosted Turso database. Tables are created on first use. Schema changes are made by adding a column to `SCHEMA` **and** to `LATER_COLUMNS` (entries are `'table column definition'`); there is no migration tool. `getDb().prepare(sql).all/get/run` imitates the better-sqlite3 API, but every call is async. The client is cached on `globalThis`.
- **Tables**: `orders` (one row per booking), `events` (status history; this drives the customer's timeline) and `outbox` (every email ever produced).
- **Order lifecycle (`orders.js`)**: status goes `booked → received → strung → returned`, or `cancelled`. Payment is tracked separately in `paid_at` and `paid_via`, because the money and the racquet can arrive in either order. `PAYMENT_TIMING` sets where payment blocks progress. With `upfront`, an order must be paid before it can be marked `strung`. With `when-ready`, it must be paid before it can be marked `returned`. `markPaid` updates the row only `WHERE paid_at IS NULL`, so a Stripe webhook and the customer's return to the site can arrive together safely.
- **Prices (`pricing.js`)**: prices are always calculated on the server with `quote()`; amounts from the browser are never trusted. Discounts are applied in this order: multi-racquet discount (`NEXT_PUBLIC_MULTI_RACQUET_DISCOUNT`), then a promo code (`promos.js`, from `PROMO_CODES`). Both apply to the string price only, never to return postage. The prices in `pricing.js` are still placeholders that the owner has not confirmed.
- **Scheduling (`schedule.js`)**: daily capacity is counted in racquets (`DAILY_CAPACITY` on each of the `WORK_DAYS`). Drop-off customers book a specific day. A posted racquet is given the first day with room when it is marked `received`. The owner can reschedule an order to any day, even a full one. Dates are `YYYY-MM-DD` strings in Europe/London time.
- **Emails (`email.js`)**: `sendStatusEmails(order, base, kind)` writes the emails for each status change to `outbox`. Each email is a list of blocks (paragraphs, detail tables, buttons) that `render()` turns into styled HTML (inline styles, buttons for links) plus a plain-text copy. Customer emails set reply-to to `CONTACT_EMAIL` (the public address, falling back to `OWNER_EMAIL`, which stays private); owner emails set it to the customer. It also sends them through Resend, but only when `RESEND_API_KEY` is set. New bookings also email the owner. `/dev/outbox` shows the outbox; in production only a signed-in admin can open it.
- **Stripe (`stripe.js`, `api/orders/[ref]/checkout.js`, `api/stripe/webhook.js`)**: card payment turns on only when `STRIPE_SECRET_KEY` is set. Without it the site offers bank transfer only. Payment goes through Stripe's hosted Checkout, using the amount stored on the order. Both the webhook (which reads the raw body, `bodyParser: false`) and the customer's return page mark the order paid, after `sessionPaysOrder` confirms the ref, the currency and the exact amount.
- **Customer access**: each order has a random `token`, and the tracking page is `/order/<ref>?t=<token>`. `/track` finds an order from its reference plus the customer's email. The printable booking slip (also the job sheet at the machine) is `/slip/<ref>?t=<token>`, with the same token check. Its QR code, made on the server with `qrcode`, opens `/admin?order=<ref>`.
- **Admin (`adminAuth.js`)**: there is a single `ADMIN_PASSWORD`. The login cookie is an HMAC of that password, so changing the password signs everyone out. Admin actions all go through `POST /api/admin/orders/[ref]` with an `action`: `paid`, `cancel`, `reschedule`, or none, which advances the status. With `CALENDAR_KEY` set, `/api/calendar.ics` serves a private, read-only calendar feed. `/admin?order=<ref>` shows just that order (where a scanned slip lands). When not signed in it redirects to `/admin/login?next=...`, and login returns to `next` (only paths under `/admin`).
- **Business details (`business.js`)**: the trader name, postal address, drop-off info and emails all come from environment variables and never from the repository. Bank transfer is offered only when all three `BANK_*` variables are set; otherwise customers pay by card (Stripe), or in cash at drop-off. Copy about how to pay goes through `payWords(card, bank)`.
- **Consent at booking**: `createOrder` refuses a booking unless `agree` is true. The tick box records agreement to the terms and the customer's request for work to start within the 14-day cancellation period (UK Consumer Contracts Regulations).
- **Marketing opt-in and restring reminders (`marketing.js`)**: a separate, optional, unticked box at booking sets `orders.marketing_opt_in`; ticking it again removes the email from the `unsubscribed` table. `sendDueReminders` emails returned orders `RESTRING_REMINDER_DAYS` (default 90) after the returned event, skipping anything more than 60 days overdue, customers who have unsubscribed and customers who have booked again since. Each order is claimed through `reminder_sent_at` before sending, so it goes once. `RESTRING_REMINDER_PROMO` adds a code if it is valid in `PROMO_CODES`. `/api/cron/reminders` runs it: the worker's daily cron trigger (`custom-worker.js`) calls it with `Bearer CRON_SECRET` (a worker secret), or a signed-in admin can call it, optionally with `?ref=`. Reminders carry one-click `List-Unsubscribe` headers that `POST /api/unsubscribe` handles. `/unsubscribe?ref=&t=` asks for confirmation rather than acting on page load, because mail scanners open links. `/api/admin/mailing-list.csv` (admin) lists opted-in customers by their latest order, with formula-safe cells.
- **SEO (`site.js`, `components/globals/seo.js`)**: every public page renders `<Seo>` with its own title, description, canonical URL, Open Graph tags (share image `public/images/og.png`) and optional JSON-LD. The home page adds `LocalBusiness` schema built from `POSTAL_ADDRESS` and `STRINGS` at build time. Google Search Console uses the Domain property `sc-domain:stringbox.co.uk`, verified by a DNS TXT record (keep it); the meta tag in `_app.js` belongs to a URL-prefix property that has been removed, so it no longer verifies anything. `public/robots.txt` is static; `public/sitemap.xml` is generated (gitignored) by `scripts/build-sitemap.mjs` in `prebuild`, because the worker cannot read files.
- **Blog (`content/blog/*.md`, `lib/blog.js`, `pages/blog`)**: posts are Markdown with `title`, `description` and `date` frontmatter (optional `updated`; no colons in unquoted values). They are rendered with `marked` in `getStaticProps` at build time, so adding a post means a rebuild and deploy, which also refreshes the sitemap.
- **How did you hear about us (`heardFrom.js`)**: an optional dropdown at booking stores an id from `HEARD_FROM` in `orders.heard_from`; it shows on the order board and in the owner's new-booking email. Use it with per-channel promo codes to see which promotion works.
- **Abuse protection (`rateLimit.js`)**: a rate limiter kept in memory, so it is per server instance and turned off in development. Forms also have a hidden `website` field that only bots fill in.
- **Build-time values**: `src/pages/index.js` uses `getStaticProps`, so `PAYMENT_TIMING` and whether card payment is on are fixed into the home page at build time. Changing either needs a rebuild.
- **Away mode (`away.js`)**: `NEXT_PUBLIC_AWAY_UNTIL=YYYY-MM-DD` (the first day back, inlined at build) keeps bookings open but shows a notice bar on every page, starts drop-off days and all scheduling on that date, and asks posting customers (form and booking email) to post from three days before. It turns itself off on that date with no deploy.
- **Preview mode**: `NEXT_PUBLIC_DEMO=1` shows a preview banner, keeps the draft note on `/terms` and `/privacy`, and sends `noindex` headers (`next.config.mjs`).

## Deployment

The site runs on **Cloudflare Workers (free plan)** through the OpenNext adapter (`@opennextjs/cloudflare`, which needs Next.js 15.5+). Hosting must stay free: never move it to a paid plan. Vercel's Hobby plan was dropped because it does not allow commercial use.

- `wrangler.jsonc` configures the worker (`stringbox`) and its custom domains: `stringbox.co.uk`, `www.stringbox.co.uk` (redirected to the apex in `custom-worker.js`) and `test.stringbox.co.uk`. Its `main` is `custom-worker.js`, which wraps OpenNext's `.open-next/worker.js` and adds the daily cron trigger (09:00 UTC) that POSTs to `/api/cron/reminders` with `Bearer CRON_SECRET`.
- `open-next.config.ts` uses the read-only static-assets incremental cache, so the pre-rendered home page is served from assets (no ISR is used, and R2 would need billing details). Images are served unoptimised (`images.unoptimized`).
- Free-plan limits to keep in mind: 3 MiB gzipped worker (currently about 1.1 MiB) and 10 ms CPU per request.
- Secrets live in the worker (`wrangler secret bulk`), copied from the gitignored `.env.preview.local`. `PAYMENT_TIMING`, `NEXT_PUBLIC_MULTI_RACQUET_DISCOUNT` and whether `STRIPE_SECRET_KEY` is set are baked into the home page at build time, so pass them in the shell env when building.
- Build and deploy: `npm run cf:deploy` (needs `wrangler login`). Preview locally in Cloudflare's runtime: `npm run cf:preview`, with settings in `.dev.vars`.
- Stripe webhook signatures are checked with `constructEventAsync` (Web Crypto), which works on Workers and Node.
- Domain and DNS are at Cloudflare (`stringbox.co.uk`), with Resend's sending records. Incoming mail uses Cloudflare Email Routing (free): `hello@` and `bookings@stringbox.co.uk` forward to the owner's own mailbox, and `CONTACT_EMAIL` is `hello@stringbox.co.uk`. Replies go out from the owner's own address. Before launch work is finished: the owner must approve `/terms` and `/privacy`.
