import { useMemo, useState, type ReactNode } from 'react'
import { Calendar, Filter, Plus, Search, Smile, TrendingUp, TriangleAlert, X } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { haptics } from '@/lib/haptics'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PullToRefresh } from '@/components/home/PullToRefresh'
import { JournalEmptyState } from '@/components/journal/JournalEmptyState'
import { JournalEntryCard } from '@/components/journal/JournalEntryCard'
import { JournalEntryEditor, type JournalEntryChanges } from '@/components/journal/JournalEntryEditor'
import { NewEntryDialog } from '@/components/journal/NewEntryDialog'
import { ToggleChip } from '@/components/journal/ToggleChip'
import { moodColor, moodEmoji } from '@/components/journal/mood'

type SortOrder = 'newest' | 'oldest' | 'mood-high' | 'mood-low'

const SORT_OPTIONS: { value: SortOrder; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'mood-high', label: 'Mood (High)' },
  { value: 'mood-low', label: 'Mood (Low)' },
]

const isSortOrder = (value: string): value is SortOrder => SORT_OPTIONS.some((option) => option.value === value)

const time = (date: string) => new Date(date).getTime()

function StatCard({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-muted-foreground mb-1">
        {icon}
        <p className="text-xs font-medium">{label}</p>
      </div>
      {children}
    </Card>
  )
}

export default function Journal() {
  const [search, setSearch] = useState('')
  const [newEntryOpen, setNewEntryOpen] = useState(false)
  const [tagFilter, setTagFilter] = useState('')
  const [triggerFilter, setTriggerFilter] = useState<boolean | null>(null)
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest')
  const [editingId, setEditingId] = useState<string | null>(null)

  const journalEntries = useRecoveryStore((s) => s.journalEntries)
  const updateJournalEntry = useRecoveryStore((s) => s.updateJournalEntry)
  const deleteJournalEntry = useRecoveryStore((s) => s.deleteJournalEntry)

  // Same order as the store's getJournalEntries (newest first), derived from the raw field so deletes re-render.
  const entries = useMemo(
    () => Object.values(journalEntries).sort((a, b) => time(b.date) - time(a.date)),
    [journalEntries],
  )

  const allTags = useMemo(() => Array.from(new Set(entries.flatMap((entry) => entry.tags))).sort(), [entries])

  const stats = useMemo(() => {
    if (entries.length === 0) return null
    const avgMood = entries.reduce((sum, entry) => sum + (entry.mood ?? 5), 0) / entries.length
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    return {
      total: entries.length,
      avgMood: avgMood.toFixed(1),
      triggerCount: entries.filter((entry) => entry.isTrigger).length,
      last7DaysCount: entries.filter((entry) => new Date(entry.date) >= weekAgo).length,
    }
  }, [entries])

  const visibleEntries = useMemo(() => {
    const query = search.toLowerCase()
    let filtered = entries.filter(
      (entry) => entry.content.toLowerCase().includes(query) || entry.tags.some((tag) => tag.toLowerCase().includes(query)),
    )
    if (tagFilter) filtered = filtered.filter((entry) => entry.tags.includes(tagFilter))
    if (triggerFilter !== null) filtered = filtered.filter((entry) => entry.isTrigger === triggerFilter)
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

  const startEditing = (id: string) => {
    setEditingId(id)
    haptics.light()
  }
  const saveEdit = (id: string, changes: JournalEntryChanges) => {
    updateJournalEntry(id, changes)
    setEditingId(null)
    haptics.success()
  }
  const deleteEntry = (id: string) => {
    deleteJournalEntry(id)
    if (editingId === id) setEditingId(null)
    haptics.success()
  }

  const avgMood = stats ? parseFloat(stats.avgMood) : 0

  return (
    <div className="max-w-3xl mx-auto px-6 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-6">
      <header className="space-y-4 mb-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Journal</h1>
          <p className="text-sm text-muted-foreground mt-1.5">Track your thoughts, moods, and recovery journey</p>
        </div>

        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard icon={<Calendar className="h-4 w-4" />} label="Total Entries">
              <p className="text-2xl font-semibold">{stats.total}</p>
            </StatCard>
            <StatCard icon={<Smile className="h-4 w-4" />} label="Avg Mood">
              <p className={cn('text-2xl font-semibold', moodColor(avgMood))}>
                {stats.avgMood} {moodEmoji(avgMood)}
              </p>
            </StatCard>
            <StatCard icon={<TrendingUp className="h-4 w-4" />} label="This Week">
              <p className="text-2xl font-semibold">{stats.last7DaysCount}</p>
            </StatCard>
            <StatCard icon={<TriangleAlert className="h-4 w-4" />} label="Triggers">
              <p className="text-2xl font-semibold">{stats.triggerCount}</p>
            </StatCard>
          </div>
        )}

        <div className="flex gap-3 flex-col sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search entries..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
              aria-label="Search entries"
              data-testid="input-search"
            />
          </div>
          <Button className="gap-2" onClick={() => setNewEntryOpen(true)} data-testid="button-new-entry">
            <Plus className="h-4 w-4" />
            <span>New Entry</span>
          </Button>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Sort:</span>
          </div>
          <Select value={sortOrder} onValueChange={(value) => isSortOrder(value) && setSortOrder(value)}>
            <SelectTrigger className="w-32" data-testid="select-sort" aria-label="Sort entries">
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

          {allTags.length > 0 && (
            <>
              <span className="text-sm text-muted-foreground">Tags:</span>
              <div className="flex flex-wrap gap-1.5">
                {allTags.slice(0, 5).map((tag) => (
                  <ToggleChip
                    key={tag}
                    selected={tagFilter === tag}
                    className="cursor-pointer hover-elevate"
                    onToggle={() => setTagFilter(tagFilter === tag ? '' : tag)}
                    data-testid={`badge-filter-${tag}`}
                  >
                    {tag}
                    {tagFilter === tag && <X className="ml-1 h-3 w-3" />}
                  </ToggleChip>
                ))}
              </div>
            </>
          )}

          <div className="flex gap-1.5">
            <ToggleChip
              selected={triggerFilter === true}
              className="cursor-pointer hover-elevate gap-1"
              onToggle={() => setTriggerFilter(triggerFilter === true ? null : true)}
              data-testid="badge-filter-triggers"
            >
              <TriangleAlert className="h-3 w-3" />
              Triggers Only
              {triggerFilter === true && <X className="ml-1 h-3 w-3" />}
            </ToggleChip>
          </div>

          {(tagFilter || triggerFilter !== null) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setTagFilter('')
                setTriggerFilter(null)
              }}
              className="gap-1"
              data-testid="button-clear-filters"
            >
              <X className="h-3 w-3" />
              Clear filters
            </Button>
          )}
        </div>
      </header>

      <PullToRefresh onRefresh={() => new Promise((resolve) => setTimeout(resolve, 500))}>
        <section className="space-y-4" aria-label="Journal entries">
          {visibleEntries.length === 0 ? (
            <JournalEmptyState onCreate={() => setNewEntryOpen(true)} />
          ) : (
            visibleEntries.map((entry) =>
              editingId === entry.id ? (
                <JournalEntryEditor
                  key={entry.id}
                  entry={entry}
                  onSave={(changes) => saveEdit(entry.id, changes)}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <JournalEntryCard
                  key={entry.id}
                  entry={entry}
                  onClick={() => startEditing(entry.id)}
                  onDelete={() => deleteEntry(entry.id)}
                  onEdit={() => startEditing(entry.id)}
                />
              ),
            )
          )}
        </section>
      </PullToRefresh>

      <NewEntryDialog open={newEntryOpen} onOpenChange={setNewEntryOpen} />
    </div>
  )
}
