// The Web Speech API is not in TypeScript's DOM lib; these are the parts used here.
interface SpeechRecognitionAlternativeLike {
  transcript: string
  confidence: number
}
interface SpeechRecognitionResultLike {
  isFinal: boolean
  0: SpeechRecognitionAlternativeLike
}
interface SpeechRecognitionEventLike {
  resultIndex: number
  results: ArrayLike<SpeechRecognitionResultLike>
}
interface SpeechRecognitionLike {
  processLocally: boolean
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: { error?: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
}
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike
declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
}

export interface TranscriptionResult {
  transcript: string
  isFinal: boolean
  confidence: number
}

export interface AudioRecording {
  audioData: string
  duration: number
  mimeType: string
}

export function isSpeechRecognitionSupported(): boolean {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
  return Boolean(Recognition && 'processLocally' in Recognition.prototype)
}

export function isAudioRecordingSupported(): boolean {
  return 'MediaRecorder' in window && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
}

/** Starts continuous en-US recognition; returns a stop function. */
export function startSpeechRecognition(
  onResult: (result: TranscriptionResult) => void,
  onError: (message: string) => void,
  onEnd: () => void,
): () => void {
  if (!isSpeechRecognitionSupported()) {
    onError('Speech recognition not supported in this browser')
    return () => {}
  }
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!Recognition) {
    onError('Speech recognition not available')
    return () => {}
  }
  const recognition = new Recognition()
  // Never allow a browser to send private journal audio to a remote recogniser.
  recognition.processLocally = true
  if (!recognition.processLocally) throw new Error('Local dictation unavailable')
  recognition.continuous = true
  recognition.interimResults = true
  recognition.lang = 'en-US'
  recognition.onresult = (event) => {
    for (let index = event.resultIndex; index < event.results.length; index++) {
      const result = event.results[index]
      const alternative = result[0]
      onResult({ transcript: alternative.transcript, isFinal: result.isFinal, confidence: alternative.confidence })
    }
  }
  recognition.onerror = (event) => onError(event.error || 'Speech recognition error')
  recognition.onend = () => onEnd()
  recognition.start()
  return () => {
    try {
      recognition.stop()
    } catch {
      // already stopped
    }
  }
}

/** Release the microphone on close, backgrounding, timeout, or a late permission grant. */
export async function startAudioRecording(signal: AbortSignal, onStart: () => void): Promise<AudioRecording | null> {
  if (signal.aborted) return null
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const release = () => stream.getTracks().forEach((track) => track.stop())
  try {
    if (signal.aborted) return null
    const recorder = new MediaRecorder(stream)
    const chunks: Blob[] = []
    let startedAt = Date.now()
    const stop = () => {
      if (recorder.state !== 'inactive') recorder.stop()
      release()
    }
    const timeout = setTimeout(stop, 300_000)
    signal.addEventListener('abort', stop, { once: true })
    try {
      await new Promise<void>((resolve, reject) => {
        recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data) }
        recorder.onerror = () => reject(new Error('Audio recording failed'))
        recorder.onstop = () => resolve()
        // The microphone can take a second to warm up; anything said before this event is not in the recording.
        recorder.onstart = () => {
          startedAt = Date.now()
          if (!signal.aborted) onStart()
        }
        recorder.start()
      })
    } finally {
      clearTimeout(timeout)
      signal.removeEventListener('abort', stop)
      release()
    }
    if (!chunks.length) throw new Error('No audio captured')
    const duration = (Date.now() - startedAt) / 1000
    const mimeType = recorder.mimeType || chunks[0].type
    const audioData = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Invalid recording'))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(new Blob(chunks, { type: mimeType }))
    })
    return { audioData, duration, mimeType }
  } finally {
    release()
  }
}

/** Seconds as m:ss. */
export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const remainder = Math.floor(seconds % 60)
  return `${minutes}:${remainder.toString().padStart(2, '0')}`
}