// 기기 안 저장. 진도는 한 키, 동기화 설정(토큰 포함)은 다른 키에 둔다: 백업 파일이나 원격 파일에 토큰이 섞이지 않게.
import { freshProgress } from './plan.js'

export const PROGRESS_KEY = 'spanish.progress.v1'
export const SYNC_KEY = 'spanish.sync.v1'

export function loadProgress(local) {
  try {
    const raw = local.getItem(PROGRESS_KEY)
    if (raw) return normalize(JSON.parse(raw))
  } catch {
    // 깨진 값은 새로 시작
  }
  return freshProgress()
}

export function normalize(p) {
  const base = freshProgress()
  if (!p || typeof p !== 'object') return base
  return {
    ...base,
    ...p,
    sets: Array.isArray(p.sets) ? p.sets : [],
    cards: p.cards && typeof p.cards === 'object' ? p.cards : {},
  }
}

// 바뀐 진도를 저장한다. 저장 번호(revision)를 올려 원격과 비교할 때 쓴다.
export function saveProgress(local, progress, now = new Date()) {
  const next = { ...progress, revision: (progress.revision ?? 0) + 1, savedAt: now.toISOString() }
  local.setItem(PROGRESS_KEY, JSON.stringify(next))
  return next
}

// 원격에서 받은 진도를 그대로 쓸 때 (번호를 올리지 않는다).
export function replaceProgress(local, progress) {
  local.setItem(PROGRESS_KEY, JSON.stringify(progress))
  return progress
}

export function loadSyncConfig(local) {
  try {
    const x = JSON.parse(local.getItem(SYNC_KEY) || 'null')
    if (x && x.repo && x.token) return x
  } catch {
    // 연결 안 됨으로 본다
  }
  return null
}

export function saveSyncConfig(local, cfg) {
  if (cfg) local.setItem(SYNC_KEY, JSON.stringify(cfg))
  else local.removeItem(SYNC_KEY)
}
