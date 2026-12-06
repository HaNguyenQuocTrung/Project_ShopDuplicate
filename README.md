# Project ShopDuplicate

Clone-ready, config-driven e-commerce starter built with Next.js App Router, TypeScript, Tailwind CSS, Prisma, PostgreSQL, Zustand, and Auth.js.

## Quick start

1. Copy `.env.example` to `.env` and set `DATABASE_URL`, `AUTH_SECRET`, and a strong `ADMIN_PASSWORD`.
2. Install dependencies with `npm install`.
3. Validate and generate Prisma Client: `npm run db:validate && npm run db:generate`.
4. Apply the schema to a development database: `npm run db:push`.
5. Seed the selected preset: `SEED_PRESET=default npm run db:seed`.
6. Start the app: `npm run dev`.

If `ADMIN_PASSWORD` is omitted, the seed runner generates a random development password and prints it with the admin email once. Store it securely.

## Clone to another shop

Set a unique `NEXT_PUBLIC_SHOP_SLUG`, update the brand/theme variables in `.env`, and add a seed folder under `prisma/seeds/<preset>` with its product data. The Zustand cart persistence key is namespaced by the public shop slug.

`src/config/shop.config.ts` contains server-only defaults, including bank transfer details. `src/config/shop.public.ts` exposes only browser-safe brand, theme, content, and shipping settings. Never prefix bank credentials or secrets with `NEXT_PUBLIC_`.

## Commands

- `npm run dev` — local development
- `npm run build` — generate Prisma Client and build the production app
- `npm run typecheck` — TypeScript validation
- `npm run lint` — ESLint
- `npm run db:validate` — validate Prisma schema
- `npm run db:generate` — generate Prisma Client
- `npm run db:push` — synchronize the development database schema
- `npm run db:seed` — seed the selected preset
