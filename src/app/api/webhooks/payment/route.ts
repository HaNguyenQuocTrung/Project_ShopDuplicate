import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  applyVerifiedTransfer,
  normalizePayOSTransfer,
  normalizeSePayTransfer,
  verifyPayOSSignature,
  verifySePayAuthorization,
  type PaymentProvider,
} from "@/lib/payments/webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const providerSetting = () => process.env.PAYMENT_WEBHOOK_PROVIDER ?? "";

export async function POST(request: Request) {
  const configured = providerSetting().toLowerCase();
  if (configured !== "sepay" && configured !== "payos" && configured !== "auto") {
    console.warn("payment_webhook", { outcome: "disabled_or_misconfigured" });
    return NextResponse.json({ error: "Payment webhook is not configured." }, { status: 503 });
  }

  const payload: unknown = await request.json().catch(() => null);
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    console.warn("payment_webhook", { outcome: "invalid_payload" });
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }

  const body = payload as Record<string, unknown>;
  const candidates: PaymentProvider[] = configured === "auto" ? ["payos", "sepay"] : [configured];
  let provider: PaymentProvider | null = null;
  let transfer = null;
  let authenticated = false;

  for (const candidate of candidates) {
    if (candidate === "sepay" && verifySePayAuthorization(request, process.env.SEPAY_WEBHOOK_API_KEY ?? "")) {
      authenticated = true;
      provider = candidate;
      transfer = normalizeSePayTransfer(body);
      break;
    }
    if (candidate === "payos" && verifyPayOSSignature(body.data, body.signature, process.env.PAYOS_CHECKSUM_KEY ?? "")) {
      authenticated = true;
      provider = candidate;
      transfer = normalizePayOSTransfer(body);
      break;
    }
  }

  if (!authenticated || !provider) {
    console.warn("payment_webhook", { outcome: "authentication_failed", provider: configured });
    return NextResponse.json({ error: "Webhook authentication failed." }, { status: 401 });
  }
  if (!transfer) {
    console.warn("payment_webhook", { outcome: "invalid_transfer", provider });
    return NextResponse.json({ error: "Invalid or unsupported transfer event." }, { status: 400 });
  }

  console.info("payment_webhook", { outcome: "verified_received", provider, orderCode: transfer.orderCode, transactionId: transfer.transactionId });
  try {
    const outcome = await prisma.$transaction(
      (tx) => applyVerifiedTransfer(tx, provider!, transfer!),
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
    console.info("payment_webhook", { outcome, provider, orderCode: transfer.orderCode, transactionId: transfer.transactionId });
    if (outcome === "cancelled") return NextResponse.json({ success: false, outcome, message: "Order is cancelled; manual review is required." }, { status: 409 });
    if (outcome === "amount_mismatch") return NextResponse.json({ success: false, outcome, message: "Transfer amount does not match the order total." }, { status: 409 });
    if (outcome === "not_found") return NextResponse.json({ success: false, outcome, message: "Order was not found." }, { status: 404 });
    if (outcome === "not_payable") return NextResponse.json({ success: false, outcome, message: "Order is not eligible for this payment." }, { status: 409 });
    return NextResponse.json({ success: true, outcome }, { status: 200 });
  } catch (error) {
    console.error("payment_webhook", { outcome: "processing_error", provider, orderCode: transfer.orderCode, error: error instanceof Error ? error.message : "unknown" });
    return NextResponse.json({ error: "Unable to process payment notification." }, { status: 500 });
  }
}
