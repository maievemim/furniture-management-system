import { supabase, isSupabaseConfigured } from './supabase.js'

// จัดการบัญชีผู้ดูแล ผ่านฟังก์ชันในฐานข้อมูล admin_list_users / admin_create_user / admin_delete_user

const MISSING_FN = 'ระบบจัดการผู้ดูแลยังไม่พร้อม (ต้องรัน supabase/schema.sql ล่าสุด)'
export const MIN_PASSWORD = 8

function requireBackend() {
  if (!isSupabaseConfigured) throw new Error('ยังไม่ได้ตั้งค่าการเชื่อมต่อฐานข้อมูล')
}

function toThaiError(error, fallback) {
  console.error(error)
  if (error.code === 'PGRST202') return new Error(MISSING_FN)
  if (error.code === 'P0001') return new Error(error.message) // ข้อความภาษาไทยจาก raise exception
  return new Error(fallback)
}

export function validatePassword(password, confirm) {
  if (password.length < MIN_PASSWORD) return `รหัสผ่านต้องมีอย่างน้อย ${MIN_PASSWORD} ตัวอักษร`
  if (password !== confirm) return 'ยืนยันรหัสผ่านไม่ตรงกัน'
  return ''
}

export async function listAdmins() {
  requireBackend()
  const { data, error } = await supabase.rpc('admin_list_users')
  if (error) throw toThaiError(error, 'โหลดรายชื่อผู้ดูแลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  return data ?? []
}

export async function createAdmin(email, password) {
  requireBackend()
  const { error } = await supabase.rpc('admin_create_user', { new_email: email.trim(), new_password: password })
  if (error) throw toThaiError(error, 'เพิ่มผู้ดูแลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
}

export async function deleteAdmin(id) {
  requireBackend()
  const { error } = await supabase.rpc('admin_delete_user', { target_id: id })
  if (error) throw toThaiError(error, 'ลบผู้ดูแลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
}

// เปลี่ยนรหัสผ่านของตัวเอง: ตรวจรหัสเดิมก่อน (updateUser ไม่ได้ตรวจให้)
export async function changeOwnPassword(email, currentPassword, newPassword) {
  requireBackend()
  const { error: signInError } = await supabase.auth.signInWithPassword({ email, password: currentPassword })
  if (signInError) {
    if (signInError.status === 400) throw new Error('รหัสผ่านปัจจุบันไม่ถูกต้อง')
    console.error(signInError)
    throw new Error('ตรวจสอบรหัสผ่านไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) {
    console.error(error)
    if (error.code === 'same_password') throw new Error('รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสเดิม')
    if (error.code === 'weak_password') throw new Error('รหัสผ่านใหม่ง่ายเกินไป กรุณาตั้งให้ยากขึ้น')
    throw new Error('เปลี่ยนรหัสผ่านไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  }
}
