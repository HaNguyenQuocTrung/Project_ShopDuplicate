import "dotenv/config";
import { randomBytes } from "node:crypto";
import { PrismaClient, ProductStatus, VariantAvailability, UserRole } from "@prisma/client";
import { hash } from "bcryptjs";
import { seedProducts as defaultProducts } from "./seeds/default/products";
import { categories as yugiohCategories, seedProducts as yugiohProducts, type SeedProduct as SeedProductRecord } from "./seeds/yugioh/products";

const prisma = new PrismaClient();
async function main() {
  const preset = process.env.SEED_PRESET ?? "default";
  const selectedPreset: { categories: { name: string; slug: string; description: string }[]; products: SeedProductRecord[] } | null = preset === "default"
    ? { categories: [
        { name: "Trading Cards", slug: "trading-cards", description: "Collectible trading cards and sealed products." },
        { name: "Model Kits", slug: "model-kits", description: "Mecha model kits, tools, and display accessories." },
        { name: "Figures", slug: "figures", description: "Character figures and collectible miniatures." },
        { name: "Accessories", slug: "accessories", description: "Protection, storage, and display accessories." },
        { name: "Apparel", slug: "apparel", description: "Everyday clothing for collectors and fans." },
      ], products: defaultProducts }
    : preset === "yugioh"
      ? { categories: yugiohCategories, products: yugiohProducts }
      : null;
  if (!selectedPreset) throw new Error(`Unknown SEED_PRESET "${preset}". Available presets: default, yugioh.`);
  const { categories, products: seedProducts } = selectedPreset;

  const adminEmail = (process.env.ADMIN_EMAIL ?? "admin@example.com").trim().toLowerCase();
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  const adminPassword = process.env.ADMIN_PASSWORD || (existingAdmin ? undefined : randomBytes(18).toString("base64url"));
  const adminName = process.env.ADMIN_NAME ?? "Shop Admin";
  if (adminPassword && adminPassword.length < 12) throw new Error("ADMIN_PASSWORD must contain at least 12 characters.");
  if (existingAdmin) {
    await prisma.user.update({
      where: { email: adminEmail },
      data: { name: adminName, role: UserRole.ADMIN, ...(adminPassword ? { passwordHash: await hash(adminPassword, 12) } : {}) },
    });
  } else {
    await prisma.user.create({
      data: { name: adminName, email: adminEmail, passwordHash: await hash(adminPassword!, 12), role: UserRole.ADMIN },
    });
  }

  const categoryIds = new Map<string, string>();
  for (const category of categories) {
    const saved = await prisma.category.upsert({ where: { slug: category.slug }, update: category, create: category });
    categoryIds.set(category.slug, saved.id);
  }

  for (const product of seedProducts) {
    const categoryId = categoryIds.get(product.category);
    if (!categoryId) throw new Error(`Missing category preset: ${product.category}`);
    const productData = {
      categoryId, name: product.name, code: product.code, description: product.description,
      shortDescription: product.description, status: ProductStatus.ACTIVE, isFeatured: product.featured ?? false,
      attributes: product.attributes, publishedAt: new Date(),
    };
    const savedProduct = await prisma.product.upsert({
      where: { slug: product.slug },
      update: productData,
      create: { ...productData, slug: product.slug },
    });

    const primaryImage = await prisma.productImage.findFirst({ where: { productId: savedProduct.id, isPrimary: true } });
    if (primaryImage) {
      await prisma.productImage.update({ where: { id: primaryImage.id }, data: { url: product.image, alt: product.name, sortOrder: 0 } });
    } else {
      await prisma.productImage.create({ data: { productId: savedProduct.id, url: product.image, alt: product.name, isPrimary: true } });
    }

    for (const variant of product.variants) {
      const variantData = {
        productId: savedProduct.id, name: variant.name, attributes: variant.attributes,
        price: variant.price, compareAtPrice: variant.compareAtPrice, stock: variant.stock,
        availability: variant.availability ?? (variant.stock > 0 ? VariantAvailability.IN_STOCK : VariantAvailability.OUT_OF_STOCK),
        isActive: true,
      };
      await prisma.productVariant.upsert({
        where: { sku: variant.sku },
        update: variantData,
        create: { ...variantData, sku: variant.sku },
      });
    }
  }

  console.info(`\nSeed preset: ${preset}`);
  console.info(`Products created/updated: ${seedProducts.length}`);
  console.info(`Admin email: ${adminEmail}`);
  console.info(`Admin password: ${adminPassword ?? "unchanged (set ADMIN_PASSWORD in .env to rotate)"}`);
  console.info("Store development credentials securely and rotate the password before production.\n");
}

main()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
