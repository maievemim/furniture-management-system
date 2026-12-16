import { useCallback, useEffect, useState } from 'react'
import { useSession } from '../../lib/useSession.js'
import { MIN_PASSWORD, changeOwnPassword, createAdmin, deleteAdmin, listAdmins, validatePassword } from '../../lib/admins.js'

const dateTime = (iso) =>
  iso ? new Date(iso).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : 'ยังไม่เคยเข้าใช้'

// /admin/admins เปลี่ยนรหัสผ่านของตัวเอง + เพิ่ม/ลบบัญชีผู้ดูแล
export default function Admins() {
  const { session } = useSession()
  const myId = session?.user.id
  const myEmail = session?.user.email ?? ''

  const [admins, setAdmins] = useState([])
  const [status, setStatus] = useState('loading')
  const [listError, setListError] = useState('')

  const load = useCallback(async () => {
    try {
      setAdmins(await listAdmins())
      setStatus('ready')
    } catch (err) {
      setListError(err.message)
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // ---------- เปลี่ยนรหัสผ่านของตัวเอง ----------
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [pwBusy, setPwBusy] = useState(false)
  const [pwError, setPwError] = useState('')
  const [pwNotice, setPwNotice] = useState('')

  async function onChangePassword(e) {
    e.preventDefault()
    setPwError('')
    setPwNotice('')
    const invalid = validatePassword(pw.next, pw.confirm)
    if (invalid) return setPwError(invalid)
    setPwBusy(true)
    try {
      await changeOwnPassword(myEmail, pw.current, pw.next)
      setPw({ current: '', next: '', confirm: '' })
      setPwNotice('เปลี่ยนรหัสผ่านแล้ว ครั้งหน้าให้เข้าสู่ระบบด้วยรหัสใหม่')
    } catch (err) {
      setPwError(err.message)
    } finally {
      setPwBusy(false)
    }
  }

  // ---------- เพิ่มผู้ดูแล ----------
  const [form, setForm] = useState({ email: '', password: '', confirm: '' })
  const [addBusy, setAddBusy] = useState(false)
  const [addError, setAddError] = useState('')
  const [notice, setNotice] = useState('')

  async function onAdd(e) {
    e.preventDefault()
    setAddError('')
    setNotice('')
    const invalid = validatePassword(form.password, form.confirm)
    if (invalid) return setAddError(invalid)
    setAddBusy(true)
    try {
      await createAdmin(form.email, form.password)
      setNotice(`เพิ่มผู้ดูแล ${form.email.trim().toLowerCase()} แล้ว`)
      setForm({ email: '', password: '', confirm: '' })
      await load()
    } catch (err) {
      setAddError(err.message)
    } finally {
      setAddBusy(false)
    }
  }

  async function onDelete(a) {
    if (!window.confirm(`ลบบัญชีผู้ดูแล ${a.email} ใช่หรือไม่? บัญชีนี้จะเข้าสู่ระบบไม่ได้อีก`)) return
    setNotice('')
    setListError('')
    try {
      await deleteAdmin(a.id)
      setAdmins((list) => list.filter((x) => x.id !== a.id))
      setNotice(`ลบผู้ดูแล ${a.email} แล้ว`)
    } catch (err) {
      setListError(err.message)
    }
  }

  return (
    <div data-testid="admin-admins">
      <h1>จัดการผู้ดูแล</h1>

      <form className="panel admin-form admin-section" onSubmit={onChangePassword} data-testid="change-password-form">
        <h2>เปลี่ยนรหัสผ่านของฉัน</h2>
        <p className="muted">บัญชี {myEmail}</p>
        <label className="field">
          <span>รหัสผ่านปัจจุบัน</span>
          <input type="password" autoComplete="current-password" required value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} data-testid="pw-current" />
        </label>
        <div className="field-row field-row-2">
          <label className="field">
            <span>รหัสผ่านใหม่ (อย่างน้อย {MIN_PASSWORD} ตัว)</span>
            <input type="password" autoComplete="new-password" required value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} data-testid="pw-new" />
          </label>
          <label className="field">
            <span>ยืนยันรหัสผ่านใหม่</span>
            <input type="password" autoComplete="new-password" required value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} data-testid="pw-confirm" />
          </label>
        </div>
        {pwError && <p className="form-error" role="alert" data-testid="pw-error">{pwError}</p>}
        {pwNotice && <p className="notice" role="status" data-testid="pw-notice">{pwNotice}</p>}
        <button type="submit" className="btn" disabled={pwBusy} data-testid="pw-submit">
          {pwBusy ? 'กำลังบันทึก...' : 'เปลี่ยนรหัสผ่าน'}
        </button>
      </form>

      <h2>บัญชีผู้ดูแลทั้งหมด</h2>
      {status === 'loading' && <p className="muted">กำลังโหลด...</p>}
      {listError && <div className="alert" role="alert" data-testid="admins-error">{listError}</div>}
      {notice && <p className="notice" role="status" data-testid="admins-notice">{notice}</p>}

      {status === 'ready' && (
        <div className="panel table-scroll">
          <table className="table admin-table">
            <thead>
              <tr>
                <th>อีเมล</th>
                <th>สร้างเมื่อ</th>
                <th>เข้าใช้ล่าสุด</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {admins.map((a) => (
                <tr key={a.id} data-testid="admin-user-row">
                  <td>{a.email}{a.id === myId && <span className="muted"> (คุณ)</span>}</td>
                  <td>{dateTime(a.created_at)}</td>
                  <td>{dateTime(a.last_sign_in_at)}</td>
                  <td>
                    {a.id !== myId && (
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => onDelete(a)} data-testid="admin-user-delete">
                        ลบ
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <form className="panel admin-form admin-section" onSubmit={onAdd} data-testid="add-admin-form">
        <h2>เพิ่มผู้ดูแล</h2>
        <label className="field">
          <span>อีเมล</span>
          <input type="email" autoComplete="off" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} data-testid="new-admin-email" />
        </label>
        <div className="field-row field-row-2">
          <label className="field">
            <span>รหัสผ่าน (อย่างน้อย {MIN_PASSWORD} ตัว)</span>
            <input type="password" autoComplete="new-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} data-testid="new-admin-password" />
          </label>
          <label className="field">
            <span>ยืนยันรหัสผ่าน</span>
            <input type="password" autoComplete="new-password" required value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} data-testid="new-admin-confirm" />
          </label>
        </div>
        {addError && <p className="form-error" role="alert" data-testid="add-admin-error">{addError}</p>}
        <button type="submit" className="btn" disabled={addBusy} data-testid="add-admin-submit">
          {addBusy ? 'กำลังเพิ่ม...' : 'เพิ่มผู้ดูแล'}
        </button>
      </form>
    </div>
  )
}
