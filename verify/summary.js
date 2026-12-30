function wilson(success, count) {
  const proportion = success / count
  const z = 1.95996398454
  const scale = 1 + z * z / count
  const center = (proportion + z * z / (2 * count)) / scale
  const delta = z * Math.sqrt(proportion * (1 - proportion) / count + z * z / (4 * count * count)) / scale
  return [Math.max(0, center - delta), Math.min(1, center + delta)]
}

function bootstrap(records) {
  let seed = 12387
  const estimates = []
  for (let trial = 0; trial < 1000; trial++) {
    let correct = 0
    let target = 0
    for (let i = 0; i < records.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const sample = records[Math.floor(seed / 4294967296 * records.length)].score
      correct += sample.correct
      target += sample.target
    }
    estimates.push(correct / target)
  }
  estimates.sort((a, b) => a - b)
  return [estimates[24], estimates[974]]
}

function percentile(samples, fraction) {
  return samples.sort((a, b) => a - b)[Math.ceil(samples.length * fraction) - 1]
}

export function group(records) {
  const sum = key => records.reduce((total, row) => total + row.score[key], 0)
  const elapsed = sum('elapsed')
  if (elapsed <= 0) throw Error('unmeasurable_group')
  const correct = sum('correct')
  const accepted = sum('accepted')
  const exact = sum('exact')
  const drift = []
  const latency = []
  for (const { row } of records) {
    for (const { timing } of row.events) {
      drift.push(timing.sent - timing.due)
      latency.push(timing.applied - timing.sent)
    }
  }
  return {
    passages: records.length, belowResolution: sum('belowResolution'), exact, exactInterval95: wilson(exact, records.length),
    target: sum('target'), accepted, correct, mistakes: sum('mistakes'), erased: sum('erased'),
    firstAccuracy: sum('first') / sum('initial'), correctedAccuracy: correct / sum('target'),
    correctedInterval95: bootstrap(records),
    elapsed, rawWpm: 12000 * accepted / elapsed, wpm: 12000 * correct / elapsed,
    p95DelayMs: percentile(latency, 0.95), p95DriftMs: percentile(drift, 0.95)
  }
}

function keyboardGroup(records) {
  const samples = records.flatMap(({ row }) => row.schedule)
  return {
    ...group(records), p95DriftMs: percentile(samples.map(item => item.sent - item.due), 0.95),
    p95RoundTripMs: percentile(samples.map(item => item.returned - item.sent), 0.95),
    trials: records.map(({ row }) => ({ id: row.id, correct: row.result.correct, wpm: row.result.wpm }))
  }
}

export function summarize(records, wallMs) {
  const subset = records.filter(({ spec }) => spec.fast && spec.surface === 'dom' && spec.category !== 'limit')
  const groups = {}
  for (const row of subset) {
    const key = row.spec.category
    groups[key] ??= []
    groups[key].push(row)
  }
  const generated = group(subset)
  const challenge = records.find(({ spec }) => spec.id === 'held-out')
  const paced = {}
  const keyboard = {}
  for (const speed of [600, 900, 1200]) {
    paced[speed] = group(records.filter(({ spec }) => spec.category === 'paced' && spec.options.speed === speed))
    keyboard[speed] = keyboardGroup(records.filter(({ spec }) => spec.category === 'keyboard' && spec.options.speed === speed))
  }
  const paired = records.filter(({ spec }) => spec.category === 'paired')
  const nativeStop = records.find(({ spec }) => spec.id === 'appkit-focus')?.row
  const policies = ['immediate', 'word', 'none']
  return {
    count: records.length, generated, wallMs,
    paired: Object.fromEntries(policies.map(policy => [policy, group(paired.filter(({ spec }) =>
      spec.options.correction === policy))])),
    sustainedWpm: 12000 * generated.correct / wallMs,
    categories: Object.fromEntries(Object.entries(groups).map(([key, rows]) => [key, group(rows)])),
    policies: Object.fromEntries(policies.map(policy =>
      [policy, group(subset.filter(({ spec }) => spec.options.correction === policy))])),
    challenge: {
      ...challenge.row.result, value: challenge.row.value,
      finalReceipt: challenge.row.events.at(-1).pair.edit,
      stopReceipt: challenge.row.stopReceipts[0],
      stoppedAfter: challenge.row.result.end - challenge.row.events.at(-1).pair.edit.time
    },
    paced, keyboard, keyboardLimit: keyboardGroup(records.filter(({ spec }) => spec.category === 'keyboard-limit')),
    limit: group(records.filter(({ spec }) => spec.category === 'limit')),
    repetitions: records.filter(({ spec }) => spec.category === 'limit').map(({ row }) => ({
      id: row.id, elapsed: row.result.elapsed, accepted: row.result.accepted, wpm: row.result.wpm
    })),
    control: Object.fromEntries(records.filter(({ spec }) => spec.category === 'control')
      .map(({ spec, row }) => [spec.id, row.result])),
    appkit: records.some(({ spec }) => spec.surface === 'appkit')
      ? group(records.filter(({ spec }) => spec.category === 'native')) : null,
    appkitFocus: nativeStop ? {
      ...nativeStop.result, value: nativeStop.value, stopReceipt: nativeStop.stopReceipts[0]
    } : null
  }
}
