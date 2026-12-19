import { useState } from 'react'
import { BOOK, FOCUS_UNIT_ID, UNITS, getTopic, getUnit, unitVocab } from '../content'
import { MASTERED_BOX, today, useProgress } from '../lib/progress'
import { formatDate } from '../lib/format'
import { go } from '../lib/router'
import { BADGES, streak, topicAccuracy, unitStats } from '../lib/stats'
import { SpeakButton } from './Questions'

export function Stars({ n }: { n: number }) {
  return (
    <span className="stars" aria-label={`${n} von 3 Sternen`}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={i < n ? 'star on' : 'star'}>
          ★
        </span>
      ))}
    </span>
  )
}

// ---------- Startseite ----------

export function Home() {
  const p = useProgress()
  const done = p.days[today()] ?? 0
  const goal = p.settings.dailyGoal
  const s = streak(p)
  const focus = getUnit(FOCUS_UNIT_ID)!
  const focusStats = unitStats(p, focus)
  const pct = Math.min(1, done / goal)

  return (
    <div className="stack">
      <section className="card hero">
        <div className="goal-ring" style={{ ['--p' as string]: pct }}>
          <span>
            {Math.min(done, goal)}
            <small>/{goal}</small>
          </span>
        </div>
        <div className="hero-text">
          <h2>{done >= goal ? 'Tagesziel geschafft! 🎉' : done > 0 ? 'Weiter so!' : 'Hallo! Bereit zum Üben?'}</h2>
          <p className="muted">
            {s > 0 ? `🔥 ${s} ${s === 1 ? 'Tag' : 'Tage'} am Stück` : 'Erreiche dein Tagesziel und starte eine Serie.'}
          </p>
          <button className="btn primary big" onClick={() => go('daily')}>
            {done >= goal ? 'Noch eine Runde' : 'Tägliches Training starten'}
          </button>
          <p className="small muted">ca. 10 Minuten · Vokabeln und Grammatik gemischt, mit Wiederholung aus früheren Units</p>
        </div>
      </section>

      <section className="card focus" onClick={() => go(`unit/${focus.id}`)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && go(`unit/${focus.id}`)}>
        <span className="tag">Gerade in der Schule</span>
        <h2>
          Unit {focus.number}: {focus.title}
        </h2>
        <p className="muted">{focus.topic}</p>
        <div className="row spread">
          <Stars n={focusStats.stars} />
          <span className="small muted">
            {focusStats.mastered}/{focusStats.vocabTotal} Wörter sicher · {focusStats.exSolved}/{focusStats.exTotal} Übungen gelöst
          </span>
        </div>
        <div className="chips">
          {focus.grammar.map((t) => (
            <span key={t.id} className="chip static">
              {t.title}
            </span>
          ))}
        </div>
      </section>

      <section>
        <h3>Alle Units</h3>
        <div className="unit-grid">
          {UNITS.map((u) => {
            const st = unitStats(p, u)
            return (
              <a key={u.id} className="card unit-card" href={`#/unit/${u.id}`}>
                <span className="unit-no">{u.number}</span>
                <div>
                  <strong>{u.title}</strong>
                  <div className="small muted">{u.topic}</div>
                  <Stars n={st.stars} />
                </div>
              </a>
            )
          })}
          <div className="card unit-card soon">
            <span className="unit-no">4–6</span>
            <div>
              <strong>Kommen bald</strong>
              <div className="small muted">On Dartmoor · Celebrate! · …</div>
            </div>
          </div>
        </div>
      </section>

      <section className="row spread">
        <a className="btn ghost" href="#/badges">
          🏅 Abzeichen ({Object.keys(p.badges).length}/{BADGES.length})
        </a>
        <a className="btn ghost" href="#/parent">
          👪 Eltern-Ansicht
        </a>
      </section>
      <p className="small muted center">{BOOK} · eigene Übungen, nicht vom Verlag</p>
    </div>
  )
}

// ---------- Unit ----------

export function UnitPage({ unitId }: { unitId: string }) {
  const p = useProgress()
  const unit = getUnit(unitId)
  const [showWords, setShowWords] = useState(false)
  if (!unit) return <NotFound />
  const st = unitStats(p, unit)
  const words = unitVocab(unit, p.bookVocab)

  return (
    <div className="stack">
      <a className="back" href="#/">
        ← Start
      </a>
      <section className="card">
        <span className="tag">Unit {unit.number}</span>
        <h2>{unit.title}</h2>
        <p className="muted">{unit.topic}</p>
        <Stars n={st.stars} />
        <div className="row wrap">
          <button className="btn primary" onClick={() => go(`vocab/${unit.id}`)}>
            📖 Vokabeln üben
          </button>
          <button className="btn" onClick={() => go(`test/${unit.id}`)}>
            📝 Klassenarbeit üben
          </button>
        </div>
      </section>

      <section className="card">
        <h3>Grammatik</h3>
        <ul className="topic-list">
          {unit.grammar.map((t) => {
            const a = topicAccuracy(p, t)
            return (
              <li key={t.id}>
                <a href={`#/topic/${t.id}`}>
                  <span>{t.title}</span>
                  <span className="small muted">
                    {a.solved}/{a.total} gelöst
                    {a.accuracy !== null ? ` · ${Math.round(a.accuracy * 100)} % richtig` : ''}
                  </span>
                </a>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="card">
        <div className="row spread">
          <h3>
            Wörter ({st.mastered}/{words.length} sicher)
          </h3>
          <button className="btn ghost small" onClick={() => setShowWords(!showWords)}>
            {showWords ? 'Ausblenden' : 'Anzeigen'}
          </button>
        </div>
        {showWords && (
          <table className="word-table">
            <tbody>
              {words.map((w) => {
                const box = p.vocab[w.id]?.box ?? 0
                return (
                  <tr key={w.id}>
                    <td>
                      <SpeakButton text={w.en} /> <strong>{w.en}</strong>
                      {w.source === 'book' && <span className="tag tiny">Buch</span>}
                    </td>
                    <td>{w.de}</td>
                    <td className="small" title="Lernstand">
                      {box >= MASTERED_BOX ? '✅' : box > 0 ? '🟡' : '⚪'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}

// ---------- Grammatikthema ----------

export function TopicPage({ topicId }: { topicId: string }) {
  const p = useProgress()
  const found = getTopic(topicId)
  if (!found) return <NotFound />
  const { unit, topic } = found
  const a = topicAccuracy(p, topic)
  return (
    <div className="stack">
      <a className="back" href={`#/unit/${unit.id}`}>
        ← Unit {unit.number}
      </a>
      <section className="card">
        <span className="tag">Grammatik · Unit {unit.number}</span>
        <h2>{topic.title}</h2>
        {topic.explanation.map((para, i) => (
          <p key={i}>{para}</p>
        ))}
        <h4>Beispiele</h4>
        <ul className="examples">
          {topic.examples.map((ex) => (
            <li key={ex.en}>
              <SpeakButton text={ex.en} /> <strong>{ex.en}</strong>
              <br />
              <span className="muted">{ex.de}</span>
            </li>
          ))}
        </ul>
        {topic.signalWords && (
          <>
            <h4>Signalwörter</h4>
            <div className="chips">
              {topic.signalWords.map((w) => (
                <span key={w} className="chip static">
                  {w}
                </span>
              ))}
            </div>
          </>
        )}
      </section>
      <section className="card center">
        <p className="muted">
          {a.solved}/{a.total} Übungen gelöst
        </p>
        <button className="btn primary big" onClick={() => go(`grammar/${topic.id}`)}>
          Jetzt üben
        </button>
      </section>
    </div>
  )
}

// ---------- Klassenarbeit (Start) ----------

export function TestStart({ unitId, onStart }: { unitId: string; onStart: (minutes?: number) => void }) {
  const p = useProgress()
  const unit = getUnit(unitId)
  const [timed, setTimed] = useState(false)
  if (!unit) return <NotFound />
  const past = p.tests.filter((t) => t.unitId === unitId).slice(-5).reverse()
  return (
    <div className="stack">
      <a className="back" href={`#/unit/${unit.id}`}>
        ← Unit {unit.number}
      </a>
      <section className="card">
        <span className="tag">Probe-Klassenarbeit</span>
        <h2>
          Unit {unit.number}: {unit.title}
        </h2>
        <p>10 Vokabeln schreiben und Grammatik-Aufgaben aus allen Themen der Unit. Du bekommst die Auswertung erst am Ende – wie in einer echten Klassenarbeit.</p>
        <label className="check">
          <input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} /> Mit Zeitlimit (20 Minuten)
        </label>
        <button className="btn primary big" onClick={() => onStart(timed ? 20 : undefined)}>
          Starten
        </button>
      </section>
      {past.length > 0 && (
        <section className="card">
          <h3>Bisherige Versuche</h3>
          <ul className="list">
            {past.map((t, i) => (
              <li key={i}>
                {formatDate(t.date)}: {t.score}/{t.total} ({Math.round((t.score / t.total) * 100)} %)
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

// ---------- Abzeichen ----------

export function BadgesPage() {
  const p = useProgress()
  return (
    <div className="stack">
      <a className="back" href="#/">
        ← Start
      </a>
      <h2>Abzeichen</h2>
      <div className="badges">
        {BADGES.map((b) => {
          const date = p.badges[b.id]
          return (
            <div key={b.id} className={`badge ${date ? 'earned' : ''}`}>
              <span className="badge-icon">{date ? b.icon : '🔒'}</span>
              <strong>{b.title}</strong>
              <span className="small muted">{b.description}</span>
              {date && <span className="small">seit {formatDate(date)}</span>}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function NotFound() {
  return (
    <div className="card center">
      <p>Diese Seite gibt es nicht.</p>
      <a className="btn" href="#/">
        Zur Startseite
      </a>
    </div>
  )
}
