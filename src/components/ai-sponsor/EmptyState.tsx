import { CloudRain, Footprints, MessageCircle, Phone, Users, Waves } from 'lucide-react'
import { RowButton, RowGlyph, RowLink, Section } from '@/components/ui/section'

const STARTERS = [
  {
    id: 'cravings',
    prompt: "I'm having cravings today. Can you help me get through the next few hours?",
    title: 'Cravings today',
    detail: 'Make a plan for the next few hours',
    icon: Waves,
  },
  {
    id: 'talk',
    prompt: 'I need to talk something through.',
    title: 'Talk something through',
    detail: 'Put it into words, at your pace',
    icon: MessageCircle,
  },
  {
    id: 'step',
    prompt: "Can you help me with the step I'm working on?",
    title: 'Help with my step',
    detail: 'Think through a question you are stuck on',
    icon: Footprints,
  },
  {
    id: 'overwhelmed',
    prompt: "I'm feeling overwhelmed.",
    title: 'Feeling overwhelmed',
    detail: 'Find one thing to do right now',
    icon: CloudRain,
  },
]

/** A new chat: a few ways in that fill the box below (nothing is sent until Send), and a way to a person instead. */
export function EmptyState({ onPickPrompt }: { onPickPrompt: (prompt: string) => void }) {
  return (
    <div className="pb-6 pt-2" data-testid="ai-empty">
      <p className="font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto]">What's on your mind?</p>
      <p className="mt-2 text-base text-muted-foreground">
        It sees only the message you send, not earlier ones. It can be wrong, and it does not replace the people in your
        corner.
      </p>

      <Section id="ai-starters" label="Start with" className="mt-7">
        <div className="plate rows">
          {STARTERS.map((starter) => {
            const Icon = starter.icon
            return (
              <RowButton
                key={starter.id}
                leading={
                  <RowGlyph>
                    <Icon aria-hidden="true" className="h-[1.125rem] w-[1.125rem]" />
                  </RowGlyph>
                }
                title={starter.title}
                detail={starter.detail}
                onClick={() => onPickPrompt(starter.prompt)}
                testId={`button-ai-starter-${starter.id}`}
              />
            )
          })}
        </div>
      </Section>

      <Section id="ai-people" label="Or a person" className="mt-7">
        <div className="plate rows">
          <RowLink
            href="/contacts"
            leading={
              <RowGlyph>
                <Phone aria-hidden="true" className="h-[1.125rem] w-[1.125rem]" />
              </RowGlyph>
            }
            title="Call someone"
            detail="Your sponsor and the people you have saved"
            testId="link-ai-contacts"
          />
          <RowLink
            href="/meetings"
            leading={
              <RowGlyph>
                <Users aria-hidden="true" className="h-[1.125rem] w-[1.125rem]" />
              </RowGlyph>
            }
            title="Find a meeting"
            detail="Look for one to go to"
            testId="link-ai-meetings"
          />
        </div>
      </Section>
    </div>
  )
}
