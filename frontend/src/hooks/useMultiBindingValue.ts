"use client"
import { useQueries } from "@tanstack/react-query"
import { fetchDeviceRealtimeSnapshot } from "@/hooks/useDevicesRealtime"
import { DataBinding } from "@/stores/screen-designer"
import { applyBindingTransform, combineValues } from "@/lib/binding-engine"

/**
 * 多源绑定值查询：统一复用设备级实时快照查询，提取多个绑定的当前值后进行合并映射
 */
export function useMultiBindingValue(bindings?: DataBinding[], mapping?: string) {
  const list = Array.isArray(bindings) ? bindings.filter((b) => !!b?.deviceId) : []
  const enabled = list.length > 0

  const deviceIds = Array.from(new Set(list.map((b) => b.deviceId!).filter(Boolean))) as number[]

  const queries = useQueries({
    queries: deviceIds.map((id) => ({
      queryKey: ["realtime-data", id],
      enabled,
      refetchInterval: Math.max(1000, list.find((b) => b.deviceId === id)?.pollingMs ?? 2000),
      refetchIntervalInBackground: true,
      staleTime: 0,
      refetchOnMount: 'always',
      refetchOnReconnect: true,
      refetchOnWindowFocus: true,
      queryFn: async () => fetchDeviceRealtimeSnapshot(id),
    }))
  })

  const snapMap: Record<number, any> = {}
  queries.forEach((q) => {
    const d = q.data as any
    if (d && typeof d === 'object' && typeof d.deviceId === 'number') {
      snapMap[d.deviceId] = d
    }
  })

  const values = list.map((binding) => {
    const snap = snapMap[binding.deviceId!]
    if (!snap) return null
    const addr = (binding.address ?? "").toString()
    const station = binding.stationId ?? 1
    const p = snap.points.find((x: any) => String(x.address) === addr && Number(x.station_id ?? x.stationId ?? 1) === station)
    const raw = p?.value ?? null
    return applyBindingTransform(raw, binding)
  })

  const value = combineValues(values, mapping)
  const isLoading = queries.some((q) => q.isLoading)
  const isError = queries.some((q) => q.isError)

  return { value, values, isLoading, isError }
}
