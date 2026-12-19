// Lernfortschritt: liegt nur im Browser (localStorage), Export/Import als JSON-Datei.
import { useSyncExternalStore } from 'react'
import type { VocabItem } from '../types'

export interface VocabState {
  /** Leitner-Fach 0–6 */
  box: number
  /** Fällig ab (YYYY-MM-DD) */
  due: string
  right: number
  wrong: number
}

export interface ExerciseState {
  right: number
  wrong: number
  last: 'right' | 'wrong'
}

export interface Report {
  id: string
  itemId: string
  text: string
  note: string
  date: string
}

export interface TestResult {
  unitId: string
  date: string
  score: number
  total: number
  weakTopics: string[]
}

export interface Settings {
  dailyGoal: number
  pin?: string
  theme: 'auto' | 'light' | 'dark'
}

export interface Progress {
  version: 1
  vocab: Record<string, VocabState>
  exercises: Record<string, ExerciseState>
  /** Erledigte Aufgaben pro Tag */
  days: Record<string, number>
  /** Lokal importierte Buch-Vokabeln pro Unit – verlassen das Gerät nie */
  bookVocab: Record<string, VocabItem[]>
  reports: Report[]
  tests: TestResult[]
  settings: Settings
  badges: Record<string, string>
}

const KEY = 'english-lernportal:v1'

export function emptyProgress(): Progress {
  return {
    version: 1,
    vocab: {},
    exercises: {},
    days: {},
    bookVocab: {},
    reports: [],
    tests: [],
    settings: { dailyGoal: 20, theme: 'auto' },
    badges: {},
  }
}

export function today(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number)
  return today(new Date(y, m - 1, d + n))
}

function sanitize(raw: unknown): Progress {
  const base = emptyProgress()
  if (!raw || typeof raw !== 'object') return base
  const p = raw as Partial<Progress>
  return {
    ...base,
    ...p,
    version: 1,
    settings: { ...base.settings, ...(p.settings ?? {}) },
    vocab: p.vocab ?? {},
    exercises: p.exercises ?? {},
    days: p.days ?? {},
    bookVocab: p.bookVocab ?? {},
    reports: p.reports ?? [],
    tests: p.tests ?? [],
    badges: p.badges ?? {},
  }
}

function load(): Progress {
  try {
    const s = localStorage.getItem(KEY)
    return s ? sanitize(JSON.parse(s)) : emptyProgress()
  } catch {
    return emptyProgress()
  }
}

let state: Progress = load()
const listeners = new Set<() => void>()

export function getProgress(): Progress {
  return state
}

export function setProgress(next: Progress) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Speicher voll oder gesperrt – Fortschritt bleibt dann nur bis zum Neuladen erhalten
  }
  listeners.forEach((l) => l())
}

export function update(fn: (p: Progress) => Progress) {
  setProgress(fn(state))
}

export function useProgress(): Progress {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}

// ---- Leitner-System für Vokabeln ----

/** Abstand in Tagen bis zur nächsten Wiederholung je Fach */
export const INTERVALS = [0, 1, 2, 4, 7, 14, 30]
export const MASTERED_BOX = 4

export function recordVocab(id: string, ok: boolean, date = today()) {
  update((p) => {
    const cur = p.vocab[id] ?? { box: 0, due: date, right: 0, wrong: 0 }
    const box = ok ? Math.min(cur.box + 1, INTERVALS.length - 1) : Math.max(1, cur.box - 2)
    const due = ok ? addDays(date, INTERVALS[box]) : date
    return {
      ...p,
      vocab: {
        ...p.vocab,
        [id]: { box, due, right: cur.right + (ok ? 1 : 0), wrong: cur.wrong + (ok ? 0 : 1) },
      },
    }
  })
}

export function recordExercise(id: string, ok: boolean) {
  update((p) => {
    const cur = p.exercises[id] ?? { right: 0, wrong: 0, last: 'right' as const }
    return {
      ...p,
      exercises: {
        ...p.exercises,
        [id]: { right: cur.right + (ok ? 1 : 0), wrong: cur.wrong + (ok ? 0 : 1), last: ok ? 'right' : 'wrong' },
      },
    }
  })
}

export function countTask(date = today()) {
  update((p) => ({ ...p, days: { ...p.days, [date]: (p.days[date] ?? 0) + 1 } }))
}

// ---- Export / Import ----

export function exportProgress(): string {
  return JSON.stringify(state, null, 2)
}

export function importProgress(json: string) {
  const parsed = JSON.parse(json)
  if (!parsed || parsed.version !== 1) throw new Error('Unbekanntes Dateiformat')
  setProgress(sanitize(parsed))
}

export function resetProgress() {
  const keep = state.settings
  setProgress({ ...emptyProgress(), settings: keep, bookVocab: state.bookVocab })
}
