"use client"
import { useEffect, useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

interface VersionItem { id: string; screenId: string; title: string; createdAt: number }

/**
 * 版本列表页：展示所有已保存版本并可跳转到详情
 */
export default function Page() {
  const [list, setList] = useState<VersionItem[]>([])

  useEffect(() => {
    fetch("/api/screens/versions").then((r) => r.json()).then((res) => setList(res.data ?? [])).catch(() => setList([]))
  }, [])

  return (
    <div className="p-6 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
      {list.map((v) => (
        <Card key={v.id}>
          <CardHeader>
            <CardTitle className="text-sm">{v.title}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            <div>Screen: {v.screenId}</div>
            <div>时间：{new Date(v.createdAt).toLocaleString()}</div>
            <div className="mt-2"><Link href={`/screens/versions/${v.id}`} className="underline">查看详情</Link></div>
          </CardContent>
        </Card>
      ))}
      {list.length === 0 && <div className="text-sm text-muted-foreground">暂无版本</div>}
    </div>
  )
}
