import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DEMOGRAPHICS, OPEN_QUESTIONS, SATISFACTION, SYSTEM_NAME, flattenQuestions, submitSurvey } from '../lib/survey.js'
import RatingQuestions, { firstUnanswered } from '../components/RatingQuestions.jsx'

const QUESTION_COUNT = flattenQuestions(SATISFACTION.groups).length

// แบบสอบถามความพึงพอใจของผู้ใช้งาน 3 ส่วน (ไม่ต้องล็อกอิน ไม่เก็บชื่อหรือข้อมูลติดต่อ)
export default function Survey() {
  const [info, setInfo] = useState({}) // ส่วนที่ 1: field → ตัวเลือก
  const [scores, setScores] = useState(() => Array(QUESTION_COUNT).fill(0))
  const [answers, setAnswers] = useState({}) // ส่วนที่ 3: field → ข้อความ
  const [status, setStatus] = useState('idle') // idle | sending | done
  const [error, setError] = useState('')

  const answered = scores.filter(Boolean).length

  function setScore(i, v) {
    setScores((s) => s.map((x, j) => (j === i ? v : x)))
  }

  async function onSubmit(e) {
    e.preventDefault()
    const missingInfo = DEMOGRAPHICS.find((d) => !info[d.field])
    if (missingInfo) {
      setError(`กรุณากรอกข้อมูลทั่วไปให้ครบ (ยังไม่ได้ตอบ "${missingInfo.label}")`)
      document.getElementById(`info-${missingInfo.field}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    const missing = firstUnanswered(scores)
    if (missing) {
      setError(`กรุณาให้คะแนนให้ครบทุกข้อ (ยังไม่ได้ตอบข้อ ${missing})`)
      return
    }
    setError('')
    setStatus('sending')
    try {
      await submitSurvey({ info, scores, answers })
      setStatus('done')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setError(err.message)
      setStatus('idle')
    }
  }

  if (status === 'done') {
    return (
      <section className="survey-done panel" data-testid="survey-done">
        <p className="eyebrow">ส่งเรียบร้อยแล้ว</p>
        <h1>ขอบคุณที่ร่วมประเมิน</h1>
        <p className="muted">ความคิดเห็นของคุณจะถูกนำไปปรับปรุงระบบให้ดียิ่งขึ้น</p>
        <div className="btn-row center">
          <Link to="/" className="btn btn-pill">กลับหน้าแรก</Link>
        </div>
      </section>
    )
  }

  return (
    <section className="survey">
      <div className="page-intro">
        <p className="eyebrow">สำหรับผู้ทดลองใช้งาน</p>
        <h1>แบบประเมินความพึงพอใจ</h1>
        <p className="muted">
          ที่มีต่อ{SYSTEM_NAME} · มี 3 ส่วน ใช้เวลาประมาณ 5 นาที · ไม่เก็บชื่อหรือข้อมูลติดต่อ
        </p>
      </div>

      <form onSubmit={onSubmit} noValidate data-testid="survey-form">
        <fieldset className="panel survey-section">
          <legend className="panel-title">ส่วนที่ 1 ข้อมูลทั่วไปของผู้ตอบแบบสอบถาม</legend>
          {DEMOGRAPHICS.map((d, i) => (
            <ChoiceGroup
              key={d.field}
              id={`info-${d.field}`}
              label={`${i + 1}. ${d.label}`}
              name={d.field}
              options={d.options}
              value={info[d.field] ?? ''}
              onChange={(v) => setInfo((x) => ({ ...x, [d.field]: v }))}
            />
          ))}
        </fieldset>

        <div className="panel survey-section">
          <h2 className="panel-title">ส่วนที่ 2 ความพึงพอใจที่มีต่อ{SYSTEM_NAME}</h2>
          <RatingQuestions form={SATISFACTION} scores={scores} onChange={setScore} />
        </div>

        <div className="panel survey-section">
          <h2 className="panel-title">ส่วนที่ 3 ข้อเสนอแนะเพิ่มเติม (ไม่บังคับ)</h2>
          {OPEN_QUESTIONS.map((q, i) => (
            <label key={q.field} className="field">
              <span>1.{i + 1} {q.label}</span>
              <textarea
                rows={3}
                maxLength={1000}
                value={answers[q.field] ?? ''}
                onChange={(e) => setAnswers((x) => ({ ...x, [q.field]: e.target.value }))}
                data-testid={`survey-${q.field}`}
              />
            </label>
          ))}
        </div>

        <div className="survey-submit">
          <p className="muted small" data-testid="survey-progress">
            ตอบแล้ว {answered} / {QUESTION_COUNT} ข้อ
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

function ChoiceGroup({ id, label, name, options, value, onChange }) {
  return (
    <div className="choice-group" id={id} role="radiogroup" aria-label={label} data-testid={id}>
      <span className="choice-label">{label}</span>
      <div className="choices">
        {options.map((opt) => (
          <label key={opt} className={`chip${value === opt ? ' is-on' : ''}`}>
            <input type="radio" name={name} value={opt} checked={value === opt} onChange={() => onChange(opt)} />
            {opt}
          </label>
        ))}
      </div>
    </div>
  )
}
