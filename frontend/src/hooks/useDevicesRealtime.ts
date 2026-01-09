"use client"
import { useQueries } from "@tanstack/react-query"
import { dataService, deviceService } from "@/services/api"

export interface DeviceRealtime {
  deviceId: number
  points: Array<{ address: string; station_id?: number; stationId?: number; value: any; timestamp?: string }>
  latencyMs?: number
}

export interface DeviceMetaExt {
  deviceId: number
  name?: string
  protocol?: string
  plc_type?: string
  is_connected?: boolean
  last_collect_time?: string
  addrMeta: Record<string, { name: string; unit?: string }>
}

/**
 * useDevicesRealtime：并行轮询多设备实时快照与状态，支持页面可见性与网络状态感知
 * @param deviceIds 设备ID列表（最多并行10台）
 * @param pollingMs 轮询间隔毫秒（默认2000ms）
 * @returns { realtime, metas, statuses, loading, error }
 */
export function useDevicesRealtime(deviceIds: number[] = [], pollingMs: number = 2000) {
  const ids = (deviceIds || []).slice(0, 10)
  const enabled = ids.length > 0

  const dataQueries = useQueries({
    queries: ids.map((id) => ({
      queryKey: ["realtime-data", id],
      enabled,
      refetchInterval: Math.max(1000, pollingMs),
      refetchIntervalInBackground: true,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      refetchOnMount: 'always' as const,
      staleTime: 0,
      retry: 2,
      retryDelay: (attempt) => Math.min(10000, 1000 * Math.pow(2, attempt)),
      queryFn: async () => {
        const start = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()
        const resp = await dataService.getRealtimeData({ device_id: id })
        const list = Array.isArray(resp?.realtime_data) ? resp.realtime_data : []
        const snap = list.find((d: any) => Number(d.device_id) === Number(id)) || list[0]
        let raw: any[] = []
        if (Array.isArray(snap?.data)) {
          raw = snap.data
        } else if (snap?.data && typeof snap.data === "object") {
          raw = Object.entries(snap.data).map(([address, v]: any) => ({
            address,
            value: v?.value ?? v,
            station_id: v?.station_id ?? v?.stationId,
            timestamp: v?.timestamp,
          }))
        }
        const dedup = new Map<string, any>()
        for (const p of raw) {
          const s = Number(p.station_id ?? p.stationId ?? 1)
          const a = String(p.address)
          const key = `${a}:${s}`
          const curTsRaw: any = (p.timestamp ?? (p.ts ?? p.time ?? p.last_time))
          const curTs = typeof curTsRaw === 'string' ? Date.parse(curTsRaw) : Number(curTsRaw ?? 0)
          const existing = dedup.get(key)
          const existingTsRaw: any = existing?.timestamp
          const existingTs = typeof existingTsRaw === 'string' ? Date.parse(existingTsRaw) : Number(existingTsRaw ?? -Infinity)
          if (!existing || (Number.isFinite(curTs) && curTs >= existingTs)) {
            dedup.set(key, {
              address: a,
              station_id: s,
              value: (p.value ?? p.v ?? p.current_value ?? p.last_value ?? p.val),
              timestamp: (p.timestamp ?? p.ts ?? p.time ?? p.last_time),
            })
          }
        }
        const points = Array.from(dedup.values())
        const end = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()
        const latencyMs = Math.max(0, Math.round(end - start))
        return { deviceId: id, points, latencyMs } as DeviceRealtime
      }
    }))
  })

  const metaQueries = useQueries({
    queries: ids.map((id) => ({
      queryKey: ["devices_meta", id],
      enabled,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      retry: 2,
      retryDelay: (attempt) => Math.min(10000, 1000 * Math.pow(2, attempt)),
      queryFn: async (): Promise<DeviceMetaExt | null> => {
        try {
          const dev = await deviceService.getDevice(id)
          let addrs: any = dev?.addresses
          if (typeof addrs === "string") {
            try { addrs = JSON.parse(addrs) } catch { addrs = [] }
          }
          const map: Record<string, { name: string; unit?: string }> = {}
          if (Array.isArray(addrs)) {
            for (const a of addrs) {
              if (!a) continue
              const addr = String(a.address ?? a.addr ?? "")
              const station = Number(a.stationId ?? a.station_id ?? 1)
              if (!addr) continue
              map[`${addr}:${station}`] = { name: String(a.name ?? addr), unit: a.unit }
            }
          }
          return {
            deviceId: id,
            name: dev?.name,
            protocol: (dev as any)?.protocol,
            plc_type: (dev as any)?.plc_type,
            is_connected: (dev as any)?.is_connected,
            last_collect_time: (dev as any)?.last_collect_time,
            addrMeta: map,
          }
        } catch {
          return null
        }
      }
    }))
  })

  const statusQueries = useQueries({
    queries: ids.map((id) => ({
      queryKey: ["devices_status", id],
      enabled,
      refetchInterval: Math.max(1000, pollingMs),
      refetchIntervalInBackground: true,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      refetchOnMount: true,
      staleTime: 0,
      retry: 2,
      retryDelay: (attempt) => Math.min(10000, 1000 * Math.pow(2, attempt)),
      queryFn: async () => {
        try {
          const s = await deviceService.getDeviceStatus(id)
          return s ?? {}
        } catch {
          return {}
        }
      }
    }))
  })

  const loading = dataQueries.some((q) => q.isLoading) || metaQueries.some((q) => q.isLoading) || statusQueries.some((q) => q.isLoading)
  const error = dataQueries.some((q) => q.isError) || metaQueries.some((q) => q.isError) || statusQueries.some((q) => q.isError)
  const realtime = dataQueries.map((q) => q.data).filter(Boolean) as DeviceRealtime[]
  const metas = metaQueries.map((q) => q.data as DeviceMetaExt | null)
  const statuses = statusQueries.map((q) => q.data)

  return { realtime, metas, statuses, loading, error }
}

/**
 * fetchDeviceRealtimeSnapshot：获取单设备实时快照并进行去重与格式化
 * @param id 设备ID
 * @returns DeviceRealtime 快照结果
 */
export async function fetchDeviceRealtimeSnapshot(id: number): Promise<DeviceRealtime> {
  const start = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()
  const resp = await dataService.getRealtimeData({ device_id: id })
  const list = Array.isArray(resp?.realtime_data) ? resp.realtime_data : []
  const snap = list.find((d: any) => Number(d.device_id) === Number(id)) || list[0]
  let raw: any[] = []
  if (Array.isArray(snap?.data)) {
    raw = snap.data
  } else if (snap?.data && typeof snap.data === "object") {
    raw = Object.entries(snap.data).map(([address, v]: any) => ({
      address,
      value: v?.value ?? v,
      station_id: v?.station_id ?? v?.stationId,
      timestamp: v?.timestamp,
    }))
  }
  const dedup = new Map<string, any>()
  for (const p of raw) {
    const s = Number(p.station_id ?? p.stationId ?? 1)
    const a = String(p.address)
    const key = `${a}:${s}`
    const curTsRaw: any = (p.timestamp ?? (p.ts ?? p.time ?? p.last_time))
    const curTs = typeof curTsRaw === 'string' ? Date.parse(curTsRaw) : Number(curTsRaw ?? 0)
    const existing = dedup.get(key)
    const existingTsRaw: any = existing?.timestamp
    const existingTs = typeof existingTsRaw === 'string' ? Date.parse(existingTsRaw) : Number(existingTsRaw ?? -Infinity)
    if (!existing || (Number.isFinite(curTs) && curTs >= existingTs)) {
      dedup.set(key, {
        address: a,
        station_id: s,
        value: (p.value ?? p.v ?? p.current_value ?? p.last_value ?? p.val),
        timestamp: (p.timestamp ?? p.ts ?? p.time ?? p.last_time),
      })
    }
  }
  const points = Array.from(dedup.values())
  const end = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()
  const latencyMs = Math.max(0, Math.round(end - start))
  return { deviceId: id, points, latencyMs }
}
