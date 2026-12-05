// 단어 목록(public/data/words.json)을 Obsidian 노트로 내보낸다: 목차 1개 + 주제별 노트.
// 사용: node scripts/export-vault.mjs "<볼트 폴더>/70 Personal/73 Apps/스페인어 자료"
// 자동 생성 노트라 다시 돌리면 덮어쓴다. 폴더 안의 다른 파일은 건드리지 않는다.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { POS_KO, conjRows, formRows, indexData } from '../src/core/words.js'

const out = process.argv[2]
if (!out) throw new Error('내보낼 폴더를 주세요.')
const data = JSON.parse(readFileSync(new URL('../public/data/words.json', import.meta.url), 'utf8'))
const CREATED = '2026-12-06'
const MARK = '<!-- 스페인어 카드 앱에서 자동 생성 -->'
const byId = indexData(data)
const cell = (s) => String(s).replace(/\|/g, '\|')
const pad = (n) => String(n).padStart(2, '0')

mkdirSync(out, { recursive: true })
// 지난번에 만든 노트만 지운다 (주제 이름이 바뀌어도 옛 노트가 남지 않게)
for (const f of readdirSync(out)) {
  if (!f.endsWith('.md')) continue
  if (readFileSync(join(out, f), 'utf8').includes(MARK)) rmSync(join(out, f))
}

const header = (title) =>
  `# ${title}\n- 작성일: ${CREATED} · 업데이트: ${data.updated}\n- 출처: [[spanish]] 노트와 앱 단어 목록. 이 노트는 자동으로 다시 만들어지니, 고칠 내용은 [[spanish]] 노트에 적거나 Claude 에게 알려 주세요.\n${MARK}\n`

function detail(w) {
  const item = byId.get(w.id)
  if (w.pos === 'verb') return conjRows(item).map(([p, v]) => `${p.split(' / ')[0]} ${v}`).join(', ')
  const rows = formRows(item)
  return rows.length > 1 ? rows.map(([l, v]) => `${v} (${l})`).join(', ') : ''
}

const names = []
data.themes.forEach((t, i) => {
  const words = data.words.filter((w) => w.theme === t.id)
  const sentences = data.sentences.filter((s) => s.theme === t.id)
  if (!words.length && !sentences.length) return
  const name = `${pad(i + 1)} ${t.ko}`
  names.push([name, words.length, sentences.length])
  let md = header(t.ko) + '\n'
  if (words.length) {
    md += `## 단어 ${words.length}\n\n| 스페인어 | 뜻 | 품사 | 변화 |\n|---|---|---|---|\n`
    for (const w of words) {
      const front = w.forms ? w.forms.ms || w.forms.fs : w.es
      md += `| ${cell(front)} | ${cell(w.ko)} | ${POS_KO[w.pos]} | ${cell(detail(w))} |\n`
    }
  }
  if (sentences.length) {
    md += `\n## 문장 ${sentences.length}\n\n`
    for (const s of sentences) md += `- **${s.es}**\n  ${s.ko}\n  <small>${s.keys.map((k) => `${k.es} = ${k.ko}`).join(' · ')}</small>\n`
  }
  writeFileSync(join(out, `${name}.md`), md)
})

let index = header('스페인어 자료 목차') + '\n'
index += `단어 ${data.words.length}개 · 문장 ${data.sentences.length}개 · 주제 ${names.length}개. 앱에서 배우는 순서와 같아요 (하루 단어 10개, 문장 5개).\n\n`
index += `| 순서 | 주제 | 단어 | 문장 |\n|---|---|---|---|\n`
for (const [n, w, s] of names) index += `| ${n.slice(0, 2)} | [[${n}]] | ${w} | ${s} |\n`
writeFileSync(join(out, '00 스페인어 자료 목차.md'), index)
console.log(`볼트에 ${names.length + 1}개 노트: ${out}`)
