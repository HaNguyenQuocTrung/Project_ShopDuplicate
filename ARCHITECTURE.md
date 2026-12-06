# Project Shop Duplicate — Phase 1 architecture

## Core decisions

- Next.js App Router + TypeScript; Prisma with PostgreSQL as the canonical database.
- Product and variant-specific data lives in JSONB (`Product.attributes`, `ProductVariant.attributes`). Attribute names are merchant-defined, so categories can contain trading cards, model kits, apparel, or other product types without schema migrations.
- Dynamic facets are derived from active products and variants in the selected category. PostgreSQL GIN indexes support JSONB containment queries; the API will normalize attribute keys and aggregate available values.
- Variant inventory is authoritative. Checkout reserves/decrements stock in a database transaction with conditional stock checks; order status transitions create inventory movements and restore stock on cancellation/refund according to the transition policy.
- Order item names, SKU, attributes, and prices are snapshots so historical orders remain readable after catalog edits.
- `Order.idempotencyKey` prevents duplicate checkout submissions. Guest order lookup uses the order code and recipient phone together.
- Admin-edited store settings override `shop.config.ts` defaults. Public theme/content values may be exposed to the browser; bank account configuration stays server-only.
- `shopSlug` namespaces the Zustand persistence key, e.g. `cart:${shopSlug}`.
- Seed presets are isolated under `prisma/seeds/<preset>` and selected with `SEED_PRESET`.
- `shop.config.ts` is server-only because it contains bank transfer details; `shop.public.ts` is the browser-safe projection used by client components and the cart store.

## PostgreSQL and SQLite

PostgreSQL is the primary target because the requested flexible attributes use native JSONB and GIN indexes. Prisma's SQLite connector does not support PostgreSQL's `Json`/`JsonB` field annotations or GIN indexes with equivalent behavior. If SQLite support is required for local development, Phase 2 should provide a separate SQLite-compatible Prisma schema with JSON serialized into `String` columns and a separate generated client; it is a development convenience and does not provide JSONB facet-query performance. The default schema remains PostgreSQL.

## Main data relationships

```mermaid
erDiagram
  User ||--o{ Address : saves
  User o|--o{ Order : places
  Category ||--o{ Product : contains
  Category o|--o{ Category : parent
  Product ||--o{ ProductImage : has
  Product ||--|{ ProductVariant : offers
  ProductVariant ||--o{ InventoryMovement : records
  ProductVariant ||--o{ OrderItem : sold_as
  Order ||--|{ OrderItem : contains
  Order ||--o| Payment : paid_by
  Coupon o|--o{ Order : applied_to
```

## Initial folder layout

```text
prisma/
  schema.prisma
  seeds/<preset>/
src/
  app/                 # App Router pages and route handlers
  components/          # Shared storefront/admin UI
  config/shop.config.ts
  features/             # Catalog, cart, checkout, account, admin
  lib/                  # Prisma, auth, validation, SEO, VietQR
  server/               # Server-only services and repositories
  stores/               # Zustand stores
  types/
```

## Phase boundaries

Phase 1 defines the data model, shop configuration contract, and clone-ready folder layout. Phase 2 initializes Next.js, Tailwind CSS variables, shared layout, Prisma client, seed runner, and local development scripts.

## Phase 3 — storefront and commerce core

### Storefront routes

- `/` renders the configured hero, live search, active categories, featured products, new arrivals, and store benefits.
- `/shop` uses `/api/catalog` for debounced keyword search, category/price/availability filters, dynamically discovered JSONB facets, sorting, and page-based load-more.
- `/products/[slug]` renders product media, image lightbox, product attributes, and database-backed variant selection.
- `/checkout` is a single-page guest/account checkout; `/track-order` supports guest lookup by order code plus recipient phone; `/account/orders` lists orders belonging to the authenticated account.
- `/login` and `/register` use NextAuth Credentials with bcrypt password hashes. Public registration always creates `USER`; it cannot grant `ADMIN`.

### API contracts

- `GET /api/catalog`: `q`, `category`, `min`, `max`, `stock`, `sort`, `page`, `limit`, and repeatable `attr:<key>` parameters. Search includes product name/code, variant SKU, and product/variant JSONB attribute keys and values.
- `GET /api/products/:slug`: active product and active variant data.
- `POST /api/coupons/validate`: validates coupon eligibility and calculates a preview discount.
- `POST /api/checkout`: Zod validation, UUID idempotency key, current-price/availability validation, coupon revalidation, serializable transaction, conditional stock decrement, inventory movement, order-item snapshots, and payment creation.
- `POST /api/orders/lookup`: exact order-code and recipient-phone match; returns a limited order projection without authentication.
- `GET /api/account/orders`: requires a NextAuth session and scopes results to `session.user.id`.

### Commerce invariants

- Cart persistence uses `cart-${shopConfig.shopSlug}` so independently cloned shops do not share browser cart state.
- In-stock variant quantity is capped in the UI and rechecked atomically against current database stock during checkout. Pre-order variants do not decrement physical stock.
- The unique `Order.idempotencyKey` makes retrying the same checkout request return the existing order instead of creating another one.
- Coupon dates, usage limits, minimum order value, percentage/fixed discounts, and maximum discount are revalidated inside the order transaction.
- COD and bank transfer are supported. VietQR is generated from server-only bank settings and includes the unique order code as transfer content. Only the public enabled/disabled payment-method flag is exposed to the browser.
- Guest orders remain unowned (`userId = null`); signed-in checkout attaches the authenticated user ID so order history is available later.

### Operational notes

- PostgreSQL remains required for JSONB and GIN-backed attribute data. Do not switch this schema to SQLite.
- Seeded catalog records are not rewritten as part of Phase 3. Storefront reads the existing active database rows.
- Configure `BANK_TRANSFER_ENABLED=true`, `NEXT_PUBLIC_BANK_TRANSFER_ENABLED=true`, `BANK_ID`, `BANK_ACCOUNT_NUMBER`, and `BANK_ACCOUNT_NAME` to offer bank transfer. The public flag controls visibility only; the server flag and credentials remain authoritative.
- Set `NEXTAUTH_URL` to the canonical origin of each clone (the local `.env` defaults to `http://localhost:3000`) and keep `AUTH_SECRET` unique per deployment.
- Before production, add rate limiting to public authentication/lookup/checkout endpoints, verify the bank-transfer reconciliation workflow, and configure a real shipping-rate provider if live carrier quotes are required.

## Phase 4 — administration and clone operations

- `/admin` and its category, product, order, coupon, and settings pages re-check the current database role. `/api/admin/[resource]` applies the same guard: unauthenticated requests receive `401`, authenticated non-admins receive `403`.
- Admin resources: `overview`, `categories`, `products`, `orders`, `coupons`, and `settings`. Product variants retain JSONB attributes and independent price/stock/availability/visibility. Product/catalog management uses the existing Prisma schema.
- Order status changes are transactional. Cancellation/refund restores only stock previously decremented for non-preorder variants and writes an `ORDER_RESTORED` movement; repeated restoration is guarded by the existing movement history. The order state transition graph is validated server-side.
- StoreSetting groups (`hero`, `contact`, `shipping`, `bankTransfer`) override `shop.config.ts` defaults. The public storefront receives only public fields; VietQR credentials remain in server-only settings and protected admin responses.
- See `CLONE_GUIDE.md` for the standalone clone, environment, database, seed, payment, and verification checklist.
