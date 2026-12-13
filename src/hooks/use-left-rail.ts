"use client"

import { useCallback, useEffect, useState } from "react"

const STORAGE_KEY = "lunacy_left_rail_open"
const EVENT = "lunacy:toggle-left-rail"
const SET_EVENT = "lunacy:set-left-rail"

function readStored(fallback = true) {
  if (typeof window === "undefined") return fallback
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === "0") return false
    if (raw === "1") return true
  } catch {
    /* ignore */
  }
  return fallback
}

export function toggleLeftRail() {
  window.dispatchEvent(new Event(EVENT))
}

export function setLeftRailOpen(open: boolean) {
  window.dispatchEvent(
    new CustomEvent(SET_EVENT, { detail: { open } }),
  )
}

/** Collapsible left icon rail — shared across sidebar + hotkeys/menu. */
export function useLeftRail() {
  const [open, setOpen] = useState(true)

  useEffect(() => {
    setOpen(readStored(true))
  }, [])

  const persist = useCallback((next: boolean) => {
    setOpen(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0")
    } catch {
      /* ignore */
    }
  }, [])

  const toggle = useCallback(() => {
    persist(!open)
  }, [open, persist])

  useEffect(() => {
    const onToggle = () => {
      setOpen((prev) => {
        const next = !prev
        try {
          window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0")
        } catch {
          /* ignore */
        }
        return next
      })
    }
    const onSet = (e: Event) => {
      const detail = (e as CustomEvent<{ open: boolean }>).detail
      if (detail && typeof detail.open === "boolean") {
        persist(detail.open)
      }
    }
    window.addEventListener(EVENT, onToggle)
    window.addEventListener(SET_EVENT, onSet as EventListener)
    return () => {
      window.removeEventListener(EVENT, onToggle)
      window.removeEventListener(SET_EVENT, onSet as EventListener)
    }
  }, [persist])

  return { open, setOpen: persist, toggle }
}
