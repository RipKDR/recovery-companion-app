import { useState } from 'react'
import { Copy, LoaderCircle, Save, Share2, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import { postChat } from './api'
import { buildMeetingPrepPrompt, parseMeetingPrepResponse, type ContextWindow } from './context'

interface MeetingPrepCardProps {
  context?: ContextWindow
  onSave?: (share: string) => void
  onShare?: (share: string) => void
}

export function MeetingPrepCard({ context, onSave, onShare }: MeetingPrepCardProps) {
  const [share, setShare] = useState('')
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const { toast } = useToast()

  const handleGenerate = async () => {
    if (!share.trim()) {
      toast({
        title: 'Please enter your share',
        description: 'Write what you want to share at the meeting first.',
        variant: 'default',
      })
      return
    }
    setIsGenerating(true)
    try {
      const response = await postChat(
        {
          message: buildMeetingPrepPrompt(share, context),
          conversationHistory: [],
          userContext: {},
          promptType: 'meeting-prep',
          contextWindow: context,
        },
        'Failed to generate suggestions',
      )
      setSuggestions(parseMeetingPrepResponse(response))
    } catch (error) {
      console.error('Error generating meeting prep:', error)
      toast({ title: 'Error', description: 'Failed to generate suggestions. Please try again.', variant: 'destructive' })
    } finally {
      setIsGenerating(false)
    }
  }

  const handleCopy = (text: string) => {
    void navigator.clipboard.writeText(text)
    toast({ title: 'Copied', description: 'Share text copied to clipboard.' })
  }

  const handleSave = () => {
    if (onSave && share.trim()) {
      onSave(share)
      toast({ title: 'Saved', description: 'Your share has been saved.' })
    }
  }

  const handleShare = () => {
    if (onShare && share.trim()) {
      onShare(share)
      toast({ title: 'Shared', description: 'Your share has been shared.' })
    }
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5" />
          Meeting Prep
        </CardTitle>
        <CardDescription>Get help phrasing your share for meetings</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="meeting-share">What do you want to share?</Label>
          <Textarea
            id="meeting-share"
            placeholder="Write what's on your mind, what you're struggling with, or what you want to share..."
            value={share}
            onChange={(event) => setShare(event.target.value)}
            rows={4}
            className="resize-none"
          />
        </div>
        <Button onClick={handleGenerate} disabled={!share.trim() || isGenerating} className="w-full">
          {isGenerating ? (
            <>
              <LoaderCircle className="h-4 w-4 mr-2 animate-spin" />
              Generating suggestions...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 mr-2" />
              Get Suggestions
            </>
          )}
        </Button>
        {suggestions.length > 0 && (
          <>
            <Separator />
            <div className="space-y-3">
              <Label>AI Suggestions</Label>
              {suggestions.map((suggestion, index) => (
                <div key={index} className="p-3 bg-muted/50 rounded-lg space-y-2">
                  <p className="text-sm text-muted-foreground leading-relaxed">{suggestion}</p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleCopy(suggestion)}>
                      <Copy className="h-3 w-3 mr-1" />
                      Copy
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
        {(share.trim() || suggestions.length > 0) && (
          <>
            <Separator />
            <div className="flex gap-2">
              {onSave && (
                <Button variant="outline" size="sm" onClick={handleSave}>
                  <Save className="h-4 w-4 mr-2" />
                  Save
                </Button>
              )}
              {onShare && (
                <Button variant="outline" size="sm" onClick={handleShare}>
                  <Share2 className="h-4 w-4 mr-2" />
                  Share
                </Button>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
