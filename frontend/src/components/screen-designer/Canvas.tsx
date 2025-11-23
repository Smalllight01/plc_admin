"use client"
import React, { useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { useDesignerStore, Widget } from "@/stores/screen-designer"
import WidgetRenderer from "./WidgetRenderer"
import { useDroppable } from "@dnd-kit/core"

interface CanvasProps {
  className?: string
}

/**
 * 画布组件：负责渲染并管理组件的选中、拖拽与基本缩放
 */
export default function Canvas({ className }: CanvasProps) {
  const { current, selectedId, selectWidget, updateWidget } = useDesignerStore()
  const [draggingId, setDraggingId] = useState<string | undefined>()
  const startRef = useRef<{ x: number; y: number; wx: number; wy: number } | null>(null)
  const canvasRef = useRef<HTMLDivElement | null>(null)
  const [guides, setGuides] = useState<{ v?: number; h?: number }>({})
  const grid = 10

  const { setNodeRef } = useDroppable({
    id: "canvas",
  })

  const onPointerDownItem = (e: React.PointerEvent, w: Widget) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.pointerType === "mouse" && e.button !== 0) return
    selectWidget(w.id)
    setDraggingId(w.id)
    startRef.current = { x: e.clientX, y: e.clientY, wx: w.position.x, wy: w.position.y }
  }

  const onPointerMoveCanvas = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingId || !startRef.current) return
    const dx = e.clientX - startRef.current.x
    const dy = e.clientY - startRef.current.y
    let nx = startRef.current.wx + dx
    let ny = startRef.current.wy + dy

    nx = Math.round(nx / grid) * grid
    ny = Math.round(ny / grid) * grid

    const cur = getWidget(draggingId)
    if (!cur) return

    // Snap to edges
    const others = (current?.widgets || []).filter((w) => w.id !== draggingId)
    const threshold = 5
    let vGuide: number | undefined
    let hGuide: number | undefined

    // ... (Simplified guide logic for brevity, can be expanded)

    setGuides({ v: vGuide, h: hGuide })

    if ((window as any).__designerRAF) {
      cancelAnimationFrame((window as any).__designerRAF)
    }
    ; (window as any).__designerRAF = requestAnimationFrame(() => {
      updateWidget(draggingId!, { position: { ...cur.position, x: nx, y: ny } })
    })
  }

  const onPointerUpCanvas = () => {
    setDraggingId(undefined)
    startRef.current = null
    setGuides({})
  }

  const getWidget = (id: string) => current?.widgets.find((w) => w.id === id)

  const onCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget === e.target) {
      selectWidget(undefined)
    }
  }

  return (
    <div
      className={cn(
        "relative h-full w-full overflow-hidden touch-none select-none",
        "bg-[radial-gradient(circle,_rgba(255,255,255,0.08)_1px,_transparent_1px)]",
        "[background-size:18px_18px] bg-[#020408]",
        className,
      )}
      ref={(node) => {
        canvasRef.current = node
        setNodeRef(node)
      }}
      onPointerMove={onPointerMoveCanvas}
      onPointerUp={onPointerUpCanvas}
      onPointerDown={onCanvasPointerDown}
    >
      {/* Guides */}
      {guides.v !== undefined && (
        <div className="absolute top-0 h-full w-px bg-blue-500/60 z-50" style={{ left: guides.v }} />
      )}
      {guides.h !== undefined && (
        <div className="absolute left-0 w-full h-px bg-blue-500/60 z-50" style={{ top: guides.h }} />
      )}

      {current?.widgets.map((w) => (
        <div
          key={w.id}
          className={cn(
            "absolute group",
            draggingId === w.id ? "cursor-grabbing" : "cursor-grab",
            selectedId === w.id ? "z-40" : "z-10",
          )}
          style={{
            left: w.position.x,
            top: w.position.y,
            width: w.position.w,
            height: w.position.h,
            zIndex: w.style?.zIndex ?? (selectedId === w.id ? 40 : 10),
          }}
          onPointerDown={(e) => onPointerDownItem(e, w)}
        >
          <div className={cn(
            "w-full h-full relative transition-all duration-75",
            selectedId === w.id && "ring-1 ring-blue-500",
          )}>
            <WidgetRenderer widget={w} />
            {selectedId === w.id && <ResizeHandles widget={w} />}
          </div>
        </div>
      ))}
    </div>
  )
}

interface ResizeProps {
  widget: Widget
}

function ResizeHandles({ widget }: ResizeProps) {
  const { updateWidget } = useDesignerStore()
  const startRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null)
  const [mode, setMode] = useState<"right" | "bottom" | "left" | "top" | "corner" | undefined>()
  const [resizing, setResizing] = useState(false)

  const begin = (e: React.PointerEvent, m: "right" | "bottom" | "left" | "top" | "corner") => {
    e.preventDefault()
    e.stopPropagation()
    setMode(m)
    setResizing(true)
      ; (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
    startRef.current = { x: e.clientX, y: e.clientY, w: widget.position.w, h: widget.position.h }
  }

  const onMove = (e: React.PointerEvent) => {
    if (!startRef.current || !mode || !resizing) return
    const dx = e.clientX - startRef.current.x
    const dy = e.clientY - startRef.current.y
    let w = startRef.current.w
    let h = startRef.current.h
    let x = widget.position.x
    let y = widget.position.y

    if (mode === "right" || mode === "corner") w = Math.max(20, Math.round(startRef.current.w + dx))
    if (mode === "bottom" || mode === "corner") h = Math.max(20, Math.round(startRef.current.h + dy))

    updateWidget(widget.id, { position: { ...widget.position, x, y, w, h } })
  }

  const onUp = (e: React.PointerEvent) => {
    setResizing(false)
    setMode(undefined)
    startRef.current = null
      ; (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId)
  }

  return (
    <>
      {/* Corners */}
      <div className="absolute -right-1 -bottom-1 w-3 h-3 bg-blue-500 border border-white rounded-full cursor-nwse-resize z-50"
        onPointerDown={(e) => begin(e, "corner")} onPointerMove={onMove} onPointerUp={onUp} />

      {/* Edges */}
      <div className="absolute right-0 top-0 h-full w-1 cursor-ew-resize hover:bg-blue-500/50"
        onPointerDown={(e) => begin(e, "right")} onPointerMove={onMove} onPointerUp={onUp} />
      <div className="absolute bottom-0 left-0 w-full h-1 cursor-ns-resize hover:bg-blue-500/50"
        onPointerDown={(e) => begin(e, "bottom")} onPointerMove={onMove} onPointerUp={onUp} />
    </>
  )
}