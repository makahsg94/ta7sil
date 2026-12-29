import { useEffect, useState } from 'react'

export const AUDIO_CACHE = 'tahsil-audio-v1'
export const DATA_CACHE = 'tahsil-data-v1'
const INDEX_KEY = 'tahsil:offline:lectures'

export type SavedLecture = { id: string; title: string; subject: string; clips: number; at: number }

function readIndex(): Record<string, SavedLecture> {
  try {
    return JSON.parse(localStorage.getItem(INDEX_KEY) || '{}') || {}
  } catch {
    return {}
  }
}

function writeIndex(value: Record<string, SavedLecture>) {
  try {
    localStorage.setItem(INDEX_KEY, JSON.stringify(value))
  } catch {
    /* storage blocked: the audio cache still works for this session */
  }
}

export function savedLectures(): Record<string, SavedLecture> {
  return readIndex()
}

export function isSaved(chapterId: string) {
  return !!readIndex()[chapterId]
}

export function useOnline() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))
  useEffect(() => {
    const up = () => setOnline(true)
    const down = () => setOnline(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
    }
  }, [])
  return online
}

export type InstallPrompt = { canInstall: boolean; install: () => Promise<void> }

export function useInstallPrompt(): InstallPrompt {
  const [event, setEvent] = useState<any>(null)
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault()
      setEvent(e)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])
  return {
    canInstall: !!event,
    install: async () => {
      if (!event) return
      event.prompt()
      try {
        await event.userChoice
      } catch {
        /* dismissed */
      }
      setEvent(null)
    },
  }
}

/** Stores the lecture payload so its text opens without a connection. */
export async function storeChapterPayload(chapterId: string, payload: unknown) {
  const cache = await caches.open(DATA_CACHE)
  await cache.put(
    `/__offline/chapter/${chapterId}`,
    new Response(JSON.stringify(payload), { headers: { 'Content-Type': 'application/json' } }),
  )
}

export async function readChapterPayload<T>(chapterId: string): Promise<T | null> {
  try {
    const cache = await caches.open(DATA_CACHE)
    const hit = await cache.match(`/__offline/chapter/${chapterId}`)
    if (!hit) return null
    return (await hit.json()) as T
  } catch {
    return null
  }
}

export async function downloadLecture(input: {
  chapterId: string
  title: string
  subject: string
  clips: number
  payload: unknown
  onProgress?: (done: number, total: number) => void
}): Promise<void> {
  const cache = await caches.open(AUDIO_CACHE)
  for (let index = 1; index <= input.clips; index += 1) {
    const url = `/board/${input.chapterId}/${index}.mp3`
    const existing = await cache.match(url)
    if (!existing) {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`clip ${index} failed`)
      await cache.put(url, response.clone())
    }
    input.onProgress?.(index, input.clips)
  }
  await storeChapterPayload(input.chapterId, input.payload)
  const index = readIndex()
  index[input.chapterId] = { id: input.chapterId, title: input.title, subject: input.subject, clips: input.clips, at: Date.now() }
  writeIndex(index)
}

export async function clearLecture(chapterId: string, clips: number) {
  const cache = await caches.open(AUDIO_CACHE)
  for (let index = 1; index <= clips; index += 1) await cache.delete(`/board/${chapterId}/${index}.mp3`)
  const data = await caches.open(DATA_CACHE)
  await data.delete(`/__offline/chapter/${chapterId}`)
  const index = readIndex()
  delete index[chapterId]
  writeIndex(index)
}

export function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} ك.ب`
  return `${(bytes / (1024 * 1024)).toFixed(1)} م.ب`
}
