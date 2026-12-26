import { useEffect, useState } from 'react'
import { deleteMedia, getMedia, putMedia } from '@/lib/media'
import { saveOrRevert, useRecoveryStore } from '@/store'
import { allBooks } from '@/store/step-books'
import type { BookCover } from '@/store/types'

export interface Picture {
  url: string
  /** A photo is pasted onto the cover like a print. A drawing is see-through and lies straight on the cloth. */
  kind: 'photo' | 'drawing'
}

export const kindOf = (blob: Blob): Picture['kind'] => (blob.type === 'image/jpeg' ? 'photo' : 'drawing')

// ponytail: object URLs live as long as the page does. A shelf holds a dozen small pictures at most.
const loaded = new Map<string, Promise<Picture | null>>()
const ready = new Map<string, Picture>()

function load(id: string): Promise<Picture | null> {
  let pending = loaded.get(id)
  if (!pending) {
    pending = getMedia(id)
      .then((blob) => {
        if (!blob) return null
        const picture = { url: URL.createObjectURL(blob), kind: kindOf(blob) }
        ready.set(id, picture)
        return picture
      })
      // A failed read is tried again next time; the cover is plain until then.
      .catch(() => {
        loaded.delete(id)
        return null
      })
    loaded.set(id, pending)
  }
  return pending
}

/** A cover's picture, or null while it loads and when it is missing. */
export function usePicture(id: string | undefined): Picture | null {
  const [, setArrived] = useState(0)
  useEffect(() => {
    if (!id || ready.has(id)) return
    let cancelled = false
    void load(id).then((picture) => {
      if (!cancelled && picture) setArrived((count) => count + 1)
    })
    return () => {
      cancelled = true
    }
  }, [id])
  return (id && ready.get(id)) || null
}

const inUse = (id: string) => allBooks(useRecoveryStore.getState()).some((book) => book.cover.pictureId === id)

/** Deletes a picture nothing points at. A leftover file is harmless, so a failure here is not the member's problem. */
async function dropPicture(id: string | undefined) {
  if (!id || inUse(id)) return
  const picture = ready.get(id)
  if (picture) URL.revokeObjectURL(picture.url)
  ready.delete(id)
  loaded.delete(id)
  await deleteMedia(id).catch(() => {})
}

export type PictureChange = { kind: 'keep' } | { kind: 'none' } | { kind: 'new'; blob: Blob }

/** The picture is stored before any book points at it, so a cover never names a file that is not there. */
async function store(change: PictureChange, current: string | undefined) {
  if (change.kind === 'keep') return current
  if (change.kind === 'none') return undefined
  return putMedia(change.blob)
}

function dressed(cover: BookCover, pictureId: string | undefined): BookCover {
  const { pictureId: _old, ...rest } = cover
  return pictureId ? { ...rest, pictureId } : rest
}

/** False when the cover did not reach storage: the book is as it was, and no file is left behind. */
export async function saveCover(bookId: string, cover: BookCover, change: PictureChange): Promise<boolean> {
  const before = allBooks(useRecoveryStore.getState()).find((book) => book.id === bookId)?.cover.pictureId
  let pictureId: string | undefined
  try {
    pictureId = await store(change, before)
  } catch {
    return false
  }
  const saved = await saveOrRevert(() => useRecoveryStore.getState().setBookCover(bookId, dressed(cover, pictureId)))
  // The old picture goes only once the new cover is safely written.
  await dropPicture(saved ? before : pictureId)
  return saved
}

/** The new book's id, or null when it did not reach storage. */
export async function startBook(cover: BookCover, change: PictureChange): Promise<string | null> {
  let pictureId: string | undefined
  try {
    pictureId = await store(change, undefined)
  } catch {
    return null
  }
  let id = ''
  const saved = await saveOrRevert(() => {
    id = useRecoveryStore.getState().startNewBook(dressed(cover, pictureId))
  })
  if (saved) return id
  await dropPicture(pictureId)
  return null
}

export async function removeBook(bookId: string): Promise<boolean> {
  const pictureId = useRecoveryStore.getState().stepBooks[bookId]?.cover.pictureId
  const saved = await saveOrRevert(() => useRecoveryStore.getState().deleteBook(bookId))
  if (saved) await dropPicture(pictureId)
  return saved
}

export const MAX_PHOTO_BYTES = 25 * 1024 * 1024
const MAX_SIDE = 1000

/**
 * Their photo, drawn afresh as a small JPEG. Only the pixels survive, so where and when it was taken stays behind.
 * Throws when the file is not a picture this phone can open.
 */
export async function preparePhoto(file: Blob): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const paper = canvas.getContext('2d')
    if (!paper) throw new Error('No canvas')
    // JPEG has no see-through: a transparent picture would otherwise turn black.
    paper.fillStyle = '#fff'
    paper.fillRect(0, 0, canvas.width, canvas.height)
    paper.drawImage(image, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No picture'))), 'image/jpeg', 0.85),
    )
  } finally {
    URL.revokeObjectURL(url)
  }
}
