// Browser text-to-speech using the built-in Web Speech API (free, no API key, offline).
//
// Structured for multilingual expansion: speak() takes a language code, so switching to
// Kannada/Hindi/Telugu/Tamil later is just passing 'kn-IN'/'hi-IN'/'te-IN'/'ta-IN' plus
// the translated text -- no new dependency. The browser picks a matching installed voice.

const LANG_CODES = {
  en: 'en-US',
  kn: 'kn-IN',
  hi: 'hi-IN',
  te: 'te-IN',
  ta: 'ta-IN',
}

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

// Speaks the given text. Cancels anything currently being spoken first, so replays and
// step changes don't overlap. rate maps to the same 0.5–2x range as the video speed.
// volume 0 = muted, 1 = full.
export function speak(text, { lang = 'en', rate = 1, volume = 1 } = {}) {
  if (!isSpeechSupported() || !text) return
  window.speechSynthesis.cancel()
  if (volume <= 0) return // muted: cancel any speech and don't start new

  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = LANG_CODES[lang] || LANG_CODES.en
  utterance.rate = Math.min(Math.max(rate, 0.5), 2) // clamp to a sane range
  utterance.volume = Math.min(Math.max(volume, 0), 1)

  // Prefer a voice that matches the requested language, if the browser has one installed.
  const voices = window.speechSynthesis.getVoices()
  const match = voices.find((v) => v.lang === utterance.lang)
    || voices.find((v) => v.lang.startsWith((LANG_CODES[lang] || 'en').split('-')[0]))
  if (match) utterance.voice = match

  window.speechSynthesis.speak(utterance)
}

export function stopSpeaking() {
  if (isSpeechSupported()) window.speechSynthesis.cancel()
}