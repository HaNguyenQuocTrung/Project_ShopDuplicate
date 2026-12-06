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
