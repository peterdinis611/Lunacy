import { beforeEach, describe, expect, it, vi } from "vitest"
import type { DesignFile } from "@/lib/types"

type Store = Map<IDBValidKey, unknown>

function installMemoryIndexedDB() {
  const dbs = new Map<string, Map<string, Store>>()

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

    _fail(err: DOMException) {
      this.error = err
      queueMicrotask(() => this.onerror?.(new Event("error")))
    }
  }

  class MemoryTx {
    oncomplete: (() => void) | null = null
    onerror: (() => void) | null = null
    error: DOMException | null = null
    private store: Store

    constructor(store: Store) {
      this.store = store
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
        getAll: () => {
          const req = new MemoryRequest<unknown[]>()
          req._succeed([...this.store.values()])
          return req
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
        // Simulate upgrade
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

const sampleFile = (id = "f1"): DesignFile => ({
  id,
  name: "Draft",
  updatedAt: 1000,
  shapes: [{ id: "s1", type: "rect", name: "R", x: 0, y: 0, w: 10, h: 10, fill: "#fff", stroke: "transparent", strokeWidth: 0, radius: 0, opacity: 1 }],
})

describe("sync-queue", () => {
  beforeEach(() => {
    vi.resetModules()
    installMemoryIndexedDB()
  })

  it("enqueues with baseUpdatedAt and lists in order", async () => {
    const { enqueueWrite, listQueue } = await import("@/lib/sync-queue")
    await enqueueWrite(sampleFile("a"), 42)
    await enqueueWrite(sampleFile("b"), 99)
    const queue = await listQueue()
    expect(queue).toHaveLength(2)
    expect(queue[0]?.fileId).toBe("a")
    expect(queue[0]?.baseUpdatedAt).toBe(42)
    expect(queue[1]?.baseUpdatedAt).toBe(99)
  })

  it("dequeues and bumps attempts", async () => {
    const { enqueueWrite, listQueue, dequeueWrite, bumpAttempt } = await import(
      "@/lib/sync-queue"
    )
    await enqueueWrite(sampleFile("x"), 7)
    await bumpAttempt("q:x")
    let queue = await listQueue()
    expect(queue[0]?.attempts).toBe(1)
    await dequeueWrite("q:x")
    queue = await listQueue()
    expect(queue).toHaveLength(0)
  })
})
