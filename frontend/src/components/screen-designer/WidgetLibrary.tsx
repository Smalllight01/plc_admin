"use client"
import { Button } from "@/components/ui/button"
import { useDraggable } from "@dnd-kit/core"
import { WidgetType } from "@/stores/screen-designer"
import { cn } from "@/lib/utils"
import { Type, BarChart3, Gauge, Image as ImageIcon, Hash, Activity, ToggleLeft } from "lucide-react"

/**
 * 组件库：提供快速添加基础组件到画布
 */
export default function WidgetLibrary() {
  return (
    <div className="space-y-4 p-4">
      <div className="space-y-1">
        <h3 className="text-sm font-medium text-muted-foreground px-1">基础组件</h3>
        <div className="grid grid-cols-2 gap-2">
          <DraggableItem type="value" label="数值卡" icon={<Hash className="w-4 h-4" />} />
          <DraggableItem type="text" label="文本" icon={<Type className="w-4 h-4" />} />
          <DraggableItem type="chart" label="图表" icon={<BarChart3 className="w-4 h-4" />} />
          <DraggableItem type="gauge" label="仪表" icon={<Gauge className="w-4 h-4" />} />
          <DraggableItem type="image" label="图片" icon={<ImageIcon className="w-4 h-4" />} />
          <DraggableItem type="status" label="状态灯" icon={<Activity className="w-4 h-4" />} />
          <DraggableItem type="switch" label="开关" icon={<ToggleLeft className="w-4 h-4" />} />
          <DraggableItem type="button" label="按钮" icon={<ToggleLeft className="w-4 h-4" />} />
          <DraggableItem type="card" label="卡片" icon={<Gauge className="w-4 h-4" />} />
          <DraggableItem type="device" label="设备看板" icon={<Activity className="w-4 h-4" />} />
        </div>
      </div>
    </div>
  )
}

function DraggableItem({ type, label, icon }: { type: WidgetType; label: string; icon: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: `lib_${type}`,
    data: { type, isNew: true },
  })

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
  } : undefined

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-white/10 bg-white/5 p-4 hover:bg-white/10 cursor-grab active:cursor-grabbing transition-colors",
      )}
    >
      {icon}
      <span className="text-xs">{label}</span>
    </div>
  )
}
