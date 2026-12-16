import { DEMOGRAPHICS, OPEN_QUESTIONS, SATISFACTION, fetchSurveyResponses } from '../../lib/survey.js'
import EvaluationReport from './EvaluationReport.jsx'

const nf = new Intl.NumberFormat('th-TH')
const INFO = DEMOGRAPHICS.map((d) => ({ label: d.label, field: d.field }))

// /admin/survey ผลประเมินความพึงพอใจของผู้ใช้งาน (วัตถุประสงค์ข้อ 2.3 กลุ่มตัวอย่าง 30 คน)
export default function SurveyReport() {
  return (
    <EvaluationReport
      title="ผลประเมินความพึงพอใจ"
      form={SATISFACTION}
      fetchRows={fetchSurveyResponses}
      infoColumns={INFO}
      unit="คน"
      target={30}
      emptyText="ยังไม่มีผู้ตอบแบบประเมิน ส่งลิงก์ /survey ให้กลุ่มตัวอย่างหลังทดลองใช้ระบบ"
      textFields={OPEN_QUESTIONS}
      extra={(responses) => (
        <div className="survey-demo">
          {DEMOGRAPHICS.map((d) => (
            <Breakdown key={d.field} title={d.label} field={d.field} options={d.options} responses={responses} />
          ))}
        </div>
      )}
    />
  )
}

function Breakdown({ title, field, options, responses }) {
  const total = responses.length || 1
  return (
    <div className="panel">
      <h2 className="panel-title">{title}</h2>
      <ul className="breakdown">
        {options.map((opt) => {
          const n = responses.filter((r) => r[field] === opt).length
          const pct = (n / total) * 100
          return (
            <li key={opt}>
              <span>{opt}</span>
              <span className="muted small">{nf.format(n)} คน ({pct.toFixed(1)}%)</span>
              <span className="meter"><span style={{ width: `${pct}%` }} /></span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
