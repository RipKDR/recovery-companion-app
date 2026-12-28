import { useEffect, useState, type ComponentProps, type ReactNode } from 'react'
import type { HeadPicture, Person, StillPerson } from './Person'

type Drawings = typeof import('./Person')
let ready: Drawings | undefined

/** The drawings are fetched when someone is first shown. Until then, and if they never come, `instead` stands in. */
function useDrawings() {
  const [drawings, setDrawings] = useState(ready)
  useEffect(() => {
    if (ready) return
    let live = true
    import('./Person').then((code) => {
      ready = code
      if (live) setDrawings(code)
    }, () => {})
    return () => {
      live = false
    }
  }, [])
  return drawings
}

export function LazyHead({ instead = null, ...props }: ComponentProps<typeof HeadPicture> & { instead?: ReactNode }) {
  const drawings = useDrawings()
  return drawings ? <drawings.HeadPicture {...props} /> : instead
}

export function LazyStillPerson({ instead = null, ...props }: ComponentProps<typeof StillPerson> & { instead?: ReactNode }) {
  const drawings = useDrawings()
  return drawings ? <drawings.StillPerson {...props} /> : instead
}

export function LazyPerson({ instead = null, ...props }: ComponentProps<typeof Person> & { instead?: ReactNode }) {
  const drawings = useDrawings()
  return drawings ? <drawings.Person {...props} /> : instead
}
