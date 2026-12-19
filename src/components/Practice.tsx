import { useEffect, useRef, useState } from 'react'
import { getTopic } from '../content'
import { countTask, getProgress, recordExercise, recordVocab, today, update } from '../lib/progress'
import { go } from '../lib/router'
import type { Task } from '../lib/session'
import { BADGES } from '../lib/stats'
import { type Answer, Question } from './Questions'

interface Result {
  task: Task
  answer: Answer
}

/** Neu verdiente Abzeichen speichern und zurückgeben */
function collectBadges() {
  const p = getProgress()
  const fresh = BADGES.filter((b) => !p.badges[b.id] && b.earned(p))
  if (fresh.length) {
    const date = today()
    update((q) => ({ ...q, badges: { ...q.badges, ...Object.fromEntries(fresh.map((b) => [b.id, date])) } }))
  }
  return fresh
}

function hintFor(task: Task): string | undefined {
  return task.kind === 'exercise' ? task.ex.hint : task.item.example
}

function taskText(task: Task): string {
  if (task.kind === 'vocab') return `${task.item.en} = ${task.item.de}`
  const ex = task.ex
  if (ex.type === 'gap' || ex.type === 'fix') return ex.sentence
  if (ex.type === 'choice') return ex.question
  return ex.words.join(' / ')
}

function report(task: Task) {
  const note = window.prompt('Was stimmt an dieser Aufgabe nicht? (kurze Notiz, optional)')
  if (note === null) return
  const itemId = task.kind === 'vocab' ? task.item.id : task.ex.id
  update((p) => ({
    ...p,
    reports: [...p.reports, { id: `${Date.now()}`, itemId, text: taskText(task), note: note.trim(), date: today() }],
  }))
  window.alert('Danke! Die Meldung ist in der Eltern-Ansicht gespeichert.')
}

export function Practice({
  title,
  initialTasks,
  mode = 'learn',
  unitId,
  timeLimitMin,
  backTo = '',
}: {
  title: string
  initialTasks: Task[]
  mode?: 'learn' | 'test'
  unitId?: string
  timeLimitMin?: number
  backTo?: string
}) {
  const [tasks, setTasks] = useState(initialTasks)
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [results, setResults] = useState<Result[]>([])
  const [finished, setFinished] = useState(false)
  const [newBadges, setNewBadges] = useState<typeof BADGES>([])
  const requeued = useRef(new Set<string>())
  const [secondsLeft, setSecondsLeft] = useState(timeLimitMin ? timeLimitMin * 60 : 0)
  const nextRef = useRef<HTMLButtonElement>(null)

  const task = tasks[index]
  const isTest = mode === 'test'

  function finish(all: Result[]) {
    if (isTest && unitId) {
      const score = all.filter((r) => r.answer.ok).length
      const byTopic = new Map<string, { ok: number; n: number }>()
      for (const r of all) {
        const t = r.task.kind === 'exercise' ? r.task.topicId : 'vocab'
        const cur = byTopic.get(t) ?? { ok: 0, n: 0 }
        byTopic.set(t, { ok: cur.ok + (r.answer.ok ? 1 : 0), n: cur.n + 1 })
      }
      const weakTopics = [...byTopic.entries()].filter(([, v]) => v.ok / v.n < 0.7).map(([k]) => k)
      update((p) => ({
        ...p,
        tests: [...p.tests, { unitId, date: today(), score, total: tasks.length, weakTopics }],
      }))
    }
    setNewBadges(collectBadges())
    setFinished(true)
  }

  function record(task: Task, a: Answer) {
    if (task.kind === 'vocab') recordVocab(task.item.id, a.ok)
    else recordExercise(task.ex.id, a.ok)
    countTask()
  }

  function onAnswer(a: Answer) {
    record(task, a)
    const nextResults = [...results, { task, answer: a }]
    setResults(nextResults)
    if (isTest) {
      // In der Klassenarbeit gibt es erst am Ende eine Rückmeldung
      if (index + 1 >= tasks.length) finish(nextResults)
      else setIndex(index + 1)
      return
    }
    setAnswer(a)
    // Falsch beantwortete Aufgaben kommen am Ende der Runde noch einmal dran
    // (nur einmal pro Aufgabe – Wiederholungen tragen die Endung „-r“)
    if (!a.ok && !task.key.endsWith('-r') && !requeued.current.has(task.key)) {
      requeued.current.add(task.key)
      const again: Task =
        task.kind === 'vocab' ? { ...task, key: `${task.key}-r`, mode: 'type', options: undefined } : { ...task, key: `${task.key}-r` }
      setTasks((t) => [...t, again])
    }
  }

  function next() {
    setAnswer(null)
    if (index + 1 >= tasks.length) finish(results)
    else setIndex(index + 1)
  }

  useEffect(() => {
    if (answer) nextRef.current?.focus()
  }, [answer])

  // Zeitlimit für die Probe-Klassenarbeit
  const onTimeout = useRef(() => {})
  onTimeout.current = () => {
    // nicht beantwortete Aufgaben zählen als falsch
    const missing = tasks.slice(results.length).map((t) => ({
      task: t,
      answer: { ok: false, almost: false, given: '—', expected: '' },
    }))
    const all = [...results, ...missing]
    setResults(all)
    finish(all)
  }
  useEffect(() => {
    if (!timeLimitMin || finished) return
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(t)
          setTimeout(() => onTimeout.current(), 0)
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(t)
  }, [timeLimitMin, finished])

  if (!tasks.length) {
    return (
      <div className="card center">
        <p>Hier gibt es gerade nichts zu üben.</p>
        <button className="btn" onClick={() => go(backTo)}>
          Zurück
        </button>
      </div>
    )
  }

  if (finished) return <Summary title={title} results={results} isTest={isTest} newBadges={newBadges} backTo={backTo} />

  const progress = (index + (answer ? 1 : 0)) / tasks.length
  const topicTitle = task.kind === 'exercise' ? getTopic(task.topicId)?.topic.title : 'Vokabeln'

  return (
    <div className="practice">
      <div className="practice-head">
        <button className="icon-btn" onClick={() => go(backTo)} aria-label="Abbrechen" title="Abbrechen">
          ✕
        </button>
        <div className="bar" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
          <div style={{ width: `${progress * 100}%` }} />
        </div>
        <span className="muted small">
          {index + 1}/{tasks.length}
        </span>
        {timeLimitMin ? (
          <span className={`timer ${secondsLeft < 60 ? 'warn' : ''}`}>
            ⏱ {Math.floor(Math.max(0, secondsLeft) / 60)}:{String(Math.max(0, secondsLeft) % 60).padStart(2, '0')}
          </span>
        ) : null}
      </div>

      <div className="card">
        <div className="row spread">
          <span className="tag">{topicTitle}</span>
          <button className="link-btn small" onClick={() => report(task)}>
            ⚑ Aufgabe melden
          </button>
        </div>
        <Question key={task.key} task={task} locked={!!answer} onAnswer={onAnswer} />

        {answer && (
          <div className={`feedback ${answer.ok ? (answer.almost ? 'almost' : 'ok') : 'bad'}`} role="status">
            <p className="feedback-title">
              {answer.ok ? (answer.almost ? '👍 Fast richtig – achte auf die Schreibweise:' : '✅ Richtig!') : '❌ Leider falsch.'}
            </p>
            {(!answer.ok || answer.almost) && (
              <p>
                Richtig: <strong>{answer.expected}</strong>
              </p>
            )}
            {!answer.ok && hintFor(task) && <p className="hint">💡 {hintFor(task)}</p>}
            {!answer.ok && !task.key.endsWith('-r') && <p className="small muted">Diese Aufgabe kommt am Ende noch einmal.</p>}
            <button ref={nextRef} className="btn primary" onClick={next}>
              Weiter
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function Summary({
  title,
  results,
  isTest,
  newBadges,
  backTo,
}: {
  title: string
  results: Result[]
  isTest: boolean
  newBadges: typeof BADGES
  backTo: string
}) {
  const ok = results.filter((r) => r.answer.ok).length
  const pct = results.length ? Math.round((ok / results.length) * 100) : 0
  const wrong = results.filter((r) => !r.answer.ok)

  // Themen mit weniger als 70 % richtig
  const byTopic = new Map<string, { ok: number; n: number }>()
  for (const r of results) {
    const t = r.task.kind === 'exercise' ? r.task.topicId : 'vocab'
    const cur = byTopic.get(t) ?? { ok: 0, n: 0 }
    byTopic.set(t, { ok: cur.ok + (r.answer.ok ? 1 : 0), n: cur.n + 1 })
  }
  const weak = [...byTopic.entries()].filter(([, v]) => v.ok / v.n < 0.7)

  return (
    <div className="stack">
      <div className="card center">
        <p className="big-emoji">{pct >= 90 ? '🏆' : pct >= 70 ? '🎉' : pct >= 50 ? '💪' : '🌱'}</p>
        <h2>{title} – geschafft!</h2>
        <p className="score">
          {ok} von {results.length} richtig ({pct} %)
        </p>
        {!isTest && <p className="muted">Die Übung zählt für dein Tagesziel.</p>}
      </div>

      {newBadges.length > 0 && (
        <div className="card">
          <h3>Neues Abzeichen!</h3>
          <div className="badges">
            {newBadges.map((b) => (
              <div key={b.id} className="badge earned">
                <span className="badge-icon">{b.icon}</span>
                <strong>{b.title}</strong>
                <span className="small muted">{b.description}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {weak.length > 0 && (
        <div className="card">
          <h3>Das solltest du noch üben</h3>
          <ul className="list">
            {weak.map(([id, v]) => {
              const t = id === 'vocab' ? null : getTopic(id)
              return (
                <li key={id}>
                  {t ? (
                    <a href={`#/topic/${id}`}>{t.topic.title}</a>
                  ) : (
                    <span>Vokabeln</span>
                  )}{' '}
                  <span className="muted small">
                    ({v.ok}/{v.n} richtig)
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {wrong.length > 0 && (
        <div className="card">
          <h3>Deine Fehler</h3>
          <ul className="list review">
            {wrong.map((r, i) => (
              <li key={i}>
                <span className="muted">{taskText(r.task)}</span>
                <br />
                Deine Antwort: <s>{r.answer.given}</s> → richtig: <strong>{r.answer.expected}</strong>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="row center">
        <button className="btn primary" onClick={() => go(backTo)}>
          Fertig
        </button>
      </div>
    </div>
  )
}
