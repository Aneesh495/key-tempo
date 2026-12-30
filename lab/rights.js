import { requireThat, LabError } from '../web/core/text.js'

const editions = ['individual', 'school-basic', 'school-pro']
const modes = ['keyboard', 'composition', 'copy']
const approved = Object.freeze([])

export function capability(request) {
  requireThat(request && request.provider === 'typingclub' && editions.includes(request.edition), 'unknown_target')
  requireThat(modes.includes(request.mode), 'unknown_mode')
  const fields = ['version', 'environment', 'lesson', 'input', 'scoring', 'evidence', 'grant']
  requireThat(fields.every(key => typeof request[key] === 'string' && request[key].trim() &&
    request[key].length <= 256), 'incomplete_scope')
  const match = approved.find(entry => ['edition', 'mode', ...fields].every(key => request[key] === entry[key]))
  if (!match) throw new LabError('permission_unverified')
  return match
}

export function report() {
  return {
    provider: 'typingclub', status: 'disabled', editions, modes,
    approved: approved.length, lessonRuns: 0, externalScores: 0
  }
}
