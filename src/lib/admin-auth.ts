import "server-only";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function requireAdmin() {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return { user: null, response: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true, role: true } });
  if (!user) return { user: null, response: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  if (user.role !== "ADMIN") return { user: null, response: NextResponse.json({ error: "Administrator access required." }, { status: 403 }) };
  return { user, response: null };
}
