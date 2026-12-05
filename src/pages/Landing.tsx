import { BookOpen, FileText, Heart, Phone } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useLocation } from 'wouter'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useRecoveryStore } from '@/store'

const FEATURES: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: Heart,
    title: 'Step-by-Step Progress',
    description: 'Follow guided steps to build healthy habits and track your journey',
  },
  { icon: BookOpen, title: 'Personal Journal', description: 'Record your thoughts, feelings, and daily reflections' },
  {
    icon: FileText,
    title: 'Interactive Worksheets',
    description: 'Work through exercises designed to support your wellbeing',
  },
  {
    icon: Phone,
    title: 'Emergency Support',
    description: 'Quick access to crisis resources and hotlines when you need them',
  },
]

export default function Landing() {
  const [, navigate] = useLocation()
  const onboardingComplete = useRecoveryStore((state) => state.onboardingComplete)

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 pb-[calc(5rem+env(safe-area-inset-bottom))] bg-background">
      <div className="max-w-4xl w-full space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold tracking-tight">Welcome to Your Wellness Journey</h1>
          <p className="text-lg text-muted-foreground">
            Track your progress, journal your thoughts, and access support when you need it most.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <Card key={title}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Icon className="h-5 w-5" />
                  {title}
                </CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
        <div className="flex flex-col items-center space-y-4">
          <Button size="lg" onClick={() => navigate(onboardingComplete ? '/' : '/onboarding')} data-testid="button-login">
            Get Started
          </Button>
          <p className="text-sm text-muted-foreground">Start your wellness journey</p>
        </div>
      </div>
    </div>
  )
}
