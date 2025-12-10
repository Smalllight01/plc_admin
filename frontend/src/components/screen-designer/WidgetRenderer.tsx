"use client"
import React, { useEffect, useMemo, useState } from "react"
import { Widget, useDesignerStore } from "@/stores/screen-designer"
import { useBindingValue } from "@/hooks/useBindingValue"
import { useMultiBindingValue } from "@/hooks/useMultiBindingValue"
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from "recharts"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button as UIButton } from "@/components/ui/button"
import { Input as UIInput } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { useDevicesRealtime } from "@/hooks/useDevicesRealtime"
import { cn } from "@/lib/utils"
import { DndContext, DragEndEvent, useDraggable, useDroppable } from "@dnd-kit/core"
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable"

interface RendererProps {
    widget: Widget
    readonly?: boolean
}

/**
 * AddressRow：设备看板内单条地址的拖拽/展示行
 */
function AddressRow({ addrStr, sid, name, unit, value, readonly, visible, showAddressCode, onToggle }:
  { addrStr: string; sid: number; name: string; unit?: string; value: any; readonly?: boolean; visible: boolean; showAddressCode?: boolean; onToggle?: () => void }) {
  const { setNodeRef: setDrop } = useDroppable({ id: addrStr })
  const { setNodeRef: setDrag, transform, attributes, listeners } = useDraggable({ id: addrStr })
  const styleDrag = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined
  const stop = (e: React.SyntheticEvent) => { e.stopPropagation() }
  return (
    <div
      ref={(node) => { setDrop(node); setDrag(node) }}
      style={styleDrag}
      className={readonly ? "py-1 flex items-center justify-center" : "flex items-center justify-between py-1 cursor-move"}
      onPointerDown={stop}
      onMouseDown={stop}
      onTouchStart={stop}
      {...(!readonly ? { ...attributes, ...listeners } : {})}
    >
      {readonly ? (
        <div className="flex items-center gap-2 justify-center">
          <span className="text-xs text-muted-foreground">{name !== addrStr ? name : ''}</span>
          <span className="text-sm font-mono">{`${String(value ?? "—")}${unit ? ` ${unit}` : ''}`}</span>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          {(showAddressCode ?? false) && (
            <span className="text-xs font-mono" onPointerDown={stop} onMouseDown={stop} onTouchStart={stop}>{addrStr}</span>
          )}
          <span className="text-xs text-muted-foreground">{name !== addrStr ? name : ''}</span>
          <span className="text-xs text-muted-foreground">{visible ? `${String(value ?? "—")}${unit ? ` ${unit}` : ''}` : "已隐藏"}</span>
        </div>
      )}
      {!readonly && (
        <Switch checked={visible} onCheckedChange={onToggle} onPointerDown={stop} onMouseDown={stop} onTouchStart={stop} />
      )}
    </div>
  )
}

/**
 * 小部件渲染器：按类型渲染不同组件
 */
export default function WidgetRenderer({ widget, readonly }: RendererProps) {
    const style: React.CSSProperties = {
        color: widget.style?.color,
        border: widget.style?.border,
        fontSize: widget.style?.fontSize,
        zIndex: widget.style?.zIndex,
        width: "100%",
        height: "100%",
        overflow: "hidden",
    }
    const cardStyle: React.CSSProperties = {
        background: (() => {
            const bg = widget.style?.background ?? "#0b1220"
            const op = typeof widget.style?.opacity === 'number' ? Math.max(0, Math.min(1, widget.style?.opacity as number)) : 1
            if (!bg) return undefined
            const hex6 = /^#([0-9a-fA-F]{6})$/
            const hex3 = /^#([0-9a-fA-F]{3})$/
            const rgb = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/
            const rgba = /^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d*\.?\d+)\s*\)$/
            if (hex6.test(bg)) {
                const m = bg.match(hex6)!
                const r = parseInt(m[1].slice(0,2),16)
                const g = parseInt(m[1].slice(2,4),16)
                const b = parseInt(m[1].slice(4,6),16)
                return `rgba(${r}, ${g}, ${b}, ${op})`
            }
            if (hex3.test(bg)) {
                const m = bg.match(hex3)!
                const r = parseInt(m[1].slice(0,1).repeat(2),16)
                const g = parseInt(m[1].slice(1,2).repeat(2),16)
                const b = parseInt(m[1].slice(2,3).repeat(2),16)
                return `rgba(${r}, ${g}, ${b}, ${op})`
            }
            const mr = bg.match(rgb)
            if (mr) return `rgba(${mr[1]}, ${mr[2]}, ${mr[3]}, ${op})`
            const mra = bg.match(rgba)
            if (mra) return `rgba(${mra[1]}, ${mra[2]}, ${mra[3]}, ${op})`
            return bg
        })(),
        borderRadius: widget.style?.borderRadius,
    }
    const contentPadding = typeof widget.style?.padding === 'number'
        ? `${widget.style?.padding}px`
        : (widget.style?.padding ?? undefined)

    // Helper to strip style props that are applied to the container if we want to apply them to the inner Card
    // For now, we apply user styles to the outer container in Canvas, or here.
    // The Canvas applies position. The style object is passed here.
    // If we use Card, we might want to merge styles.

    // Common binding access
    const binding = widget.binding
    const multi = widget.bindings
    const mapping = widget.mapping
    const single = useBindingValue(binding)
    const multiRes = useMultiBindingValue(multi, mapping)
    const value = multi && multi.length > 0 ? multiRes.value : single.value
    const isLoading = multi && multi.length > 0 ? multiRes.isLoading : single.isLoading

    if (widget.type === "value") {
        return (
            <Card className="w-full h-full" style={cardStyle}>
                {(widget.style?.showHeader ?? true) && (
                    <CardHeader className="p-0" style={{ padding: widget.style?.headerPadding ?? 4 }}>
                        <CardTitle className="text-xs font-medium text-muted-foreground tracking-wide">
                            {widget.text || binding?.address || "数据值"}
                        </CardTitle>
                    </CardHeader>
                )}
                <CardContent className="flex items-end justify-between h-full" style={{ ...style, padding: contentPadding ?? '12px' }}>
                    <span className="font-bold leading-none text-3xl md:text-4xl">
                        {binding ? (isLoading ? "…" : (value ?? "—")) : "123.4"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                        {binding?.unit || ((!binding && Array.isArray(multi) && multi.find((b) => !!b?.unit)?.unit) ?? "")}
                    </span>
                </CardContent>
            </Card>
        )
    }

    if (widget.type === "status") {
        const isActive = Number(value) > 0

        return (
            <Card className="w-full h-full" style={cardStyle}>
                {(widget.style?.showHeader ?? true) && (
                    <CardHeader className="p-0" style={{ padding: widget.style?.headerPadding ?? 4 }}>
                        <CardTitle className="text-xs font-medium text-muted-foreground tracking-wide">
                            {widget.text || (isActive ? "ON" : "OFF")}
                        </CardTitle>
                    </CardHeader>
                )}
                <CardContent className="flex flex-col items-center justify-center h-full gap-3" style={{ ...style, padding: contentPadding ?? '12px' }}>
                    <div className={cn(
                        "relative flex items-center justify-center w-12 h-12 rounded-full transition-all duration-500",
                        isActive
                            ? "bg-green-500/15 ring-2 ring-green-500/40"
                            : "bg-red-500/15 ring-2 ring-red-500/40"
                    )}>
                        <div className={cn(
                            "w-6 h-6 rounded-full transition-all duration-300",
                            isActive ? "bg-green-500 shadow-inner" : "bg-red-500/50"
                        )} />
                    </div>
                    <Badge variant={isActive ? "default" : "secondary"} className={cn(
                        "text-[10px] px-2 py-0.5 h-5",
                        isActive ? "bg-green-500/20 text-green-400 hover:bg-green-500/30" : "bg-red-500/20 text-red-400 hover:bg-red-500/30"
                    )}>
                        {widget.text || (isActive ? "ON" : "OFF")}
                    </Badge>
                </CardContent>
            </Card>
        )
    }

    if (widget.type === "switch") {
        const isChecked = Number(value) > 0
        return (
            <Card className="w-full h-full" style={cardStyle}>
                {(widget.style?.showHeader ?? true) && (
                    <CardHeader className="p-0" style={{ padding: widget.style?.headerPadding ?? 4 }}>
                        <CardTitle className="text-xs font-medium text-muted-foreground tracking-wide">
                            {widget.text || "开关"}
                        </CardTitle>
                    </CardHeader>
                )}
                <CardContent className="flex items-center justify-center h-full w-full" style={{ ...style, padding: contentPadding ?? '12px' }}>
                    <Switch checked={isChecked} />
                </CardContent>
            </Card>
        )
    }

    if (widget.type === "chart") {
        const isMulti = Array.isArray(multi) && multi.length > 0
        const [singleSeries, setSingleSeries] = useState<Array<{ t: number; v: number }>>([])
        const [multiSeries, setMultiSeries] = useState<Array<{ t: number; [key: string]: number }>>([])

        const singleKey = useMemo(() => {
            if (isMulti || value === null || value === undefined) return null
            const vNum = Number(value)
            return Number.isNaN(vNum) ? null : vNum
        }, [isMulti, value])

        const vals = (multiRes.values || [])
        const multiKey = useMemo(() => {
            if (!isMulti) return null
            if (!vals.length) return "__empty__"
            return vals.map((v) => String(Number(v))).join("|")
        }, [isMulti, vals])

        const sampleMs = binding?.pollingMs ?? 1000

        useEffect(() => {
            const id = setInterval(() => {
                const now = Date.now()
                if (!isMulti) {
                    if (singleKey === null) return
                    setSingleSeries((prev) => {
                        const next = [...prev, { t: now, v: singleKey as number }]
                        return next.length > 100 ? next.slice(next.length - 100) : next
                    })
                } else {
                    if (!vals.length || multiKey === "__empty__" || multiKey === null) return
                    const entry: any = { t: now }
                    vals.forEach((v, i) => {
                        const num = Number(v)
                        entry[`v${i}`] = Number.isNaN(num) ? undefined : num
                    })
                    setMultiSeries((prev) => {
                        const next = [...prev, entry]
                        return next.length > 100 ? next.slice(next.length - 100) : next
                    })
                }
            }, Math.max(200, sampleMs))
            return () => clearInterval(id)
        }, [isMulti, singleKey, multiKey, vals, sampleMs])

        const colors = ["#3b82f6", "#22c55e", "#ef4444", "#a855f7", "#14b8a6", "#f59e0b"]

        return (
            <Card className="w-full h-full" style={cardStyle}>
                {(widget.style?.showHeader ?? true) && (
                    <CardHeader className="p-0" style={{ padding: widget.style?.headerPadding ?? 4 }}>
                        <CardTitle className="text-xs font-medium text-muted-foreground tracking-wide">
                            {widget.text || binding?.address || "实时曲线"}
                        </CardTitle>
                    </CardHeader>
                )}
                <CardContent className="w-full h-full" style={{ ...style, padding: contentPadding ?? '12px' }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={isMulti ? multiSeries : singleSeries} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
                            <XAxis dataKey="t" tickFormatter={(t) => new Date(t).toLocaleTimeString()} hide={false} interval={9} stroke="rgba(255,255,255,0.2)" fontSize={10} />
                            <YAxis width={30} stroke="rgba(255,255,255,0.2)" fontSize={10} />
                            <Tooltip
                                contentStyle={{ backgroundColor: '#1e293b', borderColor: 'rgba(255,255,255,0.1)', color: '#f8fafc' }}
                                itemStyle={{ color: '#f8fafc' }}
                                formatter={(val, name, ctx) => {
                                    const unit = binding?.unit || (Array.isArray(multi) && multi[Number((ctx as any)?.dataKey?.slice(1))]?.unit) || ""
                                    return [`${val}${unit ? ` ${unit}` : ""}`, name as string]
                                }}
                                labelFormatter={(t) => new Date(t as number).toLocaleTimeString()}
                            />
                            {isMulti ? (
                                multi.map((b, i) => (
                                    <Line key={i} type="monotone" dataKey={`v${i}`} stroke={colors[i % colors.length]} strokeWidth={2} dot={false} isAnimationActive={false} />
                                ))
                            ) : (
                                <Line type="monotone" dataKey="v" stroke="#3b82f6" strokeWidth={2} dot={false} isAnimationActive={false} />
                            )}
                        </LineChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
        )
    }

    if (widget.type === "gauge") {
        const min = binding?.min ?? 0
        const max = binding?.max ?? 100
        const pct = useMemo(() => {
            const v = Number(value)
            if (Number.isNaN(v)) return 0
            const clamped = Math.max(min, Math.min(v, max))
            return (clamped - min) / (max - min || 1)
        }, [value, min, max])

        const size = Math.min(widget.position.w, widget.position.h)
        const stroke = size * 0.08
        const r = (size - stroke) / 2 - 10
        const circumference = Math.PI * r
        const dash = circumference * pct

        return (
            <Card className="w-full h-full" style={cardStyle}>
                {(widget.style?.showHeader ?? true) && (
                    <CardHeader className="p-0" style={{ padding: widget.style?.headerPadding ?? 4 }}>
                        <CardTitle className="text-xs font-medium text-muted-foreground tracking-wide">
                            {widget.text || "仪表盘"}
                        </CardTitle>
                    </CardHeader>
                )}
                <CardContent className="flex items-center justify-center relative w-full h-full" style={{ ...style, padding: contentPadding ?? '12px' }}>
                    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                        <defs>
                            <linearGradient id={`grad_${widget.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
                                <stop offset="0%" stopColor="#3b82f6" />
                                <stop offset="100%" stopColor="#8b5cf6" />
                            </linearGradient>
                        </defs>
                        <g transform={`translate(${size / 2}, ${size / 2}) rotate(180)`}>
                            <circle cx={0} cy={0} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={stroke} strokeDasharray={`${circumference} ${circumference}`} strokeLinecap="round" />
                            <circle cx={0} cy={0} r={r} fill="none" stroke={`url(#grad_${widget.id})`} strokeWidth={stroke} strokeDasharray={`${dash} ${circumference}`} strokeLinecap="round" />
                        </g>
                    </svg>
                    <div className="absolute text-center flex flex-col items-center" style={{ top: "55%" }}>
                        <span className="text-2xl font-bold tracking-tighter">{value ?? "—"}</span>
                        <span className="text-xs text-muted-foreground">{binding?.unit}</span>
                    </div>
                    <div className="absolute bottom-4 flex justify-between w-3/4 text-[10px] text-muted-foreground/50 px-4">
                        <span>{min}</span>
                        <span>{max}</span>
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (widget.type === "text") {
        return (
            <Card className="w-full h-full" style={cardStyle}>
                <CardContent style={{ ...style, padding: contentPadding ?? '12px' }}>
                    <p
                      className="w-full h-full whitespace-pre-wrap break-words"
                      style={{ color: widget.style?.color, fontSize: widget.style?.fontSize }}
                    >
                        {widget.text ?? "文本"}
                    </p>
                </CardContent>
            </Card>
        )
    }

    if (widget.type === "button") {
        return (
            <Card className="w-full h-full" style={cardStyle}>
                {(widget.style?.showHeader ?? true) && (
                    <CardHeader className="p-0" style={{ padding: widget.style?.headerPadding ?? 4 }}>
                        <CardTitle className="text-xs font-medium text-muted-foreground tracking-wide">
                            {widget.text ?? "按钮"}
                        </CardTitle>
                    </CardHeader>
                )}
                <CardContent className="flex items-center justify-center h-full" style={{ ...style, padding: contentPadding ?? '12px' }}>
                    <UIButton variant="default" className="px-4 h-9">
                        {widget.text ?? "按钮"}
                    </UIButton>
                </CardContent>
            </Card>
        )
    }


    if (widget.type === "card") {
        return (
            <Card className="w-full h-full" style={cardStyle}>
                {(widget.style?.showHeader ?? true) && (
                    <CardHeader className="p-0" style={{ padding: widget.style?.headerPadding ?? 4 }}>
                        <CardTitle className="text-xs font-medium text-muted-foreground tracking-wide">
                            {widget.text ?? "卡片"}
                        </CardTitle>
                    </CardHeader>
                )}
                <CardContent style={{ ...style, padding: contentPadding ?? '12px' }} />
            </Card>
        )
    }

    if (widget.type === "device") {
        const devices = (widget.devices || []).slice(0, 10)
        const polling = widget.devicePollingMs ?? 2000
        const { realtime, metas, statuses } = useDevicesRealtime(devices, polling)
        const { updateWidget } = useDesignerStore()

        const vis = widget.addressVisibility || {}
        const isVisible = (deviceId: number, a: any) => {
            const key = `${deviceId}:${Number(a.station_id ?? a.stationId ?? 1)}:${String(a.address)}`
            return vis[key] !== false
        }
        const toggle = (deviceId: number, a: any) => {
            const key = `${deviceId}:${Number(a.station_id ?? a.stationId ?? 1)}:${String(a.address)}`
            const next = { ...(vis || {}) }
            const current = vis[key] !== false
            next[key] = current ? false : true
            updateWidget(widget.id, { addressVisibility: next })
        }

        return (
            <Card className="w-full h-full" style={cardStyle}>
                {(widget.style?.showHeader ?? true) && (
                    <CardHeader className="p-0" style={{ padding: widget.style?.headerPadding ?? 4 }}>
                        <CardTitle className="text-xs font-medium text-muted-foreground tracking-wide">{widget.text ?? "设备看板"}</CardTitle>
                    </CardHeader>
                )}
                <CardContent
                  className="overflow-auto"
                  style={{
                    ...style,
                    padding: typeof widget.style?.padding === 'number' ? `${widget.style?.padding}px` : (widget.style?.padding ?? '12px'),
                    display: 'grid',
                    gap: '1rem',
                    gridTemplateColumns: `repeat(${Math.max(1, Math.min(10, widget.devicesPerRow ?? 5))}, minmax(${Math.max(200, widget.deviceCardMinWidth ?? 340)}px, 1fr))`,
                    gridAutoRows: 'minmax(min-content, max-content)',
                    alignItems: 'start'
                  }}
                >
                    {devices.length === 0 && (
                        <div className="text-xs text-muted-foreground">请在右侧“数据”中添加设备</div>
                    )}
                    {realtime.map((rt, idx) => {
                        const meta = metas[idx]
                        const status = statuses[idx]
                        const statusStr = status && typeof status === 'object' && 'status' in status ? (status as any).status : undefined
                        const online = Boolean(statusStr ? statusStr === 'online' : meta?.is_connected)
                        const latencyMs = rt.latencyMs
                        return (
                            <Card key={rt.deviceId} className="w-full h-auto">
                                <CardHeader className="p-2">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <span className="text-xs font-medium">{meta?.name ?? "设备"}</span>
                                            <Badge variant={online ? 'default' : 'secondary'} className={online ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}>{online ? '在线' : '离线'}</Badge>
                                            {latencyMs !== undefined && (
                                                <span className="text-xs text-muted-foreground">延迟 {latencyMs}ms</span>
                                            )}
                                        </div>
                                    </div>
                                </CardHeader>
                                <Separator />
                                <CardContent className="space-y-3 max-h-56 overflow-auto p-2">
                                    {(() => {
                                        const groups: Record<number, any[]> = {}
                                        rt.points.forEach((p: any) => {
                                            const s = Number(p.station_id ?? p.stationId ?? 1)
                                            if (!groups[s]) groups[s] = []
                                            groups[s].push(p)
                                        })
                                        const stationIds = Object.keys(groups).map((k) => Number(k)).sort((a,b)=>a-b)
                                        return stationIds.map((sid) => (
                                            <div key={`station_${sid}`} className="space-y-1">
                                                <div className="flex items-center gap-2 px-1">
                                                    <Badge variant="outline" className="text-[10px]">站号 s{sid}</Badge>
                                                </div>
                                                {(() => {
                                                    const orderKey = String(sid)
                                                    const base = groups[sid].slice().sort((a: any, b: any) => String(a.address).localeCompare(String(b.address)))
                                                    const order = widget.addressOrder?.[orderKey]
                                                    let list: any[] = base
                                                    if (Array.isArray(order) && order.length) {
                                                        const map: Record<string, any> = {}
                                                        base.forEach((p: any) => { map[String(p.address)] = p })
                                                        list = []
                                                        order.forEach((addr) => { if (map[addr]) { list.push(map[addr]); delete map[addr] } })
                                                        Object.values(map).forEach((p: any) => list.push(p))
                                                    }
                                                    list = list.filter((p: any) => readonly ? isVisible(rt.deviceId, p) : true)
                                                    const onDragEnd = (e: DragEndEvent) => {
                                                        if (readonly) return
                                                        useDesignerStore.getState().setInteractionLock(undefined)
                                                        const fromId = e.active?.id as string
                                                        const toId = e.over?.id as string
                                                        if (!fromId || !toId || fromId === toId) return
                                                        const cur = (widget.addressOrder?.[orderKey] ?? base.map((p: any) => String(p.address))).slice()
                                                        const fromIdx = cur.indexOf(fromId)
                                                        const toIdx = cur.indexOf(toId)
                                                        if (fromIdx < 0 || toIdx < 0) return
                                                        cur.splice(fromIdx, 1)
                                                        cur.splice(toIdx, 0, fromId)
                                                        const next = { ...(widget.addressOrder ?? {}) }
                                                        next[orderKey] = cur
                                                        updateWidget(widget.id, { addressOrder: next })
                                                    }
                                                    const onDragStart = () => {
                                                        if (readonly) return
                                                        useDesignerStore.getState().setInteractionLock('sorting')
                                                    }
                                                    return (
                                                        <DndContext onDragEnd={onDragEnd} onDragStart={onDragStart}>
                                                            <SortableContext items={list.map((x: any) => String(x.address))} strategy={verticalListSortingStrategy}>
                                                            {list.map((p: any, i: number) => {
                                                                const addrStr = String(p.address)
                                                                const keyId = `${addrStr}:${sid}`
                                                                const metaInfo = meta?.addrMeta?.[keyId]
                                                                const name = metaInfo?.name ?? addrStr
                                                                const unit = metaInfo?.unit
                                                                return (
                                                                    <AddressRow
                                                                        key={`${addrStr}_${i}`}
                                                                        addrStr={addrStr}
                                                                        sid={sid}
                                                                        name={name}
                                                                        unit={unit}
                                                                        value={p.value}
                                                                        readonly={readonly}
                                                                        visible={isVisible(rt.deviceId, p)}
                                                                        showAddressCode={widget.showAddressCode}
                                                                        onToggle={() => toggle(rt.deviceId, p)}
                                                                    />
                                                                )
                                                            })}
                                                            </SortableContext>
                                                        </DndContext>
                                                    )
                                                })()}
                                            </div>
                                        ))
                                    })()}
                                </CardContent>
                            </Card>
                        )
                    })}
                </CardContent>
            </Card>
        )
    }

    if (widget.type === "image") {
        return (
            <Card className="w-full h-full">
                {(widget.style?.showHeader ?? true) && (
                    <CardHeader className="p-0" style={{ padding: widget.style?.headerPadding ?? 4 }}>
                        <CardTitle className="text-xs font-medium text-muted-foreground tracking-wide">
                            {widget.text ?? "图片"}
                        </CardTitle>
                    </CardHeader>
                )}
                <CardContent style={{ ...style, padding: contentPadding ?? '12px' }}>
                    <div className="w-full h-full" style={{ backgroundSize: 'cover', backgroundPosition: 'center', backgroundImage: `url(${widget.text || '/placeholder.png'})` }} />
                </CardContent>
            </Card>
        )
    }

    return <div style={style} />
}
