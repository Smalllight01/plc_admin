"use client"
import { useMemo, useState, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { useDesignerStore, Widget } from "@/stores/screen-designer"
import { useQuery } from "@tanstack/react-query"
import { deviceService } from "@/services/api"
import { useMultiBindingValue } from "@/hooks/useMultiBindingValue"
import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, Underline } from "lucide-react"

/**
 * 属性面板：编辑选中组件的样式与数据绑定
 */
import { cn } from "@/lib/utils"

/**
 * 属性面板：编辑选中组件的样式与数据绑定
 */
export default function Inspector() {
  const { current, selectedId, updateWidget, removeWidget } = useDesignerStore()
  const widget = useMemo(() => current?.widgets.find((w) => w.id === selectedId), [current, selectedId])

  const [open, setOpen] = useState(false)
  const [openMulti, setOpenMulti] = useState(false)
  const [deviceDialogOpen, setDeviceDialogOpen] = useState(false)

  const [bindingDevice, setBindingDevice] = useState<number | undefined>()
  const [bindingAddress, setBindingAddress] = useState<string>("")
  const [bindingStationId, setBindingStationId] = useState<number>(1)
  const [polling, setPolling] = useState<number>(2000)
  const [addrFilter, setAddrFilter] = useState<string>("")
  const [unit, setUnit] = useState<string>("")
  const [min, setMin] = useState<string>("")
  const [max, setMax] = useState<string>("")
  const [devicesPerRowStr, setDevicesPerRowStr] = useState<string>("")
  const [deviceCardMinWidthStr, setDeviceCardMinWidthStr] = useState<string>("")

  // Multi-binding states
  const [mDevice, setMDevice] = useState<number | undefined>()
  const [mAddress, setMAddress] = useState<string>("")
  const [mStationId, setMStationId] = useState<number>(1)
  const [mPolling, setMPolling] = useState<number>(2000)
  const [mFilter, setMFilter] = useState<string>("")
  const [mappingCode, setMappingCode] = useState<string>("")

  // Initialize state when dialog opens
  useEffect(() => {
    if (open && widget) {
      const binding = widget.binding
      if (binding) {
        setBindingDevice(binding.deviceId)
        setBindingAddress(binding.address)
        setBindingStationId(binding.stationId || 1)
        setPolling(binding.pollingMs || 2000)
        setUnit(binding.unit || "")
        setMin(binding.min?.toString() || "")
        setMax(binding.max?.toString() || "")
      } else {
        // Reset if no binding
        setBindingDevice(undefined)
        setBindingAddress("")
        setUnit("")
        setMin("")
        setMax("")
      }
    }
  }, [open, widget])

  useEffect(() => {
    if (widget) {
      setDevicesPerRowStr(String(widget.devicesPerRow ?? 5))
      setDeviceCardMinWidthStr(String(widget.deviceCardMinWidth ?? 340))
    }
  }, [widget])

  useEffect(() => {
    if (openMulti && widget) {
      setMDevice(undefined)
      setMAddress("")
      setMStationId(1)
      setMPolling(2000)
      setMFilter("")
      setMappingCode(widget.mapping ?? "")
    }
  }, [openMulti, widget])

  const { data: devices } = useQuery({
    queryKey: ["designer_devices"],
    queryFn: () => deviceService.getDevices({ page_size: 100 }),
  })

  const { data: addresses, isLoading: addrLoading } = useQuery({
    queryKey: ["designer_addresses", bindingDevice],
    queryFn: async () => {
      if (!bindingDevice) return []
      try {
        const dev = await deviceService.getDevice(bindingDevice)
        let addrs: any = dev.addresses
        if (typeof addrs === "string") {
          try { addrs = JSON.parse(addrs) } catch { addrs = [] }
        }
        if (Array.isArray(addrs) && addrs.length > 0 && typeof addrs[0] === "object") {
          return addrs
            .filter((a: any) => a.address)
            .map((a: any) => ({
              address: String(a.address),
              name: a.name || String(a.address),
              stationId: Number(a.stationId ?? 1),
              unit: a.unit,
              type: a.type,
              scaling: a.scaling,
            }))
        }
        const list = await deviceService.getDeviceAddresses(bindingDevice)
        return list.map((addr) => ({
          address: addr,
          name: addr,
          stationId: 1,
          unit: undefined,
          type: undefined,
          scaling: undefined
        }))
      } catch {
        return []
      }
    },
    enabled: !!bindingDevice,
  })

  const { data: mAddresses, isLoading: mAddrLoading } = useQuery({
    queryKey: ["designer_addresses_multi", mDevice],
    queryFn: async () => {
      if (!mDevice) return []
      try {
        const dev = await deviceService.getDevice(mDevice)
        let addrs: any = dev.addresses
        if (typeof addrs === "string") {
          try { addrs = JSON.parse(addrs) } catch { addrs = [] }
        }
        if (Array.isArray(addrs) && addrs.length > 0 && typeof addrs[0] === "object") {
          return addrs
            .filter((a: any) => a.address)
            .map((a: any) => ({
              address: String(a.address),
              name: a.name || String(a.address),
              stationId: Number(a.stationId ?? 1),
              unit: a.unit,
              type: a.type,
              scaling: a.scaling,
            }))
        }
        const list = await deviceService.getDeviceAddresses(mDevice)
        return list.map((addr) => ({
          address: addr,
          name: addr,
          stationId: 1,
          unit: undefined,
          type: undefined,
          scaling: undefined
        }))
      } catch {
        return []
      }
    },
    enabled: !!mDevice,
  })

  const onPosChange = (key: keyof Widget["position"], v: number) => {
    if (!widget) return
    updateWidget(widget.id, { position: { ...widget.position, [key]: v } })
  }

  const onStyleChange = (key: keyof NonNullable<Widget["style"]>, v: any) => {
    if (!widget) return
    updateWidget(widget.id, { style: { ...(widget.style ?? {}), [key]: v } })
  }

  const confirmBinding = () => {
    if (!widget || !bindingDevice || !bindingAddress) return

    updateWidget(widget.id, {
      binding: {
        id: `bind_${widget.id}`, // Still useful for keys but not for linking
        deviceId: bindingDevice,
        address: bindingAddress,
        stationId: bindingStationId,
        pollingMs: polling,
        unit: unit || undefined,
        min: min ? Number(min) : undefined,
        max: max ? Number(max) : undefined,
      }
    })
    setOpen(false)
  }

  const addMultiBinding = () => {
    if (!widget || !mDevice || !mAddress) return
    const next = {
      id: `bind_${widget.id}_${Date.now()}`,
      deviceId: mDevice,
      address: mAddress,
      stationId: mStationId,
      pollingMs: mPolling,
    }
    const list = Array.isArray(widget.bindings) ? widget.bindings : []
    const exists = list.some((b) => b.deviceId === next.deviceId && b.address === next.address && (b.stationId ?? 1) === (next.stationId ?? 1))
    if (exists) {
      setOpenMulti(false)
      return
    }
    const mapping = mappingCode?.trim() ? mappingCode : widget.mapping
    updateWidget(widget.id, { bindings: [...list, next], mapping })
    setOpenMulti(false)
  }

  if (!widget) return (
    <div className="p-4 text-sm text-muted-foreground flex flex-col items-center justify-center h-full">
      <p>请选择一个组件</p>
    </div>
  )

  return (
    <div className="h-full flex flex-col">
      <div className="p-3 border-b border-white/10 flex items-center justify-between">
        <span className="font-medium text-sm">属性</span>
        <Button variant="ghost" size="icon" className="h-6 w-6 text-red-400 hover:text-red-300" onClick={() => removeWidget(widget.id)}>
          <span className="sr-only">删除</span>
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5.5 1C5.22386 1 5 1.22386 5 1.5C5 1.77614 5.22386 2 5.5 2H9.5C9.77614 2 10 1.77614 10 1.5C10 1.22386 9.77614 1 9.5 1H5.5ZM3 3.5C3 3.22386 3.22386 3 3.5 3H5H10H11.5C11.7761 3 12 3.22386 12 3.5C12 3.77614 11.7761 4 11.5 4H11V12C11 12.5523 10.5523 13 10 13H5C4.44772 13 4 12.5523 4 12V4H3.5C3.22386 4 3 3.77614 3 3.5ZM5 4H10V12H5V4Z" fill="currentColor" fillRule="evenodd" clipRule="evenodd"></path></svg>
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <Tabs defaultValue="layout" className="w-full">
          <TabsList className="w-full grid grid-cols-3 rounded-none bg-transparent border-b border-white/10 p-0 h-9">
            <TabsTrigger value="layout" className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-500 data-[state=active]:bg-transparent text-xs">布局</TabsTrigger>
            <TabsTrigger value="style" className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-500 data-[state=active]:bg-transparent text-xs">样式</TabsTrigger>
            <TabsTrigger value="data" className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-500 data-[state=active]:bg-transparent text-xs">数据</TabsTrigger>
          </TabsList>

          <TabsContent value="layout" className="p-4 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">X</Label>
                <Input type="number" value={widget.position.x} onChange={(e) => onPosChange("x", Number(e.target.value))} className="h-8" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Y</Label>
                <Input type="number" value={widget.position.y} onChange={(e) => onPosChange("y", Number(e.target.value))} className="h-8" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">W</Label>
                <Input type="number" value={widget.position.w} onChange={(e) => onPosChange("w", Number(e.target.value))} className="h-8" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">H</Label>
                <Input type="number" value={widget.position.h} onChange={(e) => onPosChange("h", Number(e.target.value))} className="h-8" />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">层级 (Z-Index)</Label>
              <Input type="number" value={widget.style?.zIndex ?? 10} onChange={(e) => onStyleChange("zIndex", Number(e.target.value))} className="h-8" />
            </div>

            
          </TabsContent>

          <TabsContent value="style" className="p-4 space-y-4">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">背景色</Label>
              <div className="flex gap-2">
                <input type="color" value={widget.style?.background ?? "#0b1220"} onChange={(e) => onStyleChange("background", e.target.value)} className="w-8 h-8 rounded border border-white/20 bg-transparent" />
                <Input value={widget.style?.background ?? ""} onChange={(e) => onStyleChange("background", e.target.value)} className="h-8 flex-1" />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">文字颜色</Label>
              <div className="flex gap-2">
                <input type="color" value={widget.style?.color ?? "#ffffff"} onChange={(e) => onStyleChange("color", e.target.value)} className="w-8 h-8 rounded border border-white/20 bg-transparent" />
                <Input value={widget.style?.color ?? ""} onChange={(e) => onStyleChange("color", e.target.value)} className="h-8 flex-1" />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">字号 (px)</Label>
              <Input type="number" value={widget.style?.fontSize ?? 16} onChange={(e) => onStyleChange("fontSize", Number(e.target.value))} className="h-8" />
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">圆角 (px)</Label>
              <Slider
                value={[widget.style?.borderRadius ?? 0]}
                max={50}
                step={1}
                onValueChange={(v) => onStyleChange("borderRadius", v[0])}
                className="py-2"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">背景不透明度</Label>
              <Slider
                value={[widget.style?.opacity ?? 1]}
                max={1}
                step={0.1}
                onValueChange={(v) => onStyleChange("opacity", v[0])}
                className="py-2"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">内边距 (px)</Label>
              <Input
                type="number"
                value={typeof widget.style?.padding === 'number' ? widget.style?.padding : (widget.style?.padding ? Number(String(widget.style?.padding).replace(/px$/, '')) || 0 : 12)}
                onChange={(e) => onStyleChange("padding", Number(e.target.value))}
                className="h-8"
              />
            </div>


            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">旋转 (°)</Label>
              <Slider
                value={[widget.style?.rotate ?? 0]}
                max={360}
                step={1}
                onValueChange={(v) => onStyleChange("rotate", v[0])}
                className="py-2"
              />
            </div>

            {(widget.type === "button") && (
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">内容</Label>
                <Input value={widget.text ?? ""} onChange={(e) => updateWidget(widget.id, { text: e.target.value })} className="h-8" />
              </div>
            )}

            {(widget.type === "value" || widget.type === "status" || widget.type === "chart" || widget.type === "gauge" || widget.type === "card" || widget.type === "device") && (
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">标题</Label>
                <Input value={widget.text ?? ""} onChange={(e) => updateWidget(widget.id, { text: e.target.value })} className="h-8" />
              </div>
            )}

            {widget.type === "device" && (
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">每行设备数</Label>
                <Input type="number" min={1} max={10} value={devicesPerRowStr} onChange={(e) => setDevicesPerRowStr(e.target.value)} onBlur={() => {
                  const n = Math.max(1, Math.min(10, Number(devicesPerRowStr)))
                  updateWidget(widget.id, { devicesPerRow: Number.isNaN(n) ? 5 : n })
                }} className="h-8" />
              </div>
            )}

            {widget.type === "device" && (
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">设备卡片最小宽度 (px)</Label>
                <Input type="number" min={200} max={800} value={deviceCardMinWidthStr} onChange={(e) => setDeviceCardMinWidthStr(e.target.value)} onBlur={() => {
                  const n = Math.max(200, Math.min(800, Number(deviceCardMinWidthStr)))
                  updateWidget(widget.id, { deviceCardMinWidth: Number.isNaN(n) ? 340 : n })
                }} className="h-8" />
              </div>
            )}

            <div className="pt-2">
              <Button variant="outline" size="sm" onClick={() => updateWidget(widget.id, { style: undefined })}>恢复默认样式</Button>
            </div>
          </TabsContent>

        <TabsContent value="data" className="p-4 space-y-4">
          {widget.type === "text" && (
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">内容</Label>
              <Input value={widget.text ?? ""} onChange={(e) => updateWidget(widget.id, { text: e.target.value })} className="h-8" />
            </div>
          )}
          {widget.type !== "device" && widget.type !== "text" && (
            <>
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">当前绑定</Label>
            <div className="p-2 rounded bg-white/5 border border-white/10 text-xs break-all">
              {widget.binding ? (
                <div className="flex flex-col gap-1">
                  <span>Dev: {widget.binding.deviceId}</span>
                  <span>Addr: {widget.binding.address}</span>
                </div>
              ) : "未绑定数据"}
            </div>
          </div>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="w-full">配置数据源</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[520px]">
                <DialogHeader>
                  <DialogTitle>绑定数据点</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <div>
                    <Label>设备</Label>
                    <Select value={bindingDevice?.toString()} onValueChange={(v) => setBindingDevice(Number(v))}>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="选择设备" />
                      </SelectTrigger>
                      <SelectContent>
                        {devices?.data.map((d) => (
                          <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>地址</Label>
                    {bindingDevice ? (
                      <div className="mt-1 space-y-2">
                        <Input placeholder="搜索地址或名称" value={addrFilter} onChange={(e) => setAddrFilter(e.target.value)} className="h-8" />
                        {addrLoading ? (
                          <div className="space-y-2">
                            <Skeleton className="h-6 w-full" />
                            <Skeleton className="h-6 w-full" />
                          </div>
                        ) : (
                          <ScrollArea className="h-48 w-full rounded-md border border-white/10 bg-black/20 p-2">
                            <div className="space-y-1">
                              {(addresses || [])
                                .filter((a) => {
                                  const f = addrFilter.trim().toLowerCase()
                                  if (!f) return true
                                  return a.name.toLowerCase().includes(f) || a.address.toLowerCase().includes(f)
                                })
                                .map((a) => (
                                  <Button
                                    key={`${a.address}_${a.stationId ?? 1}`}
                                    variant={bindingAddress === a.address && bindingStationId === (a.stationId ?? 1) ? "secondary" : "ghost"}
                                    className={cn(
                                      "w-full justify-start h-8 px-2 text-left font-normal",
                                      bindingAddress === a.address && bindingStationId === (a.stationId ?? 1) && "bg-blue-500/20 text-blue-400 hover:bg-blue-500/30"
                                    )}
                                    onClick={() => {
                                      setBindingAddress(a.address)
                                      setBindingStationId(a.stationId ?? 1)
                                      // Auto-fill metadata if available
                                      if (a.unit) setUnit(a.unit)
                                      // Parse scaling/range if available (simplified)
                                      if (a.scaling) {
                                        // Assuming scaling object structure
                                      }
                                    }}
                                  >
                                    <div className="flex items-center w-full overflow-hidden">
                                      <span className="mr-2 text-xs text-muted-foreground shrink-0 w-8">s{a.stationId ?? 1}</span>
                                      <span className="mr-2 text-sm font-mono shrink-0">{a.address}</span>
                                      <span className="text-muted-foreground text-xs truncate flex-1">{a.name !== a.address ? a.name : ""}</span>
                                    </div>
                                  </Button>
                                ))}
                            </div>
                          </ScrollArea>
                        )}
                      </div>
                    ) : (
                      <div className="mt-1">
                        <p className="text-xs text-muted-foreground">请先选择设备</p>
                      </div>
                    )}
                  </div>
                  <div>
                    <Label>轮询间隔(ms)</Label>
                    <Input type="number" value={polling} onChange={(e) => setPolling(Number(e.target.value))} className="h-8" />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <Label>单位</Label>
                      <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="如 ℃" className="h-8" />
                    </div>
                    <div>
                      <Label>Min</Label>
                      <Input type="number" value={min} onChange={(e) => setMin(e.target.value)} className="h-8" />
                    </div>
                    <div>
                      <Label>Max</Label>
                      <Input type="number" value={max} onChange={(e) => setMax(e.target.value)} className="h-8" />
                    </div>
                  </div>
                  <div className="flex justify-end pt-2 gap-2">
                    <Button variant="ghost" size="sm" onClick={() => {
                      setBindingDevice(undefined)
                      setBindingAddress("")
                      setUnit("")
                      setMin("")
                      setMax("")
                    }}>重置</Button>
                    <Button size="sm" onClick={confirmBinding}>确定绑定</Button>
                  </div>
                </div>
            </DialogContent>
          </Dialog>

          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">已绑定多源</Label>
            <div className="space-y-1">
              {(widget.bindings ?? []).map((b) => (
                <div key={`${b.deviceId}_${b.address}_${b.stationId ?? 1}`} className="flex items-center justify-between px-2 py-1 rounded bg-white/5 border border-white/10 text-xs">
                  <div className="flex items-center gap-2">
                    <span>Dev: {b.deviceId}</span>
                    <span>Addr: {b.address}</span>
                    <span>Station: {b.stationId ?? 1}</span>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => {
                    const list = (widget.bindings ?? []).filter((x) => !(x.deviceId === b.deviceId && x.address === b.address && (x.stationId ?? 1) === (b.stationId ?? 1)))
                    updateWidget(widget.id, { bindings: list })
                  }}>移除</Button>
                </div>
              ))}
            </div>
          </div>

          <Dialog open={openMulti} onOpenChange={setOpenMulti}>
            <DialogTrigger asChild>
              <Button variant="outline" className="w-full">添加数据源</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[520px]">
              <DialogHeader>
                <DialogTitle>添加数据源</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label>设备</Label>
                  <Select value={mDevice?.toString()} onValueChange={(v) => setMDevice(Number(v))}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="选择设备" />
                    </SelectTrigger>
                    <SelectContent>
                      {devices?.data.map((d) => (
                        <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>地址</Label>
                  {mDevice ? (
                    <div className="mt-1 space-y-2">
                      <Input placeholder="搜索地址或名称" value={mFilter} onChange={(e) => setMFilter(e.target.value)} className="h-8" />
                      {mAddrLoading ? (
                        <div className="space-y-2">
                          <Skeleton className="h-6 w-full" />
                          <Skeleton className="h-6 w-full" />
                        </div>
                      ) : (
                        <ScrollArea className="h-48 w-full rounded-md border border-white/10 bg-black/20 p-2">
                          <div className="space-y-1">
                            {(mAddresses || [])
                              .filter((a) => {
                                const f = mFilter.trim().toLowerCase()
                                if (!f) return true
                                return a.name.toLowerCase().includes(f) || a.address.toLowerCase().includes(f)
                              })
                              .map((a) => (
                                <Button
                                  key={`${a.address}_${a.stationId ?? 1}`}
                                  variant={mAddress === a.address && mStationId === (a.stationId ?? 1) ? "secondary" : "ghost"}
                                  className={cn("w-full justify-start h-8 px-2 text-left font-normal",
                                    mAddress === a.address && mStationId === (a.stationId ?? 1) && "bg-blue-500/20 text-blue-400 hover:bg-blue-500/30")}
                                  onClick={() => {
                                    setMAddress(a.address)
                                    setMStationId(a.stationId ?? 1)
                                  }}
                                >
                                  <div className="flex items-center w-full overflow-hidden">
                                    <span className="mr-2 text-xs text-muted-foreground shrink-0 w-8">s{a.stationId ?? 1}</span>
                                    <span className="mr-2 text-sm font-mono shrink-0">{a.address}</span>
                                    <span className="text-muted-foreground text-xs truncate flex-1">{a.name !== a.address ? a.name : ""}</span>
                                  </div>
                                </Button>
                              ))}
                          </div>
                        </ScrollArea>
                      )}
                    </div>
                  ) : (
                    <div className="mt-1">
                      <p className="text-xs text-muted-foreground">请先选择设备</p>
                    </div>
                  )}
                </div>
                <div>
                  <Label>轮询间隔(ms)</Label>
                  <Input type="number" value={mPolling} onChange={(e) => setMPolling(Number(e.target.value))} className="h-8" />
                </div>
                <div>
                  <Label>合并映射（函数体，参数: vals）</Label>
                  <textarea value={mappingCode} onChange={(e) => setMappingCode(e.target.value)} className="mt-1 w-full h-24 rounded border border-white/10 bg-black/20 p-2 text-xs" placeholder={`如：\n// 返回均值\nreturn vals.filter(v=>typeof v==='number').reduce((a,b)=>a+b,0)/vals.length`} />
                </div>
                <div className="flex justify-end pt-2 gap-2">
                  <Button variant="ghost" size="sm" onClick={() => {
                    setMDevice(undefined)
                    setMAddress("")
                    setMStationId(1)
                    setMPolling(2000)
                    setMFilter("")
                    setMappingCode("")
                  }}>重置</Button>
                  <Button size="sm" onClick={addMultiBinding}>添加</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">实时预览（多源）</Label>
            <MultiPreview widget={widget} />
          </div>
            </>
          )}

          {widget.type === "device" && (
            <div className="space-y-3">
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">设备列表（最多10）</Label>
                <div className="space-y-1">
                  {(widget.devices ?? []).slice(0, 10).map((id) => (
                    <div key={id} className="flex items-center justify-between px-2 py-1 rounded bg-white/5 border border-white/10 text-xs">
                      <span>Device: {id}</span>
                      <Button variant="ghost" size="sm" onClick={() => {
                        const next = (widget.devices ?? []).filter((x) => x !== id)
                        updateWidget(widget.id, { devices: next })
                      }}>移除</Button>
                    </div>
                  ))}
                  {(widget.devices ?? []).length === 0 && (
                    <div className="text-xs text-muted-foreground">暂无设备</div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between px-2 py-1 rounded bg-white/5 border border-white/10">
                <Label className="text-xs text-muted-foreground">显示地址码</Label>
                <Switch checked={widget.showAddressCode ?? false} onCheckedChange={(v) => updateWidget(widget.id, { showAddressCode: v })} />
              </div>

              <Dialog open={deviceDialogOpen} onOpenChange={setDeviceDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="w-full">添加设备</Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[520px]">
                  <DialogHeader>
                    <DialogTitle>添加设备</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-3">
                    <div>
                      <Label>设备</Label>
                      <Select value={mDevice?.toString()} onValueChange={(v) => setMDevice(Number(v))}>
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="选择设备" />
                        </SelectTrigger>
                        <SelectContent>
                          {devices?.data.map((d) => (
                            <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>设备数据轮询(ms)</Label>
                      <Input type="number" value={widget.devicePollingMs ?? 2000} onChange={(e) => updateWidget(widget.id, { devicePollingMs: Number(e.target.value) })} className="h-8" />
                    </div>
                    <div>
                      <Label>每行设备数</Label>
                      <Input type="number" min={1} max={10} value={widget.devicesPerRow ?? 5} onChange={(e) => updateWidget(widget.id, { devicesPerRow: Math.max(1, Math.min(10, Number(e.target.value))) })} className="h-8" />
                    </div>
                    <div className="flex justify-end pt-2 gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setMDevice(undefined)}>重置</Button>
                      <Button size="sm" onClick={() => {
                        if (!mDevice) return
                        const list = (widget.devices ?? [])
                        if (list.length >= 10) return
                        if (!list.includes(mDevice)) {
                          updateWidget(widget.id, { devices: [...list, mDevice] })
                        }
                        setDeviceDialogOpen(false)
                      }}>添加</Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </ScrollArea>
    </div>
  )
}

function MultiPreview({ widget }: { widget: Widget }) {
  const { value, values, isLoading } = useMultiBindingValue(widget.bindings, widget.mapping)
  return (
    <div className="p-2 rounded bg-white/5 border border-white/10 text-xs">
      {isLoading ? "加载中..." : (
        <div className="space-y-1">
          <div>合并值：{value === null || value === undefined ? "—" : String(value)}</div>
          <div>各源：{(values || []).map((v, i) => `${i}:${v}`).join(" | ")}</div>
        </div>
      )}
    </div>
  )
}
