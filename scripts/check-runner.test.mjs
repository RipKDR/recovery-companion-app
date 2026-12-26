import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { selfChecks } from './gate.mjs'
import { defaults, selectSuites } from './run-browser.mjs'

test('every local browser check is registered once, never a live check', () => {
  const local = readdirSync(import.meta.dirname).flatMap(file => {
    const name = /^check-([a-z0-9-]+)\.mjs$/.exec(file)?.[1]
    return name && !['live-headers', 'upkeep'].includes(name) ? [name] : []
  })
  assert.deepEqual(selectSuites([]).sort(), local.sort())
  assert.ok(local.includes('sponsor-revocation'))
  assert.deepEqual(selectSuites(['walk', 'drafts']), ['walk', 'drafts'])
  for (const name of ['live-headers', 'upkeep', '../walk', 'unknown']) assert.throws(() => selectSuites(['walk', name]), /allowlisted/)
  assert.throws(() => selectSuites(['walk', 'walk']), /Duplicate/)
})

test('the gate includes every self-check exactly once, including future registrations', () => {
  const { scripts } = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'package.json'), 'utf8'))
  const files = readdirSync(import.meta.dirname).filter(file => file.endsWith('-self-check.ts'))
  const commands = selfChecks(scripts, files)
  assert.deepEqual(commands.map(name => scripts[name].split('/').at(-1)).sort(), files.sort())
  for (const name of ['check:sponsor', 'check:clean-time', 'check:ai-budget']) assert.ok(commands.includes(name))
  // Exercise discovery independently of the actual package (it may already have an x check).
  const extra = 'node --experimental-strip-types scripts/x-self-check.ts'
  assert.deepEqual(selfChecks({ 'check:x': extra, 'check:upkeep': 'node scripts/check-upkeep.mjs' }, ['x-self-check.ts']), ['check:x'])
  assert.throws(() => selfChecks({}, ['x-self-check.ts']), /Unregistered/)
  assert.throws(() => selfChecks({ 'check:x': extra, 'check:y': extra }, []), /duplicate/)
  assert.throws(() => selfChecks({ 'check:x; npm': extra }, []), /Invalid/)
})

test('a failing child cannot be hidden by a later pass or a shell wrapper', t => {
  // Exercise actual child processes in an isolated fixture, not the app's build or browser.
  const dir = mkdtempSync(join(tmpdir(), 'rc-runner-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const app = join(dir, 'fixture')
  const scripts = join(app, 'scripts')
  mkdirSync(scripts, { recursive: true })
  mkdirSync(join(app, 'dist'))
  for (const file of ['index.html', 'sw.js']) writeFileSync(join(app, 'dist', file), '')
  copyFileSync(join(import.meta.dirname, 'run-browser.mjs'), join(scripts, 'run-browser.mjs'))
  writeFileSync(join(scripts, 'check-walk.mjs'), 'process.exitCode = 7')
  writeFileSync(join(scripts, 'check-drafts.mjs'), 'console.log("fixture")')
  const run = (names, env = {}) => spawnSync(process.execPath, ['scripts/run-browser.mjs', ...names], {
    cwd: app, encoding: 'utf8', timeout: 15_000,
    env: { ...process.env, RC_SCREENSHOTS: dir, RC_WORKERS: '1', RC_WIDTH: '', RC_ONLY: '', ...env },
  })
  const bad = run(['walk', 'drafts'])
  assert.notEqual(bad.status, 0)
  const evidence = readdirSync(dir).find(file => file.startsWith('recovery-audit-'))
  const result = JSON.parse(readFileSync(join(dir, evidence, 'browser.json'), 'utf8'))
  assert.deepEqual(result.results.map(r => [r.name, r.code]), [['walk', 7], ['drafts', 0]])
  assert.equal(result.ok, false)
  assert.equal(result.scope, 'targeted')
  assert.ok(result.wallMs >= result.firstResultMs && result.firstResultMs > 0)
  assert.equal(run(['drafts']).status, 0)
  assert.match(run([], { RC_WIDTH: '1' }).stderr, /Unset RC_WIDTH/)
  assert.match(run([], { RC_ONLY: 'missing' }).stderr, /RC_ONLY/)
  assert.match(run([], { RC_WORKERS: '0' }).stderr, /RC_WORKERS/)
  assert.match(run([]).stderr, /Missing browser suite/)
  assert.equal(defaults.length, new Set(defaults).size)
})
