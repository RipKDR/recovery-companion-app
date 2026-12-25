/**
 * A global daily request budget for the Writing Helper.
 *
 * The store contract uses compare-and-swap so two serverless instances cannot
 * both claim the same last request. Any store or data error is thrown so the
 * caller can fail closed instead of spending provider quota uncapped.
 */
export type AiBudgetRecord = { used: number }

export interface AiBudgetSnapshot {
  record: unknown
  etag: string
}

export interface AiBudgetStore {
  read(path: string): Promise<AiBudgetSnapshot | null>
  create(path: string, record: AiBudgetRecord): Promise<void>
  update(path: string, record: AiBudgetRecord, etag: string): Promise<void>
}

export class AiBudgetConflictError extends Error {
  constructor() {
    super('AI budget write conflicted')
    this.name = 'AiBudgetConflictError'
  }
}

export class AiBudgetDataError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AiBudgetDataError'
  }
}

export function budgetConflictFromWriteError(error: unknown): AiBudgetConflictError | null {
  if (error instanceof AiBudgetConflictError) return error
  if (error instanceof Error) {
    const detail = `${error.name} ${error.message}`
    if (/BlobPreconditionFailedError|Precondition failed|ETag mismatch|already exists/i.test(detail)) {
      return new AiBudgetConflictError()
    }
  }
  return null
}

export function aiBudgetDay(nowMs = Date.now()): string {
  return new Date(nowMs).toISOString().slice(0, 10)
}

/** `prefix` keeps other shared ceilings, such as voice mailboxes, apart from the Writing Helper's. */
export function aiBudgetPath(day: string, prefix = 'ops/ai-budget'): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new AiBudgetDataError('Invalid AI budget day')
  return `${prefix}/${day}.json`
}

function recordUsed(record: unknown): number {
  if (typeof record !== 'object' || record === null || Array.isArray(record)) {
    throw new AiBudgetDataError('Invalid AI budget record')
  }
  const used = (record as { used?: unknown }).used
  if (typeof used !== 'number' || !Number.isInteger(used) || used < 0) {
    throw new AiBudgetDataError('Invalid AI budget count')
  }
  return used
}

/** Reserve one request from today's shared budget. Retries compare-and-swap conflicts. */
export async function consumeAiBudget(
  store: AiBudgetStore,
  day: string,
  limit: number,
  attempts = 6,
  prefix?: string,
): Promise<{ allowed: boolean; used: number }> {
  if (typeof limit !== 'number' || !Number.isInteger(limit) || limit < 0) {
    throw new AiBudgetDataError('Invalid AI budget limit')
  }
  if (limit === 0) return { allowed: false, used: 0 }
  const path = aiBudgetPath(day, prefix)
  for (let attempt = 0; attempt < attempts; attempt++) {
    const current = await store.read(path)
    const used = current ? recordUsed(current.record) : 0
    if (used >= limit) return { allowed: false, used }
    const next = used + 1
    try {
      if (current) await store.update(path, { used: next }, current.etag)
      else await store.create(path, { used: next })
      return { allowed: true, used: next }
    } catch (error) {
      if (error instanceof AiBudgetConflictError && attempt < attempts - 1) continue
      throw error
    }
  }
  throw new AiBudgetConflictError()
}
