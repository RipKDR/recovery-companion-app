import { useEffect, useState } from 'react'
import { Cloud, FolderOpen, RefreshCw } from 'lucide-react'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { RowButton, RowGlyph, Section } from '@/components/ui/section'
import { backUpNow, connectDrive, hasProtection, protection, protectionChanged, protectionStatus, stopBackups, type BackupDestination, type ProtectionStatus } from '@/lib/device-protection'
import { EncryptedBackupDialog } from './EncryptedBackupDialog'
import { SwitchRow } from './SettingRow'

const PLACE = 'flex min-h-14 w-full items-start gap-3 rounded-2xl border border-border bg-card p-4 text-left transition-colors hover:bg-accent/40 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

/** Native settings stay on this phone. Restoring a backup must never enable them. */
export function DeviceProtection() {
  const [state, setState] = useState<ProtectionStatus>()
  const [busy, setBusy] = useState(false)
  const [setup, setSetup] = useState<BackupDestination>()
  const [choosing, setChoosing] = useState(false)
  const [problem, setProblem] = useState('')

  useEffect(() => {
    if (!hasProtection) return
    let current = true
    const refresh = () => {
      void protectionStatus().then((next) => {
        if (current) setState(next)
      }, () => { if (current) setProblem('Couldn’t check protection. Reopen Settings to try again.') })
    }
    refresh()
    window.addEventListener(protectionChanged, refresh)
    window.addEventListener('rcDeviceUnlocked', refresh)
    return () => {
      current = false
      window.removeEventListener(protectionChanged, refresh)
      window.removeEventListener('rcDeviceUnlocked', refresh)
    }
  }, [])

  if (!hasProtection) return null
  const run = async (action: () => Promise<void>, message: string) => {
    if (busy) return
    setBusy(true)
    setProblem('')
    try {
      await action()
      setState(await protectionStatus())
    } catch (error) {
      if (!(error instanceof Error && 'code' in error && error.code === 'CANCELLED')) setProblem(message)
    } finally {
      setBusy(false)
    }
  }

  const chooseFolder = () => void run(async () => {
    await protection.chooseFolder()
    setChoosing(false)
    setSetup('folder')
  }, 'Couldn’t change backups. Check folder access and try again.')

  const chooseDrive = () => void run(async () => {
    await connectDrive()
    setChoosing(false)
    setSetup('drive')
  }, 'Couldn’t connect Google Drive. Check your Google account and try again.')

  const onDrive = state?.destination === 'drive'
  const canChoose = state?.driveAvailable || state?.folderAvailable

  return (
    <>
      <Section card id="settings-protection" label="On this phone" testId="settings-protection">
        {state && (
          <>
            {state.lockAvailable && (
              <SwitchRow
                id="app-lock"
                label="App lock"
                description={state.secure
                  ? 'Use your phone’s fingerprint, face or screen lock when you open or return. Public help stays available.'
                  : 'Set a screen lock in Android Settings first.'}
                checked={state.lockEnabled}
                disabled={busy || !state.secure}
                onCheckedChange={(enabled) => void run(() => protection.setLock({ enabled }), 'Couldn’t change the lock. Check your phone’s screen lock and try again.')}
                testId="switch-app-lock"
              />
            )}
            <SwitchRow
              id="automatic-backup"
              label="Automatic backups"
              description={state.enabled
                ? onDrive
                  ? 'Keeps two encrypted copies in your Google Drive after changes while the app is open. Only your passphrase opens them. Turning this off leaves your files in Drive.'
                  : 'Keeps two encrypted copies after changes while the app is open. Turning this off leaves your files in place.'
                : !canChoose
                  ? 'Automatic backups aren’t available in this build. Use Encrypted backup under Your data to save a file.'
                  : 'Choose where the copies go and a passphrase. Nothing is saved until you confirm.'}
              checked={state.enabled}
              disabled={busy || (!state.enabled && !canChoose)}
              onCheckedChange={(enabled) => {
                if (enabled) {
                  setProblem('')
                  setChoosing(true)
                  return
                }
                void run(() => stopBackups(), 'Couldn’t change backups. Check folder access and try again.')
              }}
              testId="switch-automatic-backup"
            />
            {state.enabled && (
              <RowButton
                leading={<RowGlyph><RefreshCw aria-hidden="true" className="size-5" /></RowGlyph>}
                title="Back up now"
                detail={state.lastSaved ? `Last saved ${new Date(state.lastSaved).toLocaleString()}` : 'No verified copy yet'}
                disabled={busy}
                testId="button-back-up-now"
                onClick={() => void run(backUpNow, onDrive ? 'Couldn’t back up. Check your connection, Google account and private folder.' : 'Couldn’t back up. Check the folder and try again.')}
              />
            )}
            {state.enabled && onDrive && state.driveAvailable && !state.driveConnected && (
              <RowButton
                leading={<RowGlyph><Cloud aria-hidden="true" className="size-5" /></RowGlyph>}
                title="Reconnect Google Drive"
                detail="Use the same Google account and private folder as before."
                disabled={busy}
                testId="button-reconnect-drive"
                onClick={() => void run(async () => {
                  await connectDrive()
                  await backUpNow()
                }, 'Couldn’t connect Google Drive. Check your Google account and try again.')}
              />
            )}
          </>
        )}
        {!choosing && (problem || state?.failed) ? (
          <p role="alert" className="py-3 text-sm text-destructive-text">{problem || 'Backup didn’t finish. Check access to the selected destination and try again.'}</p>
        ) : null}
        {setup && <EncryptedBackupDialog automatic={setup} open onOpenChange={(open) => { if (!open) setSetup(undefined) }} />}
      </Section>
      <Drawer open={choosing} onOpenChange={(next) => { if (!busy) { setChoosing(next); setProblem('') } }}>
        <DrawerContent className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background">
          <div className="overflow-y-auto overscroll-contain px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
            <DrawerTitle className="font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground">
              Where should backups go?
            </DrawerTitle>
            <DrawerDescription className="mt-1 text-base text-muted-foreground">
              Two encrypted copies are kept there. Only your passphrase opens them.
            </DrawerDescription>
            {problem && <p role="alert" className="mt-3 text-sm text-destructive-text">{problem}</p>}
            <div className="mt-6 space-y-2">
              {state?.driveAvailable && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={chooseDrive}
                  className={PLACE}
                  data-testid="button-backup-drive"
                >
                  <RowGlyph><Cloud aria-hidden="true" className="size-5" /></RowGlyph>
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    <span className="block font-medium">Google Drive</span>
                    <span className="block text-sm text-muted-foreground">
                      Encrypted in your own Google Drive. Keep the passphrase somewhere safe.
                    </span>
                  </span>
                </button>
              )}
              {state?.folderAvailable && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={chooseFolder}
                  className={PLACE}
                  data-testid="button-backup-folder"
                >
                  <RowGlyph><FolderOpen aria-hidden="true" className="size-5" /></RowGlyph>
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    <span className="block font-medium">Folder on this phone</span>
                    <span className="block text-sm text-muted-foreground">
                      A folder you pick, or one your phone already syncs.
                    </span>
                  </span>
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => { setChoosing(false); setProblem('') }}
                className="flex min-h-11 w-full items-center justify-center rounded-full text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                data-testid="button-backup-place-cancel"
              >
                Cancel
              </button>
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  )
}
