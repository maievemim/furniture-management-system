import { useState } from 'react'
import { Link } from 'react-router-dom'
import { IOC_ITEMS, IOC_PARTS, IOC_SCALE, SYSTEM_NAME, submitIocReview } from '../lib/survey.js'

// /expert แบบประเมินดัชนีความสอดคล้องของข้อคำถามกับวัตถุประสงค์ (IOC) สำหรับผู้เชี่ยวชาญ
// ผู้เชี่ยวชาญตรวจแบบสอบถามความพึงพอใจ (/survey) ทุกข้อ ให้ +1 / 0 / -1 พร้อมข้อเสนอแนะรายข้อ
// ไม่อยู่ในเมนูหลัก ทีมส่งลิงก์ให้ผู้เชี่ยวชาญโดยตรง (ลิงก์อยู่ในหน้าแอดมิน /admin/expert)
export default function ExpertReview() {
  const [reviewerName, setReviewerName] = useState('')
  const [position, setPosition] = useState('')
  const [ratings, setRatings] = useState(() => Array(IOC_ITEMS.length).fill(null))
  const [suggestions, setSuggestions] = useState(() => Array(IOC_ITEMS.length).fill(''))
  const [comment, setComment] = useState('')
  const [status, setStatus] = useState('idle') // idle | sending | done
  const [error, setError] = useState('')

  const answered = ratings.filter((v) => v !== null).length
  const setAt = (setter, i, v) => setter((arr) => arr.map((x, j) => (j === i ? v : x)))

  async function onSubmit(e) {
    e.preventDefault()
    const missing = ratings.findIndex((v) => v === null)
    if (missing >= 0) {
      setError(`กรุณาพิจารณาให้ครบทุกข้อ (ยังไม่ได้พิจารณาข้อ ${IOC_ITEMS[missing].no})`)
      document.getElementById(`ioc-${missing + 1}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    setError('')
    setStatus('sending')
    try {
      await submitIocReview({ reviewerName, position, ratings, suggestions, comment })
      setStatus('done')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setError(err.message)
      setStatus('idle')
    }
  }

  if (status === 'done') {
    return (
      <section className="survey-done panel" data-testid="expert-done">
        <p className="eyebrow">ส่งเรียบร้อยแล้ว</p>
        <h1>ขอบพระคุณที่สละเวลาพิจารณา</h1>
        <p className="muted">ข้อเสนอแนะของท่านจะถูกนำไปปรับปรุงแบบสอบถามให้สมบูรณ์ยิ่งขึ้น</p>
        <div className="btn-row center">
          <Link to="/" className="btn btn-pill">กลับหน้าแรก</Link>
        </div>
      </section>
    )
  }

  return (
    <section className="survey ioc">
      <div className="page-intro">
        <p className="eyebrow">สำหรับผู้เชี่ยวชาญ</p>
        <h1>แบบประเมินดัชนีความสอดคล้องของข้อคำถามกับวัตถุประสงค์ (IOC)</h1>
        <p className="muted">เรื่อง {SYSTEM_NAME}</p>
      </div>

      <div className="panel survey-section ioc-guide">
        <h2 className="panel-title">คำชี้แจง</h2>
        <ol>
          <li>
            แบบสอบถามฉบับนี้มีวัตถุประสงค์เพื่อตรวจสอบความตรงเชิงเนื้อหา (Content Validity) โดยวิเคราะห์ดัชนีความสอดคล้อง
            (Index of Item-Objective Congruence; IOC) ของข้อคำถามกับวัตถุประสงค์ของการวิจัย
            และนำข้อเสนอแนะของผู้เชี่ยวชาญไปปรับปรุงแบบสอบถามให้สมบูรณ์ยิ่งขึ้น
          </li>
          <li>แบบสอบถามมี 3 ส่วน: ข้อมูลทั่วไปของผู้ตอบแบบสอบถาม, ความพึงพอใจที่มีต่อระบบ และข้อเสนอแนะเพิ่มเติม</li>
          <li>โปรดพิจารณาแต่ละข้อคำถามว่าสอดคล้องกับวัตถุประสงค์ของการวิจัยหรือไม่ แล้วเลือกคะแนนที่ตรงกับความคิดเห็นของท่าน</li>
        </ol>
        <h3 className="survey-group-title">เกณฑ์การให้คะแนน</h3>
        <ul className="ioc-scale">
          {IOC_SCALE.map((s) => (
            <li key={s.value}>
              <strong>{s.label}</strong> {s.hint}
            </li>
          ))}
        </ul>
      </div>

      <form onSubmit={onSubmit} noValidate data-testid="expert-form">
        <div className="panel survey-section">
          <h2 className="panel-title">ข้อมูลผู้เชี่ยวชาญ (ไม่บังคับ)</h2>
          <div className="field-row field-row-2">
            <label className="field">
              <span>ชื่อ-นามสกุล</span>
              <input value={reviewerName} maxLength={100} onChange={(e) => setReviewerName(e.target.value)} data-testid="expert-name" />
            </label>
            <label className="field">
              <span>ตำแหน่ง / สังกัด</span>
              <input value={position} maxLength={150} onChange={(e) => setPosition(e.target.value)} data-testid="expert-position" />
            </label>
          </div>
          <p className="muted">ข้อมูลนี้เห็นได้เฉพาะผู้ดูแลระบบ ใช้สำหรับอ้างอิงในรายงานโครงงาน</p>
        </div>

        {IOC_PARTS.map((part, pi) => (
          <div key={part.title} className="panel survey-section">
            <h2 className="panel-title">{part.title}</h2>
            <p className="muted">วัตถุประสงค์: {part.purpose}</p>
            <ol className="survey-list">
              {IOC_ITEMS.filter((it) => it.part === pi).map((it, k, list) => {
                const i = it.no - 1
                const newGroup = it.group && it.group !== list[k - 1]?.group
                return (
                  <li key={it.no} className="survey-q ioc-q" id={`ioc-${it.no}`} data-testid="ioc-item">
                    {newGroup && <h3 className="survey-group-title">{it.group}</h3>}
                    <p className="survey-q-text">
                      <span className="survey-q-no">{it.code}</span> {it.text}
                    </p>
                    {it.options && <p className="muted ioc-options">ตัวเลือก: {it.options.join(' / ')}</p>}
                    <div className="rating ioc-rating" role="radiogroup" aria-label={`ข้อ ${it.code} ${it.text}`}>
                      {IOC_SCALE.map(({ value, label, hint }) => (
                        <label key={value} className={`rating-opt${ratings[i] === value ? ' is-on' : ''}`} title={hint}>
                          <input type="radio" name={`ioc${it.no}`} value={value} checked={ratings[i] === value} onChange={() => setAt(setRatings, i, value)} />
                          <span className="rating-num">{label}</span>
                        </label>
                      ))}
                    </div>
                    <input
                      className="ioc-suggest"
                      placeholder="ข้อเสนอแนะ (ถ้ามี)"
                      aria-label={`ข้อเสนอแนะข้อ ${it.code}`}
                      maxLength={500}
                      value={suggestions[i]}
                      onChange={(e) => setAt(setSuggestions, i, e.target.value)}
                    />
                  </li>
                )
              })}
            </ol>
          </div>
        ))}

        <div className="panel survey-section">
          <label className="field">
            <span className="panel-title">ข้อเสนอแนะเพิ่มเติมต่อแบบสอบถามทั้งฉบับ (ไม่บังคับ)</span>
            <textarea rows={4} maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} data-testid="survey-comment" />
          </label>
        </div>

        <div className="survey-submit">
          <p className="muted" data-testid="survey-progress">
            พิจารณาแล้ว {answered} / {IOC_ITEMS.length} ข้อ
          </p>
          {error && <p className="form-error" role="alert" data-testid="survey-error">{error}</p>}
          <button type="submit" className="btn btn-pill" disabled={status === 'sending'} data-testid="survey-submit">
            {status === 'sending' ? 'กำลังส่ง...' : 'ส่งแบบประเมิน'}
          </button>
        </div>
      </form>
    </section>
  )
}
