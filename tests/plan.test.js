import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { WORDS_PER_DAY, gradePractice, practiceQueue, startPractice, studyLog, orderedWords, ensureTodaySet, grade, quizQueue, startQuiz, todaySet, freshProgress, MAX_MERGED_DAYS } from '../src/core/plan.js'
import { gradeCard } from '../src/core/srs.js'

const data = JSON.parse(readFileSync(new URL('../public/data/words.json', import.meta.url), 'utf8'))
const at = (key, h = 10) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, h) }

function finishDay(p, key) {
  p = startQuiz(p, data, at(key))
  for (const id of quizQueue(p)) p = grade(p, id, 'know', at(key))
  return p
}

test('첫날: 단어 10개는 첫 주제로, 문장 5개는 그 주제에서', () => {
  const p = ensureTodaySet(freshProgress(), data, at('2026-12-05'))
  const set = todaySet(p)
  const first = data.themes[0].id
  assert.equal(set.words.length, WORDS_PER_DAY)
  assert.equal(set.sentences.length, 5)
  const themes = new Set(set.words.map((id) => data.words.find((w) => w.id === id).theme))
  assert.ok(themes.has(first))
  for (const id of set.sentences) assert.equal(data.sentences.find((s) => s.id === id).theme, first)
})

test('같은 날 다시 열면 묶음이 그대로', () => {
  const p = ensureTodaySet(freshProgress(), data, at('2026-12-05'))
  assert.equal(ensureTodaySet(p, data, at('2026-12-05', 23)), p)
})

test('새벽 4시 전은 전날로 본다', () => {
  const p = ensureTodaySet(freshProgress(), data, at('2026-12-06', 3))
  assert.equal(todaySet(p).date, '2026-12-05')
})

test('다음 날은 주제 순서대로 이어지고, 이미 배운 카드는 다시 안 나온다', () => {
  let p = finishDay(ensureTodaySet(freshProgress(), data, at('2026-12-05')), '2026-12-05')
  p = ensureTodaySet(p, data, at('2026-12-06'))
  const [a, b] = p.sets
  assert.equal(b.words.filter((id) => a.words.includes(id)).length, 0)
  const order = orderedWords(data).map((w) => w.id)
  assert.deepEqual(b.words, order.slice(WORDS_PER_DAY, WORDS_PER_DAY * 2))
})

test('이틀 쉬면 사흘치를 한 묶음으로 합친다', () => {
  let p = finishDay(ensureTodaySet(freshProgress(), data, at('2026-12-05')), '2026-12-05')
  p = ensureTodaySet(p, data, at('2026-12-08'))
  const set = todaySet(p)
  assert.equal(set.days, 3)
  assert.equal(set.words.length, WORDS_PER_DAY * 3)
  assert.equal(set.sentences.length, 15)
})

test('합치는 날 수에는 상한이 있다', () => {
  let p = finishDay(ensureTodaySet(freshProgress(), data, at('2026-12-05')), '2026-12-05')
  p = ensureTodaySet(p, data, at('2027-01-05'))
  assert.equal(todaySet(p).days, MAX_MERGED_DAYS)
})

test('끝내지 못한 묶음의 남은 카드는 다음 날 묶음으로 옮긴다', () => {
  let p = ensureTodaySet(freshProgress(), data, at('2026-12-05'))
  p = startQuiz(p, data, at('2026-12-05'))
  const first = quizQueue(p)[0]
  p = grade(p, first, 'know', at('2026-12-05'))
  p = ensureTodaySet(p, data, at('2026-12-06'))
  const [old, cur] = p.sets
  assert.deepEqual(old.words, [first])
  assert.equal(cur.words.length, WORDS_PER_DAY - 1 + WORDS_PER_DAY)
  assert.ok(!cur.words.includes(first))
})

test('몰라요 카드는 다음 날 복습으로 나온다', () => {
  let p = ensureTodaySet(freshProgress(), data, at('2026-12-05'))
  p = startQuiz(p, data, at('2026-12-05'))
  const ids = quizQueue(p)
  for (const id of ids) p = grade(p, id, id === ids[0] ? 'dontknow' : 'know', at('2026-12-05'))
  assert.equal(todaySet(p).quizDone, true)
  p = ensureTodaySet(p, data, at('2026-12-06'))
  p = startQuiz(p, data, at('2026-12-06'))
  assert.deepEqual(todaySet(p).review, [ids[0]])
  const q = quizQueue(p)
  assert.equal(q.at(-1), ids[0], '복습은 마지막')
  assert.equal(q.length, WORDS_PER_DAY + 5 + 1)
})

test('알아요를 계속하면 간격이 늘어난다', () => {
  let c = gradeCard(undefined, 'know', '2026-12-05')
  assert.equal(c.due, '2026-12-08')
  c = gradeCard(c, 'know', '2026-12-08')
  assert.equal(c.due, '2026-12-15')
  c = gradeCard(c, 'dontknow', '2026-12-15')
  assert.deepEqual([c.box, c.due], [0, '2026-12-16'])
})

test('하루 단어 수가 늘면 오늘 묶음을 채우고 퀴즈를 다시 연다', () => {
  let p = ensureTodaySet(freshProgress(), data, at('2026-12-05'))
  const set = todaySet(p)
  // 예전(10개) 묶음을 흉내 낸다
  p = { ...p, sets: [{ ...set, words: set.words.slice(0, 10), quizDone: true }] }
  p = ensureTodaySet(p, data, at('2026-12-05', 22))
  assert.equal(todaySet(p).words.length, WORDS_PER_DAY)
  assert.equal(todaySet(p).quizDone, false)
  assert.deepEqual(todaySet(p).words.slice(0, 10), set.words.slice(0, 10))
})

test('한 번 더 풀기는 복습 일정을 바꾸지 않고 회차를 남긴다', () => {
  let p = finishDay(ensureTodaySet(freshProgress(), data, at('2026-12-05')), '2026-12-05')
  const cards = JSON.stringify(p.cards)
  p = startPractice(p)
  const q = practiceQueue(p)
  assert.equal(q.length, WORDS_PER_DAY + 5)
  for (const id of q) p = gradePractice(p, id, id === q[0] ? 'dontknow' : 'know')
  assert.equal(JSON.stringify(p.cards), cards)
  assert.equal(todaySet(p).practice, null)
  assert.deepEqual(todaySet(p).rounds, [{ know: q.length - 1, total: q.length }])
  const [row] = studyLog(p)
  assert.equal(row.rounds, 1)
  assert.equal(row.done, true)
})
