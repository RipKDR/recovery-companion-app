import { useContext, useEffect, useRef, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { SupportDialog } from '@/components/emergency/support-dialog'
import { HumanSupport } from '@/components/emergency/HumanSupport'
import { CloseOnBack } from '@/components/ui/close-on-back'
import { useBackCloses } from '@/components/voices/useBackCloses'
import { saveOrRevert, useRecoveryStore } from '@/store'
import { Board } from './Board'
import { HOME } from './course'
import { begin, play, resume, save } from './journey'
import { motionAllowed } from './motion'
import './ride.css'

type Stage = 'play' | 'pause' | 'pausedFirst' | 'first' | 'last' | 'end'
const name = 'Ride it out'

export default function Ride({ permission, close }: { permission: Promise<boolean>; close: () => void }) {
  const [trip, setTrip] = useState(resume)
  const [stage, setStage] = useState<Stage>('play')
  const [unwell, setUnwell] = useState(false)
  const [hidden, setHidden] = useState(document.hidden)
  const [usingTilt, setTilt] = useState(true)
  const [attempt, setAttempt] = useState<Promise<boolean> | null>(permission)
  const [centre, setCentre] = useState(0)
  const [unavailable, setUnavailable] = useState(false)
  const [failed, setFailed] = useState(false)
  const [deleteFailed, setDeleteFailed] = useState(false)
  const [reachOut, setReachOut] = useState(false)
  const [finished, setFinished] = useState(false)
  const { active: talking, close: closeTalk } = useContext(SupportDialog)
  const [marble, setMarble] = useState<HTMLDivElement | null>(null)
  const gate = useRef<SVGGElement>(null)
  const pit = useRef<SVGGElement>(null)
  const ratings = useRecoveryStore(s => s.copingToolUsage)
  const hasRatings = Object.values(ratings ?? {}).some(entry => entry?.toolName === name)
  const paused = stage === 'pause' || stage === 'pausedFirst'
  const active = stage === 'play' && !unwell && !hidden && !talking

  function back() {
    // Re-sending Escape while Talk mounts can re-enter this same handler.
    if (talking) closeTalk()
    else if (unwell) setUnwell(false)
    else if (stage === 'end') return close()
    else if (stage === 'last') setStage('end')
    else if (paused) setStage('last')
    else setStage(stage === 'first' ? 'pausedFirst' : 'pause')
    return true
  }
  useBackCloses(true, back)

  useEffect(() => {
    if (!attempt) return
    let live = true
    void attempt.then(allowed => {
      if (!live) return
      setAttempt(null)
      if (!allowed) {
        setUnavailable(true)
        setTilt(false)
      }
    })
    return () => { live = false }
  }, [attempt])

  useEffect(() => {
    const visibility = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', visibility)
    return () => document.removeEventListener('visibilitychange', visibility)
  }, [])

  useEffect(() => {
    if (!active || !marble || attempt) return
    let arrived = false
    const stop = play(trip, marble, gate.current, pit.current, usingTilt, () => {
      setUnavailable(true)
      setTilt(false)
    }, () => {
      arrived = true
      const elapsed = trip.startTime + trip.ball.age
      if (elapsed >= HOME) {
        if (!save(null)) setFailed(true)
        setFinished(true)
        setStage('last')
        return
      }
      const next = begin(trip.number + 1, elapsed, trip.firstId)
      if (!save(next)) setFailed(true)
      setTrip(next)
      if (!trip.number) setStage('first')
    }, () => setFailed(true))
    return () => {
      stop()
      if (!arrived && !save(trip)) setFailed(true)
    }
  }, [active, trip, usingTilt, centre, marble, attempt])

  function rate(value?: number) {
    if (value !== undefined) {
      const first = ratings?.[trip.firstId]?.context?.craving
      const id = useRecoveryStore.getState().recordToolUsage(name, { craving: value })
      if (stage === 'first') {
        const next = { ...trip, firstId: id }
        setTrip(next)
        if (!save(next)) setFailed(true)
      } else setReachOut(first !== undefined && value >= first)
    }
    setStage(stage === 'first' ? 'play' : 'end')
  }

  async function forget() {
    const deleted = await saveOrRevert(() => useRecoveryStore.setState({ copingToolUsage: Object.fromEntries(
      Object.entries(ratings).filter(([, entry]) => entry?.toolName !== name),
    ) }))
    setDeleteFailed(!deleted)
    if (deleted) setReachOut(false)
  }

  const rating = stage === 'first' || stage === 'last'
  const title = unwell ? 'Feeling unwell?' : paused ? 'Take a moment' :
    stage === 'first' ? 'First crossing' : stage === 'end' || stage === 'last' ? 'Take a breath' : name
  return (
    <Dialog.Root open onOpenChange={open => { if (!open) back() }}>
      <Dialog.Portal>
        <Dialog.Content className="ride-shell" aria-describedby={undefined} onPointerDownOutside={event => event.preventDefault()}>
          <CloseOnBack />
          <div className="ride-body">
            <div className="ride-bar">
              <Dialog.Title className="font-serif text-2xl" aria-live="polite">{title}</Dialog.Title>
              {stage === 'play' && !unwell && usingTilt &&
                <button type="button" onClick={() => setCentre(c => c + 1)}>Recentre</button>}
            </div>
            {failed && <p role="alert">This device couldn’t save your place.</p>}
            {unwell ? (
              <>
                <p>Severe confusion, fits or seeing things that aren’t there can be signs of dangerous withdrawal.</p>
                <p>In Australia, call <strong>000</strong> now and ask for an ambulance. Elsewhere, call your local emergency number.</p>
                <button onClick={() => setUnwell(false)}>Go back</button>
              </>
            ) : stage === 'play' ? (
              <>
                <div className="ride-field">
                  <p className="mb-2" aria-live="polite">
                    {usingTilt ? 'Tilt to roll the ball into the gold ring' :
                      unavailable ? 'Tilt unavailable. Drag to the gold ring.' : 'Drag to roll the ball into the gold ring'}
                  </p>
                  <Board course={trip.course} light={trip.startTime / HOME} marble={setMarble} gate={gate} pit={pit} />
                </div>
                <div className="ride-bar">
                  <div className="ride-switch">
                    <button aria-pressed={!usingTilt} onClick={() => { setAttempt(null); setTilt(false) }}>Drag</button>
                    <button aria-pressed={usingTilt} onClick={() => {
                      setAttempt(motionAllowed())
                      setUnavailable(false)
                      setTilt(true)
                    }}>Tilt</button>
                  </div>
                  <button onClick={() => setStage('pause')}>Leave</button>
                  <HumanSupport testId="ride-talk" label="Talk" />
                </div>
              </>
            ) : rating ? (
              <>
                <p>How strong is the urge right now?</p>
                <p className="text-sm">0 is none. 10 is very strong. Optional, saved on this device.</p>
                <div className="ride-ratings">
                  {Array.from({ length: 11 }, (_, n) => <button key={n} onClick={() => rate(n)}>{n}</button>)}
                </div>
                <button onClick={() => rate()}>Skip</button>
              </>
            ) : paused ? (
              <>
                <button className="ride-primary" onClick={() => setStage(stage === 'pausedFirst' ? 'first' : 'play')}>Keep going</button>
                <button onClick={() => setStage('last')}>Leave for now</button>
              </>
            ) : (
              <>
                {reachOut && <p>Try your sponsor, someone you trust or a help line now. In immediate danger, call 000 in Australia or your local emergency number.</p>}
                {!reachOut && <p>{finished ? 'You’re home.' : failed ? 'You can stop here.' : 'Your place is saved.'} Someone to talk to is here if you want.</p>}
              </>
            )}
            {(stage !== 'play' || unwell) && <HumanSupport look="strong" testId="ride-talk" />}
            {!unwell && stage === 'end' && <button onClick={close}>Done</button>}

            {!unwell && (paused || stage === 'end') && hasRatings &&
              <>
                {deleteFailed && <p role="alert">Ratings could not be deleted. Please try again.</p>}
                <button className="ride-link" onClick={forget}>Delete all Ride ratings</button>
              </>}
            {!unwell && <button className="ride-link" onClick={() => setUnwell(true)}>Feeling physically unwell?</button>}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
