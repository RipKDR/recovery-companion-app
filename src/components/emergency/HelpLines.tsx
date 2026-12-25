import { useEffect, useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Choice } from '@/components/home/check-in-kit'
import { useRecoveryStore } from '@/store'
import { countries, danger, telHref } from './support-lines'

/**
 * Public phone lines. The member picks their country once and it is remembered; the phone is never asked where it is.
 * Until they pick, every number is here.
 */
export function HelpLines({ ready, onBack }: { ready: boolean; onBack?: () => void }) {
  // Read once. Saved data arriving late must not swap a number under a finger.
  const [chosen, setChosen] = useState(() => useRecoveryStore.getState().settings.talkRegion)
  const [picked, setPicked] = useState(false)
  const update = useRecoveryStore((s) => s.updateSettings)
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (onBack) headingRef.current?.focus({ preventScroll: true })
    // Once, as it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A country picked while saved data is still opening is kept as soon as there is somewhere to keep it.
  useEffect(() => {
    if (ready && picked) update({ talkRegion: chosen })
  }, [ready, picked, chosen, update])

  const here = countries.find(({ name }) => name === chosen)
  const shown = here ? [here] : countries
  const checked = shown.flatMap(({ lines }) => lines.map((line) => line.checked)).sort()[0]

  return (
    <section aria-label="Help lines" className="space-y-4 pb-2" data-testid="help-lines">
      <div className="flex items-center gap-1">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to your people"
            className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-full text-foreground hover:bg-foreground/[0.06] focus-visible:outline-2 focus-visible:outline-ring"
            data-testid="help-lines-back"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
        <h2 ref={headingRef} tabIndex={-1} className="text-lg font-semibold focus:outline-none">
          Help lines
        </h2>
      </div>

      <div className="flex flex-wrap gap-2 [&_button]:min-w-11 [&_button]:px-3" role="group" aria-label="Your country">
        {countries.map(({ name }) => (
          <Choice
            key={name}
            shape="chip"
            pressed={chosen === name}
            onPress={() => {
              setChosen(name)
              setPicked(true)
            }}
            testId={`country-${name.toLowerCase().replaceAll(' ', '-')}`}
          >
            {name}
          </Choice>
        ))}
      </div>

      {shown.map((country) => (
        <div key={country.name}>
          {!here && <h3 className="text-sm font-semibold text-muted-foreground">{country.name}</h3>}
          <ul className="divide-y divide-border/70">
            {country.lines.map((line) => (
              <li key={line.number}>
                <a
                  href={telHref(line)}
                  className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-0.5 rounded-lg py-2.5 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span className="min-w-0 flex-1 basis-40">
                    <span className="block font-semibold leading-snug">{line.name}</span>
                    <span className="block text-sm leading-snug text-muted-foreground">{line.detail}</span>
                  </span>
                  <strong className="whitespace-nowrap tabular-nums">{line.number}</strong>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <p className="text-sm">{here ? `In immediate danger, call ${here.emergency}.` : danger}</p>
      <p className="text-sm text-muted-foreground">
        This app is independent of NA and these services. Numbers checked{' '}
        {new Date(`${checked}T00:00:00`).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })}.
      </p>
    </section>
  )
}
