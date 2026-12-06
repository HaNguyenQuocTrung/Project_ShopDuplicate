# Blank Store Starter

A lightweight, white-label e-commerce starter built with Next.js App Router, TypeScript, Tailwind CSS, Prisma, PostgreSQL, Zustand, and Auth.js. The default database seed creates only the ADMIN account. No products or categories are inserted unless explicitly requested.

## Create a new store in 3 steps

1. **Clone and configure `.env`.** Set `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` (at least 12 characters). Start from `.env.example`.
2. **Set the store identity in `src/config/shop.config.ts`.** Change `shopName`, `shopSlug`, tagline, hero content, theme colors, contact details, and payment toggles. Environment variables can override these defaults; VietQR bank credentials stay server-only in `.env`.
3. **Initialize and launch.** Run `npm install`, then `npm run db:push && npm run db:seed && npm run dev`. Open `/admin`, sign in with the configured admin credentials, and add products and optional categories.

`npm run db:seed` creates or updates only the configured ADMIN account. To add one neutral placeholder product for UI testing, explicitly run `SEED_SAMPLE=true npm run db:seed`. Seeding does not reset or delete existing records.

## Image uploads

The admin product gallery, store logo, and homepage hero banner accept direct device uploads and external HTTP(S) image URLs. The upload API is protected by the same database-verified ADMIN role check as the other admin APIs. Uploaded files are validated by MIME type and file signature; the default per-file limit is 5MB.

- `UPLOAD_DRIVER="local"` (default) stores images in `public/uploads/<shopSlug>/`. The upload directory is ignored by Git so store media is not included in a cloned starter template.
- `MAX_UPLOAD_MB="5"` controls the maximum size per file. The server caps this setting at 20MB.
- For S3-compatible object storage, set `UPLOAD_DRIVER="s3"` (also accepts `r2` or `cloudflare-r2`) and configure `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, and `S3_PUBLIC_URL`. Set `S3_ENDPOINT` for Cloudflare R2, MinIO, or another custom endpoint; omit it for AWS S3. Configure the bucket/CDN public URL to serve uploaded media.

The S3 driver uses the AWS SDK S3 client and requires bucket write permissions for the configured credentials. Use a separate bucket or prefix per store when multiple clones share cloud infrastructure.

## Automatic VietQR bank-transfer confirmation

The server exposes one provider-agnostic webhook endpoint: `POST /api/webhooks/payment`. It supports SePay, PayOS, or both through `PAYMENT_WEBHOOK_PROVIDER`. Each cloned store must configure its own bank account and provider credentials in its server environment; never commit real credentials or expose them through `NEXT_PUBLIC_` variables.

### Configure a provider

Set `PAYMENT_WEBHOOK_PROVIDER="sepay"` and `SEPAY_WEBHOOK_API_KEY` for SePay. Register `https://<your-domain>/api/webhooks/payment` in the SePay webhook settings. Requests must include `Authorization: Apikey <your-key>` (the `x-sepay-api-key` header is also accepted). Configure SePay to send JSON and use API Key authentication; unauthenticated webhook mode is intentionally rejected.

For PayOS, set `PAYMENT_WEBHOOK_PROVIDER="payos"`, `PAYOS_CHECKSUM_KEY`, `PAYOS_CLIENT_ID`, and `PAYOS_API_KEY`, then register `https://<your-domain>/api/webhooks/payment` as the payment webhook URL in the PayOS integration settings. The endpoint validates the HMAC-SHA256 signature using `PAYOS_CHECKSUM_KEY`; the client ID and API key are retained as provider configuration for the store's PayOS integration.

The current checkout continues to generate a standard VietQR bank-transfer image; it does not create a PayOS payment link. To use PayOS notifications, the store must also create a PayOS payment request for the order and include the generated `orderCode` in the PayOS payment description so the signed webhook can match it. SePay can monitor the bank account used by the existing VietQR checkout directly.

Set `PAYMENT_WEBHOOK_PROVIDER="auto"` only when the same endpoint intentionally accepts both providers. The request must still pass the selected provider's authentication/signature verification. Leave the provider unset to keep automatic confirmation disabled. Restart/redeploy the application after changing environment variables.

### Local testing

1. Run the app with `npm run dev` and expose port 3000 through a trusted HTTPS tunnel (for example, Cloudflare Tunnel or ngrok).
2. Set the provider webhook URL in its dashboard to `https://<your-tunnel-host>/api/webhooks/payment`.
3. Use test/sandbox credentials and a test bank transfer. The transfer note must contain the exact order code shown at checkout (for example, `OD261207ABC123`). For SePay, configure an inbound-transfer webhook; for PayOS, configure the payment webhook and checksum key from the same PayOS application.
4. Watch the application server logs for structured `payment_webhook` outcomes. Never paste credentials or signed production payloads into logs or issue trackers.

### Payment and inventory behavior

Only inbound transfers with an identifiable order code and an exact VND amount match are accepted. A valid notification moves an eligible `PENDING` bank-transfer order and its `Payment` record to `PAID`, recording the provider transaction reference and payment timestamp. Repeated notifications are acknowledged idempotently. Cancelled orders and amount mismatches are not auto-confirmed and require manual review. Checkout already reserves stock and writes `ORDER_PLACED` inventory movements, so the webhook does not modify stock or create inventory movements. COD and the existing admin status workflow are unchanged.

Run `npm test` for webhook verification, transfer normalization, payment transition, mismatch, cancellation, and duplicate-delivery tests.

## Useful commands

- `npm run dev` — local development
- `npm run typecheck` — TypeScript validation
- `npm run lint` — ESLint
- `npm run build` — production build
- `npm run db:validate` — validate the Prisma schema
- `npm run db:generate` — generate Prisma Client
- `npm run db:push` — apply schema changes to the configured database
- `npm run db:seed` — ADMIN-only seed by default

Use a new, dedicated database for each cloned store. The schema is the shared application model; products, variants, images, and optional flat categories belong to the store database.
