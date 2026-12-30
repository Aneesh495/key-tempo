import { Session } from './core/run.js'
import { Editor } from './editor.js'
import { studyText, studyOptions, recordStudy, studyRun } from './core/study.js'

const get = name => document.getElementById(name)
const editor = get('editor')
const score = get('score')
const runs = []
let active = null
get('prompt').textContent = studyText

function update() {
  get('practice').disabled = Boolean(active)
  get('bot').disabled = Boolean(active) || runs.length !== 1
  get('save').disabled = Boolean(active) || runs.length !== 2
  get('runs').replaceChildren(...runs.map(run => {
    const row = document.createElement('tr')
    for (const value of [run.actor, run.wpm.toFixed(1), run.mistakes, run.erased, (run.elapsed / 1000).toFixed(2)]) {
      row.insertCell().textContent = value
    }
    return row
  }))
}

function clear() {
  active?.stop('cancelled')
  active = null
  runs.length = 0
  editor.value = ''
  score.textContent = 'Ready'
  update()
}

async function start(human) {
  if (active) return
  if (human) clear()
  const session = new Session(studyText, studyOptions, { human })
  recordStudy(session)
  editor.value = ''
  editor.readOnly = false
  editor.focus()
  const onChange = () => {
    if (active !== surface) return
    if (session.status === 'running') {
      score.textContent = session.ledger.score().correct + '/' + studyText.length + ' correct'
      return
    }
    active = null
    if (session.status === 'complete') runs.push(studyRun(session))
    score.textContent = session.status.replaceAll('_', ' ')
    update()
  }
  const surface = new Editor(editor, session, onChange)
  active = surface
  update()
  onChange()
  if (!human) {
    await session.play(surface, onChange)
    onChange()
  }
}

get('reset').onclick = clear
get('practice').onclick = () => start(true)
get('bot').onclick = () => start(false)
get('save').onclick = () => {
  const report = { version: 1, protocol: 'slow-control', runs }
  const url = URL.createObjectURL(new Blob([JSON.stringify(report)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'key-tempo-study.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
clear()
