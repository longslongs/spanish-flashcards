// 단어 목록(public/data/words.json)을 화면에 보일 모양으로 바꾼다.
//
// 단어: { id, es, ko, pos: 'noun'|'adj'|'verb'|'other', theme,
//         forms?: { ms, fs, mp, fp },   // 명사(관사 포함)·형용사. 없는 형태는 빼 둔다
//         conj?: { yo, tu, el, nos, vos, ellos } }  // 동사 현재 시제
// 문장: { id, es, ko, theme, keys: [{ es, ko }] }

export const PERSONS = [
  ['yo', 'yo'],
  ['tu', 'tú'],
  ['el', 'él / ella / usted'],
  ['nos', 'nosotros'],
  ['vos', 'vosotros'],
  ['ellos', 'ellos / ustedes'],
]

export const POS_KO = { noun: '명사', adj: '형용사', verb: '동사', other: '기타' }

export function indexData(data) {
  const byId = new Map()
  for (const w of data.words) byId.set(w.id, { ...w, kind: 'word' })
  for (const s of data.sentences) byId.set(s.id, { ...s, kind: 'sentence' })
  return byId
}

// 퀴즈 앞면: 명사·형용사는 남성 단수 (남성형이 없으면 여성 단수), 나머지는 기본형.
export function front(item) {
  if (item.kind === 'word' && item.forms) return item.forms.ms || item.forms.fs || item.es
  return item.es
}

// '자세히'에 보일 형태 줄. 같은 형태는 한 줄로 합친다 (예: azul → '남성·여성 단수').
export function formRows(item) {
  if (!item.forms) return []
  const keys = [
    ['ms', '남성', '단수'],
    ['fs', '여성', '단수'],
    ['mp', '남성', '복수'],
    ['fp', '여성', '복수'],
  ]
  const groups = new Map()
  for (const [k, g, n] of keys) {
    const v = item.forms[k]
    if (!v) continue
    if (!groups.has(v)) groups.set(v, [])
    groups.get(v).push([g, n])
  }
  return [...groups].map(([v, parts]) => {
    const numbers = [...new Set(parts.map(([, n]) => n))]
    const genders = [...new Set(parts.map(([g]) => g))]
    return [`${genders.join('·')} ${numbers.join('·')}`, v]
  })
}

export function conjRows(item) {
  if (!item.conj) return []
  return PERSONS.filter(([k]) => item.conj[k]).map(([k, label]) => [label, item.conj[k]])
}

export function themeName(data, id) {
  return data.themes?.find((t) => t.id === id)?.ko ?? id
}
