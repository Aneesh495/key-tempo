import { requireThat } from './core/text.js'

export function practiceVoice(cells, mode, language) {
  if (mode === 'off') return () => {}
  const synth = window.speechSynthesis
  const locale = { english: 'en', spanish: 'es', french: 'fr' }[language]
  const voice = synth?.getVoices().find(item => item.localService && item.lang.startsWith(locale))
  requireThat(voice, 'local_voice_unavailable')
  let last = -1
  return position => {
    if (position === null) {
      synth.cancel()
      return
    }
    if (position === last || position >= cells.length) return
    last = position
    if (mode === 'word' && position && cells[position - 1] !== ' ') return
    const phrase = mode === 'letter' ? cells[position] : cells.slice(position).join('').split(' ')[0]
    if (!phrase.trim()) return
    const utterance = new SpeechSynthesisUtterance(phrase)
    utterance.voice = voice
    synth.cancel()
    synth.speak(utterance)
  }
}
