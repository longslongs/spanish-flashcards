// 단어 목록을 짧게 적기 위한 도우미. data-src/words.mjs 가 쓰고, `npm run words` 가 public/data/words.json 을 만든다.
// 규칙형 변화(복수, 형용사 성·수, 동사 현재 시제)는 여기서 계산하고, 불규칙만 직접 적는다.

const ACC = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u' }
export const slug = (s) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

// 명사·형용사 한 단어의 복수
export function plural(w) {
  if (/[aeiouáéó]$/.test(w)) return w + 's'
  if (/z$/.test(w)) return w.slice(0, -1) + 'ces'
  const m = w.match(/^(.*)([áéíóú])([ns])$/)
  if (m) return m[1] + ACC[m[2]] + m[3] + 'es'
  if (/s$/.test(w)) return w // lunes, cumpleaños
  return w + 'es'
}

// '명사 de 명사'는 앞 단어만 복수로
function pluralPhrase(p) {
  const words = p.split(' ')
  const i = words.indexOf('de')
  if (i > 0) return [...words.slice(0, i).map(plural), ...words.slice(i)].join(' ')
  return words.map(plural).join(' ')
}

const PL_ART = { el: 'los', la: 'las', un: 'unos', una: 'unas' }
function splitArt(s) {
  const [art, ...rest] = s.split(' ')
  return [art, rest.join(' ')]
}

const items = []
const seen = new Set()
function push(item) {
  if (seen.has(item.id)) throw new Error(`id 중복: ${item.id} (${item.es}). 두 번째 것에 id 를 직접 주세요.`)
  seen.add(item.id)
  items.push(item)
  return item
}

// 명사 한 가지 성: N(theme, ko, 'el libro', ['los libros'], {id})
export function N(theme, ko, sg, pl, opt = {}) {
  const [art, noun] = splitArt(sg)
  const plForm = pl ?? `${PL_ART[art]} ${pluralPhrase(noun)}`
  const forms = art === 'la' ? { fs: sg, fp: plForm } : { ms: sg, mp: plForm }
  if (pl === null) delete forms[art === 'la' ? 'fp' : 'mp']
  return push({ id: opt.id ?? `w-${slug(noun)}`, es: noun, ko, pos: 'noun', theme, forms })
}

// 남녀 짝 명사: N2(theme, ko, 'el enfermero', 'la enfermera')
export function N2(theme, ko, ms, fs, opt = {}) {
  const [, m] = splitArt(ms)
  const [, f] = splitArt(fs)
  const forms = { ms, fs, mp: opt.mp ?? `los ${pluralPhrase(m)}`, fp: opt.fp ?? `las ${pluralPhrase(f)}` }
  return push({ id: opt.id ?? `w-${slug(m)}`, es: m, ko, pos: 'noun', theme, forms })
}

// 형용사: A(theme, ko, 'rojo') → roja, rojos, rojas. 불규칙은 opt.forms
export function A(theme, ko, ms, opt = {}) {
  let forms
  if (opt.forms) forms = { ms, ...opt.forms }
  else if (/o$/.test(ms)) {
    const b = ms.slice(0, -1)
    forms = { ms, fs: b + 'a', mp: b + 'os', fp: b + 'as' }
  } else forms = { ms, fs: ms, mp: plural(ms), fp: plural(ms) }
  return push({ id: opt.id ?? `w-${slug(ms)}`, es: ms, ko, pos: 'adj', theme, forms })
}

// 동사 현재 시제. opt.stem: 'ie' | 'ue' | 'i' (yo, tú, él, ellos 에서 어간 모음 변화), opt.yo: 1인칭 불규칙,
// opt.forms: 6개 전부 직접, opt.refl: 재귀동사 (inf 는 'quedarse' 처럼)
const END = {
  ar: ['o', 'as', 'a', 'amos', 'áis', 'an'],
  er: ['o', 'es', 'e', 'emos', 'éis', 'en'],
  ir: ['o', 'es', 'e', 'imos', 'ís', 'en'],
}
const KEYS = ['yo', 'tu', 'el', 'nos', 'vos', 'ellos']
const REFL = ['me', 'te', 'se', 'nos', 'os', 'se']
export function V(theme, ko, inf, opt = {}) {
  const base = opt.refl ? inf.replace(/se$/, '') : inf
  let f = opt.forms
  if (!f) {
    const type = base.slice(-2)
    const stem = base.slice(0, -2)
    let boot = stem
    if (opt.stem) {
      const from = opt.stem === 'ue' ? 'o' : 'e'
      const i = stem.lastIndexOf(from)
      boot = stem.slice(0, i) + opt.stem + stem.slice(i + 1)
    }
    f = END[type].map((e, k) => ([0, 1, 2, 5].includes(k) ? boot : stem) + e)
    if (opt.yo) f[0] = opt.yo
  }
  if (opt.refl) f = f.map((x, k) => `${REFL[k]} ${x}`)
  const conj = Object.fromEntries(KEYS.map((k, i) => [k, f[i]]))
  return push({ id: opt.id ?? `w-${slug(inf)}`, es: inf, ko, pos: 'verb', theme, conj })
}

// 부사, 숫자, 표현 등 변화 없는 말
export function O(theme, ko, es, opt = {}) {
  return push({ id: opt.id ?? `w-${slug(es)}`, es, ko, pos: 'other', theme })
}

export function words() {
  return items
}

// 문장의 핵심 단어를 단어 목록에서 자동으로 찾는다 (문장 속 위치 순서, 최대 4개).
const SKIP = new Set(['w-ser', 'w-estar', 'w-tener', 'w-ir', 'w-uno', 'w-hay', 'w-muy', 'w-y', 'w-o', 'w-pero', 'w-si', 'w-mas', 'w-no', 'w-con', 'w-para', 'w-sin', 'w-sobre', 'w-a-las', 'w-si-yes', 'w-tan', 'w-solo'])
export function autoKeys(es, all) {
  const text = ` ${es.toLowerCase().replace(/[¿?¡!.,;:]/g, ' ')} `.replace(/\s+/g, ' ')
  const found = []
  for (const w of all) {
    const surfaces = new Set([w.es])
    for (const v of Object.values(w.forms ?? {})) surfaces.add(v.replace(/^(el|la|los|las) /, ''))
    for (const v of Object.values(w.conj ?? {})) surfaces.add(v)
    for (const s of surfaces) {
      const at = text.indexOf(` ${s.toLowerCase()} `)
      if (at >= 0) {
        found.push({ w, s, at, len: s.length })
        break
      }
    }
  }
  // 겹치는 짧은 말은 버리고, 흔한 말은 뒤로
  const picked = []
  for (const f of found.sort((a, b) => b.len - a.len)) {
    if (picked.some((p) => f.at >= p.at && f.at < p.at + p.len + 1)) continue
    picked.push(f)
  }
  const main = picked.filter((f) => !SKIP.has(f.w.id))
  const use = (main.length >= 2 ? main : picked).sort((a, b) => a.at - b.at).slice(0, 4)
  return use.map(({ w, s }) => ({ es: s, ko: w.pos === 'verb' && s !== w.es ? `${w.ko} (${w.es})` : w.ko }))
}
