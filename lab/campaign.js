import { mkdtempSync, mkdirSync, writeFileSync, renameSync, existsSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { arch, cpus, platform, release } from 'node:os'
import { requireThat } from '../web/core/text.js'
import { browserLab } from './browser.js'
import { capture } from './capture.js'
import { workload } from './workload.js'
import { replay } from '../verify/replay.js'
import { summarize } from '../verify/summary.js'
import { revision, sha, source } from '../verify/source.js'
import { hashes, verify } from '../verify/bundle.js'

function storage() {
  if (platform() !== 'darwin') return
  const used = execFileSync('df', ['-k', '/System/Volumes/Data'], { encoding: 'utf8' })
  const parts = used.trim().split('\n').at(-1).split(/\s+/)
  const bytes = (Number(parts[1]) - Number(parts[3])) * 1024
  requireThat(bytes < 399500000000, 'disk_limit')
}

export async function campaign() {
  const native = platform() === 'darwin'
  requireThat(!native || existsSync('.build/desk'), 'build_native_first')
  requireThat(process.versions.node === '24.21.0', 'wrong_node')
  storage()
  const commit = revision()
  const spec = workload(native)
  const meta = {
    version: 1, revision: commit, source: source(), workload: sha(JSON.stringify(spec)),
    native, node: process.versions.node, icu: process.versions.icu, unicode: process.versions.unicode,
    platform: platform(), arch: arch(), cpu: cpus()[0].model, os: release(),
    swift: native ? execFileSync('swiftc', ['--version'], { encoding: 'utf8' }).trim() : null,
    started: new Date().toISOString()
  }
  const records = []
  let probes
  await browserLab(async (page, version) => {
    meta.browser = version
    const start = performance.now()
    for (const input of spec) {
      const row = await capture(page, input)
      records.push({ spec: input, row, score: replay(input, row) })
      if (records.length === 1080) meta.wallMs = performance.now() - start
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
