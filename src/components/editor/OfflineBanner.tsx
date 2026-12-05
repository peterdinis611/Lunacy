"use client"

import { useEffect, useState } from "react"
import { CloudOff } from "lucide-react"

export function OfflineBanner() {
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine)
    sync()
    window.addEventListener("online", sync)
    window.addEventListener("offline", sync)
    return () => {
      window.removeEventListener("online", sync)
      window.removeEventListener("offline", sync)
    }
  }, [])

  if (!offline) return null

  return (
    <div className="fixed top-0 right-0 left-0 z-[90] flex items-center justify-center gap-2 bg-[var(--warn)] px-3 py-1.5 text-xs font-semibold text-[#121216]">
      <CloudOff className="size-3.5" />
      Offline — draft + write queue saved locally; syncs when back online
    </div>
  )
}
