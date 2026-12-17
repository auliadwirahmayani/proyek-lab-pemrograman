# BukuBalik — Supabase setup

This source keeps the existing BukuBalik UI and demo fixtures. Real accounts and authenticated data use Supabase Auth + Postgres REST endpoints. Demo fixtures remain explicitly marked DEMO and are not inserted as real listings or transactions.

## 1. Create/configure Supabase

1. Create a Supabase project at https://supabase.com/dashboard.
2. In **Project Settings → API**, copy the Project URL and the public publishable/anon key. Do not use the `service_role` key in the browser or commit it.
3. In **SQL Editor**, run `supabase/migrations/202612170001_bukubalik_core.sql`.
4. In **Authentication → Providers**, enable Email. Choose whether email confirmation is required.
5. In **Authentication → URL Configuration**, set the Site URL and add the local and production callback/site URLs to Redirect URLs. Example: `http://localhost:3000/**` and `https://bukubalik.<your-subdomain>.workers.dev/**`.

## 2. Environment variables

Copy `.env.example` to `.env` for local development and fill:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

In Cloudflare Workers Builds, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as build environment variables, then trigger a new deployment. These are public client URL/key values; never add `service_role` as a `VITE_` variable. The same variables are needed locally in `.env`.

## 3. First admin

Register the account that should be the initial administrator, then run this once in the Supabase SQL Editor, replacing the email:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'admin@example.com');
```

The profile trigger prevents a normal user from changing their own role. Database RLS policies enforce owner/participant checks for listings, wishlists, exchange requests, and transactions. Admin role assignment should only be performed by a trusted database administrator.

## 4. Current integration boundaries

- Email/password sign-up, sign-in, sign-out, persisted browser session, and refresh-token renewal are implemented using Supabase Auth HTTP endpoints.
- Public listing reads and authenticated listing create/edit/delete use Supabase PostgREST and RLS.
- Authenticated wishlist add/remove/read, profile read/update, and exchange request create/read/status updates use Supabase Postgres and RLS.
- Demo fixtures and unauthenticated demo interactions remain local-only and are labelled DEMO.
- Payment processing/QRIS is not implemented. The transaction history screen remains explicitly demo-only; the transactions table is provisioned for a later real transaction workflow.
- There is no finished admin dashboard UI yet. Admin authorization is represented in the database role and RLS policies; a dedicated moderation interface remains future work.
- Uploaded cover images are currently kept as image data URLs in the listing form; production image storage should move to a Supabase Storage bucket with its own policies before large-scale use.

## 5. Verification checklist after credentials are configured

1. Register a test account and confirm the email if enabled.
2. Sign in, refresh the page, and confirm the session remains active.
3. Create a listing; confirm a row appears in `public.book_listings` and in the catalog.
4. Edit and delete only that account's listing; confirm another account cannot edit/delete it.
5. Save/remove a real listing in wishlist and verify `public.wishlists`.
6. Submit an exchange request from one account to another; test accept/reject/cancel/complete as the correct participant.
7. Test RLS using separate user accounts, including attempted cross-user writes.
8. Run `pnpm test`, `pnpm typecheck`, `pnpm lint`, and `pnpm build` after installing dependencies.
