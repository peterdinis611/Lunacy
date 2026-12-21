"use client"

import { useEffect, useState } from "react"
import { ArrowUp } from "lucide-react"

const SHOW_AFTER = 320

function scrollRoot(): HTMLElement | Window {
  const dash = document.querySelector<HTMLElement>(".dash")
  if (dash && dash.scrollHeight > dash.clientHeight + 8) return dash
  return window
}

function readY(root: HTMLElement | Window) {
  return root === window ? window.scrollY : (root as HTMLElement).scrollTop
}

/** Floating control for long pages (landing, workspace, share). Hidden until scrolled. */
export function ScrollToTop() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const update = () => {
      setVisible(readY(scrollRoot()) > SHOW_AFTER)
    }
    update()
    window.addEventListener("scroll", update, { passive: true })
    document.addEventListener("scroll", update, { passive: true, capture: true })
    window.addEventListener("resize", update)
    return () => {
      window.removeEventListener("scroll", update)
      document.removeEventListener("scroll", update, true)
      window.removeEventListener("resize", update)
    }
  }, [])

  function goTop() {
    const root = scrollRoot()
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const behavior: ScrollBehavior = reduce ? "auto" : "smooth"
    if (root === window) {
      window.scrollTo({ top: 0, behavior })
    } else {
      root.scrollTo({ top: 0, behavior })
    }
  }

  return (
    <button
      type="button"
      className={["scroll-to-top", visible ? "is-visible" : ""].join(" ")}
      aria-label="Scroll to top"
      title="Scroll to top"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      onClick={goTop}
    >
      <ArrowUp className="size-4" aria-hidden="true" />
      <span>Top</span>
    </button>
  )
}
