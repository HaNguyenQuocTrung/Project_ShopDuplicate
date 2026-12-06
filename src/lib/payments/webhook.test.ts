import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { Prisma } from "@prisma/client";
import {
  applyVerifiedTransfer,
  normalizePayOSTransfer,
  normalizeSePayTransfer,
  verifyPayOSSignature,
  verifySePayAuthorization,
  type NormalizedTransfer,
} from "./webhook";

const secret = "test-only-sepay-secret";
const checksumKey = "test-only-payos-checksum";
const orderCode = "OD261207ABC123";
const transfer: NormalizedTransfer = { orderCode, amount: 125000, transactionId: "bank-ref-001", paidAt: new Date("2026-12-07T00:00:00.000Z") };

function transactionMock(initialStatus = "PENDING", initialPaymentStatus = "PENDING", total = 125000) {
  const state = { status: initialStatus, paymentStatus: initialPaymentStatus, total, paymentStatusSaved: initialPaymentStatus, transactionRef: null as string | null, paidAt: null as Date | null };
  const tx = {
    order: {
      findUnique: async () => state.status === "MISSING" ? null : ({ id: "order-1", orderCode, status: state.status, paymentStatus: state.paymentStatus, paymentMethod: "BANK_TRANSFER", total: state.total, payment: { amount: state.total } }),
      updateMany: async ({ where, data }: { where: { status: string; paymentStatus: string }; data: { status: string; paymentStatus: string; paidAt: Date } }) => {
        if (state.status !== where.status || state.paymentStatus !== where.paymentStatus) return { count: 0 };
        state.status = data.status;
        state.paymentStatus = data.paymentStatus;
        state.paidAt = data.paidAt;
        return { count: 1 };
      },
    },
    payment: {
      update: async ({ data }: { data: { status: string; transactionRef: string; paidAt: Date } }) => {
        state.paymentStatusSaved = data.status;
        state.transactionRef = data.transactionRef;
        state.paidAt = data.paidAt;
      },
    },
  };
  return { state, tx: tx as unknown as Prisma.TransactionClient };
}

test("rejects missing or incorrect SePay authorization", () => {
  assert.equal(verifySePayAuthorization(new Request("https://store.test", { headers: { authorization: "Apikey wrong" } }), secret), false);
  assert.equal(verifySePayAuthorization(new Request("https://store.test"), secret), false);
  assert.equal(verifySePayAuthorization(new Request("https://store.test", { headers: { authorization: `Apikey ${secret}` } }), secret), true);
});

test("verifies PayOS HMAC and rejects invalid signatures", () => {
  const data = { amount: 125000, description: orderCode, reference: "payos-ref" };
  const canonical = Object.keys(data).sort().map((key) => `${key}=${data[key as keyof typeof data]}`).join("&");
  const signature = createHmac("sha256", checksumKey).update(canonical).digest("hex");
  assert.equal(verifyPayOSSignature(data, signature, checksumKey), true);
  assert.equal(verifyPayOSSignature(data, "0".repeat(64), checksumKey), false);
  const nullableData = { amount: 125000, description: orderCode, optional: null };
  const nullableCanonical = "amount=125000&description=" + orderCode + "&optional=";
  const nullableSignature = createHmac("sha256", checksumKey).update(nullableCanonical).digest("hex");
  assert.equal(verifyPayOSSignature(nullableData, nullableSignature, checksumKey), true);
});

test("normalizes inbound SePay and PayOS VietQR transfers", () => {
  assert.equal(normalizeSePayTransfer({ transferType: "OUT", transferAmount: 125000, content: orderCode, id: 7 }), null);
  assert.equal(normalizeSePayTransfer({ transferType: "IN", transferAmount: 125000, content: `Thanh toan ${orderCode}`, referenceCode: "sepay-ref" })?.orderCode, orderCode);
  assert.equal(normalizePayOSTransfer({ code: "00", success: true, data: { amount: 125000, description: orderCode, reference: "payos-ref" } })?.transactionId, "payos-ref");
});

test("transitions a pending bank-transfer order to PAID without inventory operations", async () => {
  const { state, tx } = transactionMock();
  assert.equal(await applyVerifiedTransfer(tx, "sepay", transfer), "paid");
  assert.equal(state.status, "PAID");
  assert.equal(state.paymentStatusSaved, "PAID");
  assert.equal(state.transactionRef, "sepay:bank-ref-001");
  assert.equal(state.paidAt?.toISOString(), transfer.paidAt.toISOString());
});

test("duplicate webhook is idempotent and does not update payment twice", async () => {
  const { state, tx } = transactionMock();
  assert.equal(await applyVerifiedTransfer(tx, "sepay", transfer), "paid");
  assert.equal(await applyVerifiedTransfer(tx, "sepay", transfer), "already_paid");
  assert.equal(state.transactionRef, "sepay:bank-ref-001");
});

test("does not pay cancelled orders or orders with a mismatched amount", async () => {
  const cancelled = transactionMock("CANCELLED");
  assert.equal(await applyVerifiedTransfer(cancelled.tx, "sepay", transfer), "cancelled");
  const mismatch = transactionMock("PENDING", "PENDING", 125001);
  assert.equal(await applyVerifiedTransfer(mismatch.tx, "sepay", transfer), "amount_mismatch");
  assert.equal(mismatch.state.status, "PENDING");
});
