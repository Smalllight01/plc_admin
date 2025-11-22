"use client"
import { useQuery } from "@tanstack/react-query"
import { apiService } from "@/services/api"
import { DataBinding } from "@/stores/screen-designer"

/**
 * 绑定值查询：根据绑定配置轮询设备实时数据并返回匹配地址的值
 */
export function useBindingValue(binding?: DataBinding) {
  const deviceId = binding?.deviceId
  const enabled = !!deviceId
  const interval = Math.max(1000, binding?.pollingMs ?? 2000)

  const query = useQuery({
    queryKey: ["binding_value", deviceId],
    queryFn: async () => {
      if (!deviceId) return null
      const resp = await apiService.getRealtimeData({ device_id: deviceId })
      const list = Array.isArray(resp?.realtime_data) ? resp.realtime_data : []
      const snap = list.find((d: any) => d.device_id === deviceId) || list[0]
      const points = Array.isArray(snap?.data) ? snap.data : []
      const addr = (binding?.address ?? "").toString()
      const station = binding?.stationId ?? 1
      const p = points.find((x: any) => String(x.address) === addr && Number(x.station_id ?? 1) === station)
      let val = p?.value ?? null
      if (binding?.transform) {
        try {
          const fn = new Function("val", binding.transform)
          val = fn(val)
        } catch {
          // ignore transform error
        }
      }
      return { value: val, point: p, device: snap }
    },
    refetchInterval: enabled ? interval : false,
    enabled,
  })

  return {
    value: query.data?.value ?? null,
    point: query.data?.point ?? null,
    device: query.data?.device ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
  }
}