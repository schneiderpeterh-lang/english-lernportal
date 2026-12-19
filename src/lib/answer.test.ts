import { describe, expect, it } from 'vitest'
import { checkStrict, checkVocab, normalize } from './answer'
import { parseWordList } from './format'

describe('normalize', () => {
  it('ignoriert Groß-/Kleinschreibung, Leerzeichen und Satzzeichen am Ende', () => {
    expect(normalize('  We  were in London. ')).toBe('we were in london')
  })
  it('behandelt Kurzformen wie Langformen', () => {
    expect(normalize("didn't")).toBe(normalize('did not'))
    expect(normalize('I’m going to')).toBe(normalize('I am going to'))
    expect(normalize("can't")).toBe(normalize('cannot'))
  })
})

describe('checkStrict (Grammatik)', () => {
  it('akzeptiert Varianten', () => {
    expect(checkStrict('did not go', ["didn't go"])).toBe(true)
    expect(checkStrict('Where did you stay', ['Where did you stay?'])).toBe(true)
  })
  it('ist bei Grammatik streng', () => {
    expect(checkStrict('plays', ['played'])).toBe(false)
    expect(checkStrict('', ['was'])).toBe(false)
  })
})

describe('checkVocab', () => {
  it('erkennt richtige Antworten, auch ohne „to“', () => {
    expect(checkVocab('swim', ['to swim'])).toBe('correct')
    expect(checkVocab('to swim', ['to swim'])).toBe('correct')
    expect(checkVocab('Hold on please', ['Hold on, please.'])).toBe('correct')
  })
  it('wertet kleine Tippfehler als „fast richtig“', () => {
    expect(checkVocab('suitcse', ['suitcase'])).toBe('almost')
    expect(checkVocab('neighbor', ['neighbour'])).toBe('almost')
  })
  it('lehnt falsche Wörter ab', () => {
    expect(checkVocab('hot', ['cold'])).toBe('wrong')
    expect(checkVocab('cat', ['car'])).toBe('wrong')
  })
})

describe('parseWordList', () => {
  it('liest Semikolon und Tab', () => {
    const list = parseWordList('harbour ; Hafen\nto explore\terkunden\n\nkaputt', 'u3')
    expect(list.map((v) => v.en)).toEqual(['harbour', 'to explore'])
    expect(list[0]).toMatchObject({ id: 'book-u3-harbour', de: 'Hafen', source: 'book' })
  })
})
