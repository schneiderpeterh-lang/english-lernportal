import { useEffect, useState } from 'react'
import { FOCUS_UNIT_ID, getTopic, getUnit } from './content'
import { Practice } from './components/Practice'
import { BadgesPage, Home, NotFound, TestStart, TopicPage, UnitPage } from './components/Pages'
import { ParentPage } from './components/Parent'
import { getProgress, update, useProgress } from './lib/progress'
import { useRoute } from './lib/router'
import { buildDaily, buildTest, buildTopic, buildUnitVocab } from './lib/session'
import { streak } from './lib/stats'

function useTheme() {
  const theme = useProgress().settings.theme
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'auto') root.removeAttribute('data-theme')
    else root.setAttribute('data-theme', theme)
  }, [theme])
  return theme
}

function Header() {
  const p = useProgress()
  const theme = useTheme()
  const s = streak(p)
  const nextTheme = theme === 'auto' ? 'dark' : theme === 'dark' ? 'light' : 'auto'
  return (
    <header className="app-header">
      <a href="#/" className="logo">
        <span className="logo-mark">En</span> English 6
      </a>
      <div className="row">
        <span className="streak" title="Tage am Stück mit erreichtem Tagesziel">
          🔥 {s}
        </span>
        <button
          className="icon-btn"
          onClick={() => update((q) => ({ ...q, settings: { ...q.settings, theme: nextTheme } }))}
          title={`Darstellung: ${theme === 'auto' ? 'automatisch' : theme === 'dark' ? 'dunkel' : 'hell'}`}
          aria-label="Darstellung wechseln"
        >
          {theme === 'dark' ? '🌙' : theme === 'light' ? '☀️' : '🌗'}
        </button>
      </div>
    </header>
  )
}

/** Übungsrunden werden beim Öffnen einmal zusammengestellt */
function PracticeRoute({ kind, id }: { kind: string; id?: string }) {
  const [testStart, setTestStart] = useState<{ minutes?: number } | null>(null)
  const [tasks] = useState(() => {
    const p = getProgress()
    if (kind === 'daily') return buildDaily(p, FOCUS_UNIT_ID, p.settings.dailyGoal)
    if (kind === 'vocab' && id) return buildUnitVocab(p, id)
    if (kind === 'grammar' && id) {
      const t = getTopic(id)
      return t ? buildTopic(p, t.unit.id, t.topic) : []
    }
    return []
  })

  if (kind === 'daily') return <Practice title="Tägliches Training" initialTasks={tasks} />
  if (!id) return <NotFound />
  if (kind === 'vocab') {
    const u = getUnit(id)
    if (!u) return <NotFound />
    return <Practice title={`Vokabeln Unit ${u.number}`} initialTasks={tasks} backTo={`unit/${id}`} />
  }
  if (kind === 'grammar') {
    const t = getTopic(id)
    if (!t) return <NotFound />
    return <Practice title={t.topic.title} initialTasks={tasks} backTo={`topic/${id}`} />
  }
  if (kind === 'test') {
    const u = getUnit(id)
    if (!u) return <NotFound />
    if (!testStart) return <TestStart unitId={id} onStart={(minutes) => setTestStart({ minutes })} />
    return (
      <Practice
        title={`Probe-Klassenarbeit Unit ${u.number}`}
        initialTasks={buildTest(getProgress(), id)}
        mode="test"
        unitId={id}
        timeLimitMin={testStart.minutes}
        backTo={`unit/${id}`}
      />
    )
  }
  return <NotFound />
}

export default function App() {
  const route = useRoute()
  const [page, id] = route
  let content
  switch (page) {
    case undefined:
      content = <Home />
      break
    case 'unit':
      content = <UnitPage unitId={id} />
      break
    case 'topic':
      content = <TopicPage topicId={id} />
      break
    case 'badges':
      content = <BadgesPage />
      break
    case 'parent':
      content = <ParentPage />
      break
    case 'daily':
    case 'vocab':
    case 'grammar':
    case 'test':
      content = <PracticeRoute key={route.join('/')} kind={page} id={id} />
      break
    default:
      content = <NotFound />
  }
  return (
    <>
      <Header />
      <main className="container">{content}</main>
    </>
  )
}
