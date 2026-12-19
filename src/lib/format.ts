import type { VocabItem } from '../types'

export function formatDate(d: string) {
  const [y, m, day] = d.split('-')
  return `${day}.${m}.${y}`
}

function slug(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/** Zeilen „englisch ; deutsch“ (auch Tab oder „ = “ als Trenner) einlesen */
export function parseWordList(text: string, unitId: string): VocabItem[] {
  const seen = new Set<string>()
  const out: VocabItem[] = []
  for (const line of text.split(/\r?\n/)) {
    const parts = line.split(/\t|;| = /)
    if (parts.length < 2) continue
    const en = parts[0].trim()
    const de = parts.slice(1).join('; ').trim()
    if (!en || !de) continue
    const id = `book-${unitId}-${slug(en)}`
    if (seen.has(id)) continue
    seen.add(id)
    out.push({ id, en, de, source: 'book' })
  }
  return out
}

