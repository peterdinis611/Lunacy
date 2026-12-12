import { beforeEach, describe, expect, it, vi } from "vitest"
import type { DesignFile } from "@/lib/types"

function installMemoryIndexedDB() {
  const dbs = new Map<string, Map<string, Map<IDBValidKey, unknown>>>()

  class MemoryRequest<T = unknown> {
    result!: T
    error: DOMException | null = null
    onsuccess: ((ev: Event) => void) | null = null
    onerror: ((ev: Event) => void) | null = null
    onupgradeneeded: ((ev: IDBVersionChangeEvent) => void) | null = null

    _succeed(value: T) {
      this.result = value
      queueMicrotask(() => this.onsuccess?.(new Event("success")))
    }
  }

  class MemoryTx {
    oncomplete: (() => void) | null = null
    onerror: (() => void) | null = null
    constructor(private store: Map<IDBValidKey, unknown>) {
      queueMicrotask(() => this.oncomplete?.())
    }
    objectStore() {
      return {
        put: (value: unknown, key: IDBValidKey) => {
          this.store.set(key, value)
        },
        delete: (key: IDBValidKey) => {
          this.store.delete(key)
        },
        get: (key: IDBValidKey) => {
          const req = new MemoryRequest<unknown>()
          req._succeed(this.store.get(key) ?? null)
          return req
        },
      }
    }
  }

  class MemoryDB {
    objectStoreNames = {
      contains: (name: string) => dbs.get(this.name)?.has(name) ?? false,
    }
    constructor(private name: string) {}
    createObjectStore(name: string) {
      if (!dbs.has(this.name)) dbs.set(this.name, new Map())
      dbs.get(this.name)!.set(name, new Map())
    }
    transaction(storeName: string) {
      const stores = dbs.get(this.name)!
      if (!stores.has(storeName)) stores.set(storeName, new Map())
      return new MemoryTx(stores.get(storeName)!)
    }
    close() {}
  }

  vi.stubGlobal("indexedDB", {
    open: (name: string) => {
      const req = new MemoryRequest<MemoryDB>()
      if (!dbs.has(name)) {
        dbs.set(name, new Map())
        queueMicrotask(() => {
          const db = new MemoryDB(name)
          req.result = db
          req.onupgradeneeded?.({
            target: req,
          } as unknown as IDBVersionChangeEvent)
          req._succeed(db)
        })
      } else {
        queueMicrotask(() => req._succeed(new MemoryDB(name)))
      }
      return req
    },
  })
}

describe("offline-draft", () => {
  beforeEach(() => {
    vi.resetModules()
    installMemoryIndexedDB()
  })

  it("saves, loads, and clears a draft", async () => {
    const { saveDraft, loadDraft, clearDraft } = await import(
      "@/lib/offline-draft"
    )
    const file: DesignFile = {
      id: "file-1",
      name: "Offline",
      updatedAt: 10,
      shapes: [],
      activeBoardId: "board-1",
    }
    await saveDraft(file)
    const loaded = await loadDraft("file-1")
    expect(loaded?.name).toBe("Offline")
    expect(loaded?.activeBoardId).toBe("board-1")
    expect(loaded?.savedAt).toBeGreaterThan(0)
    await clearDraft("file-1")
    expect(await loadDraft("file-1")).toBeNull()
  })
})
