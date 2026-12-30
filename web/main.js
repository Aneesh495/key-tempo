import { Session } from './core/run.js'
import { generate } from './core/passages.js'
import { config } from './core/config.js'
import { passage, LabError, requireThat } from './core/text.js'
import { Editor } from './editor.js'
import { refresh } from './chart.js'
import { Comparison } from './core/comparison.js'
import { practiceVoice } from './voice.js'

const get = id => document.getElementById(id)
const editor = get('editor')
const source = get('source')
const prompt = get('prompt')
const form = get('settings')
const language = get('language')
let running = null
let speak = () => {}
let current = null
const study = new Comparison()

function showStudy() {
  get('study').hidden = !study.rows.length
  get('runs').replaceChildren(...study.rows.map(item => {
    const row = document.createElement('tr')
    for (const value of [item.actor, item.layout, item.wpm.toFixed(1), (item.accuracy * 100).toFixed(1) + '%', item.mistakes]) {
      row.insertCell().textContent = value
    }
    return row
  }))
}

get('export').onclick = () => {
  const url = URL.createObjectURL(new Blob([study.export()], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'key-tempo-summary.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function settings() {
  requireThat(form.checkValidity(), 'invalid_config')
  const entries = Array.from(form.elements).filter(field => field.name).map(field =>
    [field.name, field.type === 'number' ? field.valueAsNumber : field.value])
  return config(Object.fromEntries(entries))
}

function status(text) {
  get('score').textContent = text.replaceAll('_', ' ')
}

function lock(active) {
  for (const control of [...form.elements, ...['human', 'play', 'custom', 'shuffle', 'language', 'source'].map(get)]) {
    control.disabled = active
  }
  get('cancel').disabled = !active
  if (!active) get('hint').textContent = form.mode.value === 'copy' ? 'Copy mode fills the editor without scoring.' :
    'Per-key runs reject paste and stop when the editor loses focus.'
}

function reset() {
  running?.stop('cancelled')
  running = null
  current = null
  speak(null)
  speak = () => {}
  editor.readOnly = true
  editor.value = ''
  get('touch').replaceChildren()
  get('touch').hidden = true
  lock(false)
  for (const id of ['wpm', 'raw', 'count', 'accuracy']) get(id).textContent = id === 'accuracy' ? '0%' : '0'
  refresh(null)
  status('Ready')
}

function choose() {
  reset()
  study.clear()
  showStudy()
  source.hidden = language.value !== 'custom'
  if (source.hidden) {
    source.value = ''
    prompt.textContent = generate(Number(form.seed.value), language.value)
  } else {
    prompt.textContent = source.value
  }
}

function show(session) {
  if (current !== session) return
  const { ledger } = session
  const result = session.result()
  get('wpm').textContent = result.wpm.toFixed(1)
  get('raw').textContent = result.rawWpm.toFixed(1)
  get('accuracy').textContent = (result.accuracy * 100).toFixed(1) + '%'
  get('count').textContent = result.correct + '/' + ledger.target.length
  const nodes = ledger.target.map((cell, index) => {
    const span = document.createElement('span')
    span.textContent = cell
    if (index < ledger.cells.length) span.className = ledger.cells[index] === cell ? 'done' : 'bad'
    else if (index === ledger.cells.length && session.status === 'running') span.className = 'next'
    return span
  })
  prompt.replaceChildren(...nodes)
  if (session.status === 'running') {
    speak(ledger.cells.length)
    status(session.actions ? 'Bot typing' : 'Practice')
  } else {
    speak(null)
    if (session.status === 'complete' && running) {
      study.include(session)
      showStudy()
    }
    running = null
    lock(false)
    get('touch').hidden = true
    status(session.status === 'complete' && !result.exact ? 'Finished with errors' : session.status)
  }
  refresh(session)
}

function touchKeys(cells, surface) {
  const pad = get('touch')
  pad.hidden = false
  for (const key of [...new Set(cells), 'Backspace']) {
    const button = document.createElement('button')
    button.textContent = key === ' ' ? 'Space' : key
    button.onpointerdown = event => {
      event.preventDefault()
      if (event.isTrusted && running === surface) surface.tap(key)
    }
    pad.append(button)
  }
}

async function start(human) {
  if (running) return
  try {
    const options = settings()
    const text = prompt.textContent
    const cells = passage(text)
    if (options.mode === 'copy') {
      reset()
      editor.value = text
      status('Copied to editor · Unscored')
      return
    }
    const voice = practiceVoice(cells, options.voice, language.value)
    const session = new Session(text, options, { human })
    reset()
    speak = voice
    current = session
    editor.readOnly = false
    editor.focus()
    lock(true)
    const surface = new Editor(editor, session, show)
    running = surface
    if (human && options.layout === 'touch') touchKeys(cells, surface)
    if (human && ['left', 'right'].includes(options.layout)) {
      get('hint').textContent = 'Hold Alt to mirror the opposite half of the keyboard.'
    }
    show(session)
    if (!human) {
      await session.play(surface, show)
      show(session)
    }
  } catch (error) {
    running?.stop('surface_failed')
    status(error instanceof LabError ? error.code : 'surface_failed')
  }
}

get('human').onclick = () => start(true)
get('play').onclick = () => start(false)
get('cancel').onpointerdown = event => {
  event.preventDefault()
  running?.stop('cancelled')
}
get('cancel').onclick = () => running?.stop('cancelled')
get('reset').onclick = () => {
  reset()
  source.value = ''
  language.value = 'english'
  choose()
}
language.onchange = choose
get('custom').onclick = () => {
  source.value = prompt.textContent
  language.value = 'custom'
  choose()
  source.focus()
}
get('shuffle').onclick = () => {
  if (language.value === 'custom') language.value = 'english'
  form.seed.value = String(crypto.getRandomValues(new Uint32Array(1))[0] || 1)
  choose()
}
source.oninput = () => {
  reset()
  study.clear()
  showStudy()
  prompt.textContent = source.value
}
form.onsubmit = event => event.preventDefault()
form.mode.onchange = () => {
  get('hint').textContent = form.mode.value === 'copy' ? 'Copy mode fills the editor without scoring.' :
    'Per-key runs reject paste and stop when the editor loses focus.'
}
choose()
