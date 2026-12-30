import { deepStrictEqual, ok } from 'node:assert/strict'
import { studyText, studyOptions } from '../web/core/study.js'

function replay(run, actor) {
  const { events } = run
  const human = actor === 'participant'
  ok(Array.isArray(events) && events.length >= studyText.length && events.length <= 1536)
  let erased = 0, accepted = 0, mistakes = 0, last = 0
  const cells = []
  for (const [index, event] of events.entries()) {
    deepStrictEqual(Object.keys(event).sort(), ['down', 'edit', 'erase', 'index', 'match', 'trusted'])
    ok(event.index === index && event.trusted === human)
    ok(typeof event.match === 'boolean' && typeof event.erase === 'boolean')
    ok(event.down >= last && event.edit >= event.down && Number.isFinite(event.edit))
    if (!human) {
      ok(!event.erase && event.match && event.down >= (index + 1) * 12000 / studyOptions.speed)
    }
    if (event.erase) {
      ok(!event.match && cells.length > 0)
      cells.pop()
      erased++
    } else {
      if (!event.match) mistakes++
      cells.push(event.match)
      accepted++
    }
    last = event.edit
    if (index !== events.length - 1) ok(cells.length !== studyText.length || !cells.every(Boolean))
  }
  ok(cells.length === studyText.length && cells.every(Boolean) && last > 0)
  const correct = cells.length
  const scale = 12000 / last
  deepStrictEqual(run, {
    actor, events, accepted, correct, erased, mistakes, elapsed: last, wpm: correct * scale, rawWpm: accepted * scale
  })
  return { correct, mistakes, erased, wpm: run.wpm, elapsed: last }
}

export function verifyStudy(report) {
  ok(report.version === 1 && report.protocol === 'slow-control' && report.runs.length === 2)
  deepStrictEqual(Object.keys(report).sort(), ['protocol', 'runs', 'version'])
  const participant = replay(report.runs[0], 'participant')
  const bot = replay(report.runs[1], 'bot')
  return { status: 'verified', provenance: 'operator_supplied', slowControl: participant.wpm <= 30, participant, bot }
}
