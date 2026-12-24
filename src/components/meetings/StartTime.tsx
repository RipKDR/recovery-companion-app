/** "19:30" as "7:30" and "PM", split so the time can lead a row in mono with the half of the day small beneath it. */
function clockParts(time: string): { clock: string; half: string } {
  const [hourText = '0', minutes = '00'] = time.split(':')
  const hour = Number.parseInt(hourText, 10) || 0
  return { clock: `${hour % 12 || 12}:${minutes}`, half: hour >= 12 ? 'PM' : 'AM' }
}

/** A meeting's start time in the 48px leading slot every row uses, so names line up with the rows around them. */
export function StartTime({ time }: { time: string }) {
  const { clock, half } = clockParts(time)
  return (
    <span className="flex w-12 flex-col items-start leading-none">
      <span className="font-mono text-[0.9375rem] font-semibold tabular-nums tracking-[-0.02em] text-foreground">{clock}</span>
      <span className="mt-1 font-mono text-[0.625rem] font-semibold tracking-[0.12em] text-muted-foreground">{half}</span>
    </span>
  )
}
