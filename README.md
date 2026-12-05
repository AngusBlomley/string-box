# StringBox

Racquet restringing by post or drop-off. Customers book online, pay by bank transfer, and follow their order on a private tracking page. The owner runs everything from a password-protected order board.

## Run it locally

Needs Node 18.17 or newer (Next.js 14). Orders are stored through libSQL.

```bash
npm install
cp .env.example .env.local   # then set ADMIN_PASSWORD and the business details
npm run dev
```

| Page | What it is |
|---|---|
| `/stringing` | Booking form |
| `/order/<ref>?t=<token>` | The customer's private tracking page |
| `/track` | Find an order by reference and email |
| `/admin` | Order board: mark paid, received, strung, returned |
| `/dev/outbox` | Every email the site has produced |

## How it works

- **Orders** live in a SQLite file at `.data/stringbox.db` (`src/lib/db.js`, `src/lib/orders.js`).
- **Prices** are in `src/lib/pricing.js` and are always worked out on the server.
- **Payment** is by bank transfer or cash; the owner marks an order paid. `PAYMENT_TIMING` chooses whether customers pay after booking (`upfront`) or once the racquet is strung (`when-ready`).
- **Emails** are written to the outbox table. They are only sent for real when `RESEND_API_KEY` is set.
- **Business details** (bank account, addresses) come from environment variables, never from the repository.

## Going live

The site needs a host that runs Next.js server routes, and a hosted database.

- **Database:** orders are stored through libSQL. Locally that is the file `.data/stringbox.db`. For the live site create a Turso database and set `DATABASE_URL` (`libsql://...`) and `DATABASE_AUTH_TOKEN`. The tables are created on first use.
- **Host:** any Next.js host works (Netlify, Vercel Pro, Cloudflare via OpenNext). Vercel's Hobby plan is for non-commercial use only.
- **Before launch:** set a strong `ADMIN_PASSWORD`, the real business details, `SITE_URL`, `RESEND_API_KEY`, the Stripe keys and `CALENDAR_KEY`. Have the owner read `/terms` and `/privacy`.

## Offers

- `PROMO_CODES`: `CODE:10%`, `CODE:£5`, or with a last valid day `CODE:10%:2026-12-31`.
- `NEXT_PUBLIC_MULTI_RACQUET_DISCOUNT`: for example `3:10%` gives 10% off the restring price for three or more racquets in one order. A promo code applies after it.

## Calendar

With `CALENDAR_KEY` set, the order board shows a private address that Google Calendar can subscribe to (Other calendars, From URL). It lists each open order on its stringing day and is read-only.
