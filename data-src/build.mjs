// data-src → public/data/words.json. 사용: npm run words
import { writeFileSync } from 'node:fs'
import { autoKeys, slug, words } from './lib.mjs'
import { themes } from './words.mjs'
import { sentences as rawSentences } from './sentences.mjs'

const all = words()
const themeIds = new Set(themes.map((t) => t.id))
const seen = new Set()
const sentences = []
for (const [theme, es, ko, keys] of rawSentences) {
  if (seen.has(es)) continue
  seen.add(es)
  if (!themeIds.has(theme)) throw new Error(`주제 없음: ${theme} (${es})`)
  const k = keys ? keys.map(([e, kk]) => ({ es: e, ko: kk })) : autoKeys(es, all)
  if (!k.length) throw new Error(`핵심 단어를 못 찾음: ${es}`)
  sentences.push({ id: 's-' + slug(es).slice(0, 40), es, ko, theme, keys: k })
}
const ids = new Set()
for (const s of sentences) {
  if (ids.has(s.id)) throw new Error(`문장 id 중복: ${s.id}`)
  ids.add(s.id)
}
for (const w of all) if (!themeIds.has(w.theme)) throw new Error(`주제 없음: ${w.theme} (${w.es})`)

const updated = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })
writeFileSync(new URL('../public/data/words.json', import.meta.url), JSON.stringify({ version: 1, updated, themes, words: all, sentences }, null, 1) + '\n')
const count = (arr) => Object.entries(arr.reduce((m, x) => ((m[x.theme] = (m[x.theme] || 0) + 1), m), {}))
console.log(`단어 ${all.length}, 문장 ${sentences.length}`)
console.log(themes.map((t) => `${t.ko} ${all.filter((w) => w.theme === t.id).length}/${sentences.filter((s) => s.theme === t.id).length}`).join(' · '))
