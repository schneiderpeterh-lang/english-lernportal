// Auswertungen: Streak, Sterne, Abzeichen, schwache Themen und Wörter.
import { UNITS, allVocab, unitVocab } from '../content'
import type { GrammarTopic, Unit } from '../types'
import { MASTERED_BOX, type Progress, addDays, today } from './progress'

export function streak(p: Progress, date = today()): number {
  const goal = p.settings.dailyGoal
  let d = date
  // Heute zählt mit, sobald das Ziel erreicht ist; sonst ab gestern rückwärts
  if ((p.days[d] ?? 0) < goal) d = addDays(d, -1)
  let n = 0
  while ((p.days[d] ?? 0) >= goal) {
    n++
    d = addDays(d, -1)
  }
  return n
}

export function bestStreak(p: Progress): number {
  const goal = p.settings.dailyGoal
  const days = Object.keys(p.days)
    .filter((d) => p.days[d] >= goal)
    .sort()
  let best = 0
  let cur = 0
  let prev = ''
  for (const d of days) {
    cur = prev && addDays(prev, 1) === d ? cur + 1 : 1
    best = Math.max(best, cur)
    prev = d
  }
  return best
}

export function topicAccuracy(p: Progress, topic: GrammarTopic) {
  let right = 0
  let wrong = 0
  let solved = 0
  for (const ex of topic.exercises) {
    const s = p.exercises[ex.id]
    if (!s) continue
    right += s.right
    wrong += s.wrong
    if (s.last === 'right') solved++
  }
  const attempts = right + wrong
  return { attempts, accuracy: attempts ? right / attempts : null, solved, total: topic.exercises.length }
}

export function unitStats(p: Progress, unit: Unit) {
  const vocab = unitVocab(unit, p.bookVocab)
  const mastered = vocab.filter((v) => (p.vocab[v.id]?.box ?? 0) >= MASTERED_BOX).length
  const started = vocab.filter((v) => p.vocab[v.id]).length
  const exTotal = unit.grammar.reduce((n, t) => n + t.exercises.length, 0)
  const exSolved = unit.grammar.reduce((n, t) => n + topicAccuracy(p, t).solved, 0)
  const vocabShare = vocab.length ? mastered / vocab.length : 0
  const grammarShare = exTotal ? exSolved / exTotal : 0
  const score = (vocabShare + grammarShare) / 2
  const stars = score >= 0.9 ? 3 : score >= 0.6 ? 2 : score >= 0.25 ? 1 : 0
  return { vocabTotal: vocab.length, mastered, started, exTotal, exSolved, score, stars }
}

export function masteredCount(p: Progress): number {
  return Object.values(p.vocab).filter((v) => v.box >= MASTERED_BOX).length
}

export function trickyVocab(p: Progress, limit = 15) {
  return allVocab(p.bookVocab)
    .map(({ unit, item }) => ({ unit, item, s: p.vocab[item.id] }))
    .filter((v) => v.s && v.s.wrong > 0)
    .sort((a, b) => b.s.wrong - b.s.right / 2 - (a.s.wrong - a.s.right / 2))
    .slice(0, limit)
}

export interface Badge {
  id: string
  icon: string
  title: string
  description: string
  earned: (p: Progress) => boolean
}

const totalTasks = (p: Progress) => Object.values(p.days).reduce((a, b) => a + b, 0)

export const BADGES: Badge[] = [
  { id: 'first', icon: '🚀', title: 'Los geht’s', description: 'Die erste Aufgabe gelöst', earned: (p) => totalTasks(p) >= 1 },
  { id: 'goal', icon: '🎯', title: 'Tagesziel', description: 'Zum ersten Mal das Tagesziel erreicht', earned: (p) => bestStreak(p) >= 1 },
  { id: 'streak3', icon: '🔥', title: '3 Tage am Stück', description: '3 Tage hintereinander das Tagesziel erreicht', earned: (p) => bestStreak(p) >= 3 },
  { id: 'streak7', icon: '🏅', title: 'Eine Woche!', description: '7 Tage hintereinander das Tagesziel erreicht', earned: (p) => bestStreak(p) >= 7 },
  { id: 'streak30', icon: '🏆', title: 'Ein Monat!', description: '30 Tage hintereinander das Tagesziel erreicht', earned: (p) => bestStreak(p) >= 30 },
  { id: 'words50', icon: '📗', title: '50 Wörter', description: '50 Vokabeln sicher gelernt', earned: (p) => masteredCount(p) >= 50 },
  { id: 'words100', icon: '📚', title: '100 Wörter', description: '100 Vokabeln sicher gelernt', earned: (p) => masteredCount(p) >= 100 },
  { id: 'tasks500', icon: '💪', title: 'Fleißig', description: '500 Aufgaben gelöst', earned: (p) => totalTasks(p) >= 500 },
  {
    id: 'grammar',
    icon: '🧩',
    title: 'Grammatik-Profi',
    description: 'Alle Übungen eines Grammatikthemas richtig gelöst',
    earned: (p) => UNITS.some((u) => u.grammar.some((t) => topicAccuracy(p, t).solved === t.exercises.length)),
  },
  { id: 'test', icon: '📝', title: 'Testlauf', description: 'Die erste Probe-Klassenarbeit geschrieben', earned: (p) => p.tests.length > 0 },
  { id: 'test90', icon: '⭐', title: 'Top vorbereitet', description: 'In einer Probe-Klassenarbeit mindestens 90 % erreicht', earned: (p) => p.tests.some((t) => t.score / t.total >= 0.9) },
  { id: 'stars3', icon: '🌟', title: 'Drei Sterne', description: 'Eine Unit mit drei Sternen abgeschlossen', earned: (p) => UNITS.some((u) => unitStats(p, u).stars === 3) },
]
