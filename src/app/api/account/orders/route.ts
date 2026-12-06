import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
  const orders = await prisma.order.findMany({ where: { userId: session.user.id }, orderBy: { createdAt: "desc" }, select: { orderCode: true, status: true, paymentMethod: true, paymentStatus: true, total: true, createdAt: true, items: { select: { productName: true, variantName: true, quantity: true, lineTotal: true } } } });
  return NextResponse.json(orders);
}
