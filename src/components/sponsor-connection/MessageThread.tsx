import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, CheckCheck, LoaderCircle, Lock, Send } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { haptics } from '@/lib/haptics'
import { cn } from '@/lib/utils'
import type { SponsorMessage, SponsorRelationship } from '@/store/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Textarea } from '@/components/ui/textarea'
import { decryptMessage, encryptMessage } from './message-crypto'

interface DecryptedMessage extends SponsorMessage {
  decryptedContent: string
}

interface MessageThreadProps {
  relationship: SponsorRelationship
}

export function MessageThread({ relationship }: MessageThreadProps) {
  const relationshipId = relationship.id
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [isDecrypting, setIsDecrypting] = useState(false)
  const [decrypted, setDecrypted] = useState<DecryptedMessage[]>([])
  const endRef = useRef<HTMLDivElement>(null)
  const { toast } = useToast()
  const profile = useRecoveryStore((s) => s.profile)
  const sponsorMessages = useRecoveryStore((s) => s.sponsorMessages)
  const getMessages = useRecoveryStore((s) => s.getMessages)
  const sendSponsorMessage = useRecoveryStore((s) => s.sendSponsorMessage)
  const markMessageRead = useRecoveryStore((s) => s.markMessageRead)

  // Memoised on the raw messages: the original called getMessages() in render, a new array each time,
  // so the decrypt effect below re-ran on every render.
  const messages = useMemo(
    () => getMessages(relationshipId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sponsorMessages, relationshipId, getMessages],
  )

  useEffect(() => {
    if (messages.length === 0) {
      setDecrypted([])
      return
    }
    let cancelled = false
    setIsDecrypting(true)
    Promise.all(
      messages.map(async (message) => {
        try {
          return { ...message, decryptedContent: await decryptMessage(message.contentCiphertext, message.nonce, relationshipId) }
        } catch (error) {
          console.error('Failed to decrypt message:', error)
          return { ...message, decryptedContent: '[Unable to decrypt]' }
        }
      }),
    )
      .then((results) => {
        if (!cancelled) setDecrypted(results)
      })
      .catch((error) => {
        console.error('Failed to decrypt messages:', error)
        if (!cancelled) setDecrypted(messages.map((message) => ({ ...message, decryptedContent: '[Error]' })))
      })
      .finally(() => {
        if (!cancelled) setIsDecrypting(false)
      })
    return () => {
      cancelled = true
    }
  }, [messages, relationshipId])

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [decrypted])

  useEffect(() => {
    messages
      .filter((message) => !message.readAtISO && message.recipientId === profile?.id)
      .forEach((message) => markMessageRead(message.id))
  }, [messages, profile?.id, markMessageRead])

  const send = async () => {
    if (!draft.trim() || isSending) return
    setIsSending(true)
    haptics.medium()
    try {
      const { ciphertext, nonce } = await encryptMessage(draft, relationshipId)
      await sendSponsorMessage(relationshipId, ciphertext, nonce)
      setDraft('')
      toast({ title: 'Message sent', description: 'Your encrypted message has been sent' })
    } catch (error) {
      console.error('Failed to send message:', error)
      toast({
        title: 'Failed to send',
        description: error instanceof Error ? error.message : 'Please try again',
        variant: 'destructive',
      })
    } finally {
      setIsSending(false)
    }
  }

  const otherName =
    relationship.role === 'sponsor' ? relationship.sponseeName || 'Sponsee' : relationship.sponsorName || 'Sponsor'

  return (
    <Card className="flex flex-col h-[600px]">
      <CardHeader className="border-b">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">{otherName}</CardTitle>
          <Badge variant="outline" className="flex items-center gap-1">
            <Lock className="h-3 w-3" />
            Encrypted
          </Badge>
        </div>
      </CardHeader>
      <ScrollArea className="flex-1 p-4">
        {isDecrypting && decrypted.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <LoaderCircle className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : decrypted.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {decrypted.map((message) => {
              const isMine = message.senderId === profile?.id
              return (
                <div key={message.id} className={cn('flex', isMine ? 'justify-end' : 'justify-start')}>
                  <div
                    className={cn(
                      'max-w-[80%] rounded-lg px-4 py-2',
                      isMine ? 'bg-primary text-primary-foreground' : 'bg-muted',
                    )}
                  >
                    <div className="text-sm whitespace-pre-wrap">{message.decryptedContent || '[Decrypting...]'}</div>
                    <div
                      className={cn(
                        'text-xs mt-1 flex items-center gap-1',
                        isMine ? 'text-primary-foreground/70' : 'text-muted-foreground',
                      )}
                    >
                      {new Date(message.createdAtISO).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      {isMine && (
                        <span className="ml-1" aria-label={message.readAtISO ? 'Read' : 'Sent'}>
                          {message.readAtISO ? <CheckCheck className="h-3 w-3" /> : <Check className="h-3 w-3" />}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
            <div ref={endRef} />
          </div>
        )}
      </ScrollArea>
      <div className="border-t p-4">
        <div className="flex gap-2">
          <Textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                void send()
              }
            }}
            placeholder="Type a message..."
            className="min-h-[44px] resize-none"
            rows={1}
            disabled={isSending}
            aria-label="Message"
          />
          <Button
            onClick={send}
            disabled={!draft.trim() || isSending}
            size="icon"
            className="min-h-[44px] min-w-[44px]"
            aria-label="Send message"
          >
            {isSending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
          <Lock className="h-3 w-3" />
          Messages are end-to-end encrypted
        </p>
      </div>
    </Card>
  )
}
