// 날짜 키(YYYY-MM-DD). 하루는 새벽 4시에 바뀐다 (Today 앱과 같게).
const DAY_START_HOUR = 4

function toKey(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function today(now = new Date()) {
  return toKey(new Date(now.getTime() - DAY_START_HOUR * 60 * 60 * 1000))
}

export function addDays(key, n) {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

export function daysBetween(fromKeyStr, toKeyStr) {
  return Math.round((fromKey(toKeyStr) - fromKey(fromKeyStr)) / 86400000)
}
