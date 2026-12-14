import { formatLineNumber } from '@/components/safety-plan/plan-fields'
import {
  EMERGENCY_NUMBERS,
  getCrisisResources,
  getNaHelpline,
  type CrisisResource,
  type Region,
} from '@/components/safety-plan/crisis-resources'

/** A crisis line as a row shows it: a phone link where it takes calls, a text link where it only takes texts. */
export interface CrisisLine {
  name: string
  number: string
  href: string
  description: string
  testId: string
  /** How the row's label starts: "Call" or "Text". */
  verb: 'Call' | 'Text'
  /** What a screen reader says: "Call Samaritans, 116 123", without "Text Text About It". */
  ariaLabel: string
}

// The Australian rows keep the test ids they had before the lines became regional.
const TEST_IDS: Record<string, string> = {
  lifeline: 'link-lifeline',
  adf: 'link-drug-support',
  'beyond-blue': 'link-beyond-blue',
  'suicide-callback': 'link-suicide-callback',
}

function label(verb: CrisisLine['verb'], name: string, number: string): string {
  return `${name.startsWith(verb) ? name : `${verb} ${name}`}, ${number}`
}

function toLine(resource: CrisisResource, testId: string): CrisisLine | null {
  const name = resource.name
  const description = resource.description ?? ''
  if (resource.phone) {
    const number = formatLineNumber(resource.phone, resource.region)
    return { name, description, testId, number, verb: 'Call', href: `tel:${resource.phone}`, ariaLabel: label('Call', name, number) }
  }
  if (resource.text) {
    const number = resource.text
    return { name, description, testId, number, verb: 'Text', href: `sms:${resource.text}`, ariaLabel: label('Text', name, number) }
  }
  return null
}

/** Police, ambulance and fire for the region, last in the list: the lines above are for talking, this is for danger. */
export function emergencyLineFor(region: Region): CrisisLine {
  const number = EMERGENCY_NUMBERS[region]
  return {
    name: 'Emergency services',
    description: 'If you or someone else is in danger now',
    testId: 'link-emergency-services',
    number,
    verb: 'Call',
    href: `tel:${number}`,
    ariaLabel: label('Call', 'emergency services', number),
  }
}

/** The region's crisis lines, in the order Emergency lists them. */
export function crisisLinesFor(region: Region): CrisisLine[] {
  return getCrisisResources(region).flatMap((resource) => {
    const line = toLine(resource, TEST_IDS[resource.id] ?? `link-crisis-${resource.id}`)
    return line ? [line] : []
  })
}

/** Narcotics Anonymous's own helpline for the region, where it runs one. */
export function naHelplineFor(region: Region): CrisisLine | null {
  const helpline = getNaHelpline(region)
  return helpline ? toLine(helpline, 'link-na-helpline') : null
}

export const GROUNDING_TECHNIQUES = [
  {
    title: '5-4-3-2-1 Grounding',
    steps: [
      'Name 5 things you can see',
      'Name 4 things you can touch',
      'Name 3 things you can hear',
      'Name 2 things you can smell',
      'Name 1 thing you can taste',
    ],
  },
  {
    title: 'Physical Grounding',
    steps: [
      'Place your feet flat on the floor',
      'Press your hands together',
      'Grip the arms of your chair',
      'Touch something cold or textured',
      'Splash cold water on your face',
    ],
  },
  {
    title: 'Mental Grounding',
    steps: [
      'Count backwards from 100 by 7s',
      'Name all the colors you can see',
      'List items in a category (cities, animals, etc.)',
      'Recite a poem, prayer, or song lyrics',
      "Say today's date, time, and your location",
    ],
  },
]

export const COPING_STRATEGIES = [
  'Call your sponsor or support person',
  'Go to a meeting (in person or online)',
  'Read recovery literature',
  'Practice the Serenity Prayer',
  'Call a fellowship helpline',
  'Text a recovery friend',
  'Go for a walk',
  'Listen to recovery podcasts',
  'Write in your journal',
  'This too shall pass - ride the wave',
]

export type BreathingPhase = 'inhale' | 'hold' | 'exhale'

export const BREATHING_CYCLE: { phase: BreathingPhase; duration: number }[] = [
  { phase: 'inhale', duration: 4 },
  { phase: 'hold', duration: 4 },
  { phase: 'exhale', duration: 6 },
]

export const BREATHING_INSTRUCTION: Record<BreathingPhase, string> = {
  inhale: 'Breathe in slowly through your nose',
  hold: 'Hold your breath gently',
  exhale: 'Breathe out slowly through your mouth',
}

export const MINDFULNESS_TRANSCRIPT = [
  'Notice your breath as an anchor—steady, present, and always available to you.',
  'Scan through the body and acknowledge each sensation without needing to change it.',
  'When an urge arises, picture it as a wave. Watch it swell, crest, and soften.',
  'Name what you are feeling: pressure, heat, buzzing, longing. Breathe spaciousness around it.',
  'Remind yourself: "This is temporary. I can ride this wave without acting on it."',
  'Offer yourself kindness for staying with the experience. You are building new pathways.',
]

export const URGE_SURFING_STEPS = [
  'Pause and ground through your senses. Feel your feet, soften your jaw, and notice three sounds around you.',
  'Label the urge. Describe where you feel it in your body and how it moves or changes.',
  'Breathe into the sensation for four slow counts. Imagine sending compassion to that part of you.',
  'Visualize the urge as a wave. Ride it with curiosity, reminding yourself it will pass.',
  'Check in after the swell: What do you need right now to stay aligned with your recovery?',
]

export const REFLECTION_PROMPTS = [
  'What sensations or emotions stood out most during the practice?',
  'How did the urge shift as you stayed with it?',
  'What supportive action will you take after this session?',
]
