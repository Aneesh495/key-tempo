import { readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const root = 'docs/diagrams/'
for (const file of readdirSync(root).filter(name => name.endsWith('.dot'))) {
  execFileSync('dot', ['-Tsvg', root + file, '-o', root + file.replace(/\.dot$/, '.svg')])
}
