"use client"
import { useQuery } from "@tanstack/react-query"
import { fetchDeviceRealtimeSnapshot } from "@/hooks/useDevicesRealtime"
import { DataBinding } from "@/stores/screen-designer"

/**
 * useBindingValue：统一复用设备级实时快照查询，提取绑定地址的当前值
 */
export function useBindingValue(binding?: DataBinding) {
  const deviceId = binding?.deviceId
  const address = binding?.address
  const station = binding?.stationId ?? 1
  const enabled = !!deviceId && !!address
  const interval = Math.max(1000, binding?.pollingMs ?? 2000)

  const query = useQuery({
    queryKey: ["realtime-data", deviceId],
    queryFn: async () => (deviceId ? fetchDeviceRealtimeSnapshot(deviceId) : null),
    refetchInterval: enabled ? interval : false,
    refetchIntervalInBackground: true,
    refetchOnMount: 'always',
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
    staleTime: 0,
    enabled,
    select: (snap) => {
      if (!snap) return null
      const addr = address?.toString() ?? ""
      const p = snap.points.find((x: any) => String(x.address) === addr && Number(x.station_id ?? x.stationId ?? 1) === station)
      let val = p?.value ?? null
      if (binding?.transform) {
        try {
          const fn = new Function("val", binding.transform)
          val = fn(val)
        } catch {}
      }
      return { value: val, point: p, device: { device_id: snap.deviceId } }
    }
  })

  return {
    value: query.data?.value ?? null,
    point: query.data?.point ?? null,
    device: query.data?.device ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
  }
}
