import { describe, expect, it } from 'vitest'
import { checkStrict, normalize } from '../lib/answer'
import { UNITS } from './index'

const words = (s: string) =>
  normalize(s)
    .split(' ')
    .filter(Boolean)
    .sort()
    .join(' ')

describe('Inhalte', () => {
  const ids = new Set<string>()

  for (const unit of UNITS) {
    describe(`Unit ${unit.number}`, () => {
      it('hat eindeutige IDs', () => {
        for (const v of unit.vocab) {
          expect(ids.has(v.id), v.id).toBe(false)
          ids.add(v.id)
        }
        for (const t of unit.grammar) {
          expect(ids.has(t.id), t.id).toBe(false)
          ids.add(t.id)
          for (const ex of t.exercises) {
            expect(ids.has(ex.id), ex.id).toBe(false)
            ids.add(ex.id)
          }
        }
      })

      it('hat genug Vokabeln und Übungen', () => {
        expect(unit.vocab.length).toBeGreaterThanOrEqual(40)
        for (const t of unit.grammar) expect(t.exercises.length, t.id).toBeGreaterThanOrEqual(10)
      })

      for (const topic of unit.grammar) {
        it(`${topic.title}: alle Übungen sind lösbar`, () => {
          for (const ex of topic.exercises) {
            switch (ex.type) {
              case 'gap':
                expect(ex.sentence.split('___').length, ex.id).toBe(2)
                expect(ex.answers.length, ex.id).toBeGreaterThan(0)
                expect(checkStrict(ex.answers[0], ex.answers), ex.id).toBe(true)
                break
              case 'choice':
                expect(ex.correct, ex.id).toBeGreaterThanOrEqual(0)
                expect(ex.correct, ex.id).toBeLessThan(ex.options.length)
                expect(new Set(ex.options).size, ex.id).toBe(ex.options.length)
                break
              case 'order':
                // jede Musterlösung besteht genau aus den Wortbausteinen
                for (const a of ex.answers) expect(words(a), `${ex.id}: ${a}`).toBe(words(ex.words.join(' ')))
                break
              case 'fix':
                // der Fehlersatz selbst darf nicht als richtig gelten
                expect(checkStrict(ex.sentence, ex.answers), ex.id).toBe(false)
                break
            }
            expect(ex.hint.length, ex.id).toBeGreaterThan(3)
          }
        })
      }
    })
  }
})
