import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { couponSchema } from "@/lib/commerce/validation";
export async function POST(request: Request) {
  const parsed = couponSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Thông tin mã giảm giá không hợp lệ." }, { status: 400 });
  const code = parsed.data.code.toUpperCase(); const now = new Date();
  const coupon = await prisma.coupon.findUnique({ where: { code } });
  if (!coupon || !coupon.isActive || coupon.discountValue <= 0 || (coupon.startsAt && coupon.startsAt > now) || (coupon.expiresAt && coupon.expiresAt < now) || (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) || parsed.data.subtotal < coupon.minOrderValue) return NextResponse.json({ error: "Mã giảm giá không hợp lệ, đã hết hạn hoặc chưa đủ điều kiện." }, { status: 422 });
  const raw = coupon.discountType === "PERCENTAGE" ? Math.floor(parsed.data.subtotal * coupon.discountValue / 100) : coupon.discountValue;
  const discount = Math.min(parsed.data.subtotal, coupon.maxDiscount === null ? raw : Math.min(raw, coupon.maxDiscount));
  return NextResponse.json({ code: coupon.code, description: coupon.description, discount, total: parsed.data.subtotal - discount });
}
