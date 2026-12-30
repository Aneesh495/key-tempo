import { requireThat } from './text.js'

export const studyText = 'Slow hand.'
export const studyOptions = Object.freeze({ speed: 600, accuracy: 100, layout: 'qwerty' })

// A participant's wrong letter is reduced to a match bit before export.
function receipt(session, event, index) {
  const position = session.ledger.events[index].position
  const erase = event.pair.key.key === 'Backspace'
  const start = session.ledger.start
  return {
    index, erase, match: !erase && event.pair.edit.data === studyText[position - 1],
    trusted: event.pair.key.trusted && event.pair.edit.trusted,
    down: event.pair.key.time - start, edit: event.pair.edit.time - start
  }
}

export function studyRun(session) {
  requireThat(session.target === studyText && session.status === 'complete', 'unfinished_study')
  requireThat(session.settings.layout === 'qwerty', 'invalid_layout')
  const events = session.studyEvents
  const manual = !session.actions
  requireThat(events.length === session.ledger.events.length && events.every(row => row.trusted === manual),
    'invalid_observation')
  const { accepted, correct, erased, mistakes, elapsed, wpm, rawWpm } = session.result()
  return { actor: manual ? 'participant' : 'bot', events, accepted, correct, erased, mistakes, elapsed, wpm, rawWpm }
}

export function recordStudy(session) {
  session.studyEvents = []
  session.record = event => session.studyEvents.push(receipt(session, event, session.studyEvents.length))
}
