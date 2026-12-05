// 비공개 GitHub 저장소의 data.json 한 파일로 진도를 맞춘다 (workout-coach 방식).
// 규칙: 저장 번호(revision)가 큰 쪽이 이긴다. 번호가 같으면 나중에 저장한 쪽(savedAt).
// 진도를 쓰는 사람은 한 명이라고 가정한다.
import { normalize } from './store.js'

const API = 'https://api.github.com'
export const DATA_PATH = 'data.json'

export class SyncError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}

export function validRepo(repo) {
  return /^[\w.-]+\/[\w.-]+$/.test(String(repo || '').trim())
}

export function b64encode(text) {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}

export function b64decode(b64) {
  const bin = atob(String(b64).replace(/\s/g, ''))
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

function headers(cfg) {
  return {
    Authorization: `Bearer ${cfg.token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  }
}

function explain(status) {
  if (status === 401) return new SyncError('auth', '토큰이 맞지 않거나 만료됐어요. 설정에서 새 토큰을 넣어 주세요.')
  if (status === 403) return new SyncError('auth', '토큰에 이 저장소 Contents 읽기·쓰기 권한이 없어요.')
  if (status === 404) return new SyncError('repo', '저장소를 찾지 못했어요. 이름(owner/repo)과 토큰의 저장소 범위를 확인해 주세요.')
  if (status === 409 || status === 422) return new SyncError('conflict', '다른 기기에서 먼저 저장했어요.')
  return new SyncError('net', `GitHub 응답 ${status}`)
}

export async function pull(cfg, fetchFn = fetch) {
  const res = await fetchFn(`${API}/repos/${cfg.repo}/contents/${DATA_PATH}`, { headers: headers(cfg), cache: 'no-store' })
  if (res.status === 404) {
    // 파일이 없는지, 저장소가 없는지 구분한다
    const repo = await fetchFn(`${API}/repos/${cfg.repo}`, { headers: headers(cfg) })
    if (!repo.ok) throw explain(repo.status)
    return { progress: null, sha: null }
  }
  if (!res.ok) throw explain(res.status)
  const body = await res.json()
  return { progress: normalize(JSON.parse(b64decode(body.content))), sha: body.sha }
}

export async function push(cfg, progress, sha, fetchFn = fetch) {
  const res = await fetchFn(`${API}/repos/${cfg.repo}/contents/${DATA_PATH}`, {
    method: 'PUT',
    headers: { ...headers(cfg), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: `progress r${progress.revision}`,
      content: b64encode(JSON.stringify(progress, null, 1)),
      ...(sha ? { sha } : {}),
    }),
  })
  if (!res.ok) throw explain(res.status)
  const body = await res.json()
  return body.content.sha
}

export function newer(a, b) {
  if ((a.revision ?? 0) !== (b.revision ?? 0)) return (a.revision ?? 0) > (b.revision ?? 0)
  return (a.savedAt ?? '') > (b.savedAt ?? '')
}

// 한 번 맞추기. 돌려주는 값: { progress, action: 'pushed'|'pulled'|'same' }
export async function syncOnce(cfg, local, fetchFn = fetch, retry = true) {
  const remote = await pull(cfg, fetchFn)
  if (!remote.progress) {
    await push(cfg, local, null, fetchFn)
    return { progress: local, action: 'pushed' }
  }
  if (newer(remote.progress, local)) return { progress: remote.progress, action: 'pulled' }
  if (newer(local, remote.progress)) {
    try {
      await push(cfg, local, remote.sha, fetchFn)
    } catch (err) {
      if (err.code === 'conflict' && retry) return syncOnce(cfg, local, fetchFn, false)
      throw err
    }
    return { progress: local, action: 'pushed' }
  }
  return { progress: local, action: 'same' }
}
