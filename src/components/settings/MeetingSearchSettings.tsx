import { useId, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { RowButton, Section } from '@/components/ui/section'
import { Question, Submit } from '@/components/home/check-in-kit'
import { FIELD } from '@/components/ui/field-styles'
import { usesNaList } from '@/components/meetings/na-list'
import { NA_AUSTRALIA_LIST, hostOf } from '@/components/meetings/meeting-utils'

/**
 * NA's public lists load by themselves. A member whose region's list isn't among them can give the address of its BMLT
 * server here, and the finder searches that instead.
 */
export function MeetingSearchSection() {
  const savedApiRoot = useRecoveryStore((s) => s.bmltApiRoot)
  const savedApiKey = useRecoveryStore((s) => s.bmltApiKey)
  const setBMLTConfig = useRecoveryStore((s) => s.setBMLTConfig)
  const [apiRoot, setApiRoot] = useState(savedApiRoot || '')
  const [apiKey, setApiKey] = useState(savedApiKey || '')
  const [helpOpen, setHelpOpen] = useState(false)
  const { toast } = useToast()
  const rootId = useId()
  const keyId = useId()
  const helpId = useId()
  const [problem, setProblem] = useState<string | null>(null)

  const trimmedRoot = apiRoot.trim().replace(/\/+$/, '')
  const isUrl = /^https?:\/\/\S+$/i.test(trimmedRoot)
  const changed = trimmedRoot !== (savedApiRoot || '') || apiKey.trim() !== (savedApiKey || '')

  const validate = (rootText: string, keyText: string): string | null => {
    if (!/^https?:\/\/\S+$/i.test(rootText)) return 'Enter the full meeting list address, starting with https://.'
    try {
      const parsed = new URL(rootText)
      if (parsed.protocol !== 'https:') return 'Use an HTTPS address so searches are protected in transit.'
      if (parsed.username || parsed.password) return 'Remove the sign-in details from the address.'
      if (keyText && /\s/.test(keyText)) return 'Check the key. It should not contain spaces.'
      return null
    } catch {
      return 'Check the meeting list address.'
    }
  }

  const save = () => {
    const issue = validate(trimmedRoot, apiKey.trim())
    setProblem(issue)
    if (issue || !isUrl) return
    setBMLTConfig(trimmedRoot, apiKey.trim() || undefined)
    setApiRoot(trimmedRoot)
    toast({ title: 'Meeting list saved', description: `Searching ${hostOf(trimmedRoot)}` })
  }

  const chooseNAAustralia = () => {
    // Without a key: one saved for another region's list is not for this one.
    setBMLTConfig(NA_AUSTRALIA_LIST)
    setApiRoot(NA_AUSTRALIA_LIST)
    setApiKey('')
    setProblem(null)
    toast({ title: 'Meeting list saved', description: "NA's public lists, loaded by themselves" })
  }

  return (
    <Section
      card
      id="settings-meeting-search"
      label="Meeting search"
      meta={usesNaList(savedApiRoot) ? 'NA’s public lists' : hostOf(savedApiRoot ?? '')}
      testId="settings-meeting-search"
    >
      {!usesNaList(savedApiRoot) && (
        <div>
          <RowButton
            onClick={chooseNAAustralia}
            title="Go back to NA's public lists"
            detail="For wherever you are, loaded by themselves."
            testId="button-use-na-australia"
          />
        </div>
      )}
      <div className="space-y-5 pb-2 pt-2">
        <div className="space-y-2.5">
          <Question htmlFor={rootId}>Meeting list address</Question>
          <input
            id={rootId}
            type="url"
            inputMode="url"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="https://bmlt.example.org/main_server"
            value={apiRoot}
            onChange={(event) => { setApiRoot(event.target.value); setProblem(null) }}
            className={FIELD}
            data-testid="input-bmlt-api-root"
          />
        </div>
        <div className="space-y-2.5">
          <Question htmlFor={keyId}>Key, if your region gave you one</Question>
          <input
            id={keyId}
            type="password"
            autoComplete="off"
            placeholder="Only if your region gave you one"
            value={apiKey}
            onChange={(event) => { setApiKey(event.target.value); setProblem(null) }}
            className={FIELD}
            data-testid="input-bmlt-api-key"
          />
        </div>
        {problem && <p className="rounded-2xl bg-foreground/[0.04] px-4 py-3 text-sm leading-snug text-foreground" role="alert" data-testid="text-bmlt-error">{problem}</p>}
        <Submit onPress={save} disabled={!isUrl || !changed} testId="button-save-bmlt-config">
          {savedApiRoot && !changed ? 'Saved' : 'Save'}
        </Submit>

        <div>
          <button
            type="button"
            onClick={() => setHelpOpen((open) => !open)}
            aria-expanded={helpOpen}
            aria-controls={helpId}
            className="flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Where do I find this?
            <ChevronDown aria-hidden="true" className={cn('h-4 w-4 transition-transform duration-200', helpOpen && 'rotate-180')} />
          </button>
          {helpOpen && (
            <div id={helpId} className="space-y-2 rounded-2xl bg-foreground/[0.04] px-4 py-3 text-sm leading-relaxed text-foreground">
              <p>NA regions keep their meetings on a BMLT server. Ask your area or region service committee for its address.</p>
              <p className="text-muted-foreground">
                A search sends the words you typed to your meeting list over HTTPS. Your location is requested only when you tap Near me, and then that point, rounded to about a kilometre, and the distance are sent instead. Filters stay on this phone. If you added a key, it goes in an authorization header, not the address, and is left out of backups. Your name, journal, contacts and step answers are not sent. The server sees your internet connection.
              </p>
            </div>
          )}
        </div>
      </div>
    </Section>
  )
}