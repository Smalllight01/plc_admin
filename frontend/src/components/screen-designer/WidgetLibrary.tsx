"use client"
import { Button } from "@/components/ui/button"
import { useDesignerStore, Widget } from "@/stores/screen-designer"

/**
 * 组件库：提供快速添加基础组件到画布
 */
export default function WidgetLibrary() {
  const { addWidget } = useDesignerStore()

  const add = (type: Widget["type"]) => {
    const id = `w_${Date.now()}_${Math.floor(Math.random() * 1000)}`
    const base: Widget = {
      id,
      type,
      position: { x: 40, y: 40, w: type === "text" ? 200 : 240, h: type === "text" ? 60 : 120 },
      style: { background: type === "text" ? "transparent" : "#0B1220" },
      text: type === "value" ? "123.45" : type === "text" ? "示例文本" : undefined,
    }
    addWidget(base)
  }

  return (
    <div className="space-y-2 p-2">
      <p className="text-sm text-muted-foreground">组件库</p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => add("value")}>数值卡</Button>
        <Button variant="secondary" onClick={() => add("text")}>文本</Button>
        <Button variant="outline" onClick={() => add("chart")}>图表</Button>
        <Button variant="outline" onClick={() => add("gauge")}>仪表</Button>
        <Button variant="outline" onClick={() => add("image")}>图片</Button>
      </div>
    </div>
  )
}