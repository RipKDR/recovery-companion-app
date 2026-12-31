import { Capacitor, registerPlugin } from '@capacitor/core'
import { useRecoveryStore, useStorageStatus, waitForSave } from '@/store'
import { fullBackup, prepareBackupKey } from './export'

export type BackupDestination = 'folder' | 'drive'

export interface DriveBackup {
  id: string
  name: string
  size: string | number
  modified: string
}

export interface ProtectionStatus {
  secure: boolean
  lockEnabled: boolean
  locked: boolean
  enabled: boolean
  lastSaved: number
  failed: boolean
  destination: BackupDestination | ''
  driveAvailable: boolean
  driveConnected: boolean
  lockAvailable: boolean
  folderAvailable: boolean
}

interface DeviceProtectionPlugin {
  status(): Promise<ProtectionStatus>
  setLock(options: { enabled: boolean }): Promise<void>
  chooseFolder(): Promise<void>
  connectDrive(): Promise<void>
  listDriveBackups(): Promise<{ backups: DriveBackup[] }>
  readDriveBackup(options: { id: string }): Promise<{ data: string }>
  configure(options: { destination: BackupDestination; salt: string; key: string; data: string }): Promise<void>
  writeBackup(options: { data: string }): Promise<void>
  disableBackups(): Promise<void>
}

export const hasProtection =
  (Capacitor.getPlatform() === 'android' || Capacitor.getPlatform() === 'ios') && Capacitor.isPluginAvailable('DeviceProtection')
export const protection = registerPlugin<DeviceProtectionPlugin>('DeviceProtection')
export const protectionChanged = 'rcProtectionChanged'
const notify = () => window.dispatchEvent(new Event(protectionChanged))
let generation = 0
let failed = false

export async function protectionStatus() {
  const status = await protection.status()
  return { ...status, failed: status.failed || (status.enabled && failed) }
}

/** Google asks the member to allow only the backup files this app creates (drive.file). */
export async function connectDrive() {
  await protection.connectDrive()
}

export async function listDriveBackups(): Promise<DriveBackup[]> {
  const result = await protection.listDriveBackups()
  return result.backups.filter(({ id, name }) => /^[A-Za-z0-9_-]+$/.test(id) && name.toLowerCase().endsWith('.enc'))
}

/** A File the import dialog reads exactly like one the member picked from storage. */
export async function readDriveBackup(id: string, name: string): Promise<File> {
  if (!/^[A-Za-z0-9_-]+$/.test(id) || !name.toLowerCase().endsWith('.enc')) throw new Error('Invalid backup')
  const { data } = await protection.readDriveBackup({ id })
  const binary = atob(data)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
  return new File([bytes], name, { type: 'application/octet-stream' })
}

// Only take complete, persisted snapshots. Do not rotate out a good copy on a failed local save.
async function snapshot(epoch: number) {
  const state = useRecoveryStore.getState()
  if (!state.onboardingComplete || !useRecoveryStore.persist.hasHydrated() || useStorageStatus.getState() !== 'saved' || !await waitForSave()) {
    throw new Error('Not saved')
  }
  const { isImportableBackup } = await import('@/components/settings/backup-files')
  const data = JSON.stringify(await fullBackup(state.exportData(), true))
  if (!isImportableBackup(JSON.parse(data))) throw new Error('Backup would not restore')
  if (generation !== epoch || state !== useRecoveryStore.getState() || useStorageStatus.getState() !== 'saved') throw new Error('Changed during backup')
  return data
}

export async function enableBackups(passphrase: string, destination: BackupDestination) {
  const epoch = ++generation
  const material = await prepareBackupKey(passphrase)
  await protection.configure({ destination, ...material, data: await snapshot(epoch) })
  failed = false
  notify()
}

export async function stopBackups() {
  if (!hasProtection) return
  generation++
  await protection.disableBackups()
  failed = false
  notify()
}

export async function backUpNow() {
  const epoch = generation
  try {
    const status = await protection.status()
    if (!status.enabled || status.locked || generation !== epoch) return
    await protection.writeBackup({ data: await snapshot(epoch) })
    failed = false
  } catch (error) {
    if (epoch === generation) failed = true
    throw error
  } finally {
    notify()
  }
}

/** The member shell owns the listener. A visibility change never writes the member store. */
export function startAutoBackup() {
  if (!hasProtection) return
  let timer: ReturnType<typeof setTimeout> | undefined
  const schedule = () => {
    clearTimeout(timer)
    if (document.hidden || useStorageStatus.getState() !== 'saved') return
    timer = setTimeout(() => {
      // The Settings row reports the failure. Retry on the next save or unlock, not in a loop.
      void backUpNow().catch(() => {})
    }, 5000)
  }
  const unsubscribe = useStorageStatus.subscribe(schedule)
  document.addEventListener('visibilitychange', schedule)
  window.addEventListener('rcDeviceUnlocked', schedule)
  schedule()
  return () => {
    generation++
    unsubscribe()
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', schedule)
    window.removeEventListener('rcDeviceUnlocked', schedule)
  }
}
