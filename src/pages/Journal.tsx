import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Plus, Search, TriangleAlert, X } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import type { JournalEntry } from '@/store/types'
import { haptics } from '@/lib/haptics'
import { useReduceMotion } from '@/lib/motion'
import { Section } from '@/components/ui/section'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { JournalEmptyState } from '@/components/journal/JournalEmptyState'
import { JournalEntryCard } from '@/components/journal/JournalEntryCard'
import { JournalEntryEditor, type JournalEntryChanges } from '@/components/journal/JournalEntryEditor'
import { NewEntryDialog } from '@/components/journal/NewEntryDialog'
import { ToggleChip } from '@/components/journal/ToggleChip'
import { monthOf } from '@/components/journal/mood'

type SortOrder = 'newest' | 'oldest' | 'mood-high' | 'mood-low'

const SORT_OPTIONS: { value: SortOrder; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'mood-high', label: 'Best mood first' },
  { value: 'mood-low', label: 'Lowest mood first' },
]

const isSortOrder = (value: string): value is SortOrder => SORT_OPTIONS.some((option) => option.value === value)

/** How long a deleted entry can be brought back. Paused while the undo button has focus or the pointer. */
const UNDO_MS = 8000

const time = (date: string) => new Date(date).getTime()

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

interface EntryGroup {
  key: string
  label: string
  entries: JournalEntry[]
}

export default function Journal() {
  const [search, setSearch] = useState('')
  const [newEntryOpen, setNewEntryOpen] = useState(false)
  const [tagFilter, setTagFilter] = useState('')
  const [triggerFilter, setTriggerFilter] = useState<boolean | null>(null)
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<string | null>(null)
  const [undoHeld, setUndoHeld] = useState(false)
  const pendingRef = useRef<string | null>(null)
  // "This week" counts back from when the page opened, read once so a render never reads the clock.
  const [openedAt] = useState(() => Date.now())
  const reduceMotion = useReduceMotion()

  const journalEntries = useRecoveryStore((s) => s.journalEntries)
  const updateJournalEntry = useRecoveryStore((s) => s.updateJournalEntry)
  const deleteJournalEntry = useRecoveryStore((s) => s.deleteJournalEntry)

  // Newest first, as the store's getJournalEntries, derived from the raw field so edits and deletes re-render. An entry
  // waiting on its undo is already gone from the page.
  const entries = useMemo(
    () =>
      Object.values(journalEntries)
        .filter((entry) => entry.id !== pendingDelete)
        .sort((a, b) => time(b.date) - time(a.date)),
    [journalEntries, pendingDelete],
  )

  const allTags = useMemo(() => Array.from(new Set(entries.flatMap((entry) => entry.tags))).sort(), [entries])

  const summary = useMemo(() => {
    if (entries.length === 0) return null
    const weekAgo = openedAt - 7 * 24 * 60 * 60 * 1000
    const moods = entries.flatMap((entry) => (typeof entry.mood === 'number' ? [entry.mood] : []))
    return {
      total: entries.length,
      thisWeek: entries.filter((entry) => time(entry.date) >= weekAgo).length,
      triggers: entries.filter((entry) => entry.isTrigger).length,
      averageMood: moods.length > 0 ? moods.reduce((sum, mood) => sum + mood, 0) / moods.length : null,
    }
  }, [entries, openedAt])

  const visibleEntries = useMemo(() => {
    const query = search.trim().toLowerCase()
    let filtered = query
      ? entries.filter(
          (entry) => entry.content.toLowerCase().includes(query) || entry.tags.some((tag) => tag.toLowerCase().includes(query)),
        )
      : entries
    if (tagFilter) filtered = filtered.filter((entry) => entry.tags.includes(tagFilter))
    if (triggerFilter !== null) filtered = filtered.filter((entry) => !!entry.isTrigger === triggerFilter)
    return [...filtered].sort((a, b) => {
      switch (sortOrder) {
        case 'newest':
          return time(b.date) - time(a.date)
        case 'oldest':
          return time(a.date) - time(b.date)
        case 'mood-high':
          return (b.mood ?? 5) - (a.mood ?? 5)
        case 'mood-low':
          return (a.mood ?? 5) - (b.mood ?? 5)
      }
    })
  }, [entries, search, tagFilter, triggerFilter, sortOrder])

  // By date, rows sit under their month. By mood, one list: months would only scatter it.
  const groups = useMemo<EntryGroup[]>(() => {
    if (sortOrder === 'mood-high' || sortOrder === 'mood-low') {
      const label = sortOrder === 'mood-high' ? 'Best mood first' : 'Lowest mood first'
      return [{ key: sortOrder, label, entries: visibleEntries }]
    }
    const byMonth: EntryGroup[] = []
    for (const entry of visibleEntries) {
      const month = monthOf(entry.date)
      const last = byMonth[byMonth.length - 1]
      if (last && last.key === month.key) last.entries.push(entry)
      else byMonth.push({ key: month.key, label: month.label, entries: [entry] })
    }
    return byMonth
  }, [visibleEntries, sortOrder])

  const filtering = search.trim() !== '' || tagFilter !== '' || triggerFilter !== null

  const clearFilters = () => {
    setTagFilter('')
    setTriggerFilter(null)
  }
  const clearAll = () => {
    setSearch('')
    clearFilters()
  }

  const startEditing = (id: string) => {
    setEditingId(id)
    haptics.light()
  }
  // Back to the row that was opened, once it has replaced the editor.
  const closeEditor = (id: string) => {
    setEditingId(null)
    requestAnimationFrame(() => {
      document.querySelector<HTMLElement>(`[data-entry-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true })
    })
  }
  const saveEdit = (id: string, changes: JournalEntryChanges) => {
    updateJournalEntry(id, changes)
    closeEditor(id)
    haptics.success()
  }

  // A delete is held back until the undo window closes, the page is left, or another entry is deleted. If the app is
  // killed in that window the entry survives: the safe way round for a journal.
  const commitPending = useCallback(() => {
    const id = pendingRef.current
    if (!id) return
    pendingRef.current = null
    deleteJournalEntry(id)
  }, [deleteJournalEntry])

  const requestDelete = (id: string) => {
    commitPending()
    pendingRef.current = id
    setPendingDelete(id)
    setUndoHeld(false)
    if (editingId === id) setEditingId(null)
    haptics.medium()
  }

  const undoDelete = () => {
    pendingRef.current = null
    setPendingDelete(null)
    setUndoHeld(false)
    haptics.light()
  }

  useEffect(() => {
    if (!pendingDelete || undoHeld) return
    const timer = setTimeout(() => {
      commitPending()
      setPendingDelete(null)
    }, UNDO_MS)
    return () => clearTimeout(timer)
  }, [pendingDelete, undoHeld, commitPending])

  useEffect(() => () => commitPending(), [commitPending])

  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8">
      <header className="mb-5 flex items-baseline justify-between gap-4">
        <h1 className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Journal
        </h1>
        {summary && (
          <p className="font-mono text-[0.6875rem] tracking-[0.06em] text-muted-foreground" data-testid="journal-count">
            {plural(summary.total, 'entry', 'entries')}
          </p>
        )}
      </header>

      <button
        type="button"
        onClick={() => {
          setNewEntryOpen(true)
          haptics.light()
        }}
        className="group flex min-h-[5.5rem] w-full items-center justify-between gap-4 rounded-3xl border border-border/80 bg-foreground/[0.03] px-5 text-left transition-colors duration-150 hover:bg-foreground/[0.05] active:bg-foreground/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        data-testid="button-new-entry"
      >
        <span>
          <span className="block text-[1.0625rem] font-semibold tracking-[-0.01em] text-foreground">Write it down</span>
          <span className="mt-0.5 block text-[0.875rem] text-muted-foreground">What actually happened today?</span>
        </span>
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-transform duration-150 group-active:scale-95"
        >
          <Plus className="h-5 w-5" />
        </span>
      </button>

      {summary && (
        <p className="mt-3 flex flex-wrap gap-x-2 font-mono text-[0.6875rem] tracking-[0.06em] text-muted-foreground" data-testid="journal-summary">
          <span>{summary.thisWeek} this week</span>
          <span aria-hidden="true">·</span>
          <span>{plural(summary.triggers, 'trigger', 'triggers')}</span>
          {summary.averageMood !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span>avg mood {summary.averageMood.toFixed(1)}/10</span>
            </>
          )}
        </p>
      )}

      {summary && (
        <div className="mt-7 space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              placeholder="Search words and tags"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-12 w-full rounded-full bg-foreground/[0.05] pl-11 pr-4 text-[0.9375rem] text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-search-cancel-button]:hidden"
              aria-label="Search entries"
              data-testid="input-search"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="group"
            aria-label="Sort and filter"
          >
            <Select value={sortOrder} onValueChange={(value) => isSortOrder(value) && setSortOrder(value)}>
              <SelectTrigger
                className="h-10 w-auto shrink-0 gap-1.5 rounded-full border-0 bg-foreground/[0.06] px-3.5 text-[0.8125rem] font-medium"
                data-testid="select-sort"
                aria-label="Sort entries"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <ToggleChip
              selected={triggerFilter === true}
              onToggle={() => setTriggerFilter(triggerFilter === true ? null : true)}
              data-testid="badge-filter-triggers"
            >
              <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" />
              Triggers
            </ToggleChip>

            {allTags.map((tag) => (
              <ToggleChip
                key={tag}
                selected={tagFilter === tag}
                onToggle={() => setTagFilter(tagFilter === tag ? '' : tag)}
                data-testid={`badge-filter-${tag}`}
              >
                #{tag}
              </ToggleChip>
            ))}

            {(tagFilter || triggerFilter !== null) && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full px-3 text-[0.8125rem] font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                data-testid="button-clear-filters"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
            )}
          </div>
        </div>
      )}

      <div className="mt-8 space-y-8" aria-label="Journal entries" role="region">
        {entries.length === 0 ? (
          <JournalEmptyState variant="empty" />
        ) : visibleEntries.length === 0 ? (
          <JournalEmptyState variant="no-match" onClear={clearAll} />
        ) : (
          groups.map((group) => (
            <Section
              key={group.key}
              id={`journal-${group.key}`}
              label={group.label}
              meta={filtering ? plural(group.entries.length, 'match', 'matches') : group.entries.length}
            >
              <ul className="divide-y divide-border/60">
                {group.entries.map((entry) => (
                  <li key={entry.id}>
                    {editingId === entry.id ? (
                      <div className="py-2">
                        <JournalEntryEditor
                          entry={entry}
                          onSave={(changes) => saveEdit(entry.id, changes)}
                          onCancel={() => closeEditor(entry.id)}
                        />
                      </div>
                    ) : (
                      <JournalEntryCard
                        entry={entry}
                        onClick={() => startEditing(entry.id)}
                        onDelete={() => requestDelete(entry.id)}
                        onEdit={() => startEditing(entry.id)}
                      />
                    )}
                  </li>
                ))}
              </ul>
            </Section>
          ))
        )}
      </div>

      <div
        className="pointer-events-none fixed inset-x-0 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4"
        role="status"
        aria-live="polite"
      >
        <AnimatePresence>
          {pendingDelete && (
            <motion.div
              key={pendingDelete}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              transition={{ type: 'spring', stiffness: 520, damping: 38 }}
              className="pointer-events-auto flex min-h-14 w-full max-w-md items-center justify-between gap-3 rounded-2xl bg-foreground pl-5 pr-2 text-background shadow-xl"
              onPointerEnter={() => setUndoHeld(true)}
              onPointerLeave={() => setUndoHeld(false)}
              data-testid="journal-undo"
            >
              <span className="text-[0.9375rem] font-medium">Entry deleted</span>
              <button
                type="button"
                onClick={undoDelete}
                onFocus={() => setUndoHeld(true)}
                onBlur={() => setUndoHeld(false)}
                className="flex min-h-11 items-center rounded-xl px-4 text-[0.9375rem] font-semibold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background"
                data-testid="button-undo-delete"
              >
                Undo
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <NewEntryDialog open={newEntryOpen} onOpenChange={setNewEntryOpen} />
    </div>
  )
}
