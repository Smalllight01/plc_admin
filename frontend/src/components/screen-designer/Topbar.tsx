"use client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useDesignerStore } from "@/stores/screen-designer"
import { useRouter } from "next/navigation"

/**
 * 顶部工具栏：命名、保存草稿与发布（本地持久化演示）
 */
export default function Topbar() {
  const { current, setScreenMeta, saveToLocal } = useDesignerStore()
  const router = useRouter()

  const updateName = (v: string) => setScreenMeta({ name: v })
  const updateSlug = (v: string) => setScreenMeta({ slug: v })

  /**
   * 规范化并保存草稿，同时提供预览跳转
   */
  const normalizeSlug = (s: string) => {
    const t = (s || "").trim().toLowerCase()
    return t
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-+|-+$/g, "")
  }

  const onSave = () => {
    const raw = current?.slug ?? ""
    const slug = normalizeSlug(raw)
    if (!slug) {
      setScreenMeta({ slug: "screen-" + Date.now() })
    } else {
      setScreenMeta({ slug })
    }
    saveToLocal()
  }

  const onPreview = () => {
    const raw = current?.slug ?? ""
    const slug = normalizeSlug(raw) || ("screen-" + Date.now())
    setScreenMeta({ slug })
    saveToLocal()
    router.push(`/screens/${slug}`)
  }

  /**
   * 保存版本：提交当前设计稿快照到服务器
   */
  const onSaveVersion = async () => {
    if (!current) return
    const payload = {
      screenId: current.id,
      title: `${current.name} - ${new Date().toLocaleString()}`,
      snapshot: current,
    }
    await fetch("/api/screens/versions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    alert("已保存为一个版本")
  }

  const goVersions = () => router.push("/screens/versions")

  return (
    <div className="flex items-center gap-2 border-b p-2">
      <Input className="max-w-[220px]" value={current?.name ?? ""} onChange={(e) => updateName(e.target.value)} placeholder="大屏名称" />
      <Input className="max-w-[200px]" value={current?.slug ?? ""} onChange={(e) => updateSlug(e.target.value)} placeholder="访问slug" />
      <Button onClick={onSave} variant="default">保存草稿</Button>
      <Button onClick={onPreview} variant="secondary">预览</Button>
      <Button onClick={onSaveVersion} variant="outline">保存版本</Button>
      <Button onClick={goVersions} variant="ghost">版本列表</Button>
    </div>
  )
}
