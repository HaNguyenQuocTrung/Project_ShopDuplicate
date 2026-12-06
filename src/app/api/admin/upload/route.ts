import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { getStorageDriver } from "@/lib/storage";
import { shopConfig } from "@/config/shop.config";
import { validateImageUpload } from "@/lib/storage/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Expected multipart/form-data." }, { status: 400 });
  const files = form.getAll("files").filter((entry): entry is File => entry instanceof File);
  if (!files.length) return NextResponse.json({ error: "Select at least one image file." }, { status: 400 });
  const maxMb = Number(process.env.MAX_UPLOAD_MB ?? 5);
  const maxBytes = Number.isFinite(maxMb) && maxMb > 0 ? Math.min(maxMb, 20) * 1024 * 1024 : 5 * 1024 * 1024;
  const slug = shopConfig.shopSlug.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/^-+|-+$/g, "") || "my-store";
  const validated = [];
  for (const file of files) {
    const result = await validateImageUpload(file, maxBytes);
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
    validated.push(result);
  }

  const uploads = [];
  for (const file of validated) {
    const key = `uploads/${slug}/${randomUUID()}${file.extension}`;
    try {
      uploads.push(await getStorageDriver().put({ key, body: file.buffer, contentType: file.contentType }));
    } catch (error) {
      console.error("Image upload failed", error);
      return NextResponse.json({ error: "Unable to store image. Check the configured upload driver." }, { status: 500 });
    }
  }
  return NextResponse.json({ uploads }, { status: 201 });
}
