import { useEffect, useState } from 'react'
import { useLocation } from 'wouter'
import {
  BookMarked,
  BookOpen,
  ChartColumn,
  Ellipsis,
  FileText,
  House,
  MapPin,
  Settings,
  Trophy,
  Users,
} from 'lucide-react'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { useRecoveryStore } from '@/store'

const NAVIGATION_COMMANDS = [
  { path: '/', label: 'Home', icon: House, keywords: ['home', 'dashboard', 'main'] },
  { path: '/steps', label: 'Steps', icon: BookOpen, keywords: ['steps', 'step work', '12 steps'] },
  { path: '/journal', label: 'Journal', icon: BookMarked, keywords: ['journal', 'entries', 'log'] },
  { path: '/analytics', label: 'Analytics', icon: ChartColumn, keywords: ['analytics', 'insights', 'stats'] },
  { path: '/worksheets', label: 'Worksheets', icon: FileText, keywords: ['worksheets', 'forms'] },
  { path: '/meetings', label: 'Meetings', icon: MapPin, keywords: ['meetings', 'meeting finder'] },
  { path: '/contacts', label: 'Contacts', icon: Users, keywords: ['contacts', 'sponsor'] },
  {
    path: '/sponsor-connection',
    label: 'Sponsor link',
    icon: Users,
    keywords: ['sponsor', 'link', 'share', 'qr', 'whatsapp', 'telegram', 'messenger', 'sms', 'gmail'],
  },
  { path: '/achievements', label: 'Achievements', icon: Trophy, keywords: ['achievements', 'badges'] },
  { path: '/settings', label: 'Settings', icon: Settings, keywords: ['settings', 'preferences'] },
  { path: '/more', label: 'More', icon: Ellipsis, keywords: ['more', 'menu'] },
]

/** Ctrl/Cmd+K toggles the palette; Escape closes it. */
export function useCommandPalette() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        setOpen((current) => !current)
      }
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])
  return { open, setOpen }
}

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const [, navigate] = useLocation()
  const profile = useRecoveryStore((state) => state.profile)

  const goTo = (path: string) => {
    navigate(path)
    onOpenChange(false)
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Search or navigate..." aria-label="Search commands" />
      <CommandList role="listbox" aria-label="Command list">
        <CommandEmpty role="option">No results found.</CommandEmpty>
        <CommandGroup heading="Navigation" role="group" aria-label="Navigation commands">
          {NAVIGATION_COMMANDS.map(({ path, label, icon: Icon, keywords }) => (
            <CommandItem
              key={path}
              value={`${label} ${keywords.join(' ')}`}
              onSelect={() => goTo(path)}
              role="option"
              aria-label={`Navigate to ${label}`}
            >
              <Icon className="mr-2 h-4 w-4" aria-hidden="true" />
              <span>{label}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        {profile && (
          <>
            <CommandSeparator role="separator" />
            <CommandGroup heading="Quick Actions" role="group" aria-label="Quick action commands">
              {/* Both quick actions only close the palette in the original. */}
              <CommandItem
                value="new journal entry"
                onSelect={() => onOpenChange(false)}
                role="option"
                aria-label="Create new journal entry"
              >
                <BookMarked className="mr-2 h-4 w-4" aria-hidden="true" />
                <span>New Journal Entry</span>
              </CommandItem>
              <CommandItem
                value="gratitude"
                onSelect={() => onOpenChange(false)}
                role="option"
                aria-label="Add gratitude entry"
              >
                <span className="mr-2" aria-hidden="true">
                  🙏
                </span>
                <span>Add Gratitude</span>
              </CommandItem>
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  )
}
