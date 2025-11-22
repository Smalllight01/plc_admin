"use client"
import React from "react"
import Topbar from "@/components/screen-designer/Topbar"
import WidgetLibrary from "@/components/screen-designer/WidgetLibrary"
import Inspector from "@/components/screen-designer/Inspector"
import Canvas from "@/components/screen-designer/Canvas"
import { Separator } from "@/components/ui/separator"

/**
 * 大屏设计器页面：组合工具栏、组件库、画布与属性面板
 */
export default function Page() {
  return (
    <div className="flex h-[calc(100vh-56px)] flex-col">
      <Topbar />
      <div className="flex h-full">
        <div className="w-[260px] border-r">
          <WidgetLibrary />
        </div>
        <div className="flex-1 relative min-h-[600px]">
          <Canvas className="h-full" />
        </div>
        <div className="w-[300px] border-l">
          <Inspector />
        </div>
      </div>
      <Separator />
      <div className="flex items-center justify-between px-3 py-2 text-xs text-muted-foreground">
        <span>拖拽组件以调整位置，右侧把手调整尺寸</span>
        <span>保存草稿后可在查看页使用 slug 访问</span>
      </div>
    </div>
  )
}