export type SeedProduct = {
  category: string; name: string; slug: string; code: string; description: string;
  attributes: { name: string; value: string }[];
  variants: { sku: string; name: string; attributes: { name: string; value: string }[]; price: number; compareAtPrice?: number; stock: number; availability?: "IN_STOCK" | "PREORDER" | "OUT_OF_STOCK" }[];
  image: string; featured?: boolean;
};
const photo = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;
const a = (...pairs: [string, string][]) => pairs.map(([name, value]) => ({ name, value }));
const card = (rarity: string, condition: string, format: string, setCode: string) => a(["Rarity", rarity], ["Condition", condition], ["Format", format], ["Set Code", setCode]);
const sealed = (format: string, edition: string) => a(["Format", format], ["Edition", edition], ["Condition", "Sealed"]);
export const categories = [
  { name: "Single Cards", slug: "single-cards", description: "Thẻ lẻ — individual Yu-Gi-Oh! cards for competitive play and collecting." },
  { name: "Booster Boxes & Packs", slug: "booster-boxes-packs", description: "Factory-sealed Yu-Gi-Oh! booster boxes and packs." },
  { name: "Structure Decks & Tins", slug: "structure-decks-tins", description: "Ready-to-play structure decks and collectible tins." },
  { name: "Card Sleeves & Deck Boxes", slug: "card-sleeves-deck-boxes", description: "Japanese-size sleeves and secure deck storage." },
  { name: "Playmats & Binders", slug: "playmats-binders", description: "Play surfaces and archival card binders." },
];
export const seedProducts: SeedProduct[] = [
  { category: "single-cards", name: "Ash Blossom & Joyous Spring", slug: "ash-blossom-joyous-spring", code: "YGO-SC-001", description: "Popular competitive hand trap with sought-after rarity treatments.", attributes: a(["Game", "Yu-Gi-Oh!"], ["Card Type", "Effect Monster"], ["Attribute", "FIRE"], ["Rarity", "Secret Rare"], ["Condition", "Near Mint"], ["Format", "TCG (EN)"], ["Set Code", "RA01-EN008"]), variants: [
    { sku: "YGO-SC001-RA01-SR-NM", name: "RA01 Super Rare · Near Mint", attributes: card("Super Rare", "Near Mint", "TCG (EN)", "RA01-EN008"), price: 35000, stock: 32 },
    { sku: "YGO-SC001-RA01-UR-NM", name: "RA01 Ultra Rare · Near Mint", attributes: card("Ultra Rare", "Near Mint", "TCG (EN)", "RA01-EN008"), price: 85000, stock: 14 },
    { sku: "YGO-SC001-RA01-QCSR-NM", name: "RA01 Quarter Century Secret Rare · Near Mint", attributes: card("Quarter Century Secret Rare", "Near Mint", "TCG (EN)", "RA01-EN008"), price: 1250000, stock: 2 },
    { sku: "YGO-SC001-JP-SEC-NM", name: "Japanese Secret Rare · Near Mint", attributes: card("Secret Rare", "Near Mint", "OCG (JP)", "RC04-JP009"), price: 180000, stock: 5 },
  ], image: photo("photo-1612036782180-6f0b6cd846fe"), featured: true },
  { category: "single-cards", name: "S:P Little Knight", slug: "sp-little-knight", code: "YGO-SC-002", description: "Premium competitive Link Monster valued for flexible interaction and extra-deck utility.", attributes: a(["Game", "Yu-Gi-Oh!"], ["Card Type", "Link Effect Monster"], ["Rarity", "Secret Rare"], ["Condition", "Near Mint"], ["Format", "TCG (EN)"], ["Set Code", "AGOV-EN046"]), variants: [
    { sku: "YGO-SC002-AGOV-SEC-NM", name: "AGOV Secret Rare · Near Mint", attributes: card("Secret Rare", "Near Mint", "TCG (EN)", "AGOV-EN046"), price: 1850000, stock: 3 },
    { sku: "YGO-SC002-AGOV-SEC-LP", name: "AGOV Secret Rare · Lightly Played", attributes: card("Secret Rare", "Lightly Played", "TCG (EN)", "AGOV-EN046"), price: 1550000, stock: 2 },
    { sku: "YGO-SC002-AGOV-STAR-NM", name: "AGOV Starlight Rare · Near Mint", attributes: card("Starlight Rare", "Near Mint", "TCG (EN)", "AGOV-EN046"), price: 14500000, stock: 1 },
  ], image: photo("photo-1606503153255-59d8b8b8219b"), featured: true },
  { category: "single-cards", name: "Blue-Eyes White Dragon", slug: "blue-eyes-white-dragon", code: "YGO-SC-003", description: "Iconic dragon with sought-after vintage and modern collector printings.", attributes: a(["Game", "Yu-Gi-Oh!"], ["Card Type", "Normal Monster"], ["Rarity", "Ultra Rare"], ["Condition", "Near Mint"], ["Format", "TCG (EN)"], ["Set Code", "LOB-EN001"]), variants: [
    { sku: "YGO-SC003-LOB-UR-NM", name: "LOB Ultra Rare · Near Mint", attributes: card("Ultra Rare", "Near Mint", "TCG (EN)", "LOB-EN001"), price: 4200000, stock: 1 },
    { sku: "YGO-SC003-LOB-UR-LP", name: "LOB Ultra Rare · Lightly Played", attributes: card("Ultra Rare", "Lightly Played", "TCG (EN)", "LOB-EN001"), price: 2850000, stock: 2 },
    { sku: "YGO-SC003-JP-QCSR-NM", name: "Japanese Quarter Century Secret Rare · Near Mint", attributes: card("Quarter Century Secret Rare", "Near Mint", "OCG (JP)", "QCCP-JP001"), price: 980000, stock: 4 },
  ], image: photo("photo-1612036782180-6f0b6cd846fe"), featured: true },
  { category: "single-cards", name: "Chaos Hunter", slug: "chaos-hunter", code: "YGO-SC-004", description: "Useful side-deck monster against strategies that rely on banishing cards.", attributes: a(["Game", "Yu-Gi-Oh!"], ["Card Type", "Effect Monster"], ["Rarity", "Secret Rare"], ["Condition", "Near Mint"], ["Format", "TCG (EN)"], ["Set Code", "EXFO-EN032"]), variants: [
    { sku: "YGO-SC004-EXFO-SEC-NM", name: "EXFO Secret Rare · Near Mint", attributes: card("Secret Rare", "Near Mint", "TCG (EN)", "EXFO-EN032"), price: 290000, stock: 7 },
    { sku: "YGO-SC004-EXFO-SEC-LP", name: "EXFO Secret Rare · Lightly Played", attributes: card("Secret Rare", "Lightly Played", "TCG (EN)", "EXFO-EN032"), price: 210000, stock: 5 },
  ], image: photo("photo-1606503153255-59d8b8b8219b") },
  { category: "single-cards", name: "Triple Tactics Thrust", slug: "triple-tactics-thrust", code: "YGO-SC-005", description: "Versatile competitive Normal Spell used in modern TCG strategies.", attributes: a(["Game", "Yu-Gi-Oh!"], ["Card Type", "Normal Spell"], ["Rarity", "Secret Rare"], ["Condition", "Near Mint"], ["Format", "TCG (EN)"], ["Set Code", "PHHY-EN088"]), variants: [
    { sku: "YGO-SC005-PHHY-SEC-NM", name: "PHHY Secret Rare · Near Mint", attributes: card("Secret Rare", "Near Mint", "TCG (EN)", "PHHY-EN088"), price: 950000, stock: 3 },
    { sku: "YGO-SC005-PHHY-SEC-LP", name: "PHHY Secret Rare · Lightly Played", attributes: card("Secret Rare", "Lightly Played", "TCG (EN)", "PHHY-EN088"), price: 780000, stock: 2 },
  ], image: photo("photo-1612036782180-6f0b6cd846fe") },
  { category: "booster-boxes-packs", name: "Age of Overlord Booster Box", slug: "age-of-overlord-booster-box", code: "YGO-BB-001", description: "Factory-sealed 24-pack TCG booster display for opening and set collecting.", attributes: a(["Product Type", "Booster Box"], ["Format", "TCG (EN)"], ["Edition", "1st Edition"], ["Condition", "Sealed"], ["Pack Count", "24 Packs"]), variants: [
    { sku: "YGO-BB001-EN-1E", name: "English · 1st Edition · Sealed", attributes: sealed("TCG (EN)", "1st Edition"), price: 2850000, stock: 4 },
    { sku: "YGO-BB001-EN-UNL", name: "English · Unlimited · Sealed", attributes: sealed("TCG (EN)", "Unlimited"), price: 2450000, stock: 0, availability: "OUT_OF_STOCK" },
  ], image: photo("photo-1606503153255-59d8b8b8219b"), featured: true },
  { category: "booster-boxes-packs", name: "Rarity Collection 2 Booster Box", slug: "rarity-collection-2-booster-box", code: "YGO-BB-002", description: "Premium sealed display featuring collectible rarity treatments and popular reprints.", attributes: a(["Product Type", "Booster Box"], ["Format", "TCG (EN)"], ["Edition", "1st Edition"], ["Condition", "Sealed"]), variants: [
    { sku: "YGO-BB002-EN-1E", name: "English · 1st Edition · Sealed", attributes: sealed("TCG (EN)", "1st Edition"), price: 1950000, stock: 8 },
    { sku: "YGO-BB002-JP-1E", name: "Japanese · 1st Edition · Sealed", attributes: sealed("OCG (JP)", "1st Edition"), price: 1250000, stock: 6 },
  ], image: photo("photo-1606503153255-59d8b8b8219b") },
  { category: "booster-boxes-packs", name: "Legacy of Destruction Booster Pack", slug: "legacy-of-destruction-booster-pack", code: "YGO-BP-001", description: "Single factory-sealed booster pack for completing the Legacy of Destruction set.", attributes: a(["Product Type", "Booster Pack"], ["Format", "TCG (EN)"], ["Edition", "1st Edition"], ["Condition", "Sealed"]), variants: [
    { sku: "YGO-BP001-EN-1E", name: "English · 1st Edition · Sealed", attributes: sealed("TCG (EN)", "1st Edition"), price: 95000, stock: 36 },
  ], image: photo("photo-1612036782180-6f0b6cd846fe") },
  { category: "structure-decks-tins", name: "Structure Deck: The Crimson King", slug: "structure-deck-crimson-king", code: "YGO-SD-001", description: "Ready-to-play sealed structure deck built around the Red Dragon Archfiend strategy.", attributes: a(["Product Type", "Structure Deck"], ["Format", "TCG (EN)"], ["Edition", "1st Edition"], ["Condition", "Sealed"]), variants: [
    { sku: "YGO-SD001-EN-1E", name: "English · 1st Edition · Sealed", attributes: sealed("TCG (EN)", "1st Edition"), price: 390000, stock: 12 },
    { sku: "YGO-SD001-EN-PO", name: "English · 1st Edition · Pre-order", attributes: sealed("TCG (EN)", "1st Edition"), price: 390000, stock: 0, availability: "PREORDER" },
  ], image: photo("photo-1606503153255-59d8b8b8219b") },
  { category: "structure-decks-tins", name: "2024 Mega Tin: Dueling Mirrors", slug: "2024-mega-tin-dueling-mirrors", code: "YGO-TIN-001", description: "Collectible sealed mega tin with promotional and reprint cards.", attributes: a(["Product Type", "Mega Tin"], ["Format", "TCG (EN)"], ["Edition", "Unlimited"], ["Condition", "Sealed"]), variants: [
    { sku: "YGO-TIN001-EN-UNL", name: "English · Unlimited · Sealed", attributes: sealed("TCG (EN)", "Unlimited"), price: 520000, stock: 9 },
  ], image: photo("photo-1606503153255-59d8b8b8219b") },
  { category: "card-sleeves-deck-boxes", name: "Japanese Size Matte Card Sleeves", slug: "japanese-size-matte-card-sleeves", code: "YGO-ACC-001", description: "Tournament-friendly Japanese-size sleeves with a textured matte shuffle finish.", attributes: a(["Accessory Type", "Card Sleeves"], ["Size", "62x89mm (Japanese)"], ["Finish", "Matte"], ["Pack Count", "60 Sleeves"]), variants: [
    { sku: "YGO-ACC001-MAT-BLK-60", name: "Matte Black · 60 Sleeves", attributes: a(["Size", "62x89mm (Japanese)"], ["Finish", "Matte"], ["Pack Count", "60 Sleeves"], ["Color", "Black"]), price: 75000, stock: 40 },
    { sku: "YGO-ACC001-MAT-BLU-60", name: "Matte Blue · 60 Sleeves", attributes: a(["Size", "62x89mm (Japanese)"], ["Finish", "Matte"], ["Pack Count", "60 Sleeves"], ["Color", "Blue"]), price: 75000, stock: 35 },
  ], image: photo("photo-1606503153255-59d8b8b8219b"), featured: true },
  { category: "card-sleeves-deck-boxes", name: "Glossy Clear Japanese Sleeves", slug: "glossy-clear-japanese-sleeves", code: "YGO-ACC-002", description: "Clear glossy Japanese-size outer sleeves for binder storage and display.", attributes: a(["Accessory Type", "Card Sleeves"], ["Size", "62x89mm (Japanese)"], ["Finish", "Glossy"], ["Pack Count", "100 Sleeves"]), variants: [
    { sku: "YGO-ACC002-GLO-CLR-100", name: "Glossy Clear · 100 Sleeves", attributes: a(["Size", "62x89mm (Japanese)"], ["Finish", "Glossy"], ["Pack Count", "100 Sleeves"], ["Color", "Clear"]), price: 115000, stock: 28 },
  ], image: photo("photo-1606503153255-59d8b8b8219b") },
  { category: "card-sleeves-deck-boxes", name: "Premium Flip Deck Box", slug: "premium-flip-deck-box", code: "YGO-ACC-003", description: "Magnetic flip-top deck box for a sleeved Yu-Gi-Oh! main deck and side deck.", attributes: a(["Accessory Type", "Deck Box"], ["Size", "62x89mm (Japanese)"], ["Finish", "Matte"], ["Capacity", "100 Sleeved Cards"]), variants: [
    { sku: "YGO-ACC003-MAT-BLK", name: "Matte Black", attributes: a(["Size", "62x89mm (Japanese)"], ["Finish", "Matte"], ["Pack Count", "100 Sleeves"], ["Color", "Black"]), price: 290000, stock: 15 },
    { sku: "YGO-ACC003-GLO-RED", name: "Glossy Red", attributes: a(["Size", "62x89mm (Japanese)"], ["Finish", "Glossy"], ["Pack Count", "100 Sleeves"], ["Color", "Red"]), price: 310000, stock: 8 },
  ], image: photo("photo-1581235720704-06d3acfcb36f") },
  { category: "playmats-binders", name: "Zone Control Stitched Playmat", slug: "zone-control-stitched-playmat", code: "YGO-PM-001", description: "Stitched-edge fabric playmat with a smooth surface and non-slip rubber backing.", attributes: a(["Accessory Type", "Playmat"], ["Finish", "Matte"], ["Material", "Fabric / Rubber"], ["Size", "600x350mm"]), variants: [
    { sku: "YGO-PM001-MAT-BLK", name: "Matte Black Zone Layout", attributes: a(["Finish", "Matte"], ["Size", "600x350mm"], ["Design", "Zone Layout"]), price: 390000, stock: 11 },
    { sku: "YGO-PM001-GLO-ART", name: "Glossy Art Print", attributes: a(["Finish", "Glossy"], ["Size", "600x350mm"], ["Design", "Full Art"]), price: 450000, stock: 6 },
  ], image: photo("photo-1606503153255-59d8b8b8219b") },
  { category: "playmats-binders", name: "9-Pocket Collector Binder", slug: "9-pocket-collector-binder", code: "YGO-PM-002", description: "Side-loading collector binder with padded cover and 9-pocket pages.", attributes: a(["Accessory Type", "Binder"], ["Capacity", "360 Cards"], ["Finish", "Matte"], ["Pocket Layout", "9-Pocket"]), variants: [
    { sku: "YGO-PM002-MAT-BLK", name: "Matte Black · 20 Pages", attributes: a(["Finish", "Matte"], ["Color", "Black"], ["Pocket Layout", "9-Pocket"]), price: 480000, stock: 10 },
  ], image: photo("photo-1581235720704-06d3acfcb36f") },
];
