"use client"
import React, { useState } from "react"
import Topbar from "@/components/screen-designer/Topbar"
import WidgetLibrary from "@/components/screen-designer/WidgetLibrary"
import Inspector from "@/components/screen-designer/Inspector"
import Canvas from "@/components/screen-designer/Canvas"
import { Separator } from "@/components/ui/separator"
import { DndContext, DragEndEvent, DragOverlay, useSensor, useSensors, PointerSensor, DragStartEvent } from "@dnd-kit/core"
import { useDesignerStore, Widget } from "@/stores/screen-designer"
import { Type, BarChart3, Gauge, Image as ImageIcon, Hash } from "lucide-react"

/**
 * 大屏设计器页面：组合工具栏、组件库、画布与属性面板
 */
export default function Page() {
  const { addWidget } = useDesignerStore()
  const [activeType, setActiveType] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  )

  const onDragStart = (event: DragStartEvent) => {
    if (event.active.data.current?.isNew) {
      setActiveType(event.active.data.current.type)
    }
  }

  const onDragEnd = (event: DragEndEvent) => {
    setActiveType(null)
    const { active, over } = event
    if (!over || over.id !== "canvas") return

    if (active.data.current?.isNew) {
      const type = active.data.current.type
      // In a real implementation, we would calculate the position based on the drop coordinates relative to the canvas.
      // For now, we'll place it at a default position or try to use the delta if possible.
      // To get precise coordinates, we'd need to forward the ref of the canvas and use getBoundingClientRect.
      // Let's stick to a simple default for now to ensure functionality.

      const id = `w_${Date.now()}_${Math.floor(Math.random() * 1000)}`
      const base: Widget = {
        id,
        type,
        position: { x: 100, y: 100, w: type === "text" ? 200 : 240, h: type === "text" ? 60 : 120 },
        style: { background: type === "text" ? "transparent" : "#0B1220" },
        text: type === "value" ? "123.45" : type === "text" ? "Text" : undefined,
      }
      addWidget(base)
    }
  }

  const getIcon = (type: string) => {
    switch (type) {
      case "value": return <Hash className="w-4 h-4" />
      case "text": return <Type className="w-4 h-4" />
      case "chart": return <BarChart3 className="w-4 h-4" />
      case "gauge": return <Gauge className="w-4 h-4" />
      case "image": return <ImageIcon className="w-4 h-4" />
      default: return null
    }
  }

  return (
    <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
      <div className="flex h-[calc(100vh-56px)] flex-col">
        <Topbar />
        <div className="flex h-full">
          <div className="w-[260px] border-r border-white/10 glass-panel">
            <WidgetLibrary />
          </div>
          <div className="flex-1 relative min-h-[600px]">
            <Canvas className="h-full" />
          </div>
          <div className="w-[300px] border-l border-white/10 glass-panel">
            <Inspector />
          </div>
        </div>
        <Separator />
        <div className="flex items-center justify-between px-3 py-2 text-xs text-muted-foreground">
          <span>拖拽组件以调整位置，右侧把手调整尺寸</span>
          <span>保存草稿后可在查看页使用 slug 访问</span>
        </div>
      </div>
      <DragOverlay>
        {activeType ? (
          <div className="flex items-center justify-center gap-2 rounded-md border border-dashed border-white/20 bg-white/10 p-4 text-white">
            {getIcon(activeType)}
            <span className="text-xs">{activeType}</span>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}