# Clone Guide — Standalone Store

Use this checklist to create an independent storefront from this repository. Keep each clone's credentials, database, deployment origin, and `shopSlug` separate.

## 1. Create the clone

- [ ] Copy the repository into a new project directory and initialize a new Git repository/remote.
- [ ] Install dependencies with `npm ci` and retain the existing Next.js, Prisma, and PostgreSQL architecture.
- [ ] Choose a unique, URL-safe `NEXT_PUBLIC_SHOP_SLUG` (for example `hobby-house`). Cart persistence is namespaced by this value; do not reuse it across stores.

## 2. Brand and theme

- [ ] Update `.env` from `.env.example`: `NEXT_PUBLIC_SHOP_NAME`, slogan, logo/favicon URLs, and `NEXT_PUBLIC_PRIMARY_COLOR` / `NEXT_PUBLIC_ACCENT_COLOR`.
- [ ] Set `NEXT_PUBLIC_THEME_MODE` to `light` or `dark`.
- [ ] Replace hero/banner copy and image (`NEXT_PUBLIC_HERO_*`), footer copy, contact email/phone/address, and social links.
- [ ] Replace the brand assets in `public/` and check the storefront at desktop and mobile widths.

## 3. Secrets and payments

- [ ] Configure a fresh PostgreSQL database and a unique `DATABASE_URL` for this clone.
- [ ] Generate a new high-entropy `AUTH_SECRET`; set `NEXTAUTH_URL` to this clone's canonical URL.
- [ ] Set a unique admin identity with `ADMIN_NAME`, `ADMIN_EMAIL`, and a strong `ADMIN_PASSWORD` (at least 12 characters). Run the seed command once to provision/update the admin account.
- [ ] Configure shipping defaults with `NEXT_PUBLIC_FREE_SHIPPING_THRESHOLD` and `NEXT_PUBLIC_DEFAULT_SHIPPING_FEE`.
- [ ] For VietQR, set server-only `BANK_TRANSFER_ENABLED`, `BANK_ID`, `BANK_ACCOUNT_NUMBER`, and `BANK_ACCOUNT_NAME`. Set `NEXT_PUBLIC_BANK_TRANSFER_ENABLED` only to control public payment-method visibility; never put bank credentials in `NEXT_PUBLIC_*` variables.
- [ ] Admin Store Settings can override hero, contact, shipping, and bank-transfer values in the database. Stored values take precedence; missing groups fall back to `src/config/shop.config.ts` and environment defaults. Bank credentials are served only by protected admin/server paths.

## 4. Database and seed preset

- [ ] Create an empty PostgreSQL database for the clone; do not point two stores at the same database.
- [ ] Review `prisma/seeds/` and choose a preset. Set `SEED_PRESET` to its exact runner name: `default` (starter catalog) or `yugioh` (Yu-Gi-Oh! singles, sealed products, and accessories). Unknown names are rejected with the available preset list.
- [ ] Review the selected preset's categories/products/variants and replace sample catalog data with the new store's own data. Preserve the JSONB attribute shape (`[{ "name": "...", "value": "..." }]`) and variant SKU uniqueness.
- [ ] Run `npm run db:validate`, `npm run db:generate`, and `npm run db:push` against the clone database, then seed the selected catalog: `SEED_PRESET=default npm run db:seed` or `SEED_PRESET=yugioh npm run db:seed`. For a Yu-Gi-Oh! clone, set `SEED_PRESET="yugioh"` in its `.env` before running `npm run db:seed`. Verify the seeded catalog and admin account before opening the store. Seeding uses upserts and does not reset the database; use a newly created, dedicated database for a clean clone.
- [ ] Do not copy production customer/order data into a new store unless explicitly authorized and handled under the applicable privacy requirements.

## 5. Verify before launch

- [ ] Run `npm run typecheck`, `npm run lint`, and `npm run build`.
- [ ] Confirm an unauthenticated request to `/api/admin/overview` returns `401`; a signed-in `USER` receives `403`; an `ADMIN` can access the dashboard and management endpoints.
- [ ] Verify category/product/variant CRUD, coupon activation/expiry/usage rules, order status transitions and stock restoration, and Store Settings fallback/override behavior.
- [ ] Place a test COD and (if configured) VietQR order; verify order snapshots, inventory movements, payment status, and no preorder stock decrement.
- [ ] Configure production HTTPS, backups, database access restrictions, monitoring, and rate limiting before launch.

## Clone-specific values to keep unique

`NEXT_PUBLIC_SHOP_SLUG`, `DATABASE_URL`, `AUTH_SECRET`, `NEXTAUTH_URL`, admin credentials, brand/theme variables, VietQR bank account, and the seed preset/catalog are clone-specific. Never commit `.env` or share bank credentials between unrelated stores.
