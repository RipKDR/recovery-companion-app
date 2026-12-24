import assert from 'node:assert/strict'
import {
  AiBudgetConflictError,
  AiBudgetDataError,
  aiBudgetDay,
  aiBudgetPath,
  consumeAiBudget,
  type AiBudgetRecord,
  type AiBudgetSnapshot,
  type AiBudgetStore,
} from '../src/lib/ai-budget.ts'

class MemoryStore implements AiBudgetStore {
  record: AiBudgetRecord | null = null
  etag = 0
  conflictNextWrites = 0
  writes = 0

  async read(path: string): Promise<AiBudgetSnapshot | null> {
    assert.equal(path, aiBudgetPath(aiBudgetDay(0)))
    return this.record ? { record: { ...this.record }, etag: String(this.etag) } : null
  }

  async create(_path: string, record: AiBudgetRecord) {
    this.writes++
    if (this.record) throw new AiBudgetConflictError()
    this.record = { ...record }
    this.etag++
  }

  async update(_path: string, record: AiBudgetRecord, etag: string) {
    this.writes++
    if (this.conflictNextWrites > 0) {
      this.conflictNextWrites--
      this.etag++ // another instance changed the counter before us
      throw new AiBudgetConflictError()
    }
    if (!this.record || String(this.etag) !== etag) throw new AiBudgetConflictError()
    this.record = { ...record }
    this.etag++
  }
}

const day = aiBudgetDay(0)
const store = new MemoryStore()

// First request creates the day counter; subsequent requests advance it.
assert.deepEqual(await consumeAiBudget(store, day, 2), { allowed: true, used: 1 })
assert.deepEqual(await consumeAiBudget(store, day, 2), { allowed: true, used: 2 })
assert.deepEqual(await consumeAiBudget(store, day, 2), { allowed: false, used: 2 })
assert.equal(store.writes, 2, 'a denied request does not write')

// A compare-and-swap conflict retries with the fresh count instead of double spending.
const contested = new MemoryStore()
contested.record = { used: 0 }
contested.conflictNextWrites = 1
assert.deepEqual(await consumeAiBudget(contested, day, 10), { allowed: true, used: 1 })
assert.equal(contested.record?.used, 1)
assert.equal(contested.writes, 2)

// Persistent contention fails closed.
const stuck = new MemoryStore()
stuck.record = { used: 1 }
stuck.conflictNextWrites = 99
await assert.rejects(() => consumeAiBudget(stuck, day, 10, 3), AiBudgetConflictError)

// A limit of zero blocks without reading or writing.
const untouched = new MemoryStore()
assert.deepEqual(await consumeAiBudget(untouched, day, 0), { allowed: false, used: 0 })
assert.equal(untouched.writes, 0)

// Bad data and bad days fail rather than silently resetting the counter.
const corrupt = new MemoryStore()
corrupt.record = { used: -1 }
await assert.rejects(() => consumeAiBudget(corrupt, day, 5), AiBudgetDataError)
assert.throws(() => aiBudgetPath('../escape'), AiBudgetDataError)
await assert.rejects(() => consumeAiBudget(new MemoryStore(), day, -1), AiBudgetDataError)

// UTC day boundaries reset the budget key.
assert.equal(aiBudgetDay(Date.parse('2026-12-24T23:59:59Z')), '2026-12-24')
assert.equal(aiBudgetDay(Date.parse('2026-12-25T00:00:00Z')), '2026-12-25')
assert.equal(aiBudgetPath('2026-12-25'), 'ops/ai-budget/2026-12-25.json')

console.log('ai-budget self-check ok: shared counter, CAS retry, fail-closed errors, UTC reset')
