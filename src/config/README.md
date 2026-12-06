# Shop configuration

`shop.config.ts` is the single brand/theme/content default source. Public values use `NEXT_PUBLIC_*` environment variables. Bank account values are server-only and must never be imported into client components; the checkout API returns only the generated VietQR URL or payment instructions needed by the current order.

Admin-managed values will be stored in `StoreSetting` and override file defaults at runtime. Secrets and credentials belong in environment variables, never in this file.
