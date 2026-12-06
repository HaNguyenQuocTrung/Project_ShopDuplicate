import "dotenv/config";
import { PrismaClient, UserRole, ProductStatus } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  const name = process.env.ADMIN_NAME?.trim() || "Store Administrator";
  if (!email) throw new Error("ADMIN_EMAIL is required. Set it in .env before running the seed.");
  if (!email.includes("@")) throw new Error("ADMIN_EMAIL must be a valid email address.");

  const existing = await prisma.user.findUnique({ where: { email } });
  if (!existing && password.length < 12) {
    throw new Error("ADMIN_PASSWORD must contain at least 12 characters when creating the initial admin account.");
  }
  if (existing && password && password.length < 12) {
    throw new Error("ADMIN_PASSWORD must contain at least 12 characters when rotating the admin password.");
  }

  const passwordHash = password ? await hash(password, 12) : existing?.passwordHash ?? "";
  const admin = await prisma.user.upsert({
    where: { email },
    update: { name, role: UserRole.ADMIN, ...(password ? { passwordHash } : {}) },
    create: { name, email, passwordHash, role: UserRole.ADMIN },
  });
  console.info(`Admin account ready: ${admin.email}`);

  if (process.env.SEED_SAMPLE === "true") {
    const slug = "sample-product";
    const product = await prisma.product.upsert({
      where: { slug },
      update: {},
      create: { name: "Sample Product", slug, description: "Replace this neutral sample with your own product details.", price: 100000, stock: 10, status: ProductStatus.ACTIVE, publishedAt: new Date(), variants: { create: [{ label: "Default", sku: "SAMPLE-DEFAULT", price: 100000, stock: 10 }] } },
    });
    console.info(`Optional sample product ready: ${product.slug}`);
  }
  console.info("Seed complete. No sample catalog is created unless SEED_SAMPLE=true.");
}

main().catch((error: unknown) => { console.error("Seed failed:", error); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
