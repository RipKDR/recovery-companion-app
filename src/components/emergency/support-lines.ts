/**
 * Every public phone number in the app, in one place: Talk, Resources, the meeting text and the page in index.html all
 * read from here. Each carries the page it came from and the day it was last checked against it.
 *
 * vite.config.ts reads this file as well, so it imports nothing.
 */
export interface PublicLine {
  name: string
  /** When it answers, and anything a caller has to know first. */
  detail: string
  number: string
  source: string
  /** Year-month-day. */
  checked: string
}

export interface Country {
  name: string
  emergency: string
  lines: readonly PublicLine[]
}

export const countries: readonly Country[] = [
  {
    name: 'Australia',
    emergency: '000',
    lines: [
      {
        name: 'NA',
        detail: 'Someone in recovery, any hour',
        number: '1300 652 820',
        source: 'https://www.na.org.au/multi/contact-na/',
        checked: '2026-12-25',
      },
      {
        name: 'Alcohol and other drugs',
        detail: '24 hours, free',
        number: '1800 250 015',
        // Its own page would not open for a script; the number was read on adf.org.au's help page.
        source: 'https://www.health.gov.au/contacts/national-alcohol-and-other-drug-hotline',
        checked: '2026-12-25',
      },
    ],
  },
  {
    name: 'New Zealand',
    emergency: '111',
    lines: [
      {
        name: 'Talk to a counsellor',
        detail: '24 hours, free. Call or text.',
        number: '1737',
        source: 'https://1737.org.nz/',
        checked: '2026-12-25',
      },
      {
        name: 'NA',
        detail: 'Leave a message and someone calls back',
        number: '0800 628 632',
        source: 'https://nzna.org/',
        checked: '2026-12-25',
      },
    ],
  },
  {
    name: 'UK',
    emergency: '999',
    lines: [
      {
        name: 'FRANK drug advice',
        detail: '24 hours',
        number: '0300 123 6600',
        source: 'https://www.talktofrank.com/contact-frank',
        checked: '2026-12-25',
      },
      {
        name: 'NA',
        detail: '10am to midnight. Your number has to show.',
        number: '0300 999 1212',
        source: 'https://ukna.org/',
        checked: '2026-12-25',
      },
    ],
  },
  {
    name: 'US',
    emergency: '911',
    lines: [
      {
        name: 'SAMHSA treatment referrals',
        detail: '24 hours, free',
        number: '1 800 662 4357',
        source: 'https://www.samhsa.gov/find-help/helplines/national-helpline',
        checked: '2026-12-25',
      },
    ],
  },
]

/** NA Australia's line for finding a meeting, by voice or by texting a postcode and state. */
export const meetingLine: PublicLine = {
  name: 'Meeting info line',
  detail: 'Call for meetings near you',
  number: '0488 811 247',
  source: 'https://www.na.org.au/multi/contact-na/',
  checked: '2026-12-25',
}

export const naAustralia = countries[0].lines[0]

export const telHref = ({ number }: PublicLine) => `tel:${number.replaceAll(' ', '')}`

export const firstWords = '“I’m having a hard time. Can you stay on the phone with me for a minute?”'
export const danger = 'In immediate danger, call local emergency services.'
export const nextPerson = 'No answer? Try another number or ask someone nearby to stay.'
