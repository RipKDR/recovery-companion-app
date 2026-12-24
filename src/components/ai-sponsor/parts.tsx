import { useEffect, useRef, type ReactNode } from 'react'
import { LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ActionButtonProps {
  onClick: () => void
  children: ReactNode
  busy?: boolean
  disabled?: boolean
  quiet?: boolean
  className?: string
  testId?: string
}

/** The one action of a view: a full-width pill. Quiet is the secondary weight. */
export function ActionButton({ onClick, children, busy = false, disabled = false, quiet = false, className, testId }: ActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={cn(
        'flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-[0.9375rem] font-semibold transition-[transform,background-color,opacity] duration-150 active:scale-[0.985] disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        quiet ? 'bg-foreground/[0.07] text-foreground hover:bg-foreground/[0.1]' : 'bg-foreground text-background',
        disabled && !busy && 'opacity-50',
        className,
      )}
      data-testid={testId}
    >
      {busy && <LoaderCircle aria-hidden="true" className="h-4 w-4 motion-safe:animate-spin" />}
      {children}
    </button>
  )
}

/** Something that did not work, said plainly, with what is still safe. */
export function Problem({ children, testId }: { children: ReactNode; testId?: string }) {
  return (
    <p role="alert" className="mt-3 rounded-2xl bg-foreground/[0.05] px-4 py-3 text-sm leading-snug text-foreground" data-testid={testId}>
      {children}
    </p>
  )
}

interface SendPreviewProps {
  /** Exactly what will be sent. */
  text: string
  busy: boolean
  onSend: () => void
  onCancel: () => void
}

/** The whole outgoing text, shown before it leaves the phone. */
export function SendPreview({ text, busy, onSend, onCancel }: SendPreviewProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => headingRef.current?.focus(), [])

  return (
    <div className="mt-5" data-testid="ai-send-preview">
      <h3 ref={headingRef} tabIndex={-1} className="text-[0.9375rem] font-semibold text-foreground focus:outline-none">
        Check what will be sent
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">
        This text goes to OpenCode, an outside AI service. Nothing has been sent yet.
      </p>
      <pre
        tabIndex={0}
        aria-label="Text that will be sent"
        className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-2xl border border-border/80 px-4 py-3 font-sans text-sm leading-relaxed text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        data-testid="ai-send-preview-text"
      >
        {text}
      </pre>
      <ActionButton onClick={onSend} busy={busy} className="mt-4" testId="button-ai-preview-send">
        {busy ? 'Waiting for an answer' : 'Send this'}
      </ActionButton>
      <ActionButton onClick={onCancel} disabled={busy} quiet className="mt-2" testId="button-ai-preview-cancel">
        Do not send
      </ActionButton>
    </div>
  )
}

/** A short list under a mono label, for what the AI wrote back. */
export function NoteList({ id, label, items }: { id: string; label: string; items: string[] }) {
  return (
    <section aria-labelledby={id} className="border-t border-border/80 pt-4">
      <h3 id={id} className="text-[0.8125rem] font-semibold text-muted-foreground">
        {label}
      </h3>
      <ul className="mt-3 space-y-2.5">
        {items.map((item, index) => (
          <li key={index} className="flex gap-3 text-[0.9375rem] leading-snug text-foreground">
            <span aria-hidden="true" className="mt-[0.55rem] h-1 w-1 shrink-0 rounded-full bg-foreground/60" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
