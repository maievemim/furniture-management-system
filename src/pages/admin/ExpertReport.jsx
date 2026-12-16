import { useEffect, useMemo, useState } from 'react'
import { IOC_PARTS, IOC_PASS, fetchIocReviews, summarizeIoc } from '../../lib/survey.js'

const f2 = (v) => (Number.isFinite(v) ? v.toFixed(2) : '—')
const TARGET = 3

// /admin/expert ผลการตรวจ IOC ของแบบสอบถามโดยผู้เชี่ยวชาญ
// IOC = ΣR / N (R = คะแนน +1/0/-1 ของผู้เชี่ยวชาญแต่ละท่าน, N = จำนวนผู้เชี่ยวชาญ) · ≥ 0.50 ใช้ได้
export default function ExpertReport() {
  const [reviews, setReviews] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    fetchIocReviews()
      .then((rows) => {
        if (cancelled) return
        setReviews(rows)
        setStatus('ready')
      })
      .catch((err) => {
        if (cancelled) return
        setError(err.message)
        setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const summary = useMemo(() => summarizeIoc(reviews), [reviews])
  const total = summary.items.length

  function downloadCsv() {
    const header = ['ข้อ', 'ข้อคำถาม', '+1', '0', '-1', 'รวม (ΣR)', 'IOC', 'ผลการพิจารณา', 'ข้อเสนอแนะ']
    const rows = summary.items.map((it) => [
      it.code, it.text, it.plus, it.zero, it.minus, it.sum, f2(it.ioc), it.pass ? 'ใช้ได้' : 'ปรับปรุง',
      it.suggestions.map((s) => (s.name ? `${s.name}: ${s.text}` : s.text)).join(' | '),
    ])
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const csv = '﻿' + [header, ...rows].map((r) => r.map(esc).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `ผล IOC-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="admin-page" data-testid="expert-report">
      <div className="page-head">
        <h1>ผลการตรวจ IOC โดยผู้เชี่ยวชาญ</h1>
        {status === 'ready' && summary.count > 0 && (
          <div className="btn-row no-print">
            <button type="button" className="btn btn-outline" onClick={() => window.print()} data-testid="report-print">
              พิมพ์ / บันทึก PDF
            </button>
            <button type="button" className="btn btn-outline" onClick={downloadCsv} data-testid="ioc-csv">ดาวน์โหลด CSV</button>
          </div>
        )}
      </div>
      <ShareLink />
      {status === 'loading' && <p className="muted">กำลังโหลด...</p>}
      {status === 'error' && <div className="alert" role="alert">{error}</div>}
      {status === 'ready' && (
        <>
          <div className="stats">
            <div className="panel stat" data-testid="survey-count">
              <span className="muted small">จำนวนผู้เชี่ยวชาญ</span>
              <strong className="stat-value">{summary.count} <span className="stat-unit">/ {TARGET} ท่าน</span></strong>
            </div>
            <div className="panel stat" data-testid="ioc-passed">
              <span className="muted small">ข้อที่ใช้ได้ (IOC ≥ {IOC_PASS.toFixed(2)})</span>
              <strong className="stat-value">{summary.count ? summary.passed : '—'} <span className="stat-unit">/ {total} ข้อ</span></strong>
            </div>
            <div className="panel stat">
              <span className="muted small">ข้อที่ต้องปรับปรุง</span>
              <strong className="stat-value">{summary.count ? total - summary.passed : '—'} <span className="stat-unit">ข้อ</span></strong>
            </div>
          </div>

          {summary.count === 0 ? (
            <p className="muted panel">ยังไม่มีผู้เชี่ยวชาญส่งแบบประเมิน IOC</p>
          ) : (
            <div className="panel table-scroll">
              <h2 className="panel-title">ผลรายข้อ</h2>
              <table className="table survey-table ioc-table" data-testid="ioc-table">
                <thead>
                  <tr>
                    <th>ข้อคำถาม</th>
                    <th className="num">+1</th>
                    <th className="num">0</th>
                    <th className="num">-1</th>
                    <th className="num">รวม</th>
                    <th className="num">IOC</th>
                    <th>ผลการพิจารณา</th>
                  </tr>
                </thead>
                {IOC_PARTS.map((part, pi) => (
                  <tbody key={part.title}>
                    <tr className="row-group">
                      <th colSpan={7}>{part.title}</th>
                    </tr>
                    {summary.items
                      .filter((it) => it.part === pi)
                      .map((it) => (
                        <tr key={it.no} data-testid="ioc-row">
                          <td>
                            {it.code} {it.text}
                            {it.suggestions.map((s, k) => (
                              <div key={k} className="muted ioc-note">💬 {s.name ? `${s.name}: ` : ''}{s.text}</div>
                            ))}
                          </td>
                          <td className="num">{it.plus}</td>
                          <td className="num">{it.zero}</td>
                          <td className="num">{it.minus}</td>
                          <td className="num">{it.sum}</td>
                          <td className="num">{f2(it.ioc)}</td>
                          <td className={it.pass ? 'ioc-pass' : 'ioc-fail'}>{it.pass ? 'ใช้ได้' : 'ปรับปรุง'}</td>
                        </tr>
                      ))}
                  </tbody>
                ))}
              </table>
              <p className="muted">
                IOC = ΣR / N (N = จำนวนผู้เชี่ยวชาญ) · ข้อที่ได้ IOC ตั้งแต่ {IOC_PASS.toFixed(2)} ขึ้นไป ใช้ได้ · ต่ำกว่านั้นควรปรับปรุงข้อคำถาม
              </p>
            </div>
          )}

          {summary.count > 0 && (
            <div className="panel table-scroll">
              <h2 className="panel-title">รายชื่อผู้เชี่ยวชาญ</h2>
              <table className="table">
                <thead>
                  <tr>
                    <th>ลำดับ</th>
                    <th>ชื่อ-นามสกุล</th>
                    <th>ตำแหน่ง / สังกัด</th>
                    <th>วันที่ประเมิน</th>
                    <th>ข้อเสนอแนะต่อทั้งฉบับ</th>
                  </tr>
                </thead>
                <tbody>
                  {[...reviews].reverse().map((r, i) => (
                    <tr key={r.id}>
                      <td>{i + 1}</td>
                      <td>{r.reviewer_name ?? <span className="muted">ไม่ระบุ</span>}</td>
                      <td>{r.position ?? <span className="muted">ไม่ระบุ</span>}</td>
                      <td>{new Date(r.created_at).toLocaleDateString('th-TH', { dateStyle: 'medium' })}</td>
                      <td>{r.comment ?? <span className="muted">—</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}

// ลิงก์แบบประเมิน IOC สำหรับส่งให้ผู้เชี่ยวชาญ (หน้า /expert ไม่อยู่ในเมนูหลัก)
function ShareLink() {
  const url = `${window.location.origin}/expert`
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  return (
    <div className="panel share-box no-print" data-testid="expert-link">
      <p className="small">ส่งลิงก์นี้ให้ผู้เชี่ยวชาญ {TARGET} ท่าน ตรวจความสอดคล้องของข้อคำถามในแบบสอบถามความพึงพอใจ (IOC)</p>
      <input readOnly value={url} onFocus={(e) => e.target.select()} />
      <div className="btn-row">
        <button type="button" className="btn btn-sm" onClick={copy}>{copied ? 'คัดลอกแล้ว ✓' : 'คัดลอกลิงก์'}</button>
        <a className="btn btn-sm btn-outline" href="/expert" target="_blank" rel="noreferrer">เปิดแบบประเมิน</a>
      </div>
    </div>
  )
}
