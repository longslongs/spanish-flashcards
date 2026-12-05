import { useEffect, useRef, useState } from 'react'
import { practiceQueue, quizQueue, quizTotal, stats, studyLog, todaySet } from '../core/plan.js'
import { normalize } from '../core/store.js'
import { validRepo } from '../core/sync.js'
import { POS_KO, conjRows, formRows, front, themeName } from '../core/words.js'
import { canSpeak, speak } from './speak.js'

const btn = 'rounded-xl px-4 py-3 text-base font-semibold transition active:scale-[0.98] disabled:opacity-40'
const primary = `${btn} bg-orange-700 text-white`
const ghost = `${btn} border border-stone-300 bg-white text-stone-800`

function dateLabel(key) {
  const [y, m, d] = key.split('-').map(Number)
  const w = '일월화수목금토'[new Date(y, m - 1, d).getDay()]
  return `${m}월 ${d}일 (${w})`
}

function Header({ title, go, back = true }) {
  return (
    <header className="flex items-center gap-2 px-4 pt-5 pb-3">
      {back && (
        <button className="-ml-2 rounded-lg px-2 py-1 text-2xl text-stone-500" onClick={() => go('home')} aria-label="처음으로">
          ‹
        </button>
      )}
      <h1 className="text-xl font-bold">{title}</h1>
    </header>
  )
}

function SpeakButton({ text, big = false }) {
  if (!canSpeak()) return null
  return (
    <button
      className={`shrink-0 rounded-full bg-orange-50 text-orange-800 ${big ? 'h-12 w-12 text-2xl' : 'h-9 w-9 text-lg'}`}
      onClick={(e) => {
        e.stopPropagation()
        speak(text)
      }}
      aria-label="듣기"
    >
      🔊
    </button>
  )
}

function themesOf(data, byId, set) {
  const ids = [...new Set(set.words.map((id) => byId.get(id)?.theme).filter(Boolean))]
  return ids.map((t) => themeName(data, t)).join(', ')
}

export function Home({ data, byId, progress, go, syncState }) {
  const set = todaySet(progress)
  const total = quizTotal(progress)
  const left = quizQueue(progress).length
  const s = stats(progress)
  const empty = set.words.length + set.sentences.length === 0

  return (
    <div>
      <header className="flex items-start justify-between px-4 pt-6 pb-2">
        <div>
          <p className="text-sm text-stone-500">{dateLabel(set.date)}</p>
          <h1 className="text-2xl font-bold">오늘의 스페인어</h1>
        </div>
        <button className="rounded-lg px-2 py-1 text-2xl text-stone-500" onClick={() => go('settings')} aria-label="설정">
          ⚙
        </button>
      </header>

      <section className="mx-4 mt-3 rounded-2xl bg-white p-5 shadow-sm">
        {empty ? (
          <p className="text-stone-600">새로 배울 단어를 다 배웠어요. 새 단어를 Claude에게 주면 여기에 추가돼요.</p>
        ) : (
          <>
            <p className="text-sm text-stone-500">오늘 주제</p>
            <p className="mt-1 text-lg font-semibold">{themesOf(data, byId, set) || '문장'}</p>
            <p className="mt-2 text-stone-700">
              단어 {set.words.length}개 · 문장 {set.sentences.length}개
              {set.review?.length ? ` · 복습 ${set.review.length}개` : ''}
            </p>
            {set.days > 1 && <p className="mt-2 text-sm text-orange-800">쉰 날 {set.days}일치를 한 묶음으로 합쳤어요.</p>}
          </>
        )}
      </section>

      <div className="mx-4 mt-4 grid gap-3">
        <button className={set.previewed ? ghost : primary} onClick={() => go('preview')} disabled={empty}>
          {set.previewed ? '✓ ' : '1. '}미리 보기
        </button>
        <button
          className={set.quizDone ? ghost : set.previewed ? primary : ghost}
          onClick={() => go('quiz')}
        >
          {set.quizDone ? `✓ 퀴즈 끝 · 한 번 더 풀기${set.rounds?.length ? ` (${set.rounds.length}회 더 함)` : ''}` : `2. 퀴즈${set.review ? ` (${total - left}/${total})` : ''}`}
        </button>
        <button className={ghost} onClick={() => go('log')}>
          📅 공부 기록
        </button>
      </div>

      <section className="mx-4 mt-6 grid grid-cols-3 gap-2 text-center">
        <Stat n={s.learned} label="본 카드" />
        <Stat n={s.mastered} label="익힌 카드" />
        <Stat n={s.daysStudied} label="공부한 날" />
      </section>

      <p className="mx-4 mt-6 text-center text-xs text-stone-500">
        {syncState.status === 'off' ? '이 기기에만 저장 중 · ' : `${syncState.message} · `}
        단어 {data.words.length} · 문장 {data.sentences.length}
      </p>
    </div>
  )
}

function Stat({ n, label }) {
  return (
    <div className="rounded-xl bg-white py-3 shadow-sm">
      <p className="text-xl font-bold">{n}</p>
      <p className="text-xs text-stone-500">{label}</p>
    </div>
  )
}

export function Preview({ byId, progress, go, onDone }) {
  const set = todaySet(progress)
  const words = set.words.map((id) => byId.get(id)).filter(Boolean)
  const sentences = set.sentences.map((id) => byId.get(id)).filter(Boolean)
  return (
    <div>
      <Header title="미리 보기" go={go} />
      <h2 className="px-4 pt-2 text-sm font-semibold text-stone-500">단어 {words.length}</h2>
      <ul className="mx-4 mt-2 divide-y divide-stone-100 rounded-2xl bg-white shadow-sm">
        {words.map((w) => (
          <li key={w.id} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-lg font-semibold">{front(w)}</p>
              <p className="text-stone-600">{w.ko}</p>
            </div>
            <SpeakButton text={front(w)} />
          </li>
        ))}
      </ul>
      <h2 className="px-4 pt-5 text-sm font-semibold text-stone-500">문장 {sentences.length}</h2>
      <ul className="mx-4 mt-2 divide-y divide-stone-100 rounded-2xl bg-white shadow-sm">
        {sentences.map((s) => (
          <li key={s.id} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-lg font-semibold">{s.es}</p>
              <p className="text-stone-600">{s.ko}</p>
            </div>
            <SpeakButton text={s.es} />
          </li>
        ))}
      </ul>
      <div className="mx-4 mt-5 grid">
        <button className={primary} onClick={onDone}>
          퀴즈 시작
        </button>
      </div>
    </div>
  )
}

export function Quiz({ data, byId, progress, go, onStart, onGrade, onPractice, onPracticeGrade }) {
  const set = todaySet(progress)
  const [open, setOpen] = useState(false)
  const started = useRef(false)
  useEffect(() => {
    if (!set.review && !started.current) {
      started.current = true
      onStart()
    }
  }, [set.review, onStart])

  const practicing = !!set.practice
  const queue = practicing ? practiceQueue(progress) : quizQueue(progress)
  const total = quizTotal(progress)
  const id = queue[0]
  const item = id ? byId.get(id) : null

  if (!set.review) return <Header title="퀴즈" go={go} />

  if (!item) {
    const results = Object.values(set.graded)
    const know = results.filter((g) => g === 'know').length
    return (
      <div>
        <Header title="퀴즈" go={go} />
        <section className="mx-4 rounded-2xl bg-white p-6 text-center shadow-sm">
          <p className="text-4xl">🎉</p>
          <p className="mt-3 text-xl font-bold">오늘 공부 끝!</p>
          <p className="mt-2 text-stone-600">
            알아요 {know} · 몰라요 {results.length - know}
          </p>
          <p className="mt-1 text-sm text-stone-500">몰라요 카드는 내일 다시 나와요.</p>
          {set.rounds?.length > 0 && (
            <p className="mt-3 text-sm text-stone-600">
              한 번 더: {set.rounds.map((r, i) => `${i + 1}회 ${r.know}/${r.total}`).join(' · ')}
            </p>
          )}
        </section>
        <div className="mx-4 mt-4 grid gap-3">
          <button className={primary} onClick={onPractice}>
            한 번 더 풀기
          </button>
          <button className={ghost} onClick={() => go('home')}>
            처음으로
          </button>
        </div>
      </div>
    )
  }

  const isReview = (set.review ?? []).includes(id)
  const kind = isReview ? '복습' : item.kind === 'sentence' ? '문장' : `단어 · ${themeName(data, item.theme)}`
  const label = practicing ? `한 번 더 ${(set.rounds?.length ?? 0) + 1}회차 · ${kind}` : kind
  const text = front(item)

  const answer = (g) => {
    setOpen(false)
    if (practicing) onPracticeGrade(id, g)
    else onGrade(id, g)
  }

  return (
    <div>
      <Header title={`퀴즈 ${total - queue.length + 1}/${total}`} go={go} />
      <div className="mx-4 h-1.5 overflow-hidden rounded-full bg-stone-200">
        <div className="h-full bg-orange-600" style={{ width: `${((total - queue.length) / total) * 100}%` }} />
      </div>

      <section className="mx-4 mt-4 rounded-2xl bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold text-orange-800">{label}</p>
        <div className="mt-3 flex items-center gap-3">
          <p className={`flex-1 font-bold ${item.kind === 'sentence' ? 'text-2xl' : 'text-3xl'}`}>{text}</p>
          <SpeakButton text={text} big />
        </div>

        {!open ? (
          <button className={`${ghost} mt-6 w-full`} onClick={() => setOpen(true)}>
            자세히
          </button>
        ) : (
          <Details item={item} />
        )}
      </section>

      <div className="mx-4 mt-4 grid grid-cols-2 gap-3">
        <button className={`${btn} border border-stone-300 bg-white text-stone-700`} onClick={() => answer('dontknow')}>
          몰라요
        </button>
        <button className={primary} onClick={() => answer('know')}>
          알아요
        </button>
      </div>
    </div>
  )
}

export function StudyLog({ progress, go }) {
  const rows = studyLog(progress)
  const byDate = new Map(rows.map((r) => [r.date, r]))
  const [month, setMonth] = useState(() => todaySet(progress).date.slice(0, 7))
  const [y, m] = month.split('-').map(Number)
  const first = new Date(y, m - 1, 1).getDay()
  const days = new Date(y, m, 0).getDate()
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]
  const key = (d) => `${month}-${String(d).padStart(2, '0')}`
  const shift = (n) => {
    const d = new Date(y, m - 1 + n, 1)
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  const doneDays = rows.filter((r) => r.done).length

  return (
    <div>
      <Header title="공부 기록" go={go} />
      <section className="mx-4 rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <button className="px-3 py-1 text-xl text-stone-500" onClick={() => shift(-1)} aria-label="이전 달">‹</button>
          <p className="font-semibold">{y}년 {m}월</p>
          <button className="px-3 py-1 text-xl text-stone-500" onClick={() => shift(1)} aria-label="다음 달">›</button>
        </div>
        <div className="mt-2 grid grid-cols-7 text-center text-xs text-stone-400">
          {'일월화수목금토'.split('').map((d) => <span key={d}>{d}</span>)}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1 text-center">
          {cells.map((d, i) => {
            const r = d && byDate.get(key(d))
            return (
              <div
                key={i}
                className={`flex h-9 items-center justify-center rounded-lg text-sm ${
                  r?.done ? 'bg-orange-600 font-semibold text-white' : r ? 'bg-orange-100 text-orange-900' : 'text-stone-600'
                }`}
              >
                {d ?? ''}
              </div>
            )
          })}
        </div>
        <p className="mt-3 text-center text-xs text-stone-500">진한 칸: 퀴즈를 끝낸 날 · 연한 칸: 하다 만 날 · 공부한 날 {doneDays}일</p>
      </section>

      <ul className="mx-4 mt-4 divide-y divide-stone-100 rounded-2xl bg-white shadow-sm">
        {rows.length === 0 && <li className="px-4 py-4 text-stone-500">아직 기록이 없어요.</li>}
        {rows.map((r) => (
          <li key={r.date} className="px-4 py-3">
            <p className="font-semibold">
              {dateLabel(r.date)} {r.done ? '✓' : '(하다 만 날)'}
              {r.days > 1 && <span className="ml-1 text-xs font-normal text-orange-800">{r.days}일치 합침</span>}
            </p>
            <p className="text-sm text-stone-600">
              단어 {r.words} · 문장 {r.sentences}{r.review ? ` · 복습 ${r.review}` : ''} — 알아요 {r.know} · 몰라요 {r.dontknow}
              {r.rounds ? ` · 한 번 더 ${r.rounds}회` : ''}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Details({ item }) {
  const forms = formRows(item)
  const conj = conjRows(item)
  return (
    <div className="mt-5 border-t border-stone-100 pt-4">
      <p className="text-xl font-semibold">{item.ko}</p>
      {item.kind === 'word' && <p className="mt-1 text-xs text-stone-500">{POS_KO[item.pos] ?? ''}</p>}

      {forms.length > 0 && (
        <Table rows={forms} />
      )}
      {conj.length > 0 && (
        <>
          <p className="mt-4 text-xs font-semibold text-stone-500">현재 시제</p>
          <Table rows={conj} speakable />
        </>
      )}
      {item.keys?.length > 0 && (
        <>
          <p className="mt-4 text-xs font-semibold text-stone-500">핵심 단어</p>
          <Table rows={item.keys.map((k) => [k.es, k.ko])} />
        </>
      )}
    </div>
  )
}

function Table({ rows, speakable = false }) {
  return (
    <table className="mt-2 w-full text-left">
      <tbody>
        {rows.map(([a, b]) => (
          <tr key={a + b} className="border-b border-stone-100 last:border-0">
            <td className="py-2 pr-3 text-sm text-stone-500">{a}</td>
            <td className="py-2 font-semibold">{b}</td>
            {speakable && (
              <td className="w-10 py-1">
                <SpeakButton text={b} />
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function Settings({ data, progress, go, syncCfg, syncState, persisted, onConnect, onDisconnect, onSyncNow, onRestore }) {
  const [repo, setRepo] = useState(syncCfg?.repo ?? '')
  const [token, setToken] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef(null)

  const connect = async () => {
    if (!validRepo(repo)) return setMsg('저장소는 owner/repo 모양으로 넣어 주세요. 예: claire/spanish-log')
    if (!token.trim()) return setMsg('토큰을 붙여넣어 주세요.')
    setBusy(true)
    setMsg('')
    try {
      const r = await onConnect({ repo: repo.trim(), token: token.trim() })
      setToken('')
      setMsg(r?.action === 'pulled' ? '연결했어요. 저장된 기록을 받아 왔어요.' : '연결했어요. 이 기기의 기록을 올렸어요.')
    } catch (e) {
      onDisconnect()
      setMsg(e.message || '연결하지 못했어요.')
    } finally {
      setBusy(false)
    }
  }

  const backup = () => {
    const blob = new Blob([JSON.stringify(progress, null, 1)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `spanish-progress-${todaySet(progress).date}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const restore = async (file) => {
    try {
      const p = normalize(JSON.parse(await file.text()))
      if (!p.sets.length) throw new Error()
      onRestore(p)
      setMsg('백업에서 복원했어요.')
    } catch {
      setMsg('이 파일은 스페인어 앱 백업이 아니에요. 지금 기록은 그대로 두었어요.')
    }
  }

  return (
    <div>
      <Header title="설정" go={go} />

      <section className="mx-4 rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="font-semibold">기록 동기화 (비공개 저장소)</h2>
        {syncCfg ? (
          <>
            <p className="mt-2 text-sm text-stone-600">
              {syncCfg.repo} 에 연결됨 · {syncState.message || '대기'}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button className={ghost} onClick={onSyncNow}>
                지금 맞추기
              </button>
              <button className={ghost} onClick={onDisconnect}>
                연결 끊기
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-stone-600">
              연결 전에는 이 기기에만 저장돼요. 연결하면 폰과 PC가 같은 기록을 써요.
            </p>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-stone-600">
              <li>GitHub에 비공개 저장소 spanish-log 만들기</li>
              <li>
                <a className="text-orange-800 underline" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">
                  새 토큰 만들기
                </a>
                : Repository access → Only select repositories → spanish-log
              </li>
              <li>Permissions → Contents → Read and write</li>
              <li>만든 토큰을 아래에 붙여넣기</li>
            </ol>
            <input
              className="mt-3 w-full rounded-lg border border-stone-300 px-3 py-2"
              placeholder="owner/spanish-log"
              value={repo}
              onChange={(e) => setRepo(e.target.value)}
              autoCapitalize="off"
              autoCorrect="off"
            />
            <input
              className="mt-2 w-full rounded-lg border border-stone-300 px-3 py-2"
              placeholder="github_pat_…"
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
            <button className={`${primary} mt-3 w-full`} onClick={connect} disabled={busy}>
              {busy ? '연결 중…' : '연결'}
            </button>
          </>
        )}
        {msg && <p className="mt-3 text-sm text-orange-800">{msg}</p>}
      </section>

      <section className="mx-4 mt-4 rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="font-semibold">백업</h2>
        <p className="mt-2 text-sm text-stone-600">
          기록을 파일로 받거나 되살려요. 토큰은 백업에 들어가지 않아요.
          {persisted === false && ' 이 브라우저는 저장 공간 보호를 허락하지 않았어요. 가끔 백업해 두세요.'}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button className={ghost} onClick={backup}>
            백업 받기
          </button>
          <button className={ghost} onClick={() => fileRef.current?.click()}>
            복원
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])}
        />
      </section>

      <p className="mx-4 mt-4 text-xs text-stone-500">
        단어 {data.words.length}개 · 문장 {data.sentences.length}개 · 단어 목록 {data.updated} 업데이트
      </p>
    </div>
  )
}
