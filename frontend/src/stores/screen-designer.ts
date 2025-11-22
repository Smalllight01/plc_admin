"use client"
import { create } from "zustand"

export type WidgetType = "value" | "chart" | "gauge" | "text" | "image"

export interface Position {
  x: number
  y: number
  w: number
  h: number
}

export interface WidgetStyle {
  background?: string
  color?: string
  border?: string
  fontSize?: number
}

export interface DataBinding {
  id: string
  deviceId: number
  address: string
  stationId?: number
  type?: string
  unit?: string
  pollingMs?: number
  transform?: string
  min?: number
  max?: number
}

export interface Widget {
  id: string
  type: WidgetType
  position: Position
  style?: WidgetStyle
  dataBindingId?: string
  text?: string
}

export interface Screen {
  id: string
  slug: string
  name: string
  widgets: Widget[]
  bindings: DataBinding[]
  createdAt?: number
  updatedAt?: number
}

interface DesignerState {
  current?: Screen
  selectedId?: string
  addWidget: (widget: Widget) => void
  updateWidget: (id: string, patch: Partial<Widget>) => void
  removeWidget: (id: string) => void
  selectWidget: (id?: string) => void
  upsertBinding: (binding: DataBinding) => void
  bindWidget: (id: string, bindingId: string) => void
  setScreenMeta: (meta: Partial<Pick<Screen, "name" | "slug">>) => void
  newScreen: (name?: string) => void
  saveToLocal: () => void
  loadFromLocal: (slug: string) => void
}

/**
 * 创建并初始化设计器状态
 */
export const useDesignerStore = create<DesignerState>((set, get) => ({
  current: {
    id: `scr_${Date.now()}`,
    slug: "untitled",
    name: "未命名大屏",
    widgets: [],
    bindings: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  selectedId: undefined,
  addWidget: (widget) => {
    const cur = get().current
    if (!cur) return
    set({
      current: {
        ...cur,
        widgets: [...cur.widgets, widget],
        updatedAt: Date.now(),
      },
      selectedId: widget.id,
    })
  },
  updateWidget: (id, patch) => {
    const cur = get().current
    if (!cur) return
    set({
      current: {
        ...cur,
        widgets: cur.widgets.map((w) => (w.id === id ? { ...w, ...patch } : w)),
        updatedAt: Date.now(),
      },
    })
  },
  removeWidget: (id) => {
    const cur = get().current
    if (!cur) return
    set({
      current: {
        ...cur,
        widgets: cur.widgets.filter((w) => w.id !== id),
        updatedAt: Date.now(),
      },
      selectedId: get().selectedId === id ? undefined : get().selectedId,
    })
  },
  selectWidget: (id) => set({ selectedId: id }),
  upsertBinding: (binding) => {
    const cur = get().current
    if (!cur) return
    const exists = cur.bindings.some((b) => b.id === binding.id)
    set({
      current: {
        ...cur,
        bindings: exists
          ? cur.bindings.map((b) => (b.id === binding.id ? { ...b, ...binding } : b))
          : [...cur.bindings, binding],
        updatedAt: Date.now(),
      },
    })
  },
  bindWidget: (id, bindingId) => {
    const cur = get().current
    if (!cur) return
    set({
      current: {
        ...cur,
        widgets: cur.widgets.map((w) => (w.id === id ? { ...w, dataBindingId: bindingId } : w)),
        updatedAt: Date.now(),
      },
    })
  },
  setScreenMeta: (meta) => {
    const cur = get().current
    if (!cur) return
    set({ current: { ...cur, ...meta, updatedAt: Date.now() } })
  },
  newScreen: (name) => {
    set({
      current: {
        id: `scr_${Date.now()}`,
        slug: "untitled",
        name: name ?? "未命名大屏",
        widgets: [],
        bindings: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      selectedId: undefined,
    })
  },
  saveToLocal: () => {
    const cur = get().current
    if (!cur) return
    try {
      const key = `screen:${cur.slug}`
      localStorage.setItem(key, JSON.stringify(cur))
    } catch (e) {
      // 静默失败
    }
  },
  loadFromLocal: (slug) => {
    try {
      const raw = localStorage.getItem(`screen:${slug}`)
      if (raw) {
        const parsed = JSON.parse(raw) as Screen
        set({ current: parsed, selectedId: undefined })
      }
    } catch (e) {
      // 静默失败
    }
  },
}))