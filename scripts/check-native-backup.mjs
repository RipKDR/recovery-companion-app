// Synthetic Capacitor bridge, real Settings, validation, file encryption and restore. Never contacts Google.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { preview } from 'vite'
import { serveNaList } from './na-list.mjs'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const base = server.resolvedUrls.local[0]
assert.equal(new URL(base).hostname, '127.0.0.1')
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome', args: ['--disable-background-networking'] })
const failures = []

async function phone(platform, driveAvailable) {
  const android = platform === 'android'
  const context = await browser.newContext({ viewport: { width: android ? 360 : 320, height: 640 }, hasTouch: true,
    isMobile: true, reducedMotion: 'reduce', serviceWorkers: 'block', timezoneId: 'Australia/Melbourne' })
  context.setDefaultTimeout(12000)
  await context.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin === new URL(base).origin && !url.pathname.startsWith('/api/')) return route.continue()
    failures.push(url.hostname)
    return route.abort()
  })
  await serveNaList(context)
  await context.addInitScript(({ platform, android, driveAvailable }) => {
    document.addEventListener('click', e => {
      if (e.target.closest?.('a[href^="tel:"],a[href^="sms:"]')) e.preventDefault()
    }, true)
    const status = { lockAvailable: android, folderAvailable: android, driveAvailable, secure: true, locked: false,
      enabled: false, destination: '', failed: false, lockEnabled: false, driveConnected: false, lastSaved: 0 }
    window.fixture = { choices: [], deny: false, file: '', writes: 0, failRead: false, failWrite: false }
    const fixture = window.fixture
    const header = (name, methods) => ({ name, methods: methods.map(name => ({ name, rtype: 'promise' })) })
    window.CapacitorCustomPlatform = { name: platform }
    window.Capacitor = {
      PluginHeaders: [header('DeviceProtection', ['status', 'connectDrive', 'chooseFolder', 'configure', 'writeBackup',
        'disableBackups', 'listDriveBackups', 'readDriveBackup']), header('Filesystem', ['writeFile']), header('Share', ['share'])],
      nativePromise: async (plugin, method, options) => {
        switch (`${plugin}.${method}`) {
          case 'DeviceProtection.status': return { ...status }
          case 'DeviceProtection.connectDrive':
            if (!driveAvailable || fixture.deny) throw Error('Synthetic sign-in failure')
            status.driveConnected = true
            return
          case 'DeviceProtection.chooseFolder': return
          case 'DeviceProtection.configure':
            if ('passphrase' in options || !options.key || !options.salt || !JSON.parse(options.data).profile) throw Error('Bad bridge arguments')
            fixture.choices.push(options.destination)
            Object.assign(status, { enabled: true, destination: options.destination, lastSaved: Date.now() })
            return
          case 'DeviceProtection.writeBackup':
            if (fixture.failWrite) throw Error('Synthetic interrupted upload')
            fixture.writes++
            status.lastSaved = Date.now()
            return
          case 'DeviceProtection.disableBackups': Object.assign(status, { enabled: false, destination: '', driveConnected: false }); return
          case 'Filesystem.writeFile': fixture.file = options.data; return { uri: 'file:///fixture.enc' }
          case 'Share.share': return {}
          case 'DeviceProtection.listDriveBackups': return { backups: [
            { id: 'first', name: 'copy-example.enc', modified: '2026-12-29T00:32:00Z', size: 120 },
            { id: 'other', name: 'ordinary.json', modified: '2026-12-29T00:32:00Z', size: 12 },
          ] }
          case 'DeviceProtection.readDriveBackup':
            if (fixture.failRead || options.id !== 'first') throw Error('Synthetic read failure')
            return { data: fixture.file }
          default: throw Error('Unexpected native action')
        }
      },
    }
  }, { platform, android, driveAvailable })
  const page = await context.newPage()
  page.on('pageerror', error => failures.push(error.message))
  const id = name => page.getByTestId(name)
  const sheet = page.getByRole('dialog')
  const complete = async name => {
    await id('input-passphrase').fill('synthetic phrase')
    await id('input-confirm-passphrase').fill('synthetic phrase')
    await id(name).tap()
    await sheet.waitFor({ state: 'hidden' })
  }
  const toggle = id('switch-automatic-backup')
  await page.goto(base)
  await id('input-name').fill('Fixture')
  await id('input-clean-date').fill('2024-01-01')
  for (const step of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding', 'nav-more', 'more-settings-shortcut']) await id(step).tap()
  await toggle.waitFor()
  assert.equal(await id('switch-cloud-sync').count(), 0)
  assert.match(await id('button-import').innerText(), /don.t sync between devices/)
  assert.equal(await id('switch-app-lock').count(), android ? 1 : 0)
  assert.equal(await toggle.isEnabled(), driveAvailable || android)
  if (driveAvailable) {
    await toggle.tap()
    await id('button-backup-drive').waitFor()
    assert.equal(await id('button-backup-folder').count(), android ? 1 : 0)
    if (android) {
      await id('button-backup-folder').tap()
      await id('button-cancel-backup').tap()
      await sheet.waitFor({ state: 'hidden' })
      await toggle.tap()
      await page.evaluate(() => { window.fixture.deny = true })
      await id('button-backup-drive').tap()
      await sheet.getByRole('alert').filter({ hasText: /connect Google Drive/ }).waitFor()
      await page.evaluate(() => { window.fixture.deny = false })
    }
    await id('button-backup-drive').tap()
    await id('input-passphrase').waitFor()
    assert.match(await sheet.innerText(), /in your Google Drive/)
    assert.deepEqual(await page.evaluate(() => window.fixture.choices), [])
    assert.equal(await page.evaluate(() => window.fixture.writes), 0)
    await complete('button-create-backup')
    assert.deepEqual(await page.evaluate(() => window.fixture.choices), ['drive'])
    const now = id('button-back-up-now')
    await now.waitFor()
    await page.evaluate(() => { window.fixture.failWrite = true })
    await now.tap()
    const failure = page.getByRole('alert').filter({ hasText: /Couldn’t back up/ })
    await failure.waitFor()
    assert.equal(await toggle.getAttribute('aria-checked'), 'true')
    const beforeRetry = await page.evaluate(() => { window.fixture.failWrite = false; return window.fixture.writes })
    await now.tap()
    await page.waitForFunction(n => window.fixture.writes > n, beforeRetry)
    await failure.waitFor({ state: 'hidden' })
    await toggle.tap()
    await id('button-back-up-now').waitFor({ state: 'detached' })
    if (android) {
      await toggle.tap()
      await id('button-backup-folder').tap()
      await complete('button-create-backup')
      assert.deepEqual(await page.evaluate(() => window.fixture.choices), ['drive', 'folder'])
      await id('button-back-up-now').waitFor()
      await toggle.tap()
      await id('button-back-up-now').waitFor({ state: 'detached' })
    }
  }
  // Every platform, including an unconfigured iPhone, keeps the manual encrypted copy.
  await id('button-backup').tap()
  await complete('button-create-backup')
  assert.equal(await page.evaluate(() => JSON.parse(atob(window.fixture.file)).version), 1)
  await id('button-import').tap()
  await id('input-file').waitFor({ state: 'attached' })
  if (!driveAvailable) {
    assert.equal(await id('button-import-drive').count(), 0)
    await id('button-cancel-import').tap()
  } else {
    await id('button-import-drive').tap()
    const pick = id('button-import-drive-file')
    await pick.waitFor()
    assert.equal(await pick.count(), 1)
    await page.evaluate(() => { window.fixture.failRead = true })
    await pick.tap()
    await sheet.getByText(/Couldn’t download/).waitFor()
    assert.ok(await id('button-import-confirm').isDisabled())
    await page.evaluate(() => { window.fixture.failRead = false })
    await pick.tap()
    await id('input-import-passphrase').fill('not the phrase')
    await id('button-import-confirm').tap()
    await sheet.getByText(/doesn.t open this backup/).waitFor()
    await id('input-import-passphrase').fill('synthetic phrase')
    await id('button-import-confirm').tap()
    await sheet.waitFor({ state: 'hidden' })
    assert.equal(await toggle.getAttribute('aria-checked'), 'false')
  }
  await context.close()
  console.log('PASS bridge fixture', platform, driveAvailable ? 'opt-in, explicit destination, restore and retry' : 'manual encrypted backup without Drive')
}

try {
  await phone('android', true)
  await phone('ios', true)
  await phone('ios', false)
  assert.deepEqual(failures, [])
} finally {
  await browser.close()
  server.httpServer.close()
}
