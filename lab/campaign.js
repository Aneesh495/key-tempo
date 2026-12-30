import { mkdtempSync, mkdirSync, writeFileSync, renameSync, existsSync, rmSync, statSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { arch, cpus, platform, release } from 'node:os'
import { readdirSync } from 'node:fs'
import { requireThat } from '../web/core/text.js'
import { browserLab } from './browser.js'
import { capture } from './capture.js'
import { workload } from './workload.js'
import { replay } from '../verify/replay.js'
import { summarize } from '../verify/summary.js'
import { revision, sha, source } from '../verify/source.js'
import { hashes, verify } from '../verify/bundle.js'

function storage() {
  let bytes = 0
  for (const item of readdirSync('.', { recursive: true, withFileTypes: true })) {
    if (!item.isFile()) continue
    bytes += statSync(item.parentPath + '/' + item.name).size
    requireThat(bytes < 4500000000, 'project_limit')
  }
  if (platform() !== 'darwin') return
  const used = execFileSync('df', ['-k', '/System/Volumes/Data'], { encoding: 'utf8' })
  const parts = used.trim().split('\n').at(-1).split(/\s+/)
  const usedBytes = (Number(parts[1]) - Number(parts[3])) * 1024
  requireThat(usedBytes < 399500000000, 'disk_limit')
}

export async function campaign() {
  const native = platform() === 'darwin'
  requireThat(!native || existsSync('.build/desk'), 'build_native_first')
  requireThat(process.versions.node === '24.21.0', 'wrong_node')
  storage()
  const commit = revision()
  requireThat(!existsSync('evidence/' + commit), 'evidence_exists')
  const spec = workload(native)
  const meta = {
    version: 1, revision: commit, source: source(), workload: sha(JSON.stringify(spec)),
    native, node: process.versions.node, icu: process.versions.icu, unicode: process.versions.unicode,
    platform: platform(), arch: arch(), cpu: cpus()[0].model, os: release(),
    nativeSha256: native ? sha(readFileSync('.build/desk')) : null,
    swift: native ? execFileSync('swiftc', ['--version'], { encoding: 'utf8' }).trim() : null,
    started: new Date().toISOString()
  }
  const records = []
  let probes
  await browserLab(async (page, version) => {
    meta.browser = version
    requireThat(version === '153.0.8010.12', 'wrong_browser')
    const start = performance.now()
    meta.batchStart = start
    meta.intervals = []
    for (const input of spec) {
      const from = performance.now()
      const row = await capture(page, input)
      const to = performance.now()
      try {
        records.push({ spec: input, row, score: replay(input, row) })
      } catch (error) {
        mkdirSync('evidence', { recursive: true, mode: 0o700 })
        const failure = mkdtempSync('evidence/.failed-')
        writeFileSync(failure + '/failure.json', JSON.stringify({
          revision: commit, id: input.id, status: row.result.status, received: row.result.received,
          sent: row.result.sent, reason: error.code ?? error.name, row
        }))
        throw new Error('capture_failure:' + input.id)
      }
      if (records.length <= 1080) meta.intervals.push([from, to])
      if (records.length === 1080) meta.wallMs = to - start
      requireThat(performance.now() - start < 120000, 'runtime_limit')
    }
    probes = await page.evaluate(async () => (await import('/safety.js')).probes())
  })
  const summary = summarize(records, meta.wallMs)
  const data = {
    'meta.json': JSON.stringify(meta, null, 2),
    'events.jsonl': records.map(({ row }) => JSON.stringify(row)).join('\n') + '\n',
    'safety.json': JSON.stringify(probes, null, 2),
    'summary.json': JSON.stringify(summary, null, 2)
  }
  requireThat(Buffer.byteLength(data['events.jsonl']) < 64000000, 'evidence_limit')
  if (native) requireThat(statSync('.build/desk').size < 16000000, 'native_limit')
  const manifest = hashes(data)
  verify({ data, manifest }, commit)
  mkdirSync('evidence', { recursive: true, mode: 0o700 })
  const folder = mkdtempSync('evidence/.capture-')
  try {
    for (const [name, contents] of Object.entries(data)) writeFileSync(folder + '/' + name, contents)
    writeFileSync(folder + '/manifest.json', JSON.stringify(manifest, null, 2))
    const destination = 'evidence/' + commit
    requireThat(!existsSync(destination), 'evidence_exists')
    renameSync(folder, destination)
    return { destination, summary }
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}
