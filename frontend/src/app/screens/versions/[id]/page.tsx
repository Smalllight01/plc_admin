"use client"
import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

interface VersionItem {
  id: string
  screenId: string
  title: string
  desc?: string
  author?: string
  tags?: string[]
  createdAt: number
  snapshot: any
}

/**
 * 版本详情页：查看版本快照并支持回滚（仅客户端预览）
 */
export default function Page({ params }: { params: { id: string } }) {
  const [item, setItem] = useState<VersionItem | null>(null)

  useEffect(() => {
    fetch("/api/screens/versions")
      .then((r) => r.json())
      .then((res) => {
        const found = (res.data as VersionItem[]).find((x) => x.id === params.id) || null
        setItem(found)
      })
      .catch(() => setItem(null))
  }, [params.id])

  if (!item) return <div className="p-6 text-sm text-muted-foreground">版本不存在或加载失败</div>

  return (
    <div className="p-6 space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>{item.title}</span>
            <span className="text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleString()}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground mb-3">{item.desc}</div>
          <Separator className="my-3" />
          <pre className="text-xs overflow-auto p-3 rounded bg-black/30 border border-white/10">
            {JSON.stringify(item.snapshot, null, 2)}
          </pre>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => history.back()}>返回</Button>
            <Button onClick={() => {
              try {
                localStorage.setItem(`screen:${item.screenId}`, JSON.stringify(item.snapshot))
                alert("已回滚到该版本（本地草稿）")
              } catch {}
            }}>回滚到此版本</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
