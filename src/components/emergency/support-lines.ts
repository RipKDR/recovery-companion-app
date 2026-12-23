// Public numbers only. Do not infer where a member is from their phone settings.
export const lines = [
  // na.org.au/multi/contact-na/ and health.gov.au/contacts/national-alcohol-and-other-drug-hotline
  ['Australia · NA', '1300 652 820'],
  ['Australia · Alcohol and other drugs, 24 hours', '1800 250 015'],
  // 1737.org.nz and nzna.org (the NA line takes messages, not live calls).
  ['New Zealand · Talk to a counsellor, 24 hours', '1737'],
  ['New Zealand · NA, leave a message', '0800 628 632'],
  // talktofrank.com/contact-frank and helpline.ukna.org
  ['UK · FRANK drug advice, 24 hours', '0300 123 6600'],
  ['UK · NA, 10am to midnight, caller ID required', '0300 999 1212'],
  // samhsa.gov/find-help/helplines/national-helpline
  ['US · SAMHSA referrals, 24 hours', '1 800 662 4357'],
] as const

/** The member can bring a region to the top without filtering out any other numbers. */
export const regions = [...new Set(lines.map(([label]) => label.split(' · ')[0]))]

export const firstWords = '“I’m having a hard time. Can you stay on the phone with me for a minute?”'
export const danger = 'In immediate danger, call local emergency services.'
export const nextPerson = 'No answer? Try another number or ask someone nearby to stay.'
