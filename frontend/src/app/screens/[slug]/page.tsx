"use client"
import React, { useEffect, useMemo, useRef, useState } from "react"
import { useParams } from "next/navigation"
import { Screen, Widget } from "@/stores/screen-designer"
import WidgetRenderer from "@/components/screen-designer/WidgetRenderer"
import { cn } from "@/lib/utils"

export const dynamic = "force-dynamic"

/**
 * 只读查看页：根据 slug 从本地存储加载并渲染已发布大屏
 */
/**
 * 只读查看页：客户端读取 localStorage 的屏幕草稿并渲染
 */
export default function Page() {
  const params = useParams<{ slug: string }>()
  const [screen, setScreen] = useState<Screen | null>(null)
  const [ready, setReady] = useState(false)
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const [viewport, setViewport] = useState<{ w: number; h: number }>({ w: 0, h: 0 })

  useEffect(() => {
    const slug = params.slug
    try {
      const raw = window.localStorage.getItem(`screen:${slug}`)
      setScreen(raw ? (JSON.parse(raw) as Screen) : null)
    } catch {
      setScreen(null)
    }
    setReady(true)
  }, [params.slug])

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cr = entry.contentRect
        setViewport({ w: cr.width, h: cr.height })
      }
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const designSize = useMemo(() => {
    const w = screen?.widgets ?? []
    const baseW = w.reduce((m, x) => Math.max(m, (x.position?.x || 0) + (x.position?.w || 0)), 0)
    const baseH = w.reduce((m, x) => Math.max(m, (x.position?.y || 0) + (x.position?.h || 0)), 0)
    return { w: Math.max(800, baseW), h: Math.max(600, baseH) }
  }, [screen])

  const scale = useMemo(() => {
    if (!viewport.w || !viewport.h) return 1
    const sx = viewport.w / designSize.w
    const sy = viewport.h / designSize.h
    return Math.max(0.1, Math.min(sx, sy))
  }, [viewport, designSize])

  if (!ready) {
    return (
      <main className="flex h-[calc(100vh-56px)] w-full items-center justify-center glass-panel">
        <div className="text-sm text-white/70">加载中…</div>
      </main>
    )
  }

  if (!screen) {
    return (
      <main className="flex h-[calc(100vh-56px)] w-full items-center justify-center glass-panel">
        <div className="text-sm text-white/70">未找到该大屏，请先在设计器中保存草稿</div>
      </main>
    )
  }

  return (
    <main className="h-[calc(100vh-56px)] w-full overflow-auto glass-panel p-2">
      <div ref={wrapRef} className="relative w-full h-full">
        <div
          className="relative"
          style={{ width: designSize.w, height: designSize.h, transform: `scale(${scale})`, transformOrigin: "0 0" }}
        >
          {screen.widgets.map((w: Widget) => (
            <div
              key={w.id}
              className={cn("absolute")}
              style={{
                left: w.position.x,
                top: w.position.y,
                width: w.position.w,
                height: w.position.h,
                zIndex: w.style?.zIndex ?? 10,
                transform: `rotate(${w.style?.rotate ?? 0}deg)`,
              }}
            >
              <WidgetRenderer widget={w} readonly={true} />
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}
