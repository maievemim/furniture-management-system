import { supabase, isSupabaseConfigured } from './supabase.js'

// การสั่งซื้อ (เดโม ไม่มีการชำระเงินจริง) ผ่านฟังก์ชันในฐานข้อมูล place_order / get_order / simulate_payment

export { DEMO_BANK, ORDER_STATUS, PAYMENT_METHODS, paymentLabel, statusLabel, validateCheckout } from './checkout.js'

function requireBackend() {
  if (!isSupabaseConfigured) throw new Error('ยังไม่ได้ตั้งค่าการเชื่อมต่อฐานข้อมูล')
}

const MISSING_FN = 'ระบบสั่งซื้อยังไม่พร้อม (ผู้ดูแลต้องรัน supabase/schema.sql ล่าสุด)'

export async function placeOrder(form, items) {
  requireBackend()
  const customer = { ...form, phone: form.phone.replace(/[\s-]/g, ''), postal_code: form.postal_code.trim() }
  const { data, error } = await supabase.rpc('place_order', {
    customer,
    items: items.map((i) => ({ product_id: i.productId, qty: i.qty })),
  })
  if (error) {
    console.error(error)
    if (error.code === 'PGRST202') throw new Error(MISSING_FN)
    if (error.code === 'P0001') throw new Error(error.message)
    throw new Error('สั่งซื้อไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองใหม่อีกครั้ง')
  }
  return data // { id, total }
}

export async function getOrder(id) {
  requireBackend()
  const { data, error } = await supabase.rpc('get_order', { order_id: id })
  if (error) {
    console.error(error)
    if (error.code === 'PGRST202') throw new Error(MISSING_FN)
    if (error.code === '22P02') return null // id ไม่ใช่ uuid
    throw new Error('โหลดคำสั่งซื้อไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  }
  return data
}

export async function simulatePayment(id) {
  requireBackend()
  const { error } = await supabase.rpc('simulate_payment', { order_id: id })
  if (error) {
    console.error(error)
    throw new Error('จำลองการชำระเงินไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  }
}

// ---------- แอดมิน ----------
export async function fetchOrders() {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(qty, unit_price, products(sku, name))')
    .order('created_at', { ascending: false })
  if (error) {
    console.error(error)
    if (['42P01', 'PGRST205'].includes(error.code)) throw new Error(MISSING_FN)
    throw new Error('โหลดคำสั่งซื้อไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  }
  return data ?? []
}

export async function updateOrderStatus(id, status) {
  const { error } = await supabase.from('orders').update({ status }).eq('id', id)
  if (error) {
    console.error(error)
    throw new Error('เปลี่ยนสถานะไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  }
}
