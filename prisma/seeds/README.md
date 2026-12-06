# Seed presets

Seed data is split by shop preset. `SEED_PRESET=default` is the starter preset; clones can add a folder such as `prisma/seeds/trading-cards` or `prisma/seeds/gunpla` and add its preset loader to `prisma/seed.ts`.

Keep each preset self-contained and use stable slugs/SKUs so rerunning a seed is safe (`upsert`, never blind duplicate inserts). Never put production credentials in seed files.
