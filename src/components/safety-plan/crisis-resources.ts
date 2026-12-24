export interface CrisisResource {
  id: string
  name: string
  phone?: string
  text?: string
  description?: string
  region: Region
}

/** Where the lines come from. Anywhere not listed falls back to US, the old default. */
export type Region = 'US' | 'AU' | 'NZ' | 'UK' | 'IE' | 'EU'

export function isRegion(value: unknown): value is Region {
  return value === 'US' || value === 'AU' || value === 'NZ' || value === 'UK' || value === 'IE' || value === 'EU'
}

/** Police, ambulance and fire. */
export const EMERGENCY_NUMBERS: Record<Region, string> = {
  US: '911',
  AU: '000',
  NZ: '111',
  UK: '999',
  IE: '112',
  EU: '112',
}

// Numbers checked against each service's own or its health department's listing, December 2026.
const CRISIS_RESOURCES: Record<Region, CrisisResource[]> = {
  US: [
    {
      id: '988',
      name: '988 Suicide & Crisis Lifeline',
      phone: '988',
      text: '988',
      description: 'Free, confidential support available 24/7',
      region: 'US',
    },
    {
      id: 'crisis-text',
      name: 'Crisis Text Line',
      text: '741741',
      description: 'Text HOME to 741741 for 24/7 crisis support',
      region: 'US',
    },
    {
      id: 'samhsa',
      name: 'SAMHSA National Helpline',
      phone: '18006624357',
      description: 'Free, confidential treatment referral and information service',
      region: 'US',
    },
    {
      id: 'veterans-crisis',
      name: 'Veterans Crisis Line',
      phone: '988',
      text: '838255',
      description: 'Dial 988, then press 1. Or text 838255.',
      region: 'US',
    },
  ],
  AU: [
    {
      id: 'lifeline',
      name: 'Lifeline Australia',
      phone: '131114',
      description: '24/7 crisis support and suicide prevention',
      region: 'AU',
    },
    {
      id: 'adf',
      name: 'Alcohol & Drug Info Service',
      phone: '1800250015',
      description: '24/7 information and support',
      region: 'AU',
    },
    {
      id: 'beyond-blue',
      name: 'Beyond Blue',
      phone: '1300224636',
      description: 'Depression, anxiety and mental health support',
      region: 'AU',
    },
    {
      id: 'suicide-callback',
      name: 'Suicide Call Back Service',
      phone: '1300659467',
      description: '24/7 suicide prevention counselling',
      region: 'AU',
    },
  ],
  NZ: [
    {
      id: 'nz-1737',
      name: '1737, Need to talk?',
      phone: '1737',
      text: '1737',
      description: 'Call or text a trained counsellor, free, 24/7',
      region: 'NZ',
    },
    {
      id: 'nz-lifeline',
      name: 'Lifeline Aotearoa',
      phone: '0800543354',
      text: '4357',
      description: 'Free crisis support. Or text HELP to 4357.',
      region: 'NZ',
    },
    {
      id: 'nz-alcohol-drug',
      name: 'Alcohol Drug Helpline',
      phone: '0800787797',
      text: '8681',
      description: 'Free and confidential, 24/7. Or text 8681.',
      region: 'NZ',
    },
  ],
  UK: [
    {
      id: 'samaritans',
      name: 'Samaritans',
      phone: '116123',
      description: 'Free, confidential support available 24/7',
      region: 'UK',
    },
    {
      id: 'shout',
      name: 'Shout',
      text: '85258',
      description: 'Text SHOUT to 85258 for 24/7 crisis support',
      region: 'UK',
    },
    {
      id: 'frank',
      name: 'FRANK',
      phone: '03001236600',
      text: '82111',
      description: 'Drug advice, 24/7. Or text 82111.',
      region: 'UK',
    },
    {
      id: 'mind',
      name: 'Mind Infoline',
      phone: '03001233393',
      description: 'Mental health information and support',
      region: 'UK',
    },
  ],
  IE: [
    {
      id: 'ie-samaritans',
      name: 'Samaritans Ireland',
      phone: '116123',
      description: 'Free, confidential support available 24/7',
      region: 'IE',
    },
    {
      id: 'ie-text',
      name: 'Text About It',
      text: '50808',
      description: 'Text HELLO to 50808, free, 24/7',
      region: 'IE',
    },
    {
      id: 'ie-hse-drugs',
      name: 'HSE Drug & Alcohol Helpline',
      phone: '1800459459',
      description: 'Free, weekdays 9:30am to 5:30pm',
      region: 'IE',
    },
  ],
  EU: [
    {
      id: 'eu-116123',
      name: 'Emotional support line',
      phone: '116123',
      description: 'Free in many EU countries. If it does not connect, call 112.',
      region: 'EU',
    },
  ],
}

/** The fellowship's own phone line, where NA runs one: someone in recovery answers. */
const NA_HELPLINES: Partial<Record<Region, CrisisResource>> = {
  AU: {
    id: 'na-au',
    name: 'NA Helpline',
    phone: '1300652820',
    description: 'Recovery support and information, 24/7',
    region: 'AU',
  },
  NZ: {
    id: 'na-nz',
    name: 'NA Helpline',
    phone: '0800628632',
    description: 'Find a meeting. Leave a message and someone calls back.',
    region: 'NZ',
  },
  UK: {
    id: 'na-uk',
    name: 'UKNA Helpline',
    phone: '03009991212',
    description: 'Someone in recovery answers, 10am to midnight',
    region: 'UK',
  },
}

export function getCrisisResources(region: Region): CrisisResource[] {
  return CRISIS_RESOURCES[region] || CRISIS_RESOURCES.US
}

export function getNaHelpline(region: Region): CrisisResource | undefined {
  return NA_HELPLINES[region]
}

/**
 * Australia, New Zealand, the UK and Ireland by their own zones, the rest of Europe to EU, everything else to US.
 * Auckland used to map to Australia, which put Australian numbers in front of members in New Zealand.
 */
export function regionFromTimezone(timezone?: string): Region {
  if (!timezone) return 'US'
  if (timezone.startsWith('Australia/')) return 'AU'
  if (timezone === 'Pacific/Auckland' || timezone === 'Pacific/Chatham' || timezone === 'NZ') return 'NZ'
  if (timezone === 'Europe/London' || timezone === 'Europe/Belfast' || timezone === 'GB') return 'UK'
  if (timezone === 'Europe/Dublin' || timezone === 'Eire') return 'IE'
  if (timezone.startsWith('Europe/')) return 'EU'
  return 'US'
}

/** The phone's own zone, for screens that run before a profile exists or when the app has crashed. */
export function deviceRegion(): Region {
  try {
    return regionFromTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone)
  } catch {
    return 'US'
  }
}
