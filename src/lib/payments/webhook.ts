import { createHmac, timingSafeEqual } from "node:crypto";
import { OrderStatus, PaymentMethod, PaymentStatus, Prisma } from "@prisma/client";

export type PaymentProvider = "sepay" | "payos";
export type NormalizedTransfer = { orderCode: string; amount: number; transactionId: string; paidAt: Date };

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function verifySePayAuthorization(request: Request, secret: string) {
  if (!secret) return false;
  const authorization = request.headers.get("authorization") ?? "";
  const custom = request.headers.get("x-sepay-api-key") ?? "";
  const supplied = authorization.match(/^(?:Apikey|Bearer)\s+(.+)$/i)?.[1] ?? custom;
  return Boolean(supplied) && safeEqual(supplied, secret);
}

export function verifyPayOSSignature(data: unknown, signature: unknown, checksumKey: string) {
  const fields = asRecord(data);
  if (!fields || typeof signature !== "string" || !checksumKey) return false;
  const canonicalValue = (value: unknown): string => {
    if (value === null || value === undefined || value === "null" || value === "undefined") return "";
    if (Array.isArray(value)) return JSON.stringify(value.map((entry) => {
      const record = asRecord(entry);
      return record ? Object.fromEntries(Object.keys(record).sort().map((key) => [key, record[key]])) : entry;
    }));
    if (typeof value === "object") {
      const record = asRecord(value);
      return JSON.stringify(record ? Object.fromEntries(Object.keys(record).sort().map((key) => [key, record[key]])) : value);
    }
    return String(value);
  };
  const canonical = Object.keys(fields).sort().map((key) => {
    return `${key}=${canonicalValue(fields[key])}`;
  }).join("&");
  const expected = createHmac("sha256", checksumKey).update(canonical).digest("hex");
  return safeEqual(signature.toLowerCase(), expected.toLowerCase());
}

function orderCodeFromText(value: unknown) {
  if (typeof value !== "string") return null;
  return value.toUpperCase().match(/\bOD\d{6}[A-F0-9]{6}\b/)?.[0] ?? null;
}

export function normalizeSePayTransfer(payload: unknown): NormalizedTransfer | null {
  const body = asRecord(payload);
  if (!body || String(body.transferType ?? "").toUpperCase() !== "IN") return null;
  const amount = Number(body.transferAmount);
  const orderCode = orderCodeFromText(body.content) ?? orderCodeFromText(body.description) ?? orderCodeFromText(body.code);
  const transactionId = body.referenceCode ?? body.id;
  if (!orderCode || !Number.isSafeInteger(amount) || amount <= 0 || transactionId === undefined || transactionId === null) return null;
  const paidAt = body.transactionDate ? new Date(String(body.transactionDate)) : new Date();
  return { orderCode, amount, transactionId: String(transactionId), paidAt: Number.isNaN(paidAt.getTime()) ? new Date() : paidAt };
}

export function normalizePayOSTransfer(payload: unknown): NormalizedTransfer | null {
  const body = asRecord(payload);
  const data = asRecord(body?.data);
  if (!body || !data || body.success !== true || (body.code !== undefined && body.code !== "00")) return null;
  const amount = Number(data.amount);
  const orderCode = orderCodeFromText(data.description) ?? (typeof data.orderCode === "number" ? `OD${data.orderCode}` : orderCodeFromText(data.orderCode));
  const transactionId = data.reference ?? data.paymentLinkId ?? data.id;
  if (!orderCode || !Number.isSafeInteger(amount) || amount <= 0 || transactionId === undefined || transactionId === null) return null;
  const paidAt = data.transactionDateTime ? new Date(String(data.transactionDateTime)) : new Date();
  return { orderCode, amount, transactionId: String(transactionId), paidAt: Number.isNaN(paidAt.getTime()) ? new Date() : paidAt };
}

export type WebhookOutcome = "paid" | "already_paid" | "cancelled" | "not_found" | "amount_mismatch" | "not_payable";

export async function applyVerifiedTransfer(tx: Prisma.TransactionClient, provider: PaymentProvider, transfer: NormalizedTransfer): Promise<WebhookOutcome> {
  const order = await tx.order.findUnique({ where: { orderCode: transfer.orderCode }, include: { payment: true } });
  if (!order) return "not_found";
  if (order.status === OrderStatus.PAID || order.status === OrderStatus.COMPLETED || order.paymentStatus === PaymentStatus.PAID) return "already_paid";
  if (order.status === OrderStatus.CANCELLED) return "cancelled";
  if (order.status !== OrderStatus.PENDING || order.paymentMethod !== PaymentMethod.BANK_TRANSFER || !order.payment) return "not_payable";
  if (transfer.amount !== order.total || transfer.amount !== order.payment.amount) return "amount_mismatch";

  const updated = await tx.order.updateMany({
    where: { id: order.id, status: OrderStatus.PENDING, paymentStatus: PaymentStatus.PENDING },
    data: { status: OrderStatus.PAID, paymentStatus: PaymentStatus.PAID, paidAt: transfer.paidAt },
  });
  if (updated.count !== 1) {
    const latest = await tx.order.findUnique({ where: { id: order.id }, select: { status: true, paymentStatus: true } });
    return latest?.status === OrderStatus.PAID || latest?.status === OrderStatus.COMPLETED || latest?.paymentStatus === PaymentStatus.PAID ? "already_paid" : latest?.status === OrderStatus.CANCELLED ? "cancelled" : "not_payable";
  }
  await tx.payment.update({
    where: { orderId: order.id },
    data: { status: PaymentStatus.PAID, transactionRef: `${provider}:${transfer.transactionId}`.slice(0, 191), paidAt: transfer.paidAt },
  });
  return "paid";
}
