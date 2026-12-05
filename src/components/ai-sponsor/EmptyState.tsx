import { Bot } from 'lucide-react'

const QUICK_PROMPTS = [
  { prompt: "I'm struggling with cravings today", title: 'Struggling with cravings', subtitle: 'Get a personalized action plan' },
  { prompt: 'I need someone to talk to', title: 'Need to talk', subtitle: 'Vent and process your feelings' },
  { prompt: 'Can you help me with my current step?', title: 'Help with my step work', subtitle: 'Work through the 12 steps' },
  { prompt: "I'm feeling overwhelmed", title: 'Feeling overwhelmed', subtitle: 'Find immediate coping strategies' },
]

export function EmptyState({ onPickPrompt }: { onPickPrompt: (prompt: string) => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-full py-16 px-4">
      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-6">
        <Bot className="h-8 w-8 text-primary" />
      </div>
      <h2 className="text-2xl font-semibold mb-2">Your Personal AI Sponsor</h2>
      <p className="text-muted-foreground text-center max-w-md mb-2">
        I know your triggers, progress, and journey. Share what's on your mind.
      </p>
      <p className="text-xs text-muted-foreground mb-8">Available 24/7 for personalized support and guidance</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl">
        {QUICK_PROMPTS.map((item) => (
          <button
            key={item.prompt}
            type="button"
            onClick={() => onPickPrompt(item.prompt)}
            className="text-left p-4 rounded-lg border hover:bg-accent transition-colors"
          >
            <div className="font-medium mb-1">{item.title}</div>
            <div className="text-sm text-muted-foreground">{item.subtitle}</div>
          </button>
        ))}
      </div>
    </div>
  )
}
