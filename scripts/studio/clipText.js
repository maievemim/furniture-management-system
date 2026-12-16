// รันในเบราว์เซอร์ (ผ่าน Vite) ให้ scripts/generate-category-embeddings.mjs: ข้อความ → เวกเตอร์ CLIP 512 มิติ
// ใช้โมเดลเดียวกับ src/lib/clip.js (ภาพและข้อความอยู่ในพื้นที่เวกเตอร์เดียวกัน จึงเทียบกันได้)
import { AutoTokenizer, CLIPTextModelWithProjection } from '@huggingface/transformers'
import { CLIP_MODEL } from '../../src/lib/clip.js'

const normalize = (v) => {
  const n = Math.hypot(...v) || 1
  return v.map((x) => x / n)
}

// prompts: { key: [ข้อความ, ...] } → { key: เวกเตอร์เฉลี่ยของทุกข้อความ (normalize แล้ว) }
export async function textEmbeddings(prompts) {
  const tokenizer = await AutoTokenizer.from_pretrained(CLIP_MODEL)
  const model = await CLIPTextModelWithProjection.from_pretrained(CLIP_MODEL, { dtype: 'fp32' })
  const out = {}
  for (const [key, texts] of Object.entries(prompts)) {
    const inputs = tokenizer(texts, { padding: true, truncation: true })
    const { text_embeds } = await model(inputs)
    const dim = text_embeds.dims[1]
    const sum = Array(dim).fill(0)
    for (let i = 0; i < texts.length; i++) {
      const row = normalize(Array.from(text_embeds.data.slice(i * dim, (i + 1) * dim)))
      for (let j = 0; j < dim; j++) sum[j] += row[j]
    }
    out[key] = normalize(sum).map((x) => Math.round(x * 1e5) / 1e5)
  }
  return out
}
