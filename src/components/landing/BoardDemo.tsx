import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import type { DesignFile, Shape } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

export type DemoStep = "empty" | "drawn" | "json"
type DemoShape = Shape & { type: "rect" | "ellipse" | "text" }

const WIDTH = 720
const HEIGHT = 480
const LIMIT = 18
const FRAME: Shape = {
  id: "board", type: "frame", name: "Board 1", x: 0, y: 0,
  w: WIDTH, h: HEIGHT, fill: "#f4f4f7", stroke: "none", strokeWidth: 0,
  radius: 0, opacity: 1,
}
const TOOLS = [
  { type: "rect", name: "Obdĺžnik", key: "R", color: "#ff3270", w: 280, h: 160, x: 108, y: 132 },
  { type: "ellipse", name: "Elipsa", key: "O", color: "#31efb8", w: 124, h: 124, x: 438, y: 98 },
  { type: "text", name: "Text", key: "T", color: "#121216", w: 150, h: 60, x: 108, y: 320 },
] as const
const VIEWS = [
  { id: "canvas", title: "Doska" },
  { id: "json", title: "JSON" },
] as const

function makeShape(tool: (typeof TOOLS)[number], id: string, x: number, y: number): DemoShape {
  return {
    id, type: tool.type, name: tool.name, x, y, w: tool.w, h: tool.h,
    fill: tool.color, stroke: "none", strokeWidth: 0, radius: 0, opacity: 1,
    ...(tool.type === "text" ? { text: "rámec", fontSize: 46 } : {}),
  }
}

const EXAMPLE = TOOLS.map((tool) => makeShape(tool, `example-${tool.type}`, tool.x, tool.y))
const EMPTY: DemoShape[] = []

function clamp(value: number, max: number) {
  return Math.min(max, Math.max(0, Math.round(value)))
}

export function BoardDemo({ scrollStep, onInteract }: { scrollStep: DemoStep; onInteract: () => void }) {
  const [manualView, setManualView] = useState<(typeof VIEWS)[number]["id"] | null>(null)
  const [custom, setCustom] = useState<DemoShape[] | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [status, setStatus] = useState("")
  const board = useRef<SVGSVGElement>(null)
  const nextId = useRef(0)
  const drag = useRef<{
    id: string; pointer: number; dx: number; dy: number; x: number; y: number; start: DemoShape[]
  } | null>(null)
  const dragFrame = useRef(0)

  useEffect(() => () => cancelAnimationFrame(dragFrame.current), [])

  const view = manualView ?? (scrollStep === "json" ? "json" : "canvas")
  const shapes = custom ?? (scrollStep === "empty" ? EMPTY : EXAMPLE)
  const selected = shapes.find((shape) => shape.id === selectedId)

  function show(id: string) {
    if (id !== "canvas" && id !== "json") return
    setCustom(shapes)
    setManualView(id)
    setStatus("")
  }

  function add(tool: (typeof TOOLS)[number]) {
    if (shapes.length >= LIMIT) return
    const sameType = shapes.filter((shape) => shape.type === tool.type).length
    const offset = (sameType % 5) * 24
    const shape = makeShape(tool, `shape-${++nextId.current}`, tool.x + offset, tool.y + offset)
    setCustom([...shapes, shape])
    setManualView("canvas")
    setSelectedId(shape.id)
    setStatus(`Pridané: ${shape.name}.`)
  }

  function remove() {
    if (!selected) return
    setCustom(shapes.filter((shape) => shape.id !== selected.id))
    setSelectedId(null)
    setStatus(`Odstránené: ${selected.name}.`)
  }

  function move(items: DemoShape[], id: string, x: number, y: number) {
    return items.map((item) => item.id === id
      ? { ...item, x: clamp(x, WIDTH - item.w), y: clamp(y, HEIGHT - item.h) }
      : item)
  }

  function handleKeys(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || view === "json") return
    const tool = TOOLS.find((item) => item.key === event.key.toUpperCase())
    if (tool && !event.repeat) {
      event.preventDefault()
      add(tool)
    } else if (selected) {
      const step = event.shiftKey ? 20 : 4
      const offsets: Record<string, [number, number]> = {
        ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step],
      }
      const offset = offsets[event.key]
      if (offset) {
        event.preventDefault()
        setManualView("canvas")
        setCustom(move(shapes, selected.id, selected.x + offset[0], selected.y + offset[1]))
      } else if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault()
        board.current?.focus({ preventScroll: true })
        remove()
      }
    }
  }

  function point(event: PointerEvent<SVGElement>) {
    const matrix = board.current?.getScreenCTM()
    return matrix && new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
  }

  function pick(event: PointerEvent<SVGGElement>, shape: DemoShape) {
    if (event.button !== 0 || drag.current) return
    const cursor = point(event)
    if (!cursor || !board.current) return
    event.stopPropagation()
    setSelectedId(shape.id)
    setCustom(shapes)
    setManualView("canvas")
    setStatus("")
    drag.current = {
      id: shape.id, pointer: event.pointerId, dx: cursor.x - shape.x, dy: cursor.y - shape.y,
      x: shape.x, y: shape.y, start: shapes,
    }
    board.current.focus({ preventScroll: true })
    board.current.setPointerCapture(event.pointerId)
    setDragging(true)
  }

  function updateDrag(event: PointerEvent<SVGSVGElement>) {
    const active = drag.current
    if (!active || active.pointer !== event.pointerId) return
    const cursor = point(event)
    if (!cursor) return
    active.x = cursor.x - active.dx
    active.y = cursor.y - active.dy
    if (dragFrame.current) return
    dragFrame.current = requestAnimationFrame(() => {
      dragFrame.current = 0
      if (drag.current === active) setCustom(move(active.start, active.id, active.x, active.y))
    })
  }

  function stopDrag(event: PointerEvent<SVGSVGElement>) {
    const active = drag.current
    if (!active || active.pointer !== event.pointerId) return
    if (dragFrame.current) {
      cancelAnimationFrame(dragFrame.current)
      dragFrame.current = 0
      setCustom(move(active.start, active.id, active.x, active.y))
    }
    drag.current = null
    setDragging(false)
  }

  function download() {
    const file: DesignFile = {
      id: "demo-lunacy", name: "Ukážková doska", updatedAt: Date.now(),
      shapes: [FRAME, ...shapes],
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }))
    const link = document.createElement("a")
    link.href = url
    link.download = "ukazkova-doska.json"
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setStatus("Export JSON je pripravený.")
  }

  return (
    <Tabs
      className="demo"
      value={view}
      onValueChange={show}
      onFocusCapture={onInteract}
      onPointerDownCapture={onInteract}
      data-ui
    >
      <div className="demo-header">
        <span><i aria-hidden="true" /> Živé plátno</span>
        <TabsList className="demo-views" aria-label="Zobrazenie ukážky">
          {VIEWS.map(({ id, title }) => (
            <TabsTrigger key={id} value={id}>{title}</TabsTrigger>
          ))}
        </TabsList>
      </div>
      <div className="demo-toolbar" role="group" aria-label={view === "json" ? "Export ukážky" : "Nástroje ukážky"}>
        {view === "json" ? (
          <Button type="button" className="demo-download" onClick={download}>Stiahnuť JSON <span aria-hidden="true">↓</span></Button>
        ) : (
          <>
            <TooltipProvider delayDuration={260}>
              {TOOLS.map((tool) => (
                <Tooltip key={tool.type}>
                  <TooltipTrigger asChild>
                    <Button type="button" variant="secondary"
                      aria-label={`Pridať: ${tool.name}`} disabled={shapes.length >= LIMIT} onClick={() => add(tool)}>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        {tool.type === "rect" ? <rect x="4" y="6" width="16" height="12" rx="1" /> :
                          tool.type === "ellipse" ? <circle cx="12" cy="12" r="7" /> : <path d="M5 5h14m-7 0v14m-4 0h8" />}
                      </svg>
                      <kbd aria-hidden="true">{tool.key}</kbd>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent sideOffset={8}>{tool.name} · {tool.key}</TooltipContent>
                </Tooltip>
              ))}
            </TooltipProvider>
            <Button type="button" variant="secondary" disabled={!selected} onClick={remove}>Zmazať</Button>
          </>
        )}
        <Button type="button" variant="ghost" className="demo-reset" onClick={() => {
          setCustom(EMPTY)
          setManualView("canvas")
          setSelectedId(null)
          setStatus("Doska je prázdna.")
        }}>Vyčistiť</Button>
      </div>
      <TabsContent value="json" className="demo-panel">
        <div className="demo-json">
          <p>ukazkova-doska.json</p>
          <pre tabIndex={0} aria-label="JSON náhľad"><code>{JSON.stringify({
            name: "Ukážková doska",
            shapes: [FRAME, ...shapes].map(({ name, type, x, y }) => ({ name, type, x, y })),
          }, null, 2)}</code></pre>
        </div>
      </TabsContent>
      <TabsContent value="canvas" className="demo-panel">
        <svg ref={board} className="demo-canvas" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} tabIndex={0}
          aria-label="Ukážková doska. R, O, T pridávajú tvary. Šípky presúvajú výber."
          onKeyDown={handleKeys} onPointerDown={() => setSelectedId(null)}
          onPointerMove={updateDrag} onPointerUp={stopDrag} onPointerCancel={stopDrag} onLostPointerCapture={stopDrag}
          data-dragging={dragging || undefined}>
          <text x="34" y="54" className="demo-board-label">Board 1 · 720 × 480</text>
          {shapes.length === 0 && <text x="360" y="262" textAnchor="middle" className="demo-empty-label">Pridaj prvý tvar</text>}
          {shapes.map((shape) => (
            <g key={shape.id} data-example={shape.id.startsWith("example-") || undefined}
              transform={`translate(${shape.x} ${shape.y})`} onPointerDown={(event) => pick(event, shape)}>
              <g className="demo-shape">
                {shape.type === "rect" ? <rect width={shape.w} height={shape.h} rx="6" fill={shape.fill} /> :
                  shape.type === "ellipse" ? <ellipse cx={shape.w / 2} cy={shape.h / 2} rx={shape.w / 2} ry={shape.h / 2} fill={shape.fill} /> :
                    <><rect width={shape.w} height={shape.h} fill="transparent" /><text y="46" fontSize={shape.fontSize} fontWeight="700" fill={shape.fill}>{shape.text}</text></>}
              </g>
            </g>
          ))}
          {selected && <rect key={selected.id} className="demo-selection" x={selected.x - 6} y={selected.y - 6}
            width={selected.w + 12} height={selected.h + 12} vectorEffect="non-scaling-stroke" />}
        </svg>
      </TabsContent>
      <div className="demo-footer">
        {view !== "json" && shapes.length > 0 ? (
          <div className="demo-layers" role="group" aria-label="Vrstvy ukážky">
            {[...shapes].reverse().map((shape) => (
              <Button type="button" variant="ghost" key={shape.id} aria-pressed={shape.id === selectedId}
                onKeyDown={handleKeys} onClick={() => {
                  setSelectedId(shape.id)
                  setCustom(shapes)
                  setManualView("canvas")
                }}><i style={{ background: shape.type === "text" ? "#f4f4f7" : shape.fill }} />{shape.name}</Button>
            ))}
          </div>
        ) : view === "json" ? <p>Počet vrstiev vrátane dosky: {shapes.length + 1}</p> : (
          <Button type="button" variant="ghost" className="demo-example" onClick={() => {
            setCustom(EXAMPLE)
            setManualView("canvas")
            setStatus("Príklad načítaný.")
            board.current?.focus({ preventScroll: true })
          }}>Načítať príklad <span aria-hidden="true">↗</span></Button>
        )}
        <p className="demo-status" role="status">{status}</p>
      </div>
    </Tabs>
  )
}
