const plot = document.querySelector('#plot')
const scrub = document.querySelector('#scrub')
const metric = document.querySelector('#metric')
const detail = document.querySelector('#detail')
const ctx = plot.getContext('2d')
let rows = []

function draw() {
  const kind = metric.value
  const unit = kind === 'speed' ? 'WPM' : 'ms'
  const values = rows.map(row => row[kind])
  const max = Math.max(2, ...values)
  const x = i => 52 + 692 * i / Math.max(1, rows.length - 1)
  const y = value => 154 - 134 * value / max
  ctx.clearRect(0, 0, plot.width, plot.height)
  ctx.font = '13px system-ui'
  ctx.fillStyle = '#546966'
  for (const part of [0, 0.5, 1]) {
    const height = y(max * part)
    ctx.fillText((max * part).toFixed(0), 2, height + 4)
    ctx.fillStyle = '#d8dcd3'
    ctx.fillRect(52, height, 692, 1)
    ctx.fillStyle = '#546966'
  }
  if (!rows.length) {
    detail.textContent = 'Start a run to inspect individual receipts.'
    return
  }
  ctx.beginPath()
  values.forEach((value, i) => ctx.lineTo(x(i), y(value)))
  ctx.strokeStyle = '#c64220'
  ctx.lineWidth = 2
  ctx.stroke()
  const i = Number(scrub.value)
  ctx.beginPath()
  ctx.arc(x(i), y(values[i]), 5, 0, Math.PI * 2)
  ctx.fillStyle = '#152f32'
  ctx.fill()
  const row = rows[i]
  detail.textContent = 'Event ' + (i + 1) + ' · ' + row.action + ' · ' + values[i].toFixed(2) + ' ' + unit +
    ' · ' + row.correct + ' correct · ' + row.mistakes + ' mistakes'
}

export function refresh(session) {
  rows = session ? session.ledger.events.map((event, i) => {
    const timing = session.timings[i]
    const duration = event.editTime - session.ledger.start
    return {
      speed: duration > 0 ? 12000 * event.correct / duration : 0,
      delay: timing.applied - timing.sent,
      jitter: timing.sent - timing.due,
      action: event.erase ? 'Backspace' : 'Insert',
      correct: event.correct, mistakes: event.mistakes
    }
  }) : []
  scrub.max = Math.max(0, rows.length - 1)
  scrub.value = scrub.max
  draw()
}

scrub.oninput = draw
metric.onchange = draw
refresh()
