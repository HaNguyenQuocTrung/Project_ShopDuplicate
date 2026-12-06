# Yu-Gi-Oh! shop preset

The `yugioh` preset contains 15 catalog products across Single Cards, Booster Boxes & Packs, Structure Decks & Tins, Card Sleeves & Deck Boxes, and Playmats & Binders. Product and variant attributes use the shared `{ name, value }[]` JSONB convention so catalog facets can discover rarity, condition, format, set code, edition, sleeve size, finish, and pack count. The data includes preorder and out-of-stock variants for availability testing.

Run against a newly provisioned clone database with `SEED_PRESET=yugioh npm run db:seed`. The runner also creates or updates the admin account using `ADMIN_EMAIL`, `ADMIN_NAME`, and `ADMIN_PASSWORD`; when the password is omitted for a new account, a random one is generated and printed once. This preset does not reset the database.
