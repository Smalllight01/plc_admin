"use client"
import { useEffect, useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

interface SavedScreen {
  key: string
  slug: string
  name: string
  updatedAt?: number
}

export default function Page() {
  const [list, setList] = useState<SavedScreen[]>([])

  const refresh = () => {
    try {
      const keys = Object.keys(localStorage)
      const items: SavedScreen[] = []
      for (const k of keys) {
        if (!k.startsWith("screen:")) continue
        const raw = localStorage.getItem(k)
        if (!raw) continue
        try {
          const scr = JSON.parse(raw)
          items.push({ key: k, slug: scr.slug ?? k.slice(7), name: scr.name ?? k, updatedAt: scr.updatedAt })
        } catch {}
      }
      items.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
      setList(items)
    } catch {
      setList([])
    }
  }

  useEffect(() => { refresh() }, [])

  const remove = (key: string) => {
    try { localStorage.removeItem(key) } catch {}
    refresh()
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">大屏管理</h1>
        <Button asChild>
          <Link href="/screens/builder">新建大屏</Link>
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {list.map((s) => (
          <Card key={s.slug}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between text-sm">
                <span className="truncate">{s.name}</span>
                <span className="text-xs text-muted-foreground">{s.slug}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-end gap-2">
              <Button variant="outline" asChild>
                <Link href={`/screens/builder?slug=${encodeURIComponent(s.slug)}`}>编辑</Link>
              </Button>
              <Button variant="secondary" asChild>
                <Link href={`/screens/${encodeURIComponent(s.slug)}`}>发布/预览</Link>
              </Button>
              <Button variant="destructive" onClick={() => remove(s.key)}>删除</Button>
            </CardContent>
          </Card>
        ))}
        {list.length === 0 && (
          <div className="text-sm text-muted-foreground">暂无保存的大屏</div>
        )}
      </div>
    </div>
  )
}
