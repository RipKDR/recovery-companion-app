import './coming-back.css'

/** A door left open with the light on. Still, apart from the light coming up once. */
export function OpenDoor({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 132" className={className} aria-hidden="true">
      <path className="door-light" d="M37 118h46l31 14H6Z" fill="hsl(var(--door-light))" opacity=".3" />
      <path d="M30 118V14q0-6 6-6h48q6 0 6 6v104" fill="none" stroke="hsl(var(--foreground) / .5)" strokeWidth="3" strokeLinecap="round" />
      <path className="door-light" d="M37 118V18q0-3 3-3h40q3 0 3 3v100Z" fill="hsl(var(--door-light))" />
      {/* The door itself, swung inwards against the left wall. */}
      <path d="M37 118V18q0-3 3-3l19 9v88Z" fill="hsl(var(--door-wood))" />
      <path d="M42 28l12 5v28l-12-2ZM42 68l12 1v32l-12 6Z" fill="hsl(var(--background) / .22)" />
      <circle cx="55" cy="66" r="2.2" fill="hsl(var(--door-light))" />
      <path d="M4 118h112" stroke="hsl(var(--foreground) / .28)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
