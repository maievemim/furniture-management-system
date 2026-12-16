// ข้อมูลและการตรวจฟอร์มสั่งซื้อ (ไม่เรียกฐานข้อมูล จึงใช้ใน test ได้โดยตรง)

export const PAYMENT_METHODS = [
  { key: 'transfer', label: 'โอนผ่านบัญชีธนาคาร', hint: 'โอนเข้าบัญชีของร้าน แล้วแจ้งชำระเงิน' },
  { key: 'promptpay', label: 'พร้อมเพย์', hint: 'สแกน QR พร้อมเพย์ด้วยแอปธนาคาร' },
  { key: 'cod', label: 'เก็บเงินปลายทาง', hint: 'ชำระเงินสดกับพนักงานตอนส่งสินค้า' },
]
export const paymentLabel = (key) => PAYMENT_METHODS.find((m) => m.key === key)?.label ?? key

export const ORDER_STATUS = {
  pending: 'รอชำระเงิน',
  paid: 'ชำระเงินแล้ว',
  shipped: 'จัดส่งแล้ว',
  cancelled: 'ยกเลิก',
}
// เก็บเงินปลายทางไม่ต้องรอชำระก่อน
export const statusLabel = (order) =>
  order.status === 'pending' && order.payment_method === 'cod' ? 'รอจัดส่ง (เก็บเงินปลายทาง)' : ORDER_STATUS[order.status] ?? order.status

// ข้อมูลบัญชีสำหรับเดโมเท่านั้น ไม่ใช่บัญชีจริงของร้าน
export const DEMO_BANK = { bank: 'ธนาคารตัวอย่าง', account: 'xxx-x-xxxxx-x', name: 'บจก. เรืองศิลป์เฟอร์นิแลนด์ (บัญชีตัวอย่าง)' }

// ตรวจข้อมูลที่อยู่จัดส่ง คืน { field: ข้อความ error }
export function validateCheckout(f) {
  const e = {}
  if (f.customer_name.trim().length < 2) e.customer_name = 'กรุณากรอกชื่อ-นามสกุล'
  if (!/^0[0-9]{8,9}$/.test(f.phone.replace(/[\s-]/g, ''))) e.phone = 'เบอร์โทรต้องเป็นตัวเลข 9–10 หลัก ขึ้นต้นด้วย 0'
  if (f.address_line.trim().length < 5) e.address_line = 'กรุณากรอกบ้านเลขที่ ถนน ซอย'
  if (!f.subdistrict.trim()) e.subdistrict = 'กรุณากรอกตำบล/แขวง'
  if (!f.district.trim()) e.district = 'กรุณากรอกอำเภอ/เขต'
  if (!f.province.trim()) e.province = 'กรุณากรอกจังหวัด'
  if (!/^[0-9]{5}$/.test(f.postal_code.trim())) e.postal_code = 'รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก'
  if (!PAYMENT_METHODS.some((m) => m.key === f.payment_method)) e.payment_method = 'กรุณาเลือกช่องทางชำระเงิน'
  return e
}
