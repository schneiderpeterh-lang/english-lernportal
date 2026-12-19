// Vergleich von Antworten: tolerant bei Groß-/Kleinschreibung, Apostrophen,
// Kurzformen und Satzzeichen am Ende; bei Vokabeln zusätzlich bei kleinen Tippfehlern.

export type Verdict = 'correct' | 'almost' | 'wrong'

const CONTRACTIONS: [RegExp, string][] = [
  [/\bcan't\b/g, 'can not'],
  [/\bcannot\b/g, 'can not'],
  [/\bwon't\b/g, 'will not'],
  [/\bshan't\b/g, 'shall not'],
  [/n't\b/g, ' not'],
  [/'re\b/g, ' are'],
  [/'m\b/g, ' am'],
  [/'ll\b/g, ' will'],
  [/'ve\b/g, ' have'],
  [/'d\b/g, ' would'],
]

export function normalize(input: string): string {
  let s = input
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[“”„"]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!?…]+$/g, '')
    .replace(/\s+([,?!.])/g, '$1')
    .trim()
  for (const [re, rep] of CONTRACTIONS) s = s.replace(re, rep)
  return s.replace(/\s+/g, ' ').trim()
}

/** Levenshtein-Distanz (klein, reicht für einzelne Wörter und kurze Sätze) */
export function distance(a: string, b: string): number {
  if (a === b) return 0
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]
    prev[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j]
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1))
      diag = tmp
    }
  }
  return prev[b.length]
}

/** Grammatik: exakt (nach Normalisierung) */
export function checkStrict(input: string, answers: string[]): boolean {
  const n = normalize(input)
  if (!n) return false
  return answers.some((a) => normalize(a) === n)
}

/** Varianten einer Vokabel-Antwort: „to swim“ darf auch „swim“ sein, Klammerzusätze optional */
function vocabVariants(answer: string): string[] {
  const base = normalize(answer)
  const out = new Set([base])
  const noBrackets = normalize(answer.replace(/\([^)]*\)/g, ''))
  out.add(noBrackets)
  for (const v of [...out]) {
    if (v.startsWith('to ')) out.add(v.slice(3))
    if (v.startsWith('the ')) out.add(v.slice(4))
    if (v.startsWith('a ')) out.add(v.slice(2))
    if (v.startsWith('an ')) out.add(v.slice(3))
    out.add(v.replace(/\s*…\s*/g, ' ').replace(/[,]/g, '').trim())
  }
  return [...out].filter(Boolean)
}

/** Vokabeln: kleine Tippfehler zählen als „fast richtig“ */
export function checkVocab(input: string, answers: string[]): Verdict {
  const n = normalize(input).replace(/[,]/g, '')
  if (!n) return 'wrong'
  const variants = answers.flatMap(vocabVariants)
  const inputs = new Set([n])
  if (n.startsWith('to ')) inputs.add(n.slice(3))
  for (const i of inputs) if (variants.includes(i)) return 'correct'
  for (const v of variants) {
    for (const i of inputs) {
      const allowed = v.length >= 10 ? 2 : v.length >= 4 ? 1 : 0
      if (allowed > 0 && distance(i, v) <= allowed) return 'almost'
    }
  }
  return 'wrong'
}
