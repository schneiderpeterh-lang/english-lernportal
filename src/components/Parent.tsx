import { useState } from 'react'
import { UNITS, findExercise, findVocab, getTopic } from '../content'
import { addDays, exportProgress, importProgress, resetProgress, today, update, useProgress } from '../lib/progress'
import { topicAccuracy, trickyVocab, unitStats } from '../lib/stats'
import { formatDate, parseWordList } from '../lib/format'

let unlocked = false // bleibt bis zum Neuladen der Seite entsperrt

export function ParentPage() {
  const p = useProgress()
  const [ok, setOk] = useState(unlocked)
  if (!ok) return <PinGate pin={p.settings.pin} onUnlock={() => ((unlocked = true), setOk(true))} />
  return <ParentDashboard />
}

function PinGate({ pin, onUnlock }: { pin?: string; onUnlock: () => void }) {
  const [value, setValue] = useState('')
  const [value2, setValue2] = useState('')
  const [error, setError] = useState('')
  const setting = !pin
  return (
    <div className="stack narrow">
      <a className="back" href="#/">
        ← Start
      </a>
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault()
          if (setting) {
            if (!/^\d{4}$/.test(value)) return setError('Bitte genau 4 Ziffern eingeben.')
            if (value !== value2) return setError('Die beiden PINs stimmen nicht überein.')
            update((q) => ({ ...q, settings: { ...q.settings, pin: value } }))
            onUnlock()
          } else if (value === pin) onUnlock()
          else {
            setError('Falsche PIN.')
            setValue('')
          }
        }}
      >
        <h2>👪 Eltern-Ansicht</h2>
        <p className="muted">
          {setting ? 'Lege eine 4-stellige PIN fest. Sie schützt diese Seite vor versehentlichem Öffnen.' : 'Bitte PIN eingeben.'}
        </p>
        <input
          className="text-answer pin"
          type="password"
          inputMode="numeric"
          maxLength={4}
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))}
          aria-label="PIN"
          placeholder="••••"
        />
        {setting && (
          <input
            className="text-answer pin"
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={value2}
            onChange={(e) => setValue2(e.target.value.replace(/\D/g, ''))}
            aria-label="PIN wiederholen"
            placeholder="wiederholen"
          />
        )}
        {error && <p className="error">{error}</p>}
        <button className="btn primary" type="submit">
          {setting ? 'PIN speichern' : 'Öffnen'}
        </button>
        {!setting && <p className="small muted">PIN vergessen? Über „Fortschritt exportieren“ und Browserdaten löschen lässt sie sich zurücksetzen – dabei geht ohne Export der Fortschritt verloren.</p>}
      </form>
    </div>
  )
}

function ParentDashboard() {
  const p = useProgress()
  const last14 = Array.from({ length: 14 }, (_, i) => addDays(today(), i - 13))
  const max = Math.max(p.settings.dailyGoal, ...last14.map((d) => p.days[d] ?? 0))
  const tricky = trickyVocab(p)

  return (
    <div className="stack">
      <a className="back" href="#/">
        ← Start
      </a>
      <h2>👪 Eltern-Ansicht</h2>

      <section className="card">
        <h3>Aktivität (letzte 14 Tage)</h3>
        <div className="activity" aria-label="Aufgaben pro Tag">
          {last14.map((d) => {
            const n = p.days[d] ?? 0
            return (
              <div key={d} className="activity-col" title={`${formatDate(d)}: ${n} Aufgaben`}>
                <div className={`activity-bar ${n >= p.settings.dailyGoal ? 'goal' : ''}`} style={{ height: `${(n / max) * 100}%` }} />
                <span className="tiny muted">{d.slice(8)}</span>
              </div>
            )
          })}
        </div>
        <p className="small muted">Grün = Tagesziel ({p.settings.dailyGoal} Aufgaben) erreicht.</p>
      </section>

      <section className="card">
        <h3>Stand pro Unit</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>Unit</th>
              <th>Wörter sicher</th>
              <th>Übungen gelöst</th>
            </tr>
          </thead>
          <tbody>
            {UNITS.map((u) => {
              const s = unitStats(p, u)
              return (
                <tr key={u.id}>
                  <td>
                    {u.number} – {u.title}
                  </td>
                  <td>
                    {s.mastered}/{s.vocabTotal}
                  </td>
                  <td>
                    {s.exSolved}/{s.exTotal}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h3>Grammatik</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>Thema</th>
              <th>Quote</th>
              <th>Versuche</th>
            </tr>
          </thead>
          <tbody>
            {UNITS.flatMap((u) =>
              u.grammar.map((t) => {
                const a = topicAccuracy(p, t)
                const pct = a.accuracy === null ? null : Math.round(a.accuracy * 100)
                return (
                  <tr key={t.id}>
                    <td>
                      <span className="muted small">U{u.number}</span> {t.title}
                    </td>
                    <td className={pct === null ? 'muted' : pct < 60 ? 'bad-text' : pct < 80 ? 'warn-text' : 'ok-text'}>
                      {pct === null ? '–' : `${pct} %`}
                    </td>
                    <td>{a.attempts}</td>
                  </tr>
                )
              }),
            )}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h3>Wörter, die oft falsch sind</h3>
        {tricky.length ? (
          <table className="data-table">
            <tbody>
              {tricky.map(({ unit, item, s }) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.en}</strong>
                  </td>
                  <td>{item.de}</td>
                  <td className="small muted">
                    U{unit.number} · {s.wrong}× falsch, {s.right}× richtig
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="muted">Noch keine Fehler bei Vokabeln.</p>
        )}
      </section>

      <section className="card">
        <h3>Probe-Klassenarbeiten</h3>
        {p.tests.length ? (
          <ul className="list">
            {[...p.tests].reverse().map((t, i) => (
              <li key={i}>
                {formatDate(t.date)} · Unit {t.unitId.slice(1)}: {t.score}/{t.total} ({Math.round((t.score / t.total) * 100)} %)
                {t.weakTopics.length > 0 && (
                  <span className="small muted">
                    {' '}
                    – üben: {t.weakTopics.map((id) => (id === 'vocab' ? 'Vokabeln' : getTopic(id)?.topic.title ?? id)).join(', ')}
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Noch keine.</p>
        )}
      </section>

      <Reports />
      <BookImport />
      <Settings />
    </div>
  )
}

function Reports() {
  const p = useProgress()
  return (
    <section className="card">
      <h3>Gemeldete Aufgaben ({p.reports.length})</h3>
      {p.reports.length ? (
        <ul className="list">
          {p.reports.map((r) => {
            const ex = findExercise(r.itemId)
            const v = ex ? undefined : findVocab(r.itemId, p.bookVocab)
            return (
              <li key={r.id}>
                <span className="small muted">
                  {formatDate(r.date)} · {r.itemId}
                  {ex ? ` · ${ex.topic.title}` : v ? ' · Vokabel' : ''}
                </span>
                <br />
                {r.text}
                {r.note && (
                  <>
                    <br />
                    <em>„{r.note}“</em>
                  </>
                )}
                <br />
                <button className="link-btn small" onClick={() => update((q) => ({ ...q, reports: q.reports.filter((x) => x.id !== r.id) }))}>
                  Erledigt – entfernen
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="muted">Keine Meldungen.</p>
      )}
      <p className="small muted">Fehler in Aufgaben gern an mich weitergeben – mit der Aufgaben-ID lassen sie sich schnell in den Inhaltsdateien korrigieren.</p>
    </section>
  )
}

function BookImport() {
  const p = useProgress()
  const [unitId, setUnitId] = useState(UNITS[UNITS.length - 1].id)
  const [text, setText] = useState('')
  const [msg, setMsg] = useState('')
  const preview = parseWordList(text, unitId)

  return (
    <section className="card">
      <h3>Vokabeln aus dem Buch (nur auf diesem Gerät)</h3>
      <p className="small muted">
        Die Wortlisten aus dem Schulbuch sind urheberrechtlich geschützt. Hier eingefügte Wörter bleiben deshalb nur in diesem Browser gespeichert und werden nirgends hochgeladen. Eine Zeile pro Wort: <code>englisch ; deutsch</code> (Tab
        geht auch, z. B. aus einer Tabelle kopiert).
      </p>
      <div className="row wrap">
        <label>
          Unit{' '}
          <select value={unitId} onChange={(e) => setUnitId(e.target.value)}>
            {UNITS.map((u) => (
              <option key={u.id} value={u.id}>
                {u.number} – {u.title} ({p.bookVocab[u.id]?.length ?? 0} Buchwörter)
              </option>
            ))}
          </select>
        </label>
        <label className="btn ghost small">
          Datei wählen
          <input
            type="file"
            accept=".txt,.csv,.tsv"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (f) setText(await f.text())
            }}
          />
        </label>
      </div>
      <textarea className="text-answer" rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder={'to explore ; erkunden\nharbour ; Hafen'} />
      <div className="row wrap">
        <button
          className="btn primary"
          disabled={!preview.length}
          onClick={() => {
            update((q) => {
              const existing = q.bookVocab[unitId] ?? []
              const ids = new Set(preview.map((v) => v.id))
              return { ...q, bookVocab: { ...q.bookVocab, [unitId]: [...existing.filter((v) => !ids.has(v.id)), ...preview] } }
            })
            setMsg(`${preview.length} Wörter übernommen.`)
            setText('')
          }}
        >
          {preview.length} Wörter übernehmen
        </button>
        {(p.bookVocab[unitId]?.length ?? 0) > 0 && (
          <button
            className="btn ghost"
            onClick={() => {
              if (window.confirm('Alle Buchwörter dieser Unit von diesem Gerät löschen?')) {
                update((q) => ({ ...q, bookVocab: { ...q.bookVocab, [unitId]: [] } }))
                setMsg('Gelöscht.')
              }
            }}
          >
            Buchwörter dieser Unit löschen
          </button>
        )}
      </div>
      {msg && <p className="small">{msg}</p>}
    </section>
  )
}

function Settings() {
  const p = useProgress()
  const [msg, setMsg] = useState('')
  return (
    <section className="card">
      <h3>Einstellungen und Daten</h3>
      <label className="row">
        Tagesziel:{' '}
        <select
          value={p.settings.dailyGoal}
          onChange={(e) => update((q) => ({ ...q, settings: { ...q.settings, dailyGoal: Number(e.target.value) } }))}
        >
          {[10, 15, 20, 30, 40].map((n) => (
            <option key={n} value={n}>
              {n} Aufgaben
            </option>
          ))}
        </select>
      </label>

      <h4>Fortschritt sichern / auf anderes Gerät übertragen</h4>
      <p className="small muted">Der Fortschritt liegt nur in diesem Browser. Exportiere ihn als Datei und importiere ihn auf dem anderen Gerät. Die Datei enthält auch die Buchwörter – bitte nicht öffentlich teilen.</p>
      <div className="row wrap">
        <button
          className="btn"
          onClick={() => {
            const blob = new Blob([exportProgress()], { type: 'application/json' })
            const a = document.createElement('a')
            a.href = URL.createObjectURL(blob)
            a.download = `english-fortschritt-${today()}.json`
            a.click()
            URL.revokeObjectURL(a.href)
          }}
        >
          ⬇ Fortschritt exportieren
        </button>
        <label className="btn">
          ⬆ Fortschritt importieren
          <input
            type="file"
            accept=".json,application/json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              if (!window.confirm('Der aktuelle Fortschritt auf diesem Gerät wird durch die Datei ersetzt. Fortfahren?')) return
              try {
                importProgress(await f.text())
                setMsg('Import erfolgreich.')
              } catch (err) {
                setMsg(`Import fehlgeschlagen: ${(err as Error).message}`)
              }
            }}
          />
        </label>
      </div>
      {msg && <p className="small">{msg}</p>}

      <h4>PIN und Zurücksetzen</h4>
      <div className="row wrap">
        <button
          className="btn ghost"
          onClick={() => {
            const pin = window.prompt('Neue 4-stellige PIN:')
            if (pin === null) return
            if (!/^\d{4}$/.test(pin)) return window.alert('Bitte genau 4 Ziffern.')
            update((q) => ({ ...q, settings: { ...q.settings, pin } }))
            window.alert('PIN geändert.')
          }}
        >
          PIN ändern
        </button>
        <button
          className="btn danger"
          onClick={() => {
            if (window.confirm('Wirklich den gesamten Lernfortschritt löschen? (Einstellungen und Buchwörter bleiben)')) resetProgress()
          }}
        >
          Fortschritt zurücksetzen
        </button>
      </div>
    </section>
  )
}
