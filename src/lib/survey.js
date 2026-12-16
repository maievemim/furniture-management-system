import { supabase, isSupabaseConfigured } from './supabase.js'

// ส่ง/โหลดผลแบบสอบถามและแบบประเมิน IOC (คำถามและสูตรคำนวณอยู่ใน surveyForms.js)
import { DEMOGRAPHICS, OPEN_QUESTIONS, SATISFACTION } from './surveyForms.js'
export {
  SYSTEM_NAME,
  DEMOGRAPHICS,
  SATISFACTION,
  OPEN_QUESTIONS,
  IOC_SCALE,
  IOC_PASS,
  IOC_PARTS,
  IOC_ITEMS,
  summarizeIoc,
  flattenQuestions,
  scaleOf,
  interpretMean,
  meanSd,
  summarize,
} from './surveyForms.js'

async function insertRow(table, row) {
  if (!isSupabaseConfigured) throw new Error('ยังไม่ได้ตั้งค่าการเชื่อมต่อฐานข้อมูล')
  const { error } = await supabase.from(table).insert(row)
  if (error) {
    console.error(error)
    throw new Error('ส่งแบบประเมินไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
  }
}

// แอดมินเท่านั้น (RLS อนุญาตให้ผู้ที่ล็อกอินอ่าน)
async function fetchRows(table, columns) {
  const { data, error } = await supabase.from(table).select(columns).order('created_at', { ascending: false })
  if (error) {
    console.error(error)
    throw new Error('โหลดผลประเมินไม่สำเร็จ กรุณาลองใหม่อีกครั้ง (ตรวจว่ารัน supabase/schema.sql ล่าสุดแล้ว)')
  }
  return data ?? []
}

export function submitSurvey({ info, scores, answers }) {
  return insertRow(SATISFACTION.table, {
    ...Object.fromEntries(DEMOGRAPHICS.map((d) => [d.field, info[d.field]])),
    scores,
    ...Object.fromEntries(OPEN_QUESTIONS.map((q) => [q.field, answers[q.field]?.trim() || null])),
  })
}

export function fetchSurveyResponses() {
  const cols = ['id', ...DEMOGRAPHICS.map((d) => d.field), 'scores', ...OPEN_QUESTIONS.map((q) => q.field), 'created_at']
  return fetchRows(SATISFACTION.table, cols.join(', '))
}

export const IOC_TABLE = 'ioc_reviews'

export function submitIocReview({ reviewerName, position, ratings, suggestions, comment }) {
  return insertRow(IOC_TABLE, {
    reviewer_name: reviewerName.trim() || null,
    position: position.trim() || null,
    ratings,
    suggestions: suggestions.map((t) => t.trim() || null),
    comment: comment.trim() || null,
  })
}

export function fetchIocReviews() {
  return fetchRows(IOC_TABLE, 'id, reviewer_name, position, ratings, suggestions, comment, created_at')
}
