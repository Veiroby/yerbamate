This is a [Next.js](https://nextjs.org) app for YerbaTea.

## Getting Started

### Prerequisites

- Node.js + npm
- PostgreSQL

### Configure environment

Copy the example env file and fill in the values:

```bash
cp .env.example .env
```

At minimum, set:

- `DATABASE_URL`
- `STRIPE_SECRET_KEY` (use `sk_test_...` in development)
- `STRIPE_WEBHOOK_SECRET` (use Stripe CLI or Dashboard)
- `NEXT_PUBLIC_APP_ORIGIN`
- `NEXTAUTH_URL` (for example `https://www.yerbatea.lv` in production)
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `RESEND_API_KEY`
- `RESEND_FROM` (for example `YerbaTea <orders@yerbatea.lv>`; must be verified in Resend)
- `NEXT_PUBLIC_GA_MEASUREMENT_ID` (`G-NCGS9RHWLK` for the live shop; read at build time)

### Run migrations

```bash
npx prisma migrate deploy
```

### Start the dev server

Run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Stripe payments

This project uses **Stripe Checkout** via:

- `POST /api/stripe/checkout` (creates a Checkout Session, redirects)
- `POST /api/stripe/webhook` (verifies Stripe signatures and marks orders as paid)

### Local webhook forwarding

Use the Stripe CLI:

```bash
stripe listen --forward-to http://localhost:3000/api/stripe/webhook
```

Copy the printed `whsec_...` into `.env` as `STRIPE_WEBHOOK_SECRET`.

### Security notes

- Never expose `STRIPE_SECRET_KEY` to the browser.
- Always verify webhook signatures using `STRIPE_WEBHOOK_SECRET`.
- Use HTTPS in production.

## Google sign-in

Google OAuth is already wired in the app via:

- `GET /api/auth/google`
- `GET /api/auth/callback/google`

Create credentials in Google Cloud Console:

1. Go to **APIs & Services -> OAuth consent screen** and configure your app.
2. Go to **APIs & Services -> Credentials -> Create Credentials -> OAuth client ID**.
3. Choose **Web application**.
4. Add:
   - Authorized JavaScript origin: `https://www.yerbatea.lv`
   - Authorized redirect URI: `https://www.yerbatea.lv/api/auth/callback/google`
5. Copy the generated values into:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
6. Set `NEXTAUTH_URL=https://www.yerbatea.lv` on the production server.

## International visitors

Shoppers outside Latvia, Estonia and Lithuania can choose a delivery country and a language. Latvia, Estonia, Lithuania, an unknown country, and crawlers see no new UI and are not redirected. Language links stay on the existing `/lv` and `/en` URLs, so hreflang does not change.

The country is detected on the server. No env var is required.

1. **nginx GeoIP2 header (preferred on the Hetzner box).** A fresh local database, and nginx overwrites any client-supplied header:

```nginx
geoip2 /var/lib/GeoIP/GeoLite2-Country.mmdb {
    auto_reload 60m;
    $geoip2_country_code country iso_code;
}

# in the location that proxies to Next.js
proxy_set_header X-Country-Code $geoip2_country_code;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header Host $host;
proxy_set_header X-Forwarded-Proto $scheme;
```

`X-GeoIP-Country` is accepted as well. Do not cache HTML in nginx: the prompt is rendered for that visitor only, and a shared cache would show a German shopper’s dialog to someone in Riga. The dialog is `position: fixed`, so it does not shift the page.

2. **Offline fallback.** If those headers are missing, the app looks up `X-Real-IP` (then the first public address in `X-Forwarded-For`) with `geoip-lite`. The npm package ships a GeoLite snapshot, so this works without a MaxMind key. The snapshot is older than a GeoIP2 database on the server. To refresh it, from `frontend/`, with a free MaxMind license key:

```bash
cd node_modules/geoip-lite && npm run updatedb -- license_key=YOUR_KEY
```

`Accept-Language` only pre-selects LV or EN. It does not choose the country. While running `next dev`, `?yt_country=DE` simulates a country. That query is ignored in production.

The choice is stored in the `yt_market_country` cookie (and `localStorage`) and is the default checkout country. `yt_market_dismissed` keeps the dialog from opening again. The header and footer switcher reopens it.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
