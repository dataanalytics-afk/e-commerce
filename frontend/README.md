# Oltimo storefront

Next.js shop for Oltimo Lubes & Chemicals — lubricants, tyres and batteries.
Talks to the Express API in `../backend`.

## Getting started

```bash
cp .env.example .env.local   # or create it with the line below
npm install
npm run dev                  # http://localhost:3000
```

`.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
SITE_URL=http://localhost:3000
```

## Accounts

Customers sign up on `/signup`. The first admin comes from the backend seed
(`npm run db:seed` in `../backend`) — change its password after the first login.

## What's here

- `app/` — home, product and variant pages, checkout, order detail,
  customer and admin dashboards, login/signup
- `components/` — page sections and the admin managers (products,
  categories, subcategories, orders)
- `lib/` — API client (auto-refreshes the access token), auth, cart
  (saved in the browser), toasts, typed API helpers

## Behaviour worth knowing

- Stock is reserved when an order is placed; two buyers can't take the last unit.
- Customers can cancel their own order while it is still **pending**; the
  stock goes back. Admins can change any status (cancel returns stock,
  re-opening takes it again).
- Inactive products are hidden from visitors but visible to admins.
- The sitemap is generated on request and includes active API products when the backend is reachable.

For production settings and release checks, see [DEPLOYMENT.md](../DEPLOYMENT.md).
