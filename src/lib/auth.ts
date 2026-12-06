import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { prisma } from "@/lib/prisma";
export const authOptions: NextAuthOptions = {
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/login" },
  providers: [CredentialsProvider({ name: "Email and password", credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } }, async authorize(credentials) {
    if (!credentials?.email || !credentials.password) return null;
    const user = await prisma.user.findUnique({ where: { email: credentials.email.trim().toLowerCase() } });
    if (!user || !(await compare(credentials.password, user.passwordHash))) return null;
    return { id: user.id, name: user.name, email: user.email, role: user.role };
  } })],
  callbacks: {
    async jwt({ token, user }) { if (user) { token.id = user.id; token.role = (user as typeof user & { role?: string }).role; } return token; },
    async session({ session, token }) { if (session.user) { session.user.id = String(token.id ?? ""); session.user.role = String(token.role ?? "USER"); } return session; },
  },
};
