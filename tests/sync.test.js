import { test } from 'node:test'
import assert from 'node:assert/strict'
import { syncOnce, b64encode, b64decode, newer } from '../src/core/sync.js'

const cfg = { repo: 'me/spanish-log', token: 't' }
function fakeGitHub(initial) {
  let file = initial ? { content: b64encode(JSON.stringify(initial)), sha: 'a' } : null
  let n = 0
  const fetchFn = async (url, opts = {}) => {
    const json = (status, body) => ({ ok: status < 300, status, json: async () => body })
    if (opts.method === 'PUT') {
      const body = JSON.parse(opts.body)
      if (file && body.sha !== file.sha) return json(409, {})
      file = { content: body.content, sha: `s${++n}` }
      return json(200, { content: { sha: file.sha } })
    }
    if (url.endsWith('/contents/data.json')) return file ? json(200, file) : json(404, {})
    return json(200, {})
  }
  return { fetchFn, read: () => JSON.parse(b64decode(file.content)) }
}
const P = (revision, savedAt = '2026-12-05T00:00:00Z') => ({ version: 1, revision, savedAt, sets: [{ date: '2026-12-05', words: [], sentences: [] }], cards: {} })

test('한글 base64 왕복', () => assert.equal(b64decode(b64encode('알아요 ñ')), '알아요 ñ'))

test('원격 파일이 없으면 올린다', async () => {
  const gh = fakeGitHub(null)
  const r = await syncOnce(cfg, P(3), gh.fetchFn)
  assert.equal(r.action, 'pushed')
  assert.equal(gh.read().revision, 3)
})

test('원격이 더 새로우면 받는다', async () => {
  const gh = fakeGitHub(P(5))
  const r = await syncOnce(cfg, P(2), gh.fetchFn)
  assert.equal(r.action, 'pulled')
  assert.equal(r.progress.revision, 5)
})

test('로컬이 더 새로우면 올린다', async () => {
  const gh = fakeGitHub(P(1))
  const r = await syncOnce(cfg, P(4), gh.fetchFn)
  assert.equal(r.action, 'pushed')
  assert.equal(gh.read().revision, 4)
})

test('번호가 같으면 나중 저장이 이긴다', () => {
  assert.ok(newer(P(2, '2026-12-05T10:00:00Z'), P(2, '2026-12-05T09:00:00Z')))
})
