import { random } from '../web/core/passages.js'
import { studyText } from '../web/core/study.js'
import { config } from '../web/core/config.js'

const categories = {
  punctuation: ['Wait, now!', "It's 3:15.", 'Are we #2?', 'Go (left).', 'A/B = 1?', 'Save 50%.'],
  repeats: ['Balloon', 'bookkeeper', 'Mississippi', 'zzzzzz', 'assess', 'caffeine'],
  pauses: ['Stop. Go!', 'Red, blue.', 'One; two?', 'Take five.', 'Rest: now.', 'Wait!'],
  layouts: ['Edge keys', 'Dvorak?', 'A quick fox', 'Step left', 'High notes', 'Jump back'],
  diacritics: ['Café', 'école', 'mañana', 'français', 'Tromsø', 'naïve'],
  complex: ['👩🏽‍💻', '🇮🇳', '👨‍👩‍👦', 'नमस्ते', '✈️', 'ä́']
}

const layouts = ['qwerty', 'dvorak', 'left', 'right', 'touch']
const policies = ['immediate', 'word', 'none']

function caseFor(id, category, text, options, extra = {}) {
  return { id, category, text, options: config(options), changes: [], surface: 'dom', fast: true, ...extra }
}

export function workload(native) {
  const cases = []
  const rng = random(0x38a5c19)
  for (const [category, choices] of Object.entries(categories)) {
    for (let i = 0; i < 180; i++) {
      const pick = () => choices[Math.floor(rng() * choices.length)]
      const text = [pick(), pick(), pick()].join(' ') + ' ' + (100 + i)
      const layout = layouts[i % layouts.length]
      const options = {
        layout, seed: cases.length + 101, accuracy: [100, 96, 85][i % 3],
        correction: policies[Math.floor(i / 3) % 3], slowdown: 2, burst: 3, jitter: 10
      }
      const changes = category === 'layouts' ? [{ at: 5, layout: layouts[(i + 1) % 5] }] : []
      cases.push(caseFor(category + '-' + i, category, text, options, { changes }))
    }
  }
  const text = 'Quiet foxes, café! é 👋🏽 42.'
  const changes = [{ at: 6, layout: 'dvorak' }, { at: 13, layout: 'left' }, { at: 20, layout: 'right' }]
  cases.push(caseFor('held-out', 'challenge', text, { accuracy: 100, speed: 600, jitter: 8 },
    { changes, fast: false, focusAfter: 23 }))
  for (const speed of [600, 900, 1200]) {
    for (let repeat = 0; repeat < 3; repeat++) {
      cases.push(caseFor('paced-' + speed + '-' + repeat, 'paced', 'Tap tap! A red kite turns.',
        { speed, accuracy: 100, jitter: 8, burst: 3, slowdown: 1.5 }, { fast: false }))
    }
  }
  for (let i = 0; i < 5; i++) {
    cases.push(caseFor('limit-' + i, 'limit', 'A salt breeze lifts the flag. '.repeat(10), { accuracy: 100 }))
  }
  const pairs = ['Red, red! A blue kite.', 'Niña, mañana. Café.', 'Tess sees a balloon.', '👋🏽 é ä́! A flag 🇮🇳.']
  for (const [i, passage] of pairs.entries()) {
    for (const j of policies.keys()) {
      const correction = policies[(i + j) % policies.length]
      cases.push(caseFor('paired-' + i + '-' + correction, 'paired', passage, {
        speed: 900, seed: 817 + i, accuracy: 85, correction, slowdown: 2, layout: layouts[i]
      }, { fast: false }))
    }
  }
  const keyboardText = 'Tap tap! A red kite turns.'
  for (const speed of [600, 900, 1200]) {
    for (let i = 0; i < 3; i++) {
      cases.push(caseFor('keyboard-' + speed + '-' + i, 'keyboard', keyboardText,
        { speed, accuracy: 100 }, { surface: 'trusted', fast: false }))
    }
  }
  for (let i = 0; i < 5; i++) {
    cases.push(caseFor('keyboard-limit-' + i, 'keyboard-limit', 'A salt breeze lifts the flag. '.repeat(4),
      { speed: 1200, accuracy: 100 }, { surface: 'trusted', fast: true }))
  }
  const comparison = studyText
  cases.push(caseFor('control', 'control', comparison, { speed: 20, accuracy: 100 },
    { surface: 'trusted', fast: false }))
  cases.push(caseFor('bot', 'control', comparison, { speed: 600, accuracy: 100 }, { fast: false }))
  if (native) {
    for (let i = 0; i < 3; i++) {
      cases.push(caseFor('appkit-' + i, 'native', text, { accuracy: 90, speed: 900, layout: layouts[i] },
        { surface: 'appkit', changes, fast: false }))
    }
    cases.push(caseFor('appkit-focus', 'native-focus', text, { accuracy: 100, speed: 600, jitter: 8 },
      { surface: 'appkit', changes, fast: false, focusAfter: 23 }))
    cases.push(caseFor('appkit-limit', 'native', 'A salt breeze lifts the flag. '.repeat(10),
      { accuracy: 100 }, { surface: 'appkit' }))
  }
  return cases
}
