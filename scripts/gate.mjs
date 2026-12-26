// One checkout, one build. No live services or external member data in either gate.
import { spawn } from 'node:child_process'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { newRun, runBrowser } from './run-browser.mjs'

const root = resolve(import.meta.dirname, '..')

// Keep Node flags (e.g. module mocks) in package.json, not in a second command list.
export function selfChecks(scripts, files) {
  const checks = new Map()
  for (const [name, command] of Object.entries(scripts)) {
    const file = /(?:^|\s)scripts\/([\w-]+-self-check\.ts)$/.exec(command)?.[1]
    if (!file) continue
    if (!/^check:[a-z0-9-]+$/.test(name) || checks.has(file)) throw Error(`Invalid or duplicate self-check: ${file}`)
    checks.set(file, name)
  }
  for (const file of files) {
    if (file.endsWith('-self-check.ts') && !checks.has(file)) throw Error(`Unregistered self-check: ${file}`)
  }
  return [...checks.values()]
}

async function gate(mode) {
  if (!['fast', 'full'].includes(mode) || process.argv.length !== 3) throw Error('Expected fast or full, without suite filters')
  const start = performance.now()
  const run = newRun()
  const install = 'pnpm install --frozen-lockfile'
  const report = { ...run, mode, steps: [], notRun: [install], ok: false }

  async function step(name, action) {
    const before = performance.now()
    const result = { name, ok: false }
    report.steps.push(result)
    report.notRun = report.notRun.filter(command => command !== name)
    try {
      await action()
      result.ok = true
    } finally {
      result.ms = Math.round(performance.now() - before)
      console.log(`${name}: ${result.ok ? 'PASS' : 'FAIL'} ${result.ms} ms`)
    }
  }

  // Only fixed commands and validated script names. Resolve pnpm.cmd on Windows.
  async function lane(...commands) {
    for (const command of commands) {
      await step(command, () => new Promise((resolve, reject) => {
        const child = spawn(command, { shell: true, cwd: root, stdio: 'inherit' })
        child.on('error', reject)
        child.on('close', (code, signal) => code === 0 ? resolve() : reject(Error(`${command}: ${signal || `exit ${code}`}`)))
      }))
    }
  }

  try {
    const { scripts } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
    const checks = selfChecks(scripts, readdirSync(import.meta.dirname))
    const commands = [
      ['node node_modules/typescript/bin/tsc -p api/tsconfig.json --noEmit', 'node --run build'],
      ['node --run lint', 'node --test scripts/check-runner.test.mjs', 'node scripts/check-upkeep.mjs --self-test'],
      [...checks.map(name => `node --run ${name}`), 'node scripts/backup-roundtrip-self-check.mjs'],
    ]
    report.notRun.push(...commands.flat())
    if (mode === 'full') report.notRun.push('browser')
    await lane(install)
    // Let independent lanes finish even on failure. Never leave a build running behind the next one.
    const lanes = await Promise.allSettled(commands.map(group => lane(...group)))
    const failed = lanes.filter(lane => lane.status === 'rejected')
    if (failed.length) throw new AggregateError(failed.map(lane => lane.reason), 'Fast checks failed')
    if (mode === 'full') await step('browser', () => runBrowser([], run))
    if (report.notRun.length) throw Error(`Incomplete checks: ${report.notRun.join(', ')}`)
    report.ok = true
  } finally {
    report.wallMs = Math.round(performance.now() - start)
    writeFileSync(join(run.out, 'gate.json'), JSON.stringify(report, null, 2))
    console.log(`${mode} ${report.ok ? 'PASS' : 'FAIL'}${mode === 'fast' ? ' (no browser coverage)' : ''}; wall ${report.wallMs} ms`)
  }
}

if (import.meta.main) await gate(process.argv[2])
