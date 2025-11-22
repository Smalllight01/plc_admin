"use client"
import React, { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { Screen } from "@/stores/screen-designer"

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

  if (!ready) {
    return (
      <main className="flex h-[calc(100vh-56px)] w-full items-center justify-center bg-black/90">
        <div className="text-sm text-muted-foreground">加载中…</div>
      </main>
    )
  }

  if (!screen) {
    return (
      <main className="flex h-[calc(100vh-56px)] w-full items-center justify-center bg-black/90">
        <div className="text-sm text-muted-foreground">未找到该大屏，请先在设计器中保存草稿</div>
      </main>
    )
  }

  return (
    <main className="h-[calc(100vh-56px)] w-full overflow-auto bg-black/90 p-2">
      <div className="relative mx-auto min-h-[600px] min-w-[800px]">
        {screen.widgets.map((w) => (
          <div
            key={w.id}
            className="absolute"
            style={{
              left: w.position.x,
              top: w.position.y,
              width: w.position.w,
              height: w.position.h,
              background: w.style?.background ?? "#0B1220",
              color: w.style?.color ?? "#fff",
              border: w.style?.border,
            }}
          >
            {w.type === "value" ? (
              <div className="flex h-full w-full items-center justify-center text-3xl font-semibold">
                <span>{w.text ?? "Data"}</span>
              </div>
            ) : w.type === "text" ? (
              <div className="h-full w-full p-2">
                <p style={{ fontSize: w.style?.fontSize ?? 16 }}>{w.text ?? "文本"}</p>
              </div>
            ) : (
              <div />
            )}
          </div>
        ))}
      </div>
    </main>
  )
}