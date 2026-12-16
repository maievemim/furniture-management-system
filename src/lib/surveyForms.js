// คำถามของแบบสอบถาม/แบบประเมิน IOC และสูตรคำนวณ (ไม่เรียกฐานข้อมูล จึงใช้ใน test ได้โดยตรง)

// แบบสอบถามความพึงพอใจ (ตามไฟล์ "แบบประเมิน ปอม.pdf" ที่ผ่านการตรวจ IOC)
//  - ส่วนที่ 1 ข้อมูลทั่วไป 6 ข้อ (DEMOGRAPHICS)
//  - ส่วนที่ 2 ความพึงพอใจ 20 ข้อ 4 ด้าน มาตราส่วนประมาณค่า 5 ระดับ (SATISFACTION)
//  - ส่วนที่ 3 ข้อเสนอแนะปลายเปิด 2 ข้อ (OPEN_QUESTIONS)
// ผู้เชี่ยวชาญตรวจความสอดคล้องของทุกข้อ (IOC) ที่หน้า /expert (IOC_ITEMS)
// ถ้าแก้จำนวนข้อหรือตัวเลือก ต้องแก้ check ของตาราง survey_responses / ioc_reviews ใน supabase/schema.sql ด้วย

export const SYSTEM_NAME = 'ระบบจำลองการจัดวางเฟอร์นิเจอร์เสมือนจริงผ่านเว็บไซต์'

export const DEMOGRAPHICS = [
  { field: 'gender', label: 'เพศ', options: ['ชาย', 'หญิง'] },
  { field: 'occupation', label: 'อาชีพ', options: ['นักเรียน/นักศึกษา', 'ข้าราชการ', 'พนักงานบริษัท', 'ธุรกิจส่วนตัว', 'อื่นๆ'] },
  { field: 'age_range', label: 'อายุ', options: ['ต่ำกว่า 18 ปี', '18–20 ปี', '21–30 ปี', '31 ปีขึ้นไป'] },
  { field: 'furniture_interest', label: 'ประเภทเฟอร์นิเจอร์ที่สนใจ', options: ['เก้าอี้', 'โต๊ะ', 'โซฟา', 'อื่นๆ'] },
  { field: 'arranged_before', label: 'ท่านเคยจัดวางเฟอร์นิเจอร์ภายในห้องด้วยตนเองหรือไม่', options: ['เคย', 'ไม่เคย'] },
  { field: 'used_similar_app', label: 'ท่านเคยใช้งานเว็บไซต์หรือแอปพลิเคชันจำลองการจัดวางเฟอร์นิเจอร์หรือไม่', options: ['เคย', 'ไม่เคย'] },
]

export const SATISFACTION = {
  key: 'satisfaction',
  table: 'survey_responses',
  // ระดับ 5 → 1
  levels: ['มากที่สุด', 'มาก', 'ปานกลาง', 'น้อย', 'น้อยที่สุด'],
  groups: [
    {
      title: 'ด้านการออกแบบ',
      questions: [
        'รูปแบบและขนาดตัวอักษรบนเว็บไซต์อ่านง่ายและชัดเจน',
        'สีของเว็บไซต์มีความเหมาะสมและสบายตา',
        'การจัดวางองค์ประกอบต่าง ๆ บนเว็บไซต์มีความเป็นระเบียบ',
        'รูปภาพเฟอร์นิเจอร์ที่แสดงบนเว็บไซต์มีความสวยงามและน่าสนใจ',
        'รูปแบบเว็บไซต์มีความเหมาะสมกับการจำลองการจัดวางเฟอร์นิเจอร์เสมือนจริง',
      ],
    },
    {
      title: 'ด้านการใช้งาน',
      questions: [
        'เว็บไซต์มีขั้นตอนการใช้งานที่ง่ายและไม่ซับซ้อน',
        'เมนูและปุ่มต่าง ๆ บนเว็บไซต์มีความชัดเจนและใช้งานได้สะดวก',
        'ผู้ใช้งานสามารถเลือกเฟอร์นิเจอร์และจัดวางเฟอร์นิเจอร์บนเว็บไซต์ได้ง่าย',
        'ผู้ใช้งานสามารถปรับเปลี่ยนตำแหน่งของเฟอร์นิเจอร์ได้สะดวก',
        'เว็บไซต์สามารถใช้งานได้สะดวกบนอุปกรณ์ที่รองรับ',
      ],
    },
    {
      title: 'ด้านการประมวลผลและการแสดงผล',
      questions: [
        'เว็บไซต์สามารถจำลองการจัดวางเฟอร์นิเจอร์เสมือนจริงภายในพื้นที่ห้องได้',
        'เว็บไซต์สามารถแสดงตำแหน่งการจัดวางเฟอร์นิเจอร์ได้ตามที่ผู้ใช้งานกำหนด',
        'การแสดงผลการจัดวางเฟอร์นิเจอร์มีความชัดเจนและเข้าใจง่าย',
        'ระบบสามารถประมวลผลการจัดวางเฟอร์นิเจอร์ได้อย่างถูกต้อง',
        'รูปแบบเฟอร์นิเจอร์และผลการจำลองการจัดวางที่แสดงบนเว็บไซต์มีความเหมาะสม',
      ],
    },
    {
      title: 'ด้านประโยชน์และความพึงพอใจ',
      questions: [
        'เว็บไซต์ช่วยให้ผู้ใช้งานเห็นภาพการจัดวางเฟอร์นิเจอร์ก่อนการใช้งานจริง',
        'เว็บไซต์ช่วยให้ผู้ใช้งานตัดสินใจเลือกตำแหน่งจัดวางเฟอร์นิเจอร์ได้ง่ายขึ้น',
        'เว็บไซต์ช่วยลดเวลาในการทดลองจัดวางเฟอร์นิเจอร์',
        'เว็บไซต์มีประโยชน์ต่อการวางแผนการจัดห้องหรือพื้นที่ใช้งาน',
        `โดยรวมผู้ใช้งานมีความพึงพอใจต่อ${SYSTEM_NAME}`,
      ],
    },
  ],
}

export const OPEN_QUESTIONS = [
  { field: 'impressed', label: `สิ่งที่ท่านประทับใจหรือเห็นว่าเป็นประโยชน์จาก${SYSTEM_NAME}` },
  { field: 'improve', label: `สิ่งที่ควรปรับปรุงหรือเพิ่มเติมใน${SYSTEM_NAME}` },
]

// ---------- IOC: ผู้เชี่ยวชาญตรวจความสอดคล้องของข้อคำถามกับวัตถุประสงค์ ----------
// คะแนน +1 สอดคล้อง · 0 ไม่แน่ใจ · -1 ไม่สอดคล้อง · IOC = ΣR / N · ≥ 0.50 ใช้ได้
export const IOC_SCALE = [
  { value: 1, label: '+1', hint: 'สอดคล้องกับวัตถุประสงค์การวิจัย ไม่ขัดจริยธรรม' },
  { value: 0, label: '0', hint: 'ไม่แน่ใจว่าวัดได้ตามวัตถุประสงค์การวิจัย' },
  { value: -1, label: '-1', hint: 'ไม่สอดคล้องกับวัตถุประสงค์การวิจัย ขัดจริยธรรม' },
]
export const IOC_PASS = 0.5

// ข้อที่ผู้เชี่ยวชาญตรวจทั้งหมด เรียงตามแบบสอบถาม: { no, part, code, text, options? }
export const IOC_PARTS = [
  {
    title: 'ส่วนที่ 1 ข้อมูลทั่วไปของผู้ตอบแบบสอบถาม',
    purpose: `เพื่อสอบถามข้อมูลทั่วไปของผู้ใช้งาน${SYSTEM_NAME} เพื่อนำข้อมูลไปใช้ประกอบการวิเคราะห์และพัฒนาระบบให้เหมาะสมกับความต้องการของผู้ใช้งาน`,
    items: DEMOGRAPHICS.map((d, i) => ({ code: String(i + 1), text: d.label, options: d.options })),
  },
  {
    title: `ส่วนที่ 2 ความพึงพอใจที่มีต่อ${SYSTEM_NAME}`,
    purpose: `เพื่อสอบถามความพึงพอใจของผู้ใช้งานที่มีต่อ${SYSTEM_NAME}`,
    items: SATISFACTION.groups.flatMap((g, gi) =>
      g.questions.map((text, qi) => ({ code: `${gi + 1}.${qi + 1}`, text, group: `${gi + 1}. ${g.title}` })),
    ),
  },
  {
    title: 'ส่วนที่ 3 ข้อเสนอแนะเพิ่มเติม',
    purpose: 'ข้อคำถามปลายเปิด เพื่อรับข้อเสนอแนะเพิ่มเติมจากผู้ใช้งาน',
    items: OPEN_QUESTIONS.map((q, i) => ({ code: `1.${i + 1}`, text: q.label })),
  },
]
export const IOC_ITEMS = IOC_PARTS.flatMap((p, pi) => p.items.map((it) => ({ ...it, part: pi }))).map((it, i) => ({ ...it, no: i + 1 }))

// สรุป IOC รายข้อ: นับ +1/0/-1, ΣR, N, IOC และผลการพิจารณา
export function summarizeIoc(reviews) {
  const valid = reviews.filter((r) => Array.isArray(r.ratings) && r.ratings.length === IOC_ITEMS.length)
  const n = valid.length
  const items = IOC_ITEMS.map((it, i) => {
    const values = valid.map((r) => r.ratings[i])
    const sum = values.reduce((a, v) => a + v, 0)
    const ioc = n ? sum / n : NaN
    const suggestions = valid
      .map((r) => ({ text: r.suggestions?.[i], name: r.reviewer_name }))
      .filter((x) => x.text)
    return {
      ...it,
      plus: values.filter((v) => v === 1).length,
      zero: values.filter((v) => v === 0).length,
      minus: values.filter((v) => v === -1).length,
      sum,
      ioc,
      pass: n > 0 && ioc >= IOC_PASS,
      suggestions,
    }
  })
  return { count: n, items, passed: items.filter((x) => x.pass).length }
}

// รายการคำถามเรียงต่อกัน พร้อมเลขข้อ (no) และลำดับกลุ่ม (group)
export function flattenQuestions(groups) {
  return groups
    .flatMap((g, gi) => g.questions.map((text) => ({ text, group: gi })))
    .map((q, i) => ({ ...q, no: i + 1 }))
}

export function scaleOf(form) {
  return form.levels.map((label, i) => ({ value: 5 - i, label }))
}

// เกณฑ์แปลความหมายค่าเฉลี่ย (บุญชม ศรีสะอาด) levels = ชื่อระดับ 5 → 1 ของแบบประเมินนั้น
export function interpretMean(mean, levels = SATISFACTION.levels) {
  if (!Number.isFinite(mean)) return '—'
  if (mean >= 4.51) return levels[0]
  if (mean >= 3.51) return levels[1]
  if (mean >= 2.51) return levels[2]
  if (mean >= 1.51) return levels[3]
  return levels[4]
}

// ค่าเฉลี่ย (x̄) และส่วนเบี่ยงเบนมาตรฐานของกลุ่มตัวอย่าง (S.D., หารด้วย n − 1)
export function meanSd(values) {
  const n = values.length
  if (n === 0) return { n, mean: NaN, sd: NaN }
  const mean = values.reduce((a, b) => a + b, 0) / n
  const sd = n > 1 ? Math.sqrt(values.reduce((a, v) => a + (v - mean) ** 2, 0) / (n - 1)) : 0
  return { n, mean, sd }
}

// สรุปผลรายข้อ รายด้าน และภาพรวม
export function summarize(responses, groups) {
  const questions = flattenQuestions(groups)
  const valid = responses.filter((r) => Array.isArray(r.scores) && r.scores.length === questions.length)
  const perQuestion = questions.map((q, i) => ({ ...q, ...meanSd(valid.map((r) => r.scores[i])) }))
  // รายด้าน/ภาพรวม: ใช้ค่าเฉลี่ยของแต่ละคนในด้านนั้น แล้วหา x̄ และ S.D.
  const avgOf = (r, idx) => idx.reduce((a, i) => a + r.scores[i], 0) / idx.length
  const perGroup = groups.map((g, gi) => {
    const idx = questions.filter((q) => q.group === gi).map((q) => q.no - 1)
    return { title: g.title, ...meanSd(valid.map((r) => avgOf(r, idx))) }
  })
  const allIdx = questions.map((q) => q.no - 1)
  const overall = meanSd(valid.map((r) => avgOf(r, allIdx)))
  return { count: valid.length, perQuestion, perGroup, overall }
}
