import type { Exercise, GrammarTopic, Unit, VocabItem } from '../types'
import unit1 from './units/unit1.json'
import unit2 from './units/unit2.json'
import unit3 from './units/unit3.json'

/** Neue Units: JSON-Datei anlegen und hier eintragen. */
export const UNITS: Unit[] = [unit1, unit2, unit3] as Unit[]

/** Die Unit, die gerade in der Schule dran ist (Schwerpunkt auf der Startseite). */
export const FOCUS_UNIT_ID = 'u3'

export const BOOK = 'Access G9 (Ausgabe 2019), Band 2 – NRW'

export function getUnit(id: string): Unit | undefined {
  return UNITS.find((u) => u.id === id)
}

export function getTopic(id: string): { unit: Unit; topic: GrammarTopic } | undefined {
  for (const unit of UNITS) {
    const topic = unit.grammar.find((t) => t.id === id)
    if (topic) return { unit, topic }
  }
  return undefined
}

/** Eigene Vokabeln plus lokal importierte Buch-Vokabeln einer Unit */
export function unitVocab(unit: Unit, book: Record<string, VocabItem[]>): VocabItem[] {
  return [...unit.vocab, ...(book[unit.id] ?? [])]
}

export function allVocab(book: Record<string, VocabItem[]>): { unit: Unit; item: VocabItem }[] {
  return UNITS.flatMap((unit) => unitVocab(unit, book).map((item) => ({ unit, item })))
}

export function allExercises(): { unit: Unit; topic: GrammarTopic; ex: Exercise }[] {
  return UNITS.flatMap((unit) => unit.grammar.flatMap((topic) => topic.exercises.map((ex) => ({ unit, topic, ex }))))
}

export function findVocab(id: string, book: Record<string, VocabItem[]>): VocabItem | undefined {
  return allVocab(book).find((v) => v.item.id === id)?.item
}

export function findExercise(id: string) {
  return allExercises().find((e) => e.ex.id === id)
}
