import { memo, type CSSProperties, type Ref } from 'react'
import { cn } from '@/lib/utils'
import type { BookCover } from '@/store/types'
import { coverPaint, patternId } from './catalogue'
import { Pattern } from './Pattern'
import type { Picture } from './picture'
import './book.css'

/** The front of a book: cloth or leather, a stamp, their picture, and a pasted label that reads on anything. */
export function CoverFace({ cover, picture, label = true }: { cover: BookCover; picture: Picture | null; label?: boolean }) {
  const paint = coverPaint(cover.colour)
  return (
    <span className="rc-face" data-material={paint.material} style={{ backgroundColor: paint.hex }}>
      <Pattern id={patternId(cover.pattern)} ink={paint.light ? 'rgba(46,34,20,.38)' : 'rgba(255,240,212,.34)'} />
      {picture && <img className={picture.kind === 'photo' ? 'rc-photo' : 'rc-drawing'} src={picture.url} alt="" />}
      <span className="rc-hinge" />
      {label && (
        <span className="rc-label">
          <span className="rc-title">{cover.title}</span>{' '}
          {cover.line && <span className="rc-subtitle">{cover.line}</span>}
        </span>
      )}
    </span>
  )
}

interface BookObjectProps {
  cover: BookCover
  picture: Picture | null
  className?: string
  style?: CSSProperties
  /** For the opening: the parts that move. */
  bodyRef?: Ref<HTMLSpanElement>
  coverRef?: Ref<HTMLSpanElement>
  pageRef?: Ref<HTMLSpanElement>
  shadeRef?: Ref<HTMLSpanElement>
}

/** A closed book with boards, a spine and page edges. Its size comes from --w in CSS. Decorative: name it outside. */
export const BookObject = memo(function BookObject({ cover, picture, className, style, bodyRef, coverRef, pageRef, shadeRef }: BookObjectProps) {
  const paint = coverPaint(cover.colour)
  return (
    <span className={cn('rc-book', className)} style={{ ...style, '--cover': paint.hex } as CSSProperties} aria-hidden="true">
      <span className="rc-body" ref={bodyRef}>
        <span className="rc-back" />
        <span className="rc-spine" />
        <span className="rc-top" />
        <span className="rc-edge" />
        <span className="rc-block" ref={pageRef}>
          <span className="rc-shade" ref={shadeRef} />
        </span>
        <span className="rc-cover" ref={coverRef}>
          <CoverFace cover={cover} picture={picture} />
          <span className="rc-endpaper" />
        </span>
      </span>
    </span>
  )
})
