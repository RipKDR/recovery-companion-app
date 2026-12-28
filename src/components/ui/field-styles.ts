/** The text field every form sheet uses: settings, worksheets. */
export const FIELD =
  'h-12 w-full rounded-2xl border-0 bg-foreground/[0.06] px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring'

/** The same field, grown for writing. */
export const FIELD_MULTILINE =
  'min-h-28 w-full resize-y rounded-2xl border-0 bg-foreground/[0.06] px-4 py-3 text-base leading-relaxed text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring'

/** A ruled notebook page in the book face, for the member's own words. Give it a min height. */
export const RULED_PAGE =
  'block w-full resize-none rounded-2xl border border-border/80 bg-foreground/[0.035] bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_1.6875rem,hsl(var(--border)/0.7)_1.6875rem,hsl(var(--border)/0.7)_1.75rem)] bg-[length:100%_1.75rem] bg-local px-4 pb-3 pt-[0.4rem] font-serif text-[1.125rem] leading-[1.75rem] text-foreground [field-sizing:content] [font-optical-sizing:auto] placeholder:text-muted-foreground focus-visible:border-foreground/40 focus-visible:outline-none'
