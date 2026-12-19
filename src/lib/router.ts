// Mini-Router über den URL-Hash (funktioniert ohne Server-Konfiguration auf GitHub Pages).
import { useSyncExternalStore } from 'react'

function current(): string[] {
  return location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
}

let path = current()
const listeners = new Set<() => void>()
window.addEventListener('hashchange', () => {
  path = current()
  listeners.forEach((l) => l())
  window.scrollTo(0, 0)
})

export function useRoute(): string[] {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => path,
  )
}

export function go(to: string) {
  location.hash = to.startsWith('#') ? to : `#/${to.replace(/^\//, '')}`
}
