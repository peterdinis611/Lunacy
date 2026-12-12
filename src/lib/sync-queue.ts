import type { DesignFile } from "./types"

const DB_NAME = "lunacy-sync"
const STORE = "queue"

export type QueuedWrite = {
  id: string
  fileId: string
  payload: DesignFile
  /** Remote updatedAt observed when the write was queued — used for conflict detection on flush. */
  baseUpdatedAt?: number
  enqueuedAt: number
  attempts: number
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function enqueueWrite(
  file: DesignFile,
  baseUpdatedAt?: number,
) {
  if (typeof indexedDB === "undefined") return
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite")
    const item: QueuedWrite = {
      id: `q:${file.id}`,
      fileId: file.id,
      payload: file,
      baseUpdatedAt,
      enqueuedAt: Date.now(),
      attempts: 0,
    }
    tx.objectStore(STORE).put(item, item.id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}

export async function listQueue(): Promise<QueuedWrite[]> {
  if (typeof indexedDB === "undefined") return []
  const db = await openDb()
  const result = await new Promise<QueuedWrite[]>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly")
    const req = tx.objectStore(STORE).getAll()
    req.onsuccess = () => resolve((req.result as QueuedWrite[]) ?? [])
    req.onerror = () => reject(req.error)
  })
  db.close()
  return result.sort((a, b) => a.enqueuedAt - b.enqueuedAt)
}

export async function dequeueWrite(id: string) {
  if (typeof indexedDB === "undefined") return
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite")
    tx.objectStore(STORE).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}

export async function bumpAttempt(id: string) {
  const items = await listQueue()
  const item = items.find((i) => i.id === id)
  if (!item) return
  item.attempts += 1
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite")
    tx.objectStore(STORE).put(item, item.id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}
