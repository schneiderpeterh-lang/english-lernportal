import { useEffect, useMemo, useRef, useState } from 'react'
import { checkStrict, checkVocab, normalize } from '../lib/answer'
import type { Task } from '../lib/session'
import { shuffle } from '../lib/session'
import { speak } from '../lib/speech'
import type { Exercise, OrderExercise } from '../types'

export interface Answer {
  ok: boolean
  almost: boolean
  given: string
  expected: string
}

interface Props {
  task: Task
  /** gesperrt, sobald beantwortet */
  locked: boolean
  onAnswer: (a: Answer) => void
}

export function SpeakButton({ text, label = 'Vorlesen' }: { text: string; label?: string }) {
  return (
    <button type="button" className="icon-btn" onClick={() => speak(text)} aria-label={label} title={label}>
      🔊
    </button>
  )
}

export function Question({ task, locked, onAnswer }: Props) {
  if (task.kind === 'vocab') return <VocabQuestion task={task} locked={locked} onAnswer={onAnswer} />
  return <ExerciseQuestion ex={task.ex} locked={locked} onAnswer={onAnswer} />
}

// ---------- Vokabeln ----------

function VocabQuestion({ task, locked, onAnswer }: Props & { task: Extract<Task, { kind: 'vocab' }> }) {
  const { item, mode, options } = task
  const [choice, setChoice] = useState<string | null>(null)

  if (mode === 'type') {
    return (
      <div className="question">
        <p className="q-label">Wie heißt das auf Englisch?</p>
        <p className="q-prompt">{item.de}</p>
        <TextAnswer
          locked={locked}
          placeholder="Englisch eintippen …"
          onSubmit={(given) => {
            const v = checkVocab(given, [item.en, ...(item.alt ?? [])])
            onAnswer({ ok: v !== 'wrong', almost: v === 'almost', given, expected: item.en })
            if (v !== 'wrong') speak(item.en)
          }}
        />
      </div>
    )
  }

  const enDe = mode === 'mc-en-de'
  const correct = enDe ? item.de : item.en
  return (
    <div className="question">
      <p className="q-label">{enDe ? 'Was bedeutet das?' : 'Wie heißt das auf Englisch?'}</p>
      <p className="q-prompt">
        {enDe ? item.en : item.de} {enDe && <SpeakButton text={item.en} />}
      </p>
      <div className="choices">
        {options?.map((o) => {
          const state = locked ? (o === correct ? 'right' : o === choice ? 'wrong' : '') : ''
          return (
            <button
              key={o}
              type="button"
              className={`choice ${state}`}
              disabled={locked}
              onClick={() => {
                setChoice(o)
                onAnswer({ ok: o === correct, almost: false, given: o, expected: correct })
                speak(item.en)
              }}
            >
              {o}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ---------- Grammatik ----------

export function ExerciseQuestion({ ex, locked, onAnswer }: { ex: Exercise; locked: boolean; onAnswer: (a: Answer) => void }) {
  switch (ex.type) {
    case 'gap': {
      const [before, after] = ex.sentence.split('___')
      return (
        <div className="question">
          <p className="q-label">Fülle die Lücke{ex.cue ? ` (${ex.cue})` : ''}.</p>
          <p className="q-sentence">
            {before}
            <span className="gap-mark">____</span>
            {after}
          </p>
          <TextAnswer
            locked={locked}
            placeholder="Lücke ausfüllen …"
            onSubmit={(given) => onAnswer({ ok: checkStrict(given, ex.answers), almost: false, given, expected: ex.answers[0] })}
          />
        </div>
      )
    }
    case 'choice':
      return <ChoiceQuestion ex={ex} locked={locked} onAnswer={onAnswer} />
    case 'order':
      return <OrderQuestion key={ex.id} ex={ex} locked={locked} onAnswer={onAnswer} />
    case 'fix':
      return (
        <div className="question">
          <p className="q-label">In diesem Satz ist ein Fehler. Schreib den Satz richtig.</p>
          <p className="q-sentence wrong-sentence">{ex.sentence}</p>
          <TextAnswer
            locked={locked}
            initial={ex.sentence}
            multiline
            onSubmit={(given) => onAnswer({ ok: checkStrict(given, ex.answers), almost: false, given, expected: ex.answers[0] })}
          />
        </div>
      )
  }
}

function ChoiceQuestion({ ex, locked, onAnswer }: { ex: Extract<Exercise, { type: 'choice' }>; locked: boolean; onAnswer: (a: Answer) => void }) {
  const [choice, setChoice] = useState<number | null>(null)
  return (
    <div className="question">
      <p className="q-label">Wähle die richtige Antwort.</p>
      <p className="q-sentence">{ex.question.replace('___', '____')}</p>
      <div className="choices">
        {ex.options.map((o, i) => {
          const state = locked ? (i === ex.correct ? 'right' : i === choice ? 'wrong' : '') : ''
          return (
            <button
              key={o}
              type="button"
              className={`choice ${state}`}
              disabled={locked}
              onClick={() => {
                setChoice(i)
                onAnswer({ ok: i === ex.correct, almost: false, given: o, expected: ex.options[ex.correct] })
              }}
            >
              {o}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function OrderQuestion({ ex, locked, onAnswer }: { ex: OrderExercise; locked: boolean; onAnswer: (a: Answer) => void }) {
  const chips = useMemo(() => {
    // so lange mischen, bis die Reihenfolge nicht schon stimmt
    let s = shuffle(ex.words.map((w, i) => ({ w, i })))
    for (let k = 0; k < 5 && ex.answers.some((a) => normalize(a) === normalize(s.map((c) => c.w).join(' '))); k++) {
      s = shuffle(s)
    }
    return s
  }, [ex])
  const [picked, setPicked] = useState<number[]>([])
  const sentence = picked.map((i) => ex.words[i]).join(' ')
  const done = picked.length === ex.words.length

  return (
    <div className="question">
      <p className="q-label">Bring die Wörter in die richtige Reihenfolge.</p>
      <div className="order-line" aria-live="polite">
        {picked.length ? (
          picked.map((i, pos) => (
            <button
              key={i}
              type="button"
              className="chip chip-picked"
              disabled={locked}
              onClick={() => setPicked(picked.filter((_, p) => p !== pos))}
            >
              {ex.words[i]}
            </button>
          ))
        ) : (
          <span className="muted">Tippe die Wörter unten an …</span>
        )}
      </div>
      <div className="order-pool">
        {chips.map(({ w, i }) => (
          <button
            key={i}
            type="button"
            className="chip"
            disabled={locked || picked.includes(i)}
            onClick={() => setPicked([...picked, i])}
          >
            {w}
          </button>
        ))}
      </div>
      {!locked && (
        <div className="row">
          <button type="button" className="btn ghost" onClick={() => setPicked([])} disabled={!picked.length}>
            Zurücksetzen
          </button>
          <button
            type="button"
            className="btn primary"
            disabled={!done}
            onClick={() => onAnswer({ ok: checkStrict(sentence, ex.answers), almost: false, given: sentence, expected: ex.answers[0] })}
          >
            Prüfen
          </button>
        </div>
      )}
    </div>
  )
}

// ---------- Eingabefeld ----------

function TextAnswer({
  locked,
  onSubmit,
  placeholder,
  initial = '',
  multiline = false,
}: {
  locked: boolean
  onSubmit: (given: string) => void
  placeholder?: string
  initial?: string
  multiline?: boolean
}) {
  const [value, setValue] = useState(initial)
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null)
  useEffect(() => {
    if (!locked) ref.current?.focus()
  }, [locked])
  const submit = () => {
    if (!locked && value.trim()) onSubmit(value)
  }
  const common = {
    ref,
    value,
    disabled: locked,
    placeholder,
    autoCapitalize: 'off',
    autoComplete: 'off',
    autoCorrect: 'off',
    spellCheck: false,
    className: 'text-answer',
    'aria-label': 'Antwort',
  } as const
  return (
    <form
      className="answer-form"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      {multiline ? (
        <textarea
          {...common}
          rows={2}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              submit()
            }
          }}
        />
      ) : (
        <input {...common} type="text" onChange={(e) => setValue(e.target.value)} />
      )}
      {!locked && (
        <button className="btn primary" type="submit" disabled={!value.trim()}>
          Prüfen
        </button>
      )}
    </form>
  )
}
