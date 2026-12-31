// Built preview only. Keep live checks out of this explicit allowlist.
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { availableParallelism, freemem, tmpdir } from 'node:os'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'

const root = resolve(import.meta.dirname, '..')
// Give immediate consent feedback, then start long suites early so the last worker isn't left running finder alone.
export const defaults = [
  'sponsor-revocation', 'voices', 'finder', 'reflections', 'resilience', 'avatar', 'personal',
  'pocket', 'sponsor-privacy', 'walk', 'native-backup', 'first-contact', 'together', 'talk-load',
  'meetings', 'drafts', 'support', 'world', 'sponsor-separation', 'guide-privacy',
  'books', 'colours', 'motion', 'nested', 'old-records', 'visitor-isolation', 'unlocks', 'ride', 'puzzle', 'coming-back', 'plans', 'rounds', 'share-days',
]

export function newRun() {
  const parent = resolve(process.env.RC_SCREENSHOTS || tmpdir())
  mkdirSync(parent, { recursive: true })
  const path = relative(realpathSync(root), realpathSync(parent))
  if (!isAbsolute(path) && path !== '..' && !path.startsWith(`..${sep}`)) throw Error('Keep RC_SCREENSHOTS outside the checkout')
  const out = mkdtempSync(join(parent, 'recovery-audit-'))
  const git = (...args) => {
    const run = spawnSync('git', args, { cwd: root, encoding: 'utf8' })
    return run.status === 0 ? run.stdout.trim() : null
  }
  const status = git('status', '--porcelain')
  console.log('Evidence:', out)
  return { out, started: new Date().toISOString(), revision: git('rev-parse', 'HEAD'), dirty: status === null ? null : Boolean(status) }
}

export function selectSuites(requested) {
  const names = requested.length ? requested : defaults
  if (new Set(names).size !== names.length) throw Error('Duplicate browser suite')
  for (const name of names) {
    if (!defaults.includes(name)) throw Error(`Unknown or non-allowlisted suite: ${name}`)
  }
  return [...names]
}

function runSuite(name, out) {
  const start = performance.now()
  const flag = name === 'sponsor-revocation' ? '--experimental-test-module-mocks' : '--experimental-strip-types'
  const dir = join(out, name)
  mkdirSync(dir)
  const child = spawn(process.execPath, [flag, `scripts/check-${name}.mjs`], {
    cwd: root, timeout: 420_000,
    env: { ...process.env, TZ: 'Australia/Melbourne', PLAYWRIGHT_CORE: process.env.PLAYWRIGHT_CORE || join(root, 'node_modules', 'playwright-core'), RC_SCREENSHOTS: dir },
  })
  let tail = ''
  for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => { tail = (tail + chunk).slice(-2500) })
  return new Promise(resolve => {
    child.on('error', error => { tail = error.message })
    child.on('close', (code, signal) => {
      const ms = Math.round(performance.now() - start)
      console.log(name, code === 0 ? 'PASS' : 'FAIL', ms, 'ms')
      if (code !== 0) console.error(signal || `exit ${code}`, tail)
      resolve({ name, code, signal, ms })
    })
  })
}

export async function runBrowser(requested, run) {
  const queue = selectSuites(requested)
  // Keep CI and smaller machines on the tested two-worker budget.
  const roomy = !process.env.CI && availableParallelism() >= 8 && freemem() >= 10 * 1024 ** 3
  const workers = Number(process.env.RC_WORKERS ?? (roomy ? 3 : 2))
  if (!Number.isInteger(workers) || workers < 1 || workers > 4) throw Error('RC_WORKERS must be 1 to 4')
  if (process.env.RC_WIDTH || process.env.RC_ONLY) throw Error('Unset RC_WIDTH and RC_ONLY: filters can silently skip checks')
  if (!existsSync(join(root, 'dist', 'index.html'))) throw Error('Run pnpm build first')
  for (const name of queue) {
    if (!existsSync(join(root, 'scripts', `check-${name}.mjs`))) throw Error(`Missing browser suite: ${name}`)
  }
  run ??= newRun()
  const report = {
    ...run, scope: requested.length ? 'targeted' : 'full', browser: process.env.RC_BROWSER || 'chrome',
    shell: createHash('sha256').update(readFileSync(join(root, 'dist', 'sw.js'))).digest('hex'),
    workers, expected: [...queue], results: [],
  }
  const start = performance.now()
  async function worker() {
    while (queue.length) {
      const result = await runSuite(queue.shift(), run.out)
      report.firstResultMs ??= Math.round(performance.now() - start)
      report.results.push(result)
    }
  }
  await Promise.all(Array.from({ length: Math.min(workers, queue.length) }, worker))
  report.wallMs = Math.round(performance.now() - start)
  report.suiteMs = report.results.reduce((sum, result) => sum + result.ms, 0)
  const passed = new Set(report.results.filter(r => r.code === 0).map(r => r.name))
  report.ok = report.results.length === report.expected.length && report.expected.every(name => passed.has(name))
  writeFileSync(join(run.out, 'browser.json'), JSON.stringify(report, null, 2))
  console.log(`${report.scope}: ${passed.size}/${report.expected.length} passed; wall ${report.wallMs} ms; summed suite durations ${report.suiteMs} ms`)
  if (!report.ok) throw Error('Browser checks failed or incomplete')
}

if (typeof import.meta.main !== 'boolean') throw Error('Use Node 24.2 or newer')
if (import.meta.main) await runBrowser(process.argv.slice(2))
