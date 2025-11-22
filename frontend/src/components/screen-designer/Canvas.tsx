"use client"
import React, { useEffect, useMemo, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { useDesignerStore, Widget } from "@/stores/screen-designer"
import { useBindingValue } from "@/hooks/useBindingValue"
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from "recharts"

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

  const onPointerDownItem = (e: React.PointerEvent, w: Widget) => {
    e.preventDefault()
    e.stopPropagation()
    // 允许鼠标左键、触控与触摸板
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
    // 栅格吸附
    nx = Math.round(nx / grid) * grid
    ny = Math.round(ny / grid) * grid
    const cur = getWidget(draggingId)
    if (!cur) return
    const rect = canvasRef.current?.getBoundingClientRect()
    const maxW = rect?.width ?? 0
    const maxH = rect?.height ?? 0
    nx = Math.max(0, Math.min(nx, maxW - cur.position.w))
    ny = Math.max(0, Math.min(ny, maxH - cur.position.h))
    // 对齐线检测（简化：与其他组件的左/中/右、上/中/下边缘比对）
    const others = (current?.widgets || []).filter((w) => w.id !== draggingId)
    const threshold = 5
    const curW = cur.position.w
    const curH = cur.position.h
    let vGuide: number | undefined
    let hGuide: number | undefined
    const curEdges = {
      left: nx,
      centerX: nx + curW / 2,
      right: nx + curW,
      top: ny,
      centerY: ny + curH / 2,
      bottom: ny + curH,
    }
    for (const o of others) {
      const oEdges = {
        left: o.position.x,
        centerX: o.position.x + o.position.w / 2,
        right: o.position.x + o.position.w,
        top: o.position.y,
        centerY: o.position.y + o.position.h / 2,
        bottom: o.position.y + o.position.h,
      }
      // 垂直对齐
      for (const k of ["left", "centerX", "right"] as const) {
        const a = curEdges[k]
        const b = oEdges[k]
        if (Math.abs(a - b) <= threshold) {
          const delta = b - a
          nx += delta
          vGuide = b
          break
        }
      }
      // 水平对齐
      for (const k of ["top", "centerY", "bottom"] as const) {
        const a = curEdges[k]
        const b = oEdges[k]
        if (Math.abs(a - b) <= threshold) {
          const delta = b - a
          ny += delta
          hGuide = b
          break
        }
      }
    }
    setGuides({ v: vGuide, h: hGuide })
    // 简易节流：使用 requestAnimationFrame 合并更新
    if ((window as any).__designerRAF) {
      cancelAnimationFrame((window as any).__designerRAF)
    }
    ;(window as any).__designerRAF = requestAnimationFrame(() => {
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
    // 仅在点击空白画布区域时清除选中
    if (e.currentTarget === e.target) {
      selectWidget(undefined)
    }
  }

  return (
    <div
      className={cn(
        "relative h-full w-full overflow-auto touch-none",
        "bg-[radial-gradient(circle,_rgba(255,255,255,0.08)_1px,_transparent_1px)]",
        "[background-size:18px_18px] border-2 border-dashed border-slate-700 rounded-md",
        className,
      )}
      ref={canvasRef}
      onPointerMove={onPointerMoveCanvas}
      onPointerUp={onPointerUpCanvas}
      onPointerDown={onCanvasPointerDown}
    >
      {/* 对齐线可视化 */}
      {guides.v !== undefined && (
        <div className="absolute top-0 h-full w-px bg-blue-500/60" style={{ left: guides.v }} />
      )}
      {guides.h !== undefined && (
        <div className="absolute left-0 w-full h-px bg-blue-500/60" style={{ top: guides.h }} />
      )}
      {current?.widgets.map((w) => (
        <div
          key={w.id}
          className={cn(
            "absolute select-none",
            draggingId === w.id ? "cursor-grabbing" : "cursor-grab",
            selectedId === w.id ? "ring-2 ring-blue-500" : "ring-1 ring-transparent",
          )}
          style={{
            left: w.position.x,
            top: w.position.y,
            width: w.position.w,
            height: w.position.h,
            background: w.style?.background ?? "#0B1220",
            color: w.style?.color ?? "#fff",
            border: w.style?.border,
            touchAction: "none",
            userSelect: "none",
          }}
          onPointerDown={(e) => onPointerDownItem(e, w)}
        >
          <WidgetRenderer widget={w} />
          <ResizeHandles widget={w} />
        </div>
      ))}
    </div>
  )
}

interface RendererProps {
  widget: Widget
}

/**
 * 小部件渲染器：按类型渲染不同组件（首版实现：数值卡、文本）
 */
function WidgetRenderer({ widget }: RendererProps) {
  if (widget.type === "value") {
    const { current } = useDesignerStore()
    const binding = current?.bindings.find((b) => b.id === widget.dataBindingId)
    const { value, isLoading } = useBindingValue(binding)
    return (
      <div className="flex h-full w-full items-center justify-center text-3xl font-semibold">
        <span>{
          binding ? (isLoading ? "..." : (value ?? "—")) : (widget.text ?? "Data")
        }{binding?.unit ? ` ${binding.unit}` : ""}</span>
      </div>
    )
  }
  if (widget.type === "chart") {
    const { current } = useDesignerStore()
    const binding = current?.bindings.find((b) => b.id === widget.dataBindingId)
    const { value } = useBindingValue(binding)
    const [series, setSeries] = useState<Array<{ t: number; v: number }>>([])
    useEffect(() => {
      if (value === null || value === undefined) return
      const vNum = Number(value)
      if (Number.isNaN(vNum)) return
      setSeries((prev) => {
        const next = [...prev, { t: Date.now(), v: vNum }]
        return next.length > 50 ? next.slice(next.length - 50) : next
      })
    }, [value])
    return (
      <div className="h-full w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
            <XAxis dataKey="t" tickFormatter={(t) => new Date(t).toLocaleTimeString()} hide={false} interval={9} />
            <YAxis width={40} />
            <Tooltip formatter={(val) => `${val}${binding?.unit ? ` ${binding.unit}` : ""}`} labelFormatter={(t) => new Date(t as number).toLocaleTimeString()} />
            <Line type="monotone" dataKey="v" stroke="#56b6c2" dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    )
  }
  if (widget.type === "gauge") {
    const { current } = useDesignerStore()
    const binding = current?.bindings.find((b) => b.id === widget.dataBindingId)
    const { value } = useBindingValue(binding)
    const min = binding?.min ?? 0
    const max = binding?.max ?? 100
    const pct = useMemo(() => {
      const v = Number(value)
      if (Number.isNaN(v)) return 0
      const clamped = Math.max(min, Math.min(v, max))
      return (clamped - min) / (max - min || 1)
    }, [value, min, max])
    const size = 120
    const stroke = 12
    const r = (size - stroke) / 2
    const circumference = Math.PI * r
    const dash = circumference * pct
    return (
      <div className="flex h-full w-full items-center justify-center">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <g transform={`translate(${size / 2}, ${size / 2}) rotate(180)`}>
            <circle cx={0} cy={0} r={r} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth={stroke} strokeDasharray={`${circumference} ${circumference}`} strokeLinecap="round" />
            <circle cx={0} cy={0} r={r} fill="none" stroke="#22c55e" strokeWidth={stroke} strokeDasharray={`${dash} ${circumference}`} strokeLinecap="round" />
          </g>
        </svg>
        <div className="absolute text-center">
          <div className="text-2xl font-semibold">{value ?? "—"}{binding?.unit ? ` ${binding.unit}` : ""}</div>
          <div className="text-xs text-muted-foreground">范围 {min}–{max}</div>
        </div>
      </div>
    )
  }
  if (widget.type === "text") {
    return (
      <div className="h-full w-full p-2">
        <p className="truncate" style={{ fontSize: widget.style?.fontSize ?? 16 }}>
          {widget.text ?? "文本"}
        </p>
      </div>
    )
  }
  return <div className="h-full w-full" />
}

interface ResizeProps {
  widget: Widget
}

/**
 * 简易缩放把手：右侧与下侧，可调整宽高
 */
function ResizeHandles({ widget }: ResizeProps) {
  const { updateWidget } = useDesignerStore()
  const startRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null)
  const [mode, setMode] = useState<"right" | "bottom" | "left" | "top" | "corner" | undefined>()
  const [resizing, setResizing] = useState(false)
  const pointerIdRef = useRef<number | null>(null)

  const begin = (e: React.PointerEvent, m: "right" | "bottom" | "left" | "top" | "corner") => {
    e.preventDefault()
    e.stopPropagation()
    setMode(m)
    setResizing(true)
    pointerIdRef.current = e.pointerId
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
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
    if (mode === "right" || mode === "corner") w = Math.max(40, Math.round(startRef.current.w + dx))
    if (mode === "bottom" || mode === "corner") h = Math.max(30, Math.round(startRef.current.h + dy))
    if (mode === "left") {
      const nw = Math.max(40, Math.round(startRef.current.w - dx))
      const nx = Math.round(widget.position.x + dx)
      // 保持在画布内并避免反向
      if (nw >= 40) { w = nw; x = nx }
    }
    if (mode === "top") {
      const nh = Math.max(30, Math.round(startRef.current.h - dy))
      const ny = Math.round(widget.position.y + dy)
      if (nh >= 30) { h = nh; y = ny }
    }
    updateWidget(widget.id, { position: { ...widget.position, x, y, w, h } })
  }

  const onUp = (e: React.PointerEvent) => {
    setResizing(false)
    setMode(undefined)
    startRef.current = null
    pointerIdRef.current = null
    ;(e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId)
  }

  return (
    <>
      <div
        className="absolute right-0 top-0 z-10 h-full w-3 cursor-ew-resize bg-white/20"
        onPointerDown={(e) => begin(e, "right")}
        onPointerMove={onMove}
        onPointerUp={onUp}
      />
      <div
        className="absolute bottom-0 left-0 z-10 h-3 w-full cursor-ns-resize bg-white/20"
        onPointerDown={(e) => begin(e, "bottom")}
        onPointerMove={onMove}
        onPointerUp={onUp}
      />
      <div
        className="absolute left-0 top-0 z-10 h-full w-3 cursor-ew-resize bg-white/20"
        onPointerDown={(e) => begin(e, "left")}
        onPointerMove={onMove}
        onPointerUp={onUp}
      />
      <div
        className="absolute left-0 top-0 z-10 h-3 w-full cursor-ns-resize bg-white/20"
        onPointerDown={(e) => begin(e, "top")}
        onPointerMove={onMove}
        onPointerUp={onUp}
      />
      <div
        className="absolute bottom-0 right-0 z-10 h-4 w-4 translate-x-1/2 translate-y-1/2 rounded-sm bg-blue-500 cursor-nwse-resize"
        onPointerDown={(e) => begin(e, "corner")}
        onPointerMove={onMove}
        onPointerUp={onUp}
      />
    </>
  )
}