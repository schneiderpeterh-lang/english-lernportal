// Zusammenstellen von Übungsrunden: tägliches Training, Unit-Übungen, Klassenarbeit.
import { UNITS, allExercises, allVocab, getUnit, unitVocab } from '../content'
import type { Exercise, GrammarTopic, Unit, VocabItem } from '../types'
import { type Progress, today } from './progress'

export type VocabMode = 'mc-en-de' | 'mc-de-en' | 'type'

export type Task =
  | { kind: 'vocab'; key: string; unitId: string; item: VocabItem; mode: VocabMode; options?: string[] }
  | { kind: 'exercise'; key: string; unitId: string; topicId: string; ex: Exercise }

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Neue Wörter zuerst erkennen, dann schreiben */
export function modeFor(box: number): VocabMode {
  if (box <= 0) return 'mc-en-de'
  if (box === 1) return 'mc-de-en'
  return 'type'
}

let counter = 0
const key = () => `t${++counter}`

export function vocabTask(unitId: string, item: VocabItem, pool: VocabItem[], mode: VocabMode): Task {
  if (mode === 'type') return { kind: 'vocab', key: key(), unitId, item, mode }
  const field = mode === 'mc-en-de' ? 'de' : 'en'
  const distractors = shuffle(pool.filter((v) => v.id !== item.id && v[field] !== item[field]))
    .slice(0, 3)
    .map((v) => v[field])
  return { kind: 'vocab', key: key(), unitId, item, mode, options: shuffle([item[field], ...distractors]) }
}

export function exerciseTask(unitId: string, topic: GrammarTopic, ex: Exercise): Task {
  return { kind: 'exercise', key: key(), unitId, topicId: topic.id, ex }
}

/** Wie dringend sollte eine Übung wiederholt werden? (höher = dringender) */
function exercisePriority(p: Progress, id: string): number {
  const s = p.exercises[id]
  if (!s) return 2
  if (s.last === 'wrong') return 3
  return s.wrong > s.right ? 1.5 : 0.5
}

function pickExercises(p: Progress, items: { unit: Unit; topic: GrammarTopic; ex: Exercise }[], n: number) {
  return shuffle(items)
    .map((it) => ({ it, score: exercisePriority(p, it.ex.id) + Math.random() }))
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map(({ it }) => it)
}

/**
 * Tägliches Training: fällige Vokabeln aus allen Units (Wiederholung),
 * dazu neue Wörter – bevorzugt aus der aktuellen Unit – und Grammatik gemischt.
 */
export function buildDaily(p: Progress, focusUnitId: string, size = 20): Task[] {
  const date = today()
  const vocabCount = Math.round(size * 0.6)
  const all = allVocab(p.bookVocab)
  const pool = all.map((v) => v.item)

  const due = all
    .filter(({ item }) => p.vocab[item.id] && p.vocab[item.id].due <= date)
    .sort((a, b) => p.vocab[a.item.id].due.localeCompare(p.vocab[b.item.id].due))
  const fresh = all.filter(({ item }) => !p.vocab[item.id])
  const freshFocus = shuffle(fresh.filter((v) => v.unit.id === focusUnitId))
  const freshOther = shuffle(fresh.filter((v) => v.unit.id !== focusUnitId))

  const picked: typeof all = due.slice(0, vocabCount)
  // höchstens 8 neue Wörter pro Tag, ca. zwei Drittel aus der aktuellen Unit
  const newSlots = Math.min(8, vocabCount - picked.length)
  const focusSlots = Math.ceil(newSlots * 0.67)
  picked.push(...freshFocus.slice(0, focusSlots))
  picked.push(...freshOther.slice(0, newSlots - Math.min(focusSlots, freshFocus.length)))
  // falls immer noch Platz: noch nicht fällige, aber schwache Wörter
  if (picked.length < vocabCount) {
    const ids = new Set(picked.map((v) => v.item.id))
    const weak = all
      .filter(({ item }) => !ids.has(item.id) && p.vocab[item.id])
      .sort((a, b) => p.vocab[a.item.id].box - p.vocab[b.item.id].box)
    picked.push(...weak.slice(0, vocabCount - picked.length))
  }

  // Grammatik füllt die Runde bis zum Tagesziel auf
  const grammarCount = size - picked.length
  const exercises = allExercises()
  const focusEx = exercises.filter((e) => e.unit.id === focusUnitId)
  const otherEx = exercises.filter((e) => e.unit.id !== focusUnitId)
  const focusN = Math.ceil(grammarCount / 2)
  const chosen = [...pickExercises(p, focusEx, focusN), ...pickExercises(p, otherEx, grammarCount - focusN)]

  const vocabTasks = picked.map(({ unit, item }) => vocabTask(unit.id, item, pool, modeFor(p.vocab[item.id]?.box ?? 0)))
  const exTasks = chosen.map(({ unit, topic, ex }) => exerciseTask(unit.id, topic, ex))
  return interleave(shuffle(vocabTasks), shuffle(exTasks))
}

function interleave(a: Task[], b: Task[]): Task[] {
  const out: Task[] = []
  const ratio = a.length / Math.max(1, b.length)
  let ia = 0
  let ib = 0
  while (ia < a.length || ib < b.length) {
    const take = Math.max(1, Math.round(ratio))
    for (let k = 0; k < take && ia < a.length; k++) out.push(a[ia++])
    if (ib < b.length) out.push(b[ib++])
  }
  return out
}

/** Vokabeln einer Unit üben: zuerst fällige und schwache, dann neue */
export function buildUnitVocab(p: Progress, unitId: string, size = 15): Task[] {
  const unit = getUnit(unitId)
  if (!unit) return []
  const items = unitVocab(unit, p.bookVocab)
  const date = today()
  const scored = shuffle(items).map((item) => {
    const s = p.vocab[item.id]
    const score = !s ? 2 : s.due <= date ? 3 + (6 - s.box) : 6 - s.box - 5
    return { item, score: score + Math.random() }
  })
  scored.sort((a, b) => b.score - a.score)
  const pool = allVocab(p.bookVocab).map((v) => v.item)
  return scored.slice(0, size).map(({ item }) => vocabTask(unit.id, item, pool, modeFor(p.vocab[item.id]?.box ?? 0)))
}

/** Grammatikthema üben */
export function buildTopic(p: Progress, unitId: string, topic: GrammarTopic, size = 10): Task[] {
  const unit = getUnit(unitId)
  if (!unit) return []
  return pickExercises(
    p,
    topic.exercises.map((ex) => ({ unit, topic, ex })),
    size,
  ).map(({ topic: t, ex }) => exerciseTask(unitId, t, ex))
}

/** Klassenarbeit üben: Vokabeln schreiben + Grammatik aus allen Themen der Unit */
export function buildTest(p: Progress, unitId: string): Task[] {
  const unit = getUnit(unitId)
  if (!unit) return []
  const vocab = shuffle(unitVocab(unit, p.bookVocab))
    .slice(0, 10)
    .map((item) => vocabTask(unit.id, item, [], 'type'))
  const perTopic = Math.max(3, Math.floor(15 / unit.grammar.length))
  const ex = unit.grammar.flatMap((topic) =>
    shuffle(topic.exercises)
      .slice(0, perTopic)
      .map((e) => exerciseTask(unit.id, topic, e)),
  )
  return [...vocab, ...shuffle(ex)]
}

export { UNITS }
