// 단어 목록 검사. Claude 가 단어를 추가할 때마다 이 테스트를 통과해야 배포된다.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { formRows, front, indexData } from '../src/core/words.js'

const data = JSON.parse(readFileSync(new URL('../public/data/words.json', import.meta.url), 'utf8'))

test('id 는 모두 다르다', () => {
  const ids = [...data.words, ...data.sentences].map((x) => x.id)
  assert.equal(new Set(ids).size, ids.length)
})

test('모든 카드에 스페인어, 한국어, 등록된 주제가 있다', () => {
  const themes = new Set(data.themes.map((t) => t.id))
  for (const x of [...data.words, ...data.sentences]) {
    assert.ok(x.es && x.ko, x.id)
    assert.ok(themes.has(x.theme), `${x.id}: 주제 ${x.theme} 가 themes 에 없음`)
  }
})

test('명사·형용사는 형태가, 동사는 현재 시제 6인칭이 있다', () => {
  for (const w of data.words) {
    if (w.pos === 'noun' || w.pos === 'adj') assert.ok(w.forms && (w.forms.ms || w.forms.fs), w.id)
    if (w.pos === 'adj') for (const k of ['ms', 'fs', 'mp', 'fp']) assert.ok(w.forms[k], `${w.id}.${k}`)
    if (w.pos === 'verb') for (const k of ['yo', 'tu', 'el', 'nos', 'vos', 'ellos']) assert.ok(w.conj?.[k], `${w.id}.${k}`)
    assert.ok(['noun', 'adj', 'verb', 'other'].includes(w.pos), w.id)
  }
})

test('문장에는 핵심 단어 풀이가 있다', () => {
  for (const s of data.sentences) assert.ok(s.keys?.length, s.id)
})

test('앞면은 남성 단수, 같은 형태는 한 줄로', () => {
  const byId = indexData(data)
  assert.equal(front(byId.get('w-rojo')), 'rojo')
  assert.equal(front(byId.get('w-cuchara')), 'la cuchara')
  assert.deepEqual(formRows(byId.get('w-azul')), [['남성·여성 단수', 'azul'], ['남성·여성 복수', 'azules']])
})

test('주제마다 단어가 있고, 문장 주제도 등록돼 있다', () => {
  for (const t of data.themes) assert.ok(data.words.some((w) => w.theme === t.id), `${t.id} 에 단어 없음`)
})
