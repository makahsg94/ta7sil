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

/* ---------- طبقة IndexedDB: كاش محتوى + محاولات مستنية المزامنة ---------- */
/* المحتوى (JSON) بيتخزن مش HTML، والدرجات بتتحسب على السيرفر بس. */

const DB_NAME = 'tahsil-offline'
const DB_VERSION = 1

export type PendingAttempt = {
  id: string
  /** صاحب النسخة المحفوظة: الأجهزة مشتركة، فمحاولة طالب ماتتفتحش لطالب تاني */
  userId?: string
  examId: string
  examTitle: string
  startedAt: string
  answers: Record<string, any>
  serverAttemptId?: string
  state: 'draft' | 'queued' | 'syncing' | 'failed'
  error?: string
}

let dbPromise: Promise<IDBDatabase> | null = null

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains('content')) db.createObjectStore('content')
      if (!db.objectStoreNames.contains('attempts')) db.createObjectStore('attempts', { keyPath: 'id' })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return dbPromise
}

async function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDB()
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(store, mode)
    const req = fn(t.objectStore(store))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export const offlineContent = {
  async put(path: string, data: unknown) {
    await tx('content', 'readwrite', (s) => s.put({ data, savedAt: Date.now() }, path))
  },
  async get<T>(path: string): Promise<{ data: T; savedAt: number } | null> {
    const row = await tx<{ data: T; savedAt: number } | undefined>('content', 'readonly', (s) => s.get(path))
    return row || null
  },
}

export const offlineAttempts = {
  async save(attempt: PendingAttempt) {
    await tx('attempts', 'readwrite', (s) => s.put(attempt))
  },
  async get(id: string): Promise<PendingAttempt | null> {
    const row = await tx<PendingAttempt | undefined>('attempts', 'readonly', (s) => s.get(id))
    return row || null
  },
  async list(): Promise<PendingAttempt[]> {
    const rows = await tx<PendingAttempt[]>('attempts', 'readonly', (s) => s.getAll())
    return rows || []
  },
  async remove(id: string) {
    await tx('attempts', 'readwrite', (s) => s.delete(id))
  },
  async clearAll() {
    await tx('attempts', 'readwrite', (s) => s.clear())
  },
}

export function isOnline() {
  return typeof navigator === 'undefined' ? true : navigator.onLine
}
