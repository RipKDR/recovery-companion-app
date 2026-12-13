export const CRISIS_LINES = [
  {
    name: 'Lifeline Australia',
    number: '13 11 14',
    tel: '131114',
    description: '24/7 crisis support and suicide prevention',
    testId: 'link-lifeline',
  },
  {
    name: 'Alcohol & Drug Info Service',
    number: '1800 250 015',
    tel: '1800250015',
    description: '24/7 information and support',
    testId: 'link-drug-support',
  },
  {
    name: 'Beyond Blue',
    number: '1300 22 4636',
    tel: '1300224636',
    description: 'Depression, anxiety and mental health support',
    testId: 'link-beyond-blue',
  },
  {
    name: 'Suicide Call Back Service',
    number: '1300 659 467',
    tel: '1300659467',
    description: '24/7 suicide prevention counselling',
    testId: 'link-suicide-callback',
  },
]

/** Narcotics Anonymous Australia's helpline: a member of the fellowship answers, any hour. */
export const NA_HELPLINE = {
  name: 'NA Helpline',
  description: 'Recovery support and information, 24/7',
  tel: '1300652820',
  number: '1300 652 820',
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
