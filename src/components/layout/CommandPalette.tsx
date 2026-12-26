import { useLocation } from 'wouter'
import {
  BookMarked,
  BookOpen,
  ChartColumn,
  Coffee,
  Ellipsis,
  FileText,
  House,
  MapPin,
  Settings,
  Phone,
  Sprout,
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
} from '@/components/ui/command'
import { useRecoveryStore } from '@/store'

const NAVIGATION_COMMANDS = [
  { path: '/', label: 'Home', icon: House, keywords: ['home', 'dashboard', 'main'] },
  { path: '/garden', label: 'Garden', icon: Sprout, keywords: ['garden', 'tree', 'plant', 'seeds'] },
  { path: '/room', label: 'In the room', icon: Coffee, keywords: ['meeting', 'share', 'bingo', 'room'] },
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

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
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
            <div aria-hidden="true" className="-mx-1 h-px bg-border" />
            <CommandGroup heading="Quick Actions" role="group" aria-label="Quick action commands">
              <CommandItem value="new journal entry write" onSelect={() => goTo('/journal?write=new')}>
                <BookMarked className="mr-2 h-4 w-4" aria-hidden="true" />
                Write in journal
              </CommandItem>
              <CommandItem value="check in now" onSelect={() => goTo('/?checkin=now')}>
                <House className="mr-2 h-4 w-4" aria-hidden="true" />
                Check in now
              </CommandItem>
              <CommandItem value="talk to someone support call" onSelect={() => goTo('/emergency')}>
                <Phone className="mr-2 h-4 w-4" aria-hidden="true" />
                Talk to someone
              </CommandItem>
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  )
}