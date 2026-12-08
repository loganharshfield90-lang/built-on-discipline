# Built on Discipline

A mobile-first fitness coaching platform for owners, coaches, and trainees.

## Current foundation

- Next.js App Router with TypeScript
- Supabase Auth using passwordless email sign-in
- Supabase SSR browser/server clients
- Protected member dashboard
- Supabase Postgres schema and row-level security migration
- Responsive charcoal-and-gold interface

The root `index.html` is an older static prototype only. Its sample data and browser storage are not production functionality.

## Local setup

1. Install Node.js 20.9 or newer.
2. Copy `.env.example` to `.env.local`.
3. Set the two public Supabase values in `.env.local`:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

4. In Supabase Authentication URL Configuration, set the local Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` as a redirect URL.
5. Run:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## First owner account

The sign-in page sends a one-time email link through Supabase Auth. The callback creates a session and redirects to the member dashboard. The database trigger creates a profile with the default `trainee` role.

After the first account has signed in, promote that account to owner from the Supabase SQL Editor (replace the email):

```sql
update public.profiles
set role = 'owner'
where email = 'your-login-email@example.com';
```

Never put a Supabase service-role key or database password in browser code, GitHub, or chat. The publishable key is intended for frontend configuration; database row-level security remains essential.

## Commands

- `npm run dev` — local development server
- `npm run build` — production build
- `npm run lint` — ESLint
- `npm run typecheck` — TypeScript validation

## Deployment

The Vercel project is connected to this GitHub repository. The Vercel Production Branch is configured as `foundation/product-blueprint`; pushes to that branch trigger production deployments. Keep `main` as the protected baseline and do not merge development work into it without explicit approval.

Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the Vercel Production and Preview environments. In Supabase Authentication URL Configuration, add the deployed Vercel domain and its `/auth/callback` path to the allowed redirect URLs.

## Release safeguards

- Develop and validate on `foundation/product-blueprint`.
- Keep `main` untouched until a reviewed release is approved.
- Enforce roles and data access through database policies and server-side checks.
- The current dashboard confirms authentication and includes workout/conditioning logging foundations; coach and owner workflows are still in development.
