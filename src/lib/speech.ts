// Vorlesen über die Sprachausgabe des Browsers (britische Stimme, wenn vorhanden).

let voice: SpeechSynthesisVoice | null = null

function pickVoice() {
  if (!('speechSynthesis' in window)) return
  const voices = speechSynthesis.getVoices()
  voice =
    voices.find((v) => v.lang === 'en-GB' && /female|google|libby|sonia|serena|kate/i.test(v.name)) ??
    voices.find((v) => v.lang === 'en-GB') ??
    voices.find((v) => v.lang.startsWith('en')) ??
    null
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  pickVoice()
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice)
}

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

export function speak(text: string) {
  if (!canSpeak) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text.replace(/___/g, 'blank').replace(/…/g, ''))
  u.lang = 'en-GB'
  if (voice) u.voice = voice
  u.rate = 0.9
  speechSynthesis.speak(u)
}
