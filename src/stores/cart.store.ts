"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { shopConfig } from "@/config/shop.public";

export type CartItem = {
  variantId: string;
  productId: string;
  name: string;
  variantName: string;
  sku: string;
  imageUrl: string;
  unitPrice: number;
  stock: number;
  availability: "IN_STOCK" | "PREORDER" | "OUT_OF_STOCK";
  quantity: number;
  attributes: { name: string; value: string }[];
};

type CartState = {
  items: CartItem[];
  isOpen: boolean;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clear: () => void;
  open: () => void;
  close: () => void;
};

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,
      addItem: (item, quantity = 1) =>
        set((state) => {
          if (item.availability === "OUT_OF_STOCK" || (item.availability !== "PREORDER" && item.stock < 1)) return state;
          const existing = state.items.find((entry) => entry.variantId === item.variantId);
          if (existing) {
            return {
              items: state.items.map((entry) =>
                entry.variantId === item.variantId
                  ? { ...entry, quantity: Math.min(entry.stock, entry.quantity + quantity) }
                  : entry,
              ),
              isOpen: true,
            };
          }
          return { items: [...state.items, { ...item, stock: item.availability === "PREORDER" ? Math.max(10, item.stock) : item.stock, quantity: Math.max(1, Math.min(item.availability === "PREORDER" ? Math.max(10, item.stock) : item.stock, quantity)) }], isOpen: true };
        }),
      setQuantity: (variantId, quantity) =>
        set((state) => ({
          items: state.items
            .map((item) => item.variantId === variantId ? { ...item, quantity: Math.min(item.stock, Math.max(1, quantity)) } : item),
        })),
      removeItem: (variantId) => set((state) => ({ items: state.items.filter((item) => item.variantId !== variantId) })),
      clear: () => set({ items: [] }),
      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
    }),
    {
      name: `cart-${shopConfig.shopSlug}`,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }) as CartState,
    },
  ),
);
