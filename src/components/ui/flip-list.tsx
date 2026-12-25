import { Component, createRef, type HTMLAttributes, type ReactNode } from 'react'
import { EASE_OUT, isStill } from '@/lib/motion'

interface FlipListProps extends HTMLAttributes<HTMLElement> {
  /** Which items are showing, in order. Nothing moves unless this changes. */
  signature: string
  as?: 'div' | 'ul'
  /** Set while the change comes from typing: what a key press did is never animated. */
  still?: boolean
  /** Wait this long before a new item arrives, for one saved from a sheet that is still on its way down. */
  delay?: number
  children: ReactNode
}

/** Where each [data-flip] item sits, measured from the list so that scrolling in between counts for nothing. */
function measure(root: HTMLElement): Map<string, { top: number; seen: boolean }> {
  const from = root.getBoundingClientRect().top
  return new Map(
    [...root.querySelectorAll<HTMLElement>('[data-flip]')].map((item) => {
      const box = item.getBoundingClientRect()
      return [item.dataset.flip ?? '', { top: box.top - from, seen: box.bottom > 0 && box.top < window.innerHeight }]
    }),
  )
}

/**
 * A list whose items keep their place in the member's eye: what is new arrives, what stays slides to where it now
 * belongs, and a removed item's gap closes. A class, because only getSnapshotBeforeUpdate can see where things were.
 * Items off screen are left alone, so a long list costs no more than a short one.
 */
export class FlipList extends Component<FlipListProps> {
  private root = createRef<HTMLDivElement & HTMLUListElement>()
  private running = new Map<Element, Animation>()
  private watcher?: IntersectionObserver

  componentWillUnmount() {
    this.watcher?.disconnect()
  }

  getSnapshotBeforeUpdate(previous: FlipListProps) {
    const root = this.root.current
    if (!root || this.props.still || previous.signature === this.props.signature || isStill()) return null
    // Measured with any move still in flight, so a second change picks up from where the eye is.
    return measure(root)
  }

  componentDidUpdate(_: FlipListProps, __: unknown, before: ReturnType<typeof measure> | null) {
    const root = this.root.current
    if (!root || !before) return
    this.running.forEach((animation) => animation.cancel())
    this.running.clear()
    const after = measure(root)
    const items = [...root.querySelectorAll<HTMLElement>('[data-flip]')]
    let arrivals = 0
    // Some gone and some new is a different list, not a rearranged one. Sliding what stayed would carry it across the
    // new rows, so a tap could land on the wrong one. What stayed cuts to its place and only the new arrives.
    const swapped = [...before.keys()].some((key) => !after.has(key)) && [...after.keys()].some((key) => !before.has(key))
    // One new thing on its own is something saved or brought back, worth showing even if it is below the fold.
    const alone = this.props.delay !== undefined && [...after.keys()].filter((key) => !before.has(key)).length === 1
    for (const item of items) {
      const key = item.dataset.flip ?? ''
      const now = after.get(key)
      if (!now) continue
      const was = before.get(key)
      // An item inside another (a row in its month) travels with it, and only makes up the difference.
      const parent = item.parentElement?.closest<HTMLElement>('[data-flip]')
      const outer = parent && root.contains(parent) ? parent.dataset.flip ?? '' : undefined
      if (!was) {
        if (outer !== undefined && !before.has(outer)) continue
        if (now.seen) this.arrive(item, (this.props.delay ?? 0) + Math.min(arrivals++, 5) * 30)
        else if (alone) this.arriveWhenSeen(item)
        continue
      }
      if (swapped || (!was.seen && !now.seen)) continue
      const carried = outer === undefined ? 0 : (before.get(outer)?.top ?? 0) - (after.get(outer)?.top ?? 0)
      const by = was.top - now.top - (outer !== undefined && before.has(outer) ? carried : 0)
      if (Math.abs(by) < 1) continue
      this.play(item, [{ transform: `translateY(${by}px)` }, { transform: 'none' }], { duration: 260 })
    }
  }

  private arrive(item: Element, delay: number) {
    this.play(item, [{ opacity: 0.35, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay, fill: 'backwards' })
  }

  private arriveWhenSeen(item: Element) {
    this.watcher ??= new IntersectionObserver((entries, watcher) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        watcher.unobserve(entry.target)
        if (!isStill()) this.arrive(entry.target, 0)
      }
    })
    this.watcher.observe(item)
  }

  private play(item: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
    this.running.set(item, item.animate(frames, { easing: EASE_OUT, ...options }))
  }

  render() {
    const { signature: _signature, as: Tag = 'div', still: _still, delay: _delay, children, ...rest } = this.props
    return (
      <Tag ref={this.root} {...rest}>
        {children}
      </Tag>
    )
  }
}
