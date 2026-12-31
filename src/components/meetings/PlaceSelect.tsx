import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { AREAS, ELSEWHERE, STATES, STATE_CODES, countryName, needsState, placeFromZone, placeName, type MeetingPlace, type StateCode } from './places'

/** South Australia is SA and so is Saudi Arabia, so a place outside Australia is marked as one. */
const ABROAD = 'world:'
type Option = [value: string, name: string]

const byName = (a: Option, b: Option) => a[1].localeCompare(b[1])
const listed = Object.entries(AREAS).map(([code, { name }]): [string, string] => [code, name])
const statesOf = (country: string): Option[] =>
  country === 'AU'
    ? STATE_CODES.map((code) => [code, STATES[code].name])
    : listed.filter(([code]) => code.startsWith(`${country}-`)).map(([code, name]): Option => [ABROAD + code, name]).sort(byName)
const GROUPS: Record<string, { label: string; options: Option[] }> = Object.fromEntries(
  ['AU', 'US', 'CA', 'BR'].map((country) => [country, { label: countryName(country), options: statesOf(country) }]),
)
const COUNTRIES: Option[] = [...listed.filter(([code]) => !code.includes('-')).map(([code, name]): Option => [ABROAD + code, name]).sort(byName), [ABROAD + ELSEWHERE, countryName(ELSEWHERE)]]

interface PlaceSelectProps {
  id: string
  place: MeetingPlace
  /** Whether the meetings on the screen are this place's. */
  chosen: boolean
  zone: string | undefined
  onChoose: (place: MeetingPlace) => void
}

/** Every place with a list: the states of the member's own country first, then everywhere else. */
export function PlaceSelect({ id, place, chosen, zone, onChoose }: PlaceSelectProps) {
  const near = 'near' in place
  const word = needsState(place)
  const here = placeFromZone(zone)
  const home = 'area' in here ? here.area.split('-')[0] : 'AU'
  const value = near || word ? '' : 'state' in place ? place.state : ABROAD + place.area
  const known = !value || value in STATES || COUNTRIES.some(([code]) => code === value) || value.slice(ABROAD.length) in AREAS
  const groups = Object.entries(GROUPS).sort(([a], [b]) => Number(b === home) - Number(a === home)).map(([, group]) => group)
  const countries = <optgroup key="countries" label="Countries">{COUNTRIES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}</optgroup>
  const states = groups.map(({ label, options }) => (
    <optgroup key={label} label={label}>{options.map(([code, name]) => <option key={code} value={code}>{name}</option>)}</optgroup>
  ))
  // Australians write NSW on an envelope, and it leaves room for Near me and Online beside it on a small phone.
  const shown = value ? ('state' in place ? place.state : placeName(place)) : (word ?? (home in GROUPS ? 'state' : 'place')).replace(/^./, (letter) => letter.toUpperCase())
  return (
    <span className="relative inline-flex max-w-full">
      <label htmlFor={id} className="sr-only">State or country</label>
      <select
        id={id}
        value={value}
        onChange={(event) => {
          const next = event.target.value
          onChoose(next.startsWith(ABROAD) ? { area: next.slice(ABROAD.length) } : { state: next as StateCode })
        }}
        className="peer absolute inset-0 h-full w-full cursor-pointer appearance-none bg-background text-base text-foreground opacity-0"
        data-testid="select-state"
      >
        {!value && <option value="" disabled>{`Pick a ${word ?? 'place'}`}</option>}
        {!known && <option value={value}>{countryName(value.slice(ABROAD.length))}</option>}
        {home in GROUPS ? [...states, countries] : [countries, ...states]}
      </select>
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none flex min-h-[clamp(44px,2.75rem,52px)] min-w-0 items-center gap-1 rounded-full py-1 pl-[min(1rem,5vw)] pr-[min(0.75rem,3.75vw)] text-sm font-medium transition-colors peer-focus-visible:outline-2 peer-focus-visible:[outline-style:solid] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring',
          chosen ? 'bg-foreground text-background' : 'bg-foreground/[0.06] text-foreground',
        )}
      >
        <span className="min-w-0">{shown}</span>
        <ChevronDown className="size-[min(1rem,5vw)] shrink-0" />
      </span>
    </span>
  )
}
