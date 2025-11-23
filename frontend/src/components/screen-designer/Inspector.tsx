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
import { useDesignerStore, Widget } from "@/stores/screen-designer"
import { useQuery } from "@tanstack/react-query"
import { deviceService } from "@/services/api"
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

  const [bindingDevice, setBindingDevice] = useState<number | undefined>()
  const [bindingAddress, setBindingAddress] = useState<string>("")
  const [bindingStationId, setBindingStationId] = useState<number>(1)
  const [polling, setPolling] = useState<number>(2000)
  const [addrFilter, setAddrFilter] = useState<string>("")
  const [unit, setUnit] = useState<string>("")
  const [min, setMin] = useState<string>("")
  const [max, setMax] = useState<string>("")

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
                <div className="w-8 h-8 rounded border border-white/20" style={{ background: widget.style?.background }} />
                <Input value={widget.style?.background ?? ""} onChange={(e) => onStyleChange("background", e.target.value)} className="h-8 flex-1" />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">文字颜色</Label>
              <div className="flex gap-2">
                <div className="w-8 h-8 rounded border border-white/20" style={{ background: widget.style?.color }} />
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
              <Label className="text-xs text-muted-foreground">不透明度</Label>
              <Slider
                value={[widget.style?.opacity ?? 1]}
                max={1}
                step={0.1}
                onValueChange={(v) => onStyleChange("opacity", v[0])}
                className="py-2"
              />
            </div>

            {widget.type === "text" && (
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">内容</Label>
                <Input value={widget.text ?? ""} onChange={(e) => updateWidget(widget.id, { text: e.target.value })} className="h-8" />
              </div>
            )}
          </TabsContent>

          <TabsContent value="data" className="p-4 space-y-4">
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
          </TabsContent>
        </Tabs>
      </ScrollArea>
    </div>
  )
}