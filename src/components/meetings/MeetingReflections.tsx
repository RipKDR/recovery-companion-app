import { Link } from 'wouter'
import { useRecoveryStore } from '@/store'
import { reflectOn } from './reflect-on'

/** Under a logged meeting: what the member wrote about it, and a quiet way to write more. Discreet mode hides the words. */
export function MeetingReflections({ meetingId, name }: { meetingId: string; name: string }) {
  const reflections = useRecoveryStore((s) => s.reflections)
  const discreet = useRecoveryStore((s) => s.settings.discreetMode)
  const written = discreet ? [] : Object.values(reflections).filter((item) => item.meetingId === meetingId)
  return (
    <>
      {written.map((item) => (
        <p
          key={item.id}
          className="mt-1.5 line-clamp-3 whitespace-pre-line font-serif text-[1.0625rem] leading-snug text-foreground [font-optical-sizing:auto] [overflow-wrap:anywhere]"
          data-testid="meeting-reflection"
        >
          {item.spoke}
        </p>
      ))}
      <Link
        href={reflectOn(meetingId)}
        aria-label={`Write what spoke to you at ${name}`}
        className="-mb-2.5 -ml-2 inline-flex min-h-11 items-center rounded-full px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        data-testid={`link-reflect-${meetingId}`}
      >
        Write what spoke to you
      </Link>
    </>
  )
}
