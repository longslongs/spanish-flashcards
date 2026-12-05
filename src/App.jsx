import { useCallback, useEffect, useRef, useState } from 'react'
import { ensureTodaySet, grade, gradePractice, markPreviewed, startPractice, startQuiz } from './core/plan.js'
import { loadProgress, loadSyncConfig, replaceProgress, saveProgress, saveSyncConfig } from './core/store.js'
import { syncOnce } from './core/sync.js'
import { indexData } from './core/words.js'
import { Home, Preview, Quiz, Settings, StudyLog } from './ui/views.jsx'

const SYNC_DELAY_MS = 2000

export default function App() {
  const [data, setData] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [progress, setProgress] = useState(() => loadProgress(localStorage))
  const [view, setView] = useState('home')
  const [syncCfg, setSyncCfg] = useState(() => loadSyncConfig(localStorage))
  const [syncState, setSyncState] = useState({ status: 'off', message: '' })
  const [persisted, setPersisted] = useState(null)
  const progressRef = useRef(progress)
  const timer = useRef(null)

  const apply = useCallback((next, { local = true } = {}) => {
    const saved = local ? saveProgress(localStorage, next) : replaceProgress(localStorage, next)
    progressRef.current = saved
    setProgress(saved)
    return saved
  }, [])

  const runSync = useCallback(
    async (cfg = syncCfg) => {
      if (!cfg) return
      setSyncState({ status: 'busy', message: '맞추는 중…' })
      try {
        const r = await syncOnce(cfg, progressRef.current)
        if (r.action === 'pulled') apply(r.progress, { local: false })
        const at = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
        setSyncState({ status: 'ok', message: `${at} 동기화` })
        return r
      } catch (err) {
        setSyncState({ status: 'error', message: err.message || '동기화 실패' })
        throw err
      }
    },
    [syncCfg, apply],
  )

  const scheduleSync = useCallback(() => {
    if (!syncCfg) return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => runSync().catch(() => {}), SYNC_DELAY_MS)
  }, [syncCfg, runSync])

  const commit = useCallback(
    (fn) => {
      apply(fn(progressRef.current))
      scheduleSync()
    },
    [apply, scheduleSync],
  )

  // 단어 목록 받기
  useEffect(() => {
    fetch('./data/words.json', { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error(`단어 목록을 받지 못했어요 (${r.status})`)
        return r.json()
      })
      .then(setData)
      .catch((e) => setLoadError(e.message))
  }, [])

  // 처음 열 때: 원격 진도를 먼저 받고, 오늘 묶음을 만든다. 앱을 다시 볼 때도 날짜가 바뀌었는지 본다.
  useEffect(() => {
    if (!data) return
    let alive = true
    const ensure = () => {
      const cur = progressRef.current
      const next = ensureTodaySet(cur, data)
      if (next !== cur) commit(() => next)
    }
    ;(async () => {
      if (syncCfg) await runSync().catch(() => {})
      if (alive) ensure()
    })()
    const onVisible = () => {
      if (document.visibilityState === 'visible') ensure()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', onVisible)
    }
    // syncCfg 가 바뀔 때마다 다시 돌 필요는 없다 (연결은 설정 화면에서 직접 맞춘다)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  // 브라우저가 저장소를 함부로 지우지 않게 요청
  useEffect(() => {
    navigator.storage?.persist?.().then(setPersisted).catch(() => setPersisted(false))
  }, [])

  if (loadError) return <Shell><p className="p-6 text-red-700">{loadError}</p></Shell>
  if (!data || !progress.sets.length) return <Shell><p className="p-6 text-stone-500">불러오는 중…</p></Shell>

  const byId = indexData(data)
  const common = { data, byId, progress, go: setView, syncState }

  return (
    <Shell>
      {view === 'home' && <Home {...common} />}
      {view === 'preview' && (
        <Preview
          {...common}
          onDone={() => {
            commit((p) => startQuiz(markPreviewed(p), data))
            setView('quiz')
          }}
        />
      )}
      {view === 'quiz' && (
        <Quiz
          {...common}
          onStart={() => commit((p) => startQuiz(p, data))}
          onGrade={(id, g) => commit((p) => grade(p, id, g))}
          onPractice={() => commit((p) => startPractice(p))}
          onPracticeGrade={(id, g) => commit((p) => gradePractice(p, id, g))}
        />
      )}
      {view === 'log' && <StudyLog {...common} />}
      {view === 'settings' && (
        <Settings
          {...common}
          syncCfg={syncCfg}
          persisted={persisted}
          onConnect={async (cfg) => {
            saveSyncConfig(localStorage, cfg)
            setSyncCfg(cfg)
            const r = await runSync(cfg)
            const next = ensureTodaySet(progressRef.current, data)
            if (next !== progressRef.current) apply(next)
            return r
          }}
          onDisconnect={() => {
            saveSyncConfig(localStorage, null)
            setSyncCfg(null)
            setSyncState({ status: 'off', message: '' })
          }}
          onSyncNow={() => runSync().catch(() => {})}
          onRestore={(p) => {
            apply({ ...p, revision: Math.max(p.revision ?? 0, progressRef.current.revision ?? 0) })
            scheduleSync()
          }}
        />
      )}
    </Shell>
  )
}

function Shell({ children }) {
  return <div className="mx-auto min-h-svh max-w-md pb-10">{children}</div>
}
