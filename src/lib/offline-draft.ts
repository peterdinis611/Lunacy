import type { DesignFile } from "./types"

const DB_NAME = "lunacy-drafts"
const STORE = "drafts"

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

export async function saveDraft(file: DesignFile) {
  if (typeof indexedDB === "undefined") return
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite")
    tx.objectStore(STORE).put(
      {
        ...file,
        savedAt: Date.now(),
      },
      `draft:${file.id}`,
    )
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}

export async function loadDraft(fileId: string): Promise<
  (DesignFile & { savedAt: number }) | null
> {
  if (typeof indexedDB === "undefined") return null
  const db = await openDb()
  const result = await new Promise<(DesignFile & { savedAt: number }) | null>(
    (resolve, reject) => {
      const tx = db.transaction(STORE, "readonly")
      const req = tx.objectStore(STORE).get(`draft:${fileId}`)
      req.onsuccess = () => resolve((req.result as DesignFile & { savedAt: number }) ?? null)
      req.onerror = () => reject(req.error)
    },
  )
  db.close()
  return result
}

export async function clearDraft(fileId: string) {
  if (typeof indexedDB === "undefined") return
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite")
    tx.objectStore(STORE).delete(`draft:${fileId}`)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}
