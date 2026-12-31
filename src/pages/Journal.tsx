import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useSearch } from 'wouter'
import { NotebookPen, Quote, Search, TriangleAlert, X } from 'lucide-react'
import { finishJournalEntry, saveOrRevert, useRecoveryStore } from '@/store'
import type { JournalEntry } from '@/store/types'
import { haptics } from '@/lib/haptics'
import { Lure } from '@/components/garden/Lure'
import { PAGE_TITLE } from '@/components/ui/page-title'
import { RowButton, RowGlyph, RowGroup, RowLink } from '@/components/ui/section'
import { FlipList } from '@/components/ui/flip-list'
import { UndoBar } from '@/components/ui/undo-bar'
import { useDeferredRemoval } from '@/hooks/use-deferred-removal'
import { toast } from '@/hooks/use-toast'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { JournalEmptyState } from '@/components/journal/JournalEmptyState'
import { JournalEntryCard } from '@/components/journal/JournalEntryCard'
import { JournalEntryEditor, type JournalEntryChanges } from '@/components/journal/JournalEntryEditor'
import { NewEntryDialog } from '@/components/journal/NewEntryDialog'
import { HardMoment } from '@/components/home/HardMoment'
import { ReflectionList } from '@/components/journal/ReflectionList'
import { ReflectionSheet } from '@/components/journal/ReflectionSheet'
import { hasWords, startReflection } from '@/components/journal/reflection-draft'
import { ToggleChip } from '@/components/journal/ToggleChip'
import { TodayPage } from '@/components/journal/TodayPage'
import { WeekStrip } from '@/components/journal/WeekStrip'
import { dayKey, monthOf, promptFor } from '@/components/journal/mood'

type SortOrder = 'newest' | 'oldest' | 'mood-high' | 'mood-low'

const SORT_OPTIONS: { value: SortOrder; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'mood-high', label: 'Best mood first' },
  { value: 'mood-low', label: 'Lowest mood first' },
]

const isSortOrder = (value: string): value is SortOrder => SORT_OPTIONS.some((option) => option.value === value)

const time = (date: string) => new Date(date).getTime()

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

interface EntryGroup {
  key: string
  /** The heading in two parts, "December" and "2026". By mood there is no second part. */
  title: string
  aside?: string
  entries: JournalEntry[]
}

export default function Journal() {
  const [search, setSearch] = useState('')
  const searchInput = useRef<HTMLInputElement>(null)
  const searchHint = 'Search words and tags'
  const [, navigate] = useLocation()
  const query = new URLSearchParams(useSearch())
  const requested = query.get('write') === 'new'
  const [newEntryOpen, setNewEntryOpen] = useState(requested)
  const [offerCall, setOfferCall] = useState(false)
  const [handledRequest, setHandledRequest] = useState(requested)
  if (requested !== handledRequest) {
    setHandledRequest(requested)
    if (requested) setNewEntryOpen(true)
  }
  useEffect(() => {
    if (requested) navigate('/journal', { replace: true })
  }, [requested, navigate])

  // The reflection sheet: opened from its row, from an edit, or from a meeting with ?reflect=new.
  const reflectRow = useRef<HTMLButtonElement>(null)
  const [reflecting, setReflecting] = useState({ open: false, key: 'new', otherMeeting: false })
  const openReflection = (meetingId: string | null = null) =>
    setReflecting({ open: true, key: 'new', otherMeeting: startReflection(meetingId) })
  const reflectRequested = query.get('reflect') === 'new'
  const reflectMeeting = query.get('meeting')
  useEffect(() => {
    if (!reflectRequested) return
    navigate('/journal', { replace: true })
    // The row that asked is on another screen, so closing the sheet comes back to this one.
    reflectRow.current?.focus({ preventScroll: true })
    // The address asked once and is gone, so this cannot repeat.
    // eslint-disable-next-line react/set-state-in-effect
    openReflection(reflectMeeting)
  }, [reflectRequested, reflectMeeting, navigate])
  const [tagFilter, setTagFilter] = useState('')
  const [triggerFilter, setTriggerFilter] = useState<boolean | null>(null)
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest')
  const [editingId, setEditingId] = useState<string | null>(null)
  // "This week" counts back from when the page opened, read once so a render never reads the clock.
  const [openedAt] = useState(() => Date.now())

  const journalEntries = useRecoveryStore((s) => s.journalEntries)
  const hasDraft = useRecoveryStore((s) => Boolean(s.journalDrafts.new))
  const deleteJournalEntry = useRecoveryStore((s) => s.deleteJournalEntry)
  const reflections = useRecoveryStore((s) => s.reflections)
  const reflectionDraft = useRecoveryStore((s) => s.reflectionDrafts.new)
  const deleteReflection = useRecoveryStore((s) => s.deleteReflection)
  const discreet = useRecoveryStore((s) => s.settings.discreetMode)
  const [shown, setShown] = useState(false)
  const covered = discreet && !shown
  // One undo for the page: removing a second thing settles the first. It can settle after the page is left, so a delete
  // that did not reach storage is told in a toast.
  const removal = useDeferredRemoval((id) => {
    void saveOrRevert(() => (Object.hasOwn(reflections, id) ? deleteReflection(id) : deleteJournalEntry(id))).then((ok) => {
      if (!ok) toast({ title: 'Not deleted', description: 'It is still in your journal. Check free space and try again.', variant: 'destructive' })
    })
  })
  const pendingDelete = removal.pending

  // Newest first, as the store's getJournalEntries, derived from the raw field so edits and deletes re-render. An entry
  // waiting on its undo is already gone from the page.
  const entries = useMemo(
    () =>
      Object.values(journalEntries)
        .filter((entry) => entry.id !== pendingDelete)
        .sort((a, b) => time(b.date) - time(a.date)),
    [journalEntries, pendingDelete],
  )

  // Tags and triggers belong to entries, so those filters leave reflections out. Covered words are never searched: the
  // section looks the same whatever was typed.
  const visibleReflections = useMemo(() => {
    const kept = Object.values(reflections)
      .filter((item) => item.id !== pendingDelete)
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAtISO.localeCompare(a.createdAtISO))
    const query = search.trim().toLowerCase()
    if (covered || !query) return kept
    return kept.filter((item) =>
      [item.spoke, item.share, item.label, item.meetingName].some((text) => text?.toLowerCase().includes(query)),
    )
  }, [reflections, pendingDelete, search, covered])

  const allTags = useMemo(() => Array.from(new Set(entries.flatMap((entry) => entry.tags))).sort(), [entries])

  const today = useMemo(() => new Date(openedAt), [openedAt])
  const prompt = promptFor(today)
  const writtenToday = useMemo(() => {
    const key = dayKey(today)
    return entries.filter((entry) => dayKey(new Date(entry.date)) === key).length
  }, [entries, today])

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
        case 'mood-low':
          if (a.mood === undefined) return b.mood === undefined ? 0 : 1
          if (b.mood === undefined) return -1
          return sortOrder === 'mood-high' ? b.mood - a.mood : a.mood - b.mood
      }
    })
  }, [entries, search, tagFilter, triggerFilter, sortOrder])

  // By date, rows sit under their month. By mood, one list: months would only scatter it.
  const groups = useMemo<EntryGroup[]>(() => {
    if (sortOrder === 'mood-high' || sortOrder === 'mood-low') {
      const label = sortOrder === 'mood-high' ? 'Best mood first' : 'Lowest mood first'
      return [{ key: sortOrder, title: label, entries: visibleEntries }]
    }
    const byMonth: EntryGroup[] = []
    for (const entry of visibleEntries) {
      const month = monthOf(entry.date)
      const last = byMonth[byMonth.length - 1]
      if (last && last.key === month.key) last.entries.push(entry)
      else byMonth.push({ key: month.key, title: month.month, aside: month.year, entries: [entry] })
    }
    return byMonth
  }, [visibleEntries, sortOrder])

  const filtering = search.trim() !== '' || tagFilter !== '' || triggerFilter !== null
  const showReflections = visibleReflections.length > 0 && !tagFilter && triggerFilter === null

  const clearFilters = () => {
    setTagFilter('')
    setTriggerFilter(null)
  }
  const clearAll = () => {
    setSearch('')
    clearFilters()
    searchInput.current?.focus()
  }

  const startEditing = (id: string) => {
    setEditingId(id)
    haptics.light()
  }
  // To a row, once it is back on the page.
  const focusRow = (id: string) =>
    requestAnimationFrame(() => {
      document.querySelector<HTMLElement>(`[data-entry-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true })
    })
  const closeEditor = (id: string) => {
    setEditingId(null)
    focusRow(id)
  }
  const undoRemoval = () => {
    removal.undo()
    if (pendingDelete) focusRow(pendingDelete)
  }
  const saveEdit = async (id: string, changes: JournalEntryChanges) => {
    if (!(await finishJournalEntry({ ...journalEntries[id], ...changes }, id))) return false
    closeEditor(id)
    haptics.success()
    return true
  }

  const requestDelete = (id: string) => {
    if (editingId === id) setEditingId(null)
    removal.remove(id)
  }

  return (
    <div className="mx-auto max-w-2xl px-[min(1.5rem,6vw)] pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <h1 className={PAGE_TITLE}>
          Journal
        </h1>
        {entries.length > 0 && (
          <p className="pb-1 text-sm font-medium tabular-nums text-muted-foreground" data-testid="journal-count">
            {plural(entries.length, 'entry', 'entries')}
          </p>
        )}
      </header>

      {offerCall && !newEntryOpen && (
        <HardMoment>Want to talk it through with someone?</HardMoment>
      )}
      <TodayPage
        hasDraft={hasDraft}
        today={today}
        prompt={prompt}
        writtenToday={writtenToday}
        onWrite={() => {
          setOfferCall(false)
          setNewEntryOpen(true)
          haptics.light()
        }}
      />

      <RowGroup className="mt-5" label="Other pages">
        <li>
          <RowLink
            href="/today-reflection"
            leading={
              <RowGlyph>
                <NotebookPen className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
              </RowGlyph>
            }
            title="Today’s reflection"
            detail="Make a note about today’s reading"
            testId="link-today-reflection"
          />
        </li>
        <li>
          <RowButton
            ref={reflectRow}
            onClick={() => {
              openReflection()
              haptics.light()
            }}
            leading={
              <RowGlyph>
                <Quote className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
              </RowGlyph>
            }
            title="Write what spoke to you"
            detail={hasWords(reflectionDraft) ? 'Carry on with what you started' : 'Keep a thought from a meeting'}
            testId="button-new-reflection"
          />
        </li>
      </RowGroup>
      <Lure by="journal" className="mt-3" />

      {entries.length > 0 && <WeekStrip entries={entries} today={today} />}

      {(entries.length > 0 || Object.keys(reflections).length > 0) && (
        <div className="over-scene mt-8 space-y-3">
          <div className="search-row">
            <span className="search-hint text-sm font-medium text-foreground" aria-hidden="true">{searchHint}</span>
            <div className="relative min-w-0">
              <Search className="search-icon pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                ref={searchInput}
                type="search"
                placeholder={searchHint}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-[max(48px,2.5rem)] w-full rounded-2xl bg-foreground/[0.06] text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-search-cancel-button]:hidden"
                aria-label="Search entries"
                data-testid="input-search"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => { setSearch(''); searchInput.current?.focus() }}
                  className="search-clear grid place-items-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  aria-label="Clear search"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {entries.length > 0 && (
            <div
              className="-mx-[min(1.5rem,7.5vw)] flex gap-2 overflow-x-auto px-[min(1.5rem,7.5vw)] pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              role="group"
              aria-label="Sort and filter"
            >
              <Select value={sortOrder} onValueChange={(value) => isSortOrder(value) && setSortOrder(value)}>
                <SelectTrigger
                  className="h-11 w-auto shrink-0 gap-1.5 rounded-full border-0 bg-foreground/[0.06] px-3.5 text-[0.8125rem] font-medium"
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
                  className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-3 text-[0.8125rem] font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  data-testid="button-clear-filters"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {showReflections && (
        <ReflectionList
          reflections={visibleReflections}
          searching={search.trim() !== ''}
          covered={covered}
          onShow={() => setShown(true)}
          onEdit={(id) => setReflecting({ open: true, key: `edit:${id}`, otherMeeting: false })}
          onDelete={(id) => removal.remove(id)}
        />
      )}

      {/* A saved entry lands in its place and a deleted one's gap closes. Typing a search only cuts. */}
      <FlipList
        className="mt-8 space-y-9"
        aria-label="Journal entries"
        role="region"
        signature={groups.map((group) => `${group.key}:${group.entries.map((entry) => entry.id).join()}`).join('|')}
        still={search !== ''}
        delay={200}
      >
        {visibleEntries.length === 0 && filtering ? (
          (!showReflections || covered) && <JournalEmptyState variant="no-match" onClear={clearAll} />
        ) : entries.length === 0 ? (
          !showReflections && <JournalEmptyState variant="empty" />
        ) : (
          groups.map((group) => {
            const headingId = `journal-${group.key}`
            const byMood = sortOrder === 'mood-high' || sortOrder === 'mood-low'
            return (
              <section key={group.key} aria-labelledby={headingId} data-flip={group.key}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-border/80 pb-2">
                  <h2
                    id={headingId}
                    className="font-serif text-[1.5rem] font-medium leading-tight tracking-[-0.015em] text-foreground [font-optical-sizing:auto]"
                  >
                    {group.title}
                    {group.aside && (
                      <>
                        {' '}
                        <span className="ml-0.5 text-muted-foreground">{group.aside}</span>
                      </>
                    )}
                  </h2>
                  <p className="text-[0.8125rem] text-muted-foreground">
                    {filtering ? plural(group.entries.length, 'match', 'matches') : plural(group.entries.length, 'entry', 'entries')}
                  </p>
                </div>
                <ul className="divide-y divide-border/50">
                  {group.entries.map((entry, index) => {
                    // An entry from the same day as the one above it leaves the date column empty, so a day reads as one.
                    const previous = group.entries[index - 1]
                    const sameDay =
                      !byMood && previous !== undefined && dayKey(new Date(previous.date)) === dayKey(new Date(entry.date))
                    return (
                      <li key={entry.id} data-flip={entry.id}>
                        {editingId === entry.id ? (
                          <div className="motion-rise py-2">
                            <JournalEntryEditor
                              entry={entry}
                              onSave={(changes) => saveEdit(entry.id, changes)}
                              onCancel={() => closeEditor(entry.id)}
                            />
                          </div>
                        ) : (
                          <JournalEntryCard
                            entry={entry}
                            dateColumn={byMood ? 'month' : sameDay ? 'none' : 'day'}
                            onClick={() => startEditing(entry.id)}
                            onDelete={() => requestDelete(entry.id)}
                            onEdit={() => startEditing(entry.id)}
                          />
                        )}
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })
        )}
      </FlipList>

      <UndoBar
        removal={{ ...removal, undo: undoRemoval }}
        message={pendingDelete && Object.hasOwn(reflections, pendingDelete) ? 'Reflection deleted' : 'Entry deleted'}
        testId="journal-undo"
        undoTestId="button-undo-delete"
      />

      <NewEntryDialog open={newEntryOpen} onOpenChange={setNewEntryOpen} onSaved={setOfferCall} today={today} prompt={prompt} />
      <ReflectionSheet
        open={reflecting.open}
        onClose={() => setReflecting((current) => ({ ...current, open: false }))}
        draftKey={reflecting.key}
        otherMeeting={reflecting.otherMeeting}
        covered={covered}
        onShow={() => setShown(true)}
      />
    </div>
  )
}