// 간격 반복. 카드 상태는 progress.cards[id] = { box, due, reviews, last }.
// 알아요: 상자가 하나 올라가고 그 상자의 간격 뒤에 다시 나온다. 몰라요: 상자 0, 내일 다시.
import { addDays } from './day.js'

export const INTERVALS = [3, 7, 14, 30, 60] // 상자 1..5 의 다음 복습까지 일수 (처음 알아요면 3일 뒤)
export const REVIEW_LIMIT = 10

export function gradeCard(card, grade, todayKey) {
  const prev = card ?? { box: 0, reviews: 0 }
  const box = grade === 'know' ? Math.min(prev.box + 1, INTERVALS.length) : 0
  const due = grade === 'know' ? addDays(todayKey, INTERVALS[box - 1]) : addDays(todayKey, 1)
  return { box, due, reviews: (prev.reviews ?? 0) + 1, last: todayKey }
}

// 오늘 복습할 카드: 오늘 묶음이 아니고, 복습일이 됐고, 오늘 아직 안 푼 카드.
// 틀린 카드(상자 0)를 먼저, 그다음 오래 기다린 순서로 최대 10장.
export function reviewIds(progress, set, todayKey, validIds) {
  const inSet = new Set([...set.words, ...set.sentences])
  return Object.entries(progress.cards)
    .filter(([id, c]) => !inSet.has(id) && validIds.has(id) && c.due <= todayKey && c.last !== todayKey)
    .sort((a, b) => a[1].box - b[1].box || a[1].due.localeCompare(b[1].due) || a[0].localeCompare(b[0]))
    .slice(0, REVIEW_LIMIT)
    .map(([id]) => id)
}
