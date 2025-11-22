"use client"
import { useMemo, useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useDesignerStore, Widget } from "@/stores/screen-designer"
import { useQuery } from "@tanstack/react-query"
import { deviceService } from "@/services/api"

/**
 * 属性面板：编辑选中组件的样式与数据绑定
 */
export default function Inspector() {
  const { current, selectedId, updateWidget, upsertBinding, bindWidget } = useDesignerStore()
  const widget = useMemo(() => current?.widgets.find((w) => w.id === selectedId), [current, selectedId])

  const [bindingDevice, setBindingDevice] = useState<number | undefined>()
  const [bindingAddress, setBindingAddress] = useState<string>("")
  const [bindingStationId, setBindingStationId] = useState<number>(1)
  const [polling, setPolling] = useState<number>(2000)
  const [addrFilter, setAddrFilter] = useState<string>("")
  const [unit, setUnit] = useState<string>("")
  const [min, setMin] = useState<string>("")
  const [max, setMax] = useState<string>("")

  const { data: devices } = useQuery({
    queryKey: ["designer_devices"],
    queryFn: () => deviceService.getDevices({ page_size: 100 }),
  })

  /**
   * 加载选中设备的地址列表
   */
  const { data: addresses, isLoading: addrLoading } = useQuery({
    queryKey: ["designer_addresses", bindingDevice],
    queryFn: async () => {
      if (!bindingDevice) return [] as Array<{ address: string; name: string; stationId?: number; unit?: string; type?: string }>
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
            }))
        }
        const list = await deviceService.getDeviceAddresses(bindingDevice)
        return list.map((addr) => ({ address: addr, name: addr, stationId: 1 }))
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
    const id = `bind_${bindingDevice}_${bindingAddress}_${bindingStationId}`
    upsertBinding({
      id,
      deviceId: bindingDevice,
      address: bindingAddress,
      stationId: bindingStationId,
      pollingMs: polling,
      unit: unit || undefined,
      min: min ? Number(min) : undefined,
      max: max ? Number(max) : undefined,
    })
    bindWidget(widget.id, id)
  }

  if (!widget) return (
    <div className="p-2 text-sm text-muted-foreground">请选择一个组件</div>
  )

  return (
    <div className="space-y-3 p-3">
      <p className="text-sm font-medium">属性</p>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label htmlFor="pos-x">X</Label>
          <Input id="pos-x" type="number" value={widget.position.x}
            onChange={(e) => onPosChange("x", Number(e.target.value))} />
        </div>
        <div>
          <Label htmlFor="pos-y">Y</Label>
          <Input id="pos-y" type="number" value={widget.position.y}
            onChange={(e) => onPosChange("y", Number(e.target.value))} />
        </div>
        <div>
          <Label htmlFor="pos-w">W</Label>
          <Input id="pos-w" type="number" value={widget.position.w}
            onChange={(e) => onPosChange("w", Number(e.target.value))} />
        </div>
        <div>
          <Label htmlFor="pos-h">H</Label>
          <Input id="pos-h" type="number" value={widget.position.h}
            onChange={(e) => onPosChange("h", Number(e.target.value))} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label htmlFor="bg">背景</Label>
          <Input id="bg" value={widget.style?.background ?? ""}
            onChange={(e) => onStyleChange("background", e.target.value)} />
        </div>
        <div>
          <Label htmlFor="color">文字</Label>
          <Input id="color" value={widget.style?.color ?? ""}
            onChange={(e) => onStyleChange("color", e.target.value)} />
        </div>
      </div>

      <div>
        <Label>数据绑定</Label>
        <div className="mt-2 flex items-center gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary">选择设备与地址</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[520px]">
              <DialogHeader>
                <DialogTitle>绑定数据点</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label>设备</Label>
                  <Select value={bindingDevice?.toString()}
                    onValueChange={(v) => setBindingDevice(Number(v))}
                  >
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
                      <Input placeholder="搜索地址或名称" value={addrFilter} onChange={(e) => setAddrFilter(e.target.value)} />
                      {addrLoading ? (
                        <div className="space-y-2">
                          <Skeleton className="h-6 w-full" />
                          <Skeleton className="h-6 w-full" />
                          <Skeleton className="h-6 w-full" />
                        </div>
                      ) : (
                        <ScrollArea className="h-48 w-full rounded-md border p-2">
                          <div className="space-y-1">
                            {(addresses || [])
                              .filter((a) => {
                                const f = addrFilter.trim().toLowerCase()
                                if (!f) return true
                                return a.name.toLowerCase().includes(f) || a.address.toLowerCase().includes(f)
                              })
                              .map((a) => (
                                <Button key={`${a.address}_${a.stationId ?? 1}`} variant="ghost" className="w-full justify-start"
                                  onClick={() => { setBindingAddress(a.address); setBindingStationId(a.stationId ?? 1) }}
                                >
                                  <span className="mr-2 text-xs text-muted-foreground">s{a.stationId ?? 1}</span>
                                  <span className="mr-2">{a.address}</span>
                                  <span className="text-muted-foreground">{a.name !== a.address ? a.name : ""}</span>
                                </Button>
                              ))}
                          </div>
                        </ScrollArea>
                      )}
                    </div>
                  ) : (
                    <Input value={bindingAddress} onChange={(e) => setBindingAddress(e.target.value)} placeholder="如 40001" />
                  )}
                </div>
                <div>
                  <Label>轮询间隔(ms)</Label>
                  <Input type="number" value={polling} onChange={(e) => setPolling(Number(e.target.value))} />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <Label>单位</Label>
                    <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="如 ℃、kPa" />
                  </div>
                  <div>
                    <Label>最小值</Label>
                    <Input type="number" value={min} onChange={(e) => setMin(e.target.value)} placeholder="用于仪表/比例" />
                  </div>
                  <div>
                    <Label>最大值</Label>
                    <Input type="number" value={max} onChange={(e) => setMax(e.target.value)} placeholder="用于仪表/比例" />
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button onClick={confirmBinding}>确定绑定</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          {widget.dataBindingId ? (
            <span className="text-xs text-muted-foreground">绑定：{widget.dataBindingId}</span>
          ) : (
            <span className="text-xs text-muted-foreground">未绑定</span>
          )}
        </div>
      </div>
    </div>
  )
}