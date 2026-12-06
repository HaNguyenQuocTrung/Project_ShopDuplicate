import { z } from "zod";

const vietnamPhone = /^(?:(?:\+84)|0)(?:3|5|7|8|9)\d{8}$/;
export const checkoutSchema = z.object({
  idempotencyKey: z.string().uuid(),
  recipientName: z.string().trim().min(2, "Vui lòng nhập họ tên.").max(100),
  recipientPhone: z.string().trim().regex(vietnamPhone, "Số điện thoại Việt Nam không hợp lệ."),
  province: z.string().trim().min(2, "Vui lòng nhập tỉnh/thành phố."),
  district: z.string().trim().min(2, "Vui lòng nhập quận/huyện."),
  ward: z.string().trim().min(2, "Vui lòng nhập phường/xã."),
  street: z.string().trim().min(5, "Vui lòng nhập địa chỉ cụ thể."),
  customerNote: z.string().trim().max(500).optional().default(""),
  couponCode: z.string().trim().max(40).optional().default(""),
  paymentMethod: z.enum(["COD", "BANK_TRANSFER"]),
  items: z.array(z.object({ variantId: z.string().min(1), quantity: z.number().int().min(1).max(50) })).min(1).max(50),
});
export const couponSchema = z.object({ code: z.string().trim().min(2).max(40), subtotal: z.number().int().nonnegative() });
