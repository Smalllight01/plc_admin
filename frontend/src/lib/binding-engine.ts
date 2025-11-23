import { DataBinding } from "@/stores/screen-designer"

/**
 * 绑定引擎：将多源绑定值进行映射/转换，输出最终值
 */
export function combineValues(values: Array<any>, mapping?: string): any {
  if (typeof mapping === "string" && mapping.trim()) {
    try {
      // mapping 接收 vals 数组，返回任意值
      const fn = new Function("vals", mapping)
      return fn(values)
    } catch {
      // 映射脚本错误时回退为均值
    }
  }
  const nums = values.map((v) => Number(v)).filter((v) => !Number.isNaN(v))
  if (!nums.length) return values[0] ?? null
  return nums.reduce((a, b) => a + b, 0) / nums.length
}

/**
 * 单个绑定的值转换（应用 transform/min/max/unit 等）
 */
export function applyBindingTransform(val: any, binding?: DataBinding): any {
  let v = val
  if (binding?.transform) {
    try {
      const fn = new Function("val", binding.transform)
      v = fn(v)
    } catch {
      // 忽略错误
    }
  }
  if (typeof v === "number") {
    if (binding?.min !== undefined) v = Math.max(binding.min, v)
    if (binding?.max !== undefined) v = Math.min(binding.max, v)
  }
  return v
}
