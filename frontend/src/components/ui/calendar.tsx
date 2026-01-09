"use client"

import * as React from "react"
import { DayPicker, type DayPickerProps, UI, SelectionState } from "react-day-picker"
import { zhCN } from "date-fns/locale"

import { cn } from "@/lib/utils"

/**
 * Calendar 组件（基于 react-day-picker）
 * - 用于日期或日期范围选择
 * - 默认启用显示外部日期（当月前后补齐）
 * - 默认使用中文本地化（zh-CN）
 * - 统一选择样式以适配全站玻璃拟态与 accent 配色
 */
/**
 * Calendar 组件（基于 react-day-picker）
 * - 用于日期或日期范围选择
 * - 默认启用显示外部日期（当月前后补齐）
 * - 默认使用中文本地化（zh-CN）
 * - 统一选择样式以适配全站玻璃拟态与 accent 配色
 * - 通过 classNames 覆盖颜色，遵循 shadcn 的 Calendar 实现方式
 */
export function Calendar({
  className,
  showOutsideDays = true,
  locale = zhCN,
  ...props
}: DayPickerProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn(
        "rounded-2xl glass-surface-light p-3 text-white",
        className
      )}
      /**
       * 颜色覆盖说明：
       * - 使用 UI 与 SelectionState 的键为 DayPicker 提供 classNames，避免直接修改第三方包源码。
       * - 选中与范围颜色统一为翠绿色（emerald），与全局 --accent 保持一致。
       * - 导航按钮与 Chevron 图标使用同色系 hover/focus 效果。
       */
      classNames={{
        [UI.DayButton]:
          // 日按钮基础样式（尺寸 + 悬停/焦点效果）
          cn(
            "size-9 rounded-xl text-white",
            "hover:bg-emerald-600/70 focus-visible:outline-none",
            "focus-visible:ring-2 focus-visible:ring-emerald-500"
          ),
        [UI.NextMonthButton]:
          // 下一月导航按钮（悬停/焦点）
          cn(
            "rounded-xl",
            "hover:bg-emerald-600/20 focus-visible:ring-2 focus-visible:ring-emerald-500"
          ),
        [UI.PreviousMonthButton]:
          // 上一月导航按钮（悬停/焦点）
          cn(
            "rounded-xl",
            "hover:bg-emerald-600/20 focus-visible:ring-2 focus-visible:ring-emerald-500"
          ),
        [UI.Chevron]:
          // Chevron 图标填充色（tailwind 的 fill-* 会设置 SVG fill）
          "fill-emerald-500",
        [SelectionState.selected]:
          // 单选模式：选中的日期
          cn("bg-emerald-600 text-white", "shadow-sm"),
        [SelectionState.range_start]:
          // 范围模式：范围起点
          cn("bg-emerald-600 text-white", "rounded-l-xl"),
        [SelectionState.range_end]:
          // 范围模式：范围终点
          cn("bg-emerald-600 text-white", "rounded-r-xl"),
        [SelectionState.range_middle]:
          // 范围模式：范围中间
          "bg-emerald-600/20 text-white"
      }}
      locale={locale}
      {...props}
    />
  )
}