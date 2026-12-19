// Datenmodell der Inhalte (liegen als JSON in src/content/units)

export interface VocabItem {
  id: string
  en: string
  de: string
  /** Weitere akzeptierte englische Antworten */
  alt?: string[]
  example?: string
  /** Woher kommt das Wort: eigene Liste oder lokal importierte Buchliste */
  source?: 'portal' | 'book'
}

export interface GapExercise {
  type: 'gap'
  id: string
  /** Satz mit ___ als Lücke */
  sentence: string
  /** Erlaubte Antworten für die Lücke */
  answers: string[]
  /** Hinweis in Klammern, z. B. Grundform des Verbs */
  cue?: string
  hint: string
}

export interface ChoiceExercise {
  type: 'choice'
  id: string
  question: string
  options: string[]
  /** Index der richtigen Option */
  correct: number
  hint: string
}

export interface OrderExercise {
  type: 'order'
  id: string
  /** Wortbausteine in beliebiger Reihenfolge */
  words: string[]
  /** Richtige Sätze (ohne Satzzeichen am Ende wird verglichen) */
  answers: string[]
  hint: string
}

export interface FixExercise {
  type: 'fix'
  id: string
  /** Satz mit genau einem Fehler */
  sentence: string
  /** Richtige Fassungen */
  answers: string[]
  hint: string
}

export type Exercise = GapExercise | ChoiceExercise | OrderExercise | FixExercise

export interface GrammarTopic {
  id: string
  title: string
  /** Kurze Erklärung auf Deutsch, Absätze */
  explanation: string[]
  examples: { en: string; de: string }[]
  signalWords?: string[]
  exercises: Exercise[]
}

export interface Unit {
  id: string
  number: number
  title: string
  topic: string
  vocab: VocabItem[]
  grammar: GrammarTopic[]
}
