// Used by the member app and the link page alike.
export const PRIMARY =
  'flex min-h-12 w-full items-center justify-center rounded-full bg-foreground px-6 py-3 text-center text-base font-semibold text-background transition-[opacity,transform] duration-150 active:scale-[0.98] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
export const QUIET =
  'flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-4 py-2 text-center text-[0.9375rem] font-semibold text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
export const SOFT =
  'flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground/[0.07] px-6 py-3 text-center text-base font-semibold text-foreground transition-[background-color,transform] duration-150 hover:bg-foreground/[0.11] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

export const microphoneAvailable = () => 'MediaRecorder' in window && !!navigator.mediaDevices?.getUserMedia
