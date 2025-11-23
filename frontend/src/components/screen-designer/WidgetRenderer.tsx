"use client"
import React, { useEffect, useMemo, useState } from "react"
import { Widget } from "@/stores/screen-designer"
import { useBindingValue } from "@/hooks/useBindingValue"
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from "recharts"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface RendererProps {
    widget: Widget
}

/**
 * 小部件渲染器：按类型渲染不同组件
 */
export default function WidgetRenderer({ widget }: RendererProps) {
    const style: React.CSSProperties = {
        background: widget.style?.background,
        color: widget.style?.color,
        border: widget.style?.border,
        fontSize: widget.style?.fontSize,
        borderRadius: widget.style?.borderRadius,
        opacity: widget.style?.opacity,
        zIndex: widget.style?.zIndex,
        boxShadow: widget.style?.boxShadow,
        width: "100%",
        height: "100%",
        overflow: "hidden",
    }

    // Helper to strip style props that are applied to the container if we want to apply them to the inner Card
    // For now, we apply user styles to the outer container in Canvas, or here.
    // The Canvas applies position. The style object is passed here.
    // If we use Card, we might want to merge styles.

    // Common binding access
    const binding = widget.binding
    const { value, isLoading } = useBindingValue(binding)

    if (widget.type === "value") {
        return (
            <Card className="w-full h-full border-0 bg-transparent shadow-none">
                <CardContent className="p-0 flex flex-col items-center justify-center h-full" style={style}>
                    <span className="text-xs text-muted-foreground/70 uppercase tracking-wider mb-1">
                        {widget.text || binding?.address || "Value"}
                    </span>
                    <div className="flex items-baseline gap-1">
                        <span className="font-bold leading-none" style={{ fontSize: widget.style?.fontSize || 24 }}>
                            {binding ? (isLoading ? "..." : (value ?? "—")) : "123.4"}
                        </span>
                        <span className="text-sm text-muted-foreground">{binding?.unit}</span>
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (widget.type === "status") {
        const isActive = Number(value) > 0

        return (
            <Card className="w-full h-full border-0 bg-transparent shadow-none">
                <CardContent className="p-0 flex flex-col items-center justify-center h-full gap-2" style={style}>
                    <div className={cn(
                        "relative flex items-center justify-center w-12 h-12 rounded-full transition-all duration-500",
                        isActive
                            ? "bg-green-500/20 shadow-[0_0_30px_rgba(34,197,94,0.4)]"
                            : "bg-red-500/10"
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
            <Card className="w-full h-full border-0 bg-transparent shadow-none">
                <CardContent className="p-0 flex items-center justify-center h-full w-full" style={style}>
                    <Switch checked={isChecked} className="scale-150" />
                </CardContent>
            </Card>
        )
    }

    if (widget.type === "chart") {
        const [series, setSeries] = useState<Array<{ t: number; v: number }>>([])

        useEffect(() => {
            if (value === null || value === undefined) return
            const vNum = Number(value)
            if (Number.isNaN(vNum)) return
            setSeries((prev) => {
                const next = [...prev, { t: Date.now(), v: vNum }]
                return next.length > 50 ? next.slice(next.length - 50) : next
            })
        }, [value])

        return (
            <Card className="w-full h-full border-0 bg-transparent shadow-none">
                <CardContent className="p-0 w-full h-full" style={style}>
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={series} margin={{ left: 8, right: 8, top: 8, bottom: 8 }}>
                            <XAxis dataKey="t" tickFormatter={(t) => new Date(t).toLocaleTimeString()} hide={false} interval={9} stroke="rgba(255,255,255,0.2)" fontSize={10} />
                            <YAxis width={30} stroke="rgba(255,255,255,0.2)" fontSize={10} />
                            <Tooltip
                                contentStyle={{ backgroundColor: '#1e293b', borderColor: 'rgba(255,255,255,0.1)', color: '#f8fafc' }}
                                itemStyle={{ color: '#f8fafc' }}
                                formatter={(val) => [`${val}${binding?.unit ? ` ${binding.unit}` : ""}`, binding?.address || "Value"]}
                                labelFormatter={(t) => new Date(t as number).toLocaleTimeString()}
                            />
                            <Line type="monotone" dataKey="v" stroke="#3b82f6" strokeWidth={2} dot={false} isAnimationActive={false} />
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
            <Card className="w-full h-full border-0 bg-transparent shadow-none">
                <CardContent className="p-0 flex items-center justify-center relative w-full h-full" style={style}>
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
            <div className="p-2 w-full h-full" style={style}>
                <p className="truncate w-full h-full whitespace-pre-wrap break-words">
                    {widget.text ?? "Text"}
                </p>
            </div>
        )
    }

    if (widget.type === "image") {
        return (
            <div className="w-full h-full" style={{ ...style, backgroundSize: 'cover', backgroundPosition: 'center', backgroundImage: `url(${widget.text || '/placeholder.png'})` }} />
        )
    }

    return <div style={style} />
}
