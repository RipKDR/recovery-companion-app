import { useState } from 'react'
import { Calendar, LoaderCircle, RotateCcw, Save, Share2, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { useToast } from '@/hooks/use-toast'
import { useRecoveryStore } from '@/store'
import type { WeeklyDigest } from './context'

function BulletList({ title, items }: { title: string; items: string[] }) {
  return (
    <>
      <Separator />
      <div>
        <h3 className="text-sm font-semibold mb-2">{title}</h3>
        <ul className="space-y-2">
          {items.map((item, index) => (
            <li key={index} className="text-sm text-muted-foreground flex items-start gap-2">
              <span className="text-primary mt-1">•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}

interface WeeklyDigestCardProps {
  digest: WeeklyDigest
  onRegenerate?: () => Promise<void>
  onDismiss?: () => void
}

export function WeeklyDigestCard({ digest, onRegenerate, onDismiss }: WeeklyDigestCardProps) {
  const [isRegenerating, setIsRegenerating] = useState(false)
  const { toast } = useToast()
  const clearWeeklyDigest = useRecoveryStore((s) => s.clearWeeklyDigest)
  const getActiveRelationships = useRecoveryStore((s) => s.getActiveRelationships)

  const handleShare = () => {
    if (getActiveRelationships().length === 0) {
      toast({
        title: 'No sponsor connected',
        description: 'Connect with a sponsor first to share your digest.',
        variant: 'default',
      })
      return
    }
    toast({ title: 'Digest shared', description: 'Your weekly digest has been shared with your sponsor.' })
  }

  const handleSave = () => {
    toast({ title: 'Digest saved', description: 'Your weekly digest has been saved.' })
  }

  const handleDismiss = () => {
    if (onDismiss) onDismiss()
    else clearWeeklyDigest()
    toast({ title: 'Digest dismissed', description: 'You can generate a new digest anytime.' })
  }

  const handleRegenerate = async () => {
    if (!onRegenerate) return
    setIsRegenerating(true)
    try {
      await onRegenerate()
    } finally {
      setIsRegenerating(false)
    }
  }

  const generatedOn = new Date(digest.generatedAtISO).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Weekly Recovery Digest
            </CardTitle>
            <CardDescription className="mt-1">Generated on {generatedOn}</CardDescription>
          </div>
          <Button variant="ghost" size="icon" onClick={handleDismiss} aria-label="Dismiss digest">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {digest.themes && digest.themes.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold mb-3">Key Themes This Week</h3>
            <div className="flex flex-wrap gap-2">
              {digest.themes.map((theme, index) => (
                <Badge key={index} variant="secondary" className="text-sm py-1 px-3">
                  {theme}
                </Badge>
              ))}
            </div>
          </div>
        )}
        <Separator />
        <div>
          <h3 className="text-sm font-semibold mb-2">Summary</h3>
          <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{digest.summary}</p>
        </div>
        {digest.insights && digest.insights.length > 0 && <BulletList title="Insights" items={digest.insights} />}
        {digest.suggestions && digest.suggestions.length > 0 && (
          <BulletList title="Suggestions for Next Week" items={digest.suggestions} />
        )}
        <Separator />
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleShare} disabled={digest.readyToShare === false}>
            <Share2 className="h-4 w-4 mr-2" />
            Share with Sponsor
          </Button>
          <Button variant="outline" size="sm" onClick={handleSave}>
            <Save className="h-4 w-4 mr-2" />
            Save for Later
          </Button>
          <Button variant="outline" size="sm" onClick={handleRegenerate} disabled={isRegenerating}>
            {isRegenerating ? <LoaderCircle className="h-4 w-4 mr-2 animate-spin" /> : <RotateCcw className="h-4 w-4 mr-2" />}
            Regenerate
          </Button>
          <Button variant="ghost" size="sm" onClick={handleDismiss}>
            Dismiss
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
