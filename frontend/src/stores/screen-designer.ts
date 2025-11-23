"use client"
import { create } from "zustand"

export type WidgetType = "value" | "chart" | "gauge" | "text" | "image" | "status" | "switch" | "button" | "input" | "card" | "device"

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
  borderRadius?: number
  opacity?: number
  zIndex?: number
  boxShadow?: string
  rotate?: number
  padding?: number | string
  activeColor?: string
  headerPadding?: number
  showHeader?: boolean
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
  binding?: DataBinding
  bindings?: DataBinding[]
  mapping?: string
  devices?: number[]
  addressVisibility?: Record<string, boolean>
  devicePollingMs?: number
  showAddressCode?: boolean
  devicesPerRow?: number
  deviceCardMinWidth?: number
  addressOrder?: Record<string, string[]>
  text?: string
}

export interface Screen {
  id: string
  slug: string
  name: string
  widgets: Widget[]
  createdAt?: number
  updatedAt?: number
}

interface DesignerState {
  current?: Screen
  selectedId?: string
  interactionLock?: 'sorting' | undefined
  addWidget: (widget: Widget) => void
  updateWidget: (id: string, patch: Partial<Widget>) => void
  removeWidget: (id: string) => void
  selectWidget: (id?: string) => void
  setScreenMeta: (meta: Partial<Pick<Screen, "name" | "slug">>) => void
  newScreen: (name?: string) => void
  saveToLocal: () => void
  loadFromLocal: (slug: string) => void
  undo: () => void
  redo: () => void
  canUndo: () => boolean
  canRedo: () => boolean
  setInteractionLock: (lock?: 'sorting') => void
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
    createdAt: Date.now(),
    updatedAt: Date.now(),
  },
  selectedId: undefined,
  interactionLock: undefined,
  _history: [] as Screen[],
  _future: [] as Screen[],
  _pushHistory: (prev?: Screen) => {
    if (!prev) return
    const hist = (get() as any)._history as Screen[]
    const next = [...hist, prev]
    // 限制历史长度
    while (next.length > 50) next.shift()
    ;(get() as any)._history = next
    ;(get() as any)._future = []
  },
  addWidget: (widget) => {
    const cur = get().current
    if (!cur) return
    ;(get() as any)._pushHistory(cur)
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
    ;(get() as any)._pushHistory(cur)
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
    ;(get() as any)._pushHistory(cur)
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
  setInteractionLock: (lock) => set({ interactionLock: lock }),
  setScreenMeta: (meta) => {
    const cur = get().current
    if (!cur) return
    ;(get() as any)._pushHistory(cur)
    set({ current: { ...cur, ...meta, updatedAt: Date.now() } })
  },
  newScreen: (name) => {
    set({
      current: {
        id: `scr_${Date.now()}`,
        slug: "untitled",
        name: name ?? "未命名大屏",
        widgets: [],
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
  undo: () => {
    const hist = (get() as any)._history as Screen[]
    const cur = get().current
    if (!hist.length || !cur) return
    const prev = hist[hist.length - 1]
    ;(get() as any)._history = hist.slice(0, hist.length - 1)
    const fut = (get() as any)._future as Screen[]
    ;(get() as any)._future = [...fut, cur]
    set({ current: prev })
  },
  redo: () => {
    const fut = (get() as any)._future as Screen[]
    const cur = get().current
    if (!fut.length || !cur) return
    const next = fut[fut.length - 1]
    ;(get() as any)._future = fut.slice(0, fut.length - 1)
    const hist = (get() as any)._history as Screen[]
    ;(get() as any)._history = [...hist, cur]
    set({ current: next })
  },
  canUndo: () => ((get() as any)._history as Screen[]).length > 0,
  canRedo: () => ((get() as any)._future as Screen[]).length > 0,
}))
