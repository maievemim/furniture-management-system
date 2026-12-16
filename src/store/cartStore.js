import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const MAX_QTY = 99

// ตะกร้าสินค้า (เดโม): เก็บแค่ productId + จำนวน ราคาดึงจากฐานข้อมูลทุกครั้ง (ห้ามเก็บราคาในตะกร้า)
// เก็บใน localStorage ของเครื่อง รีเฟรชหน้าแล้วตะกร้าไม่หาย
export const useCartStore = create(
  persist(
    (set) => ({
      items: [], // [{ productId, qty }]

      add: (productId, qty = 1) =>
        set((s) => {
          const found = s.items.find((i) => i.productId === productId)
          if (found) {
            return {
              items: s.items.map((i) =>
                i.productId === productId ? { ...i, qty: Math.min(MAX_QTY, i.qty + qty) } : i,
              ),
            }
          }
          return { items: [...s.items, { productId, qty: Math.min(MAX_QTY, qty) }] }
        }),

      setQty: (productId, qty) =>
        set((s) => ({
          items: s.items.map((i) =>
            i.productId === productId ? { ...i, qty: Math.max(1, Math.min(MAX_QTY, Math.round(qty) || 1)) } : i,
          ),
        })),

      remove: (productId) => set((s) => ({ items: s.items.filter((i) => i.productId !== productId) })),

      clear: () => set({ items: [] }),
    }),
    { name: 'furniture-cart' },
  ),
)

export const cartCount = (items) => items.reduce((n, i) => n + i.qty, 0)

// ยอดรวมจากราคาในฐานข้อมูล · products = Map/อ็อบเจกต์ id → product · สินค้าที่หายไปจากระบบไม่นับ
export function cartTotal(items, products) {
  return items.reduce((sum, i) => sum + (products[i.productId]?.price ?? 0) * i.qty, 0)
}
