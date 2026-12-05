// 하루 묶음 만들기와 퀴즈 진행. 모두 순수 함수: progress 를 받아 새 progress 를 돌려준다.
//
// progress = {
//   version, revision, savedAt,
//   sets:  [{ date, days, words: [id], sentences: [id], previewed, graded: {id: 'know'|'dontknow'}, review: [id], quizDone }],
//   cards: { [id]: { box, due, reviews, last } },
// }
import { daysBetween, today } from './day.js'
import { gradeCard, reviewIds } from './srs.js'

export const WORDS_PER_DAY = 20 // 2026-12-06 Claire 결정 (처음엔 10)
export const SENTENCES_PER_DAY = 5
export const MAX_MERGED_DAYS = 7 // 오래 쉬었을 때 한 번에 합치는 날 수의 상한

export function freshProgress() {
  return { version: 1, revision: 0, savedAt: null, sets: [], cards: {} }
}

// 주제 순서(themes 배열 순서, 없으면 처음 나온 순서)대로 단어를 늘어놓는다. 같은 주제 안에서는 파일 순서.
export function orderedWords(data) {
  const rank = new Map((data.themes ?? []).map((t, i) => [t.id, i]))
  for (const w of data.words) if (!rank.has(w.theme)) rank.set(w.theme, rank.size)
  return data.words
    .map((w, i) => ({ w, i }))
    .sort((a, b) => rank.get(a.w.theme) - rank.get(b.w.theme) || a.i - b.i)
    .map(({ w }) => w)
}

function assignedIds(sets) {
  const s = new Set()
  for (const set of sets) for (const id of [...set.words, ...set.sentences]) s.add(id)
  return s
}

function pickSentences(data, taken, themes, count) {
  const free = data.sentences.filter((s) => !taken.has(s.id))
  const match = free.filter((s) => themes.has(s.theme))
  const rest = free.filter((s) => !themes.has(s.theme))
  return [...match, ...rest].slice(0, count).map((s) => s.id)
}

// 오늘 묶음이 있으면 그대로, 없으면 만든다. 쉰 날이 있으면 그 날들 몫을 한 묶음으로 합친다.
// 끝내지 못한 지난 묶음의 카드는 오늘 묶음으로 옮긴다.
export function ensureTodaySet(progress, data, now = new Date()) {
  const t = today(now)
  const last = progress.sets.at(-1)
  if (last && last.date === t) return topUp(progress, data)

  let sets = progress.sets
  let carryWords = []
  let carrySentences = []
  let days = 1
  if (last) {
    days = Math.min(Math.max(daysBetween(last.date, t), 1), MAX_MERGED_DAYS)
    if (!last.quizDone) {
      // 지난 묶음에서 아직 안 푼 카드만 옮기고, 지난 묶음에는 푼 카드만 남긴다.
      const done = (id) => id in (last.graded ?? {})
      carryWords = last.words.filter((id) => !done(id))
      carrySentences = last.sentences.filter((id) => !done(id))
      const kept = { ...last, words: last.words.filter(done), sentences: last.sentences.filter(done), quizDone: true }
      sets = [...progress.sets.slice(0, -1), ...(kept.words.length + kept.sentences.length ? [kept] : [])]
    }
  }

  const taken = assignedIds(sets)
  for (const id of [...carryWords, ...carrySentences]) taken.add(id)
  const words = orderedWords(data).filter((w) => !taken.has(w.id)).slice(0, days * WORDS_PER_DAY)
  const newWordIds = words.map((w) => w.id)
  const themes = new Set(words.map((w) => w.theme))
  for (const id of carryWords) themes.add(data.words.find((w) => w.id === id)?.theme)
  const sentenceIds = pickSentences(data, taken, themes, days * SENTENCES_PER_DAY)

  const set = {
    date: t,
    days: Math.max(days, 1),
    words: [...carryWords, ...newWordIds],
    sentences: [...carrySentences, ...sentenceIds],
    previewed: false,
    graded: {},
    review: null,
    quizDone: false,
  }
  return { ...progress, sets: [...sets, set] }
}

// 하루 단어 수를 늘렸을 때 오늘 묶음을 새 분량까지 채운다. 새 카드가 들어가면 퀴즈를 다시 열어 둔다.
function topUp(progress, data) {
  const set = progress.sets.at(-1)
  const need = (set.days ?? 1) * WORDS_PER_DAY - set.words.length
  if (need <= 0) return progress
  const taken = assignedIds(progress.sets)
  const more = orderedWords(data).filter((w) => !taken.has(w.id)).slice(0, need).map((w) => w.id)
  if (!more.length) return progress
  return replaceLast(progress, { ...set, words: [...set.words, ...more], quizDone: false })
}

export function todaySet(progress) {
  return progress.sets.at(-1)
}

export function markPreviewed(progress) {
  const set = todaySet(progress)
  return replaceLast(progress, { ...set, previewed: true })
}

// 퀴즈 시작 때 한 번 복습 카드를 정해 둔다 (풀면서 목록이 바뀌지 않게).
export function startQuiz(progress, data, now = new Date()) {
  const set = todaySet(progress)
  if (set.review) return progress
  const valid = new Set([...data.words.map((w) => w.id), ...data.sentences.map((s) => s.id)])
  return replaceLast(progress, { ...set, review: reviewIds(progress, set, today(now), valid) })
}

// 퀴즈 순서: 단어 → 문장 → 복습. 아직 안 푼 카드만.
export function quizQueue(progress) {
  const set = todaySet(progress)
  const all = [...set.words, ...set.sentences, ...(set.review ?? [])]
  return all.filter((id) => !(id in set.graded))
}

export function quizTotal(progress) {
  const set = todaySet(progress)
  return set.words.length + set.sentences.length + (set.review ?? []).length
}

export function grade(progress, id, g, now = new Date()) {
  const t = today(now)
  const set = todaySet(progress)
  const graded = { ...set.graded, [id]: g }
  const cards = { ...progress.cards, [id]: gradeCard(progress.cards[id], g, t) }
  const next = { ...set, graded }
  const doneAll = [...set.words, ...set.sentences, ...(set.review ?? [])].every((x) => x in graded)
  next.quizDone = doneAll
  return { ...replaceLast(progress, next), cards }
}

// 한 번 더 풀기: 오늘 카드(오늘 묶음 + 복습)를 다시 푼다. 연습이라 복습 일정(cards)은 바꾸지 않는다.
export function startPractice(progress) {
  const set = todaySet(progress)
  return replaceLast(progress, { ...set, practice: { graded: {} } })
}

export function practiceQueue(progress) {
  const set = todaySet(progress)
  if (!set.practice) return []
  return [...set.words, ...set.sentences, ...(set.review ?? [])].filter((id) => !(id in set.practice.graded))
}

export function gradePractice(progress, id, g) {
  const set = todaySet(progress)
  const graded = { ...set.practice.graded, [id]: g }
  const all = [...set.words, ...set.sentences, ...(set.review ?? [])]
  if (all.every((x) => x in graded)) {
    const rounds = [...(set.rounds ?? []), { know: Object.values(graded).filter((x) => x === 'know').length, total: all.length }]
    return replaceLast(progress, { ...set, practice: null, rounds })
  }
  return replaceLast(progress, { ...set, practice: { graded } })
}

// 공부 기록: 묶음마다 한 줄. 최신이 위.
export function studyLog(progress) {
  return progress.sets
    .map((s) => {
      const g = Object.values(s.graded ?? {})
      return {
        date: s.date,
        days: s.days ?? 1,
        words: s.words.length,
        sentences: s.sentences.length,
        review: (s.review ?? []).length,
        know: g.filter((x) => x === 'know').length,
        dontknow: g.filter((x) => x === 'dontknow').length,
        done: !!s.quizDone,
        rounds: (s.rounds ?? []).length,
      }
    })
    .filter((r) => r.know + r.dontknow > 0)
    .reverse()
}

function replaceLast(progress, set) {
  return { ...progress, sets: [...progress.sets.slice(0, -1), set] }
}

export function stats(progress) {
  const cards = Object.values(progress.cards)
  return {
    learned: cards.length,
    mastered: cards.filter((c) => c.box >= 3).length,
    daysStudied: progress.sets.filter((s) => s.quizDone).length,
  }
}
