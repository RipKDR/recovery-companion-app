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
  return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window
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

/** Records microphone audio as a base64 data URL, auto-stopping after maxSeconds; returns a stop function. */
export async function startAudioRecording(
  onComplete: (recording: AudioRecording) => void,
  onError: (message: string) => void,
  maxSeconds = 300,
): Promise<() => void> {
  if (!isAudioRecordingSupported()) {
    onError('Audio recording not supported in this browser')
    return () => {}
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const recorder = new MediaRecorder(stream)
    const chunks: Blob[] = []
    const startedAt = Date.now()
    const stopTracks = () => stream.getTracks().forEach((track) => track.stop())

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data)
    }
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: recorder.mimeType })
      const duration = (Date.now() - startedAt) / 1000
      const reader = new FileReader()
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          onComplete({ audioData: reader.result, duration, mimeType: recorder.mimeType })
        }
      }
      reader.onerror = () => onError('Failed to convert audio to base64')
      reader.readAsDataURL(blob)
      stopTracks()
    }
    recorder.onerror = () => {
      onError('Audio recording error')
      stopTracks()
    }
    recorder.start()

    const timeout = setTimeout(() => {
      if (recorder.state === 'recording') recorder.stop()
    }, maxSeconds * 1000)
    return () => {
      clearTimeout(timeout)
      if (recorder.state === 'recording') recorder.stop()
      else stopTracks()
    }
  } catch {
    onError('Failed to access microphone. Please grant permission.')
    return () => {}
  }
}

/** Seconds as m:ss. */
export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const remainder = Math.floor(seconds % 60)
  return `${minutes}:${remainder.toString().padStart(2, '0')}`
}
