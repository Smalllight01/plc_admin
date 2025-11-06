/**
 * 设计标记系统（Design Tokens）工具
 * 提供统一的 CSS 变量读取与 HSL 封装，便于在组件中引用风格色彩、半径等变量。
 * 使用方式示例：
 * const primaryColor = hslVar('primary') // => 'hsl(var(--primary))'
 * const ring = getCssVariable('--ring') // 运行时读取 CSS 变量值
 */

/**
 * 返回指定 CSS 变量的 hsl() 表达式字符串（不读取实际值，适用于内联样式或图表配置）。
 * @param name - 设计令牌名称（不带前缀，例如 'primary'、'accent'、'chart-1'）
 * @returns hsl(var(--<name>)) 形式的字符串
 */
export function hslVar(name: string): string {
  return `hsl(var(--${name}))`
}

/**
 * 运行时读取指定 CSS 变量的实际值（仅在浏览器环境中可用）。
 * @param varName - 完整 CSS 变量名，例如 '--primary'、'--accent'
 * @returns 对应的 CSS 变量值；若无法读取则返回空字符串
 */
export function getCssVariable(varName: string): string {
  if (typeof window === 'undefined') return ''
  const style = getComputedStyle(document.documentElement)
  return style.getPropertyValue(varName).trim()
}

/**
 * 常用设计令牌名称集合，便于统一引用与自动补全。
 * 注意：这些值为 CSS 变量名（不含前缀），使用时配合 hslVar() 或 getCssVariable()。
 */
export const Tokens = {
  // 基础色彩
  background: 'background',
  foreground: 'foreground',
  primary: 'primary',
  'primary-foreground': 'primary-foreground',
  secondary: 'secondary',
  'secondary-foreground': 'secondary-foreground',
  accent: 'accent',
  'accent-foreground': 'accent-foreground',
  muted: 'muted',
  'muted-foreground': 'muted-foreground',
  destructive: 'destructive',
  'destructive-foreground': 'destructive-foreground',

  // 组件色彩
  border: 'border',
  input: 'input',
  ring: 'ring',
  card: 'card',
  'card-foreground': 'card-foreground',

  // 图表色彩
  'chart-1': 'chart-1',
  'chart-2': 'chart-2',
  'chart-3': 'chart-3',
  'chart-4': 'chart-4',
  'chart-5': 'chart-5',
} as const

/**
 * 获取图表颜色序列（使用 hsl(var(--chart-x))) 表达），用于统一图表配色。
 * @returns 图表颜色字符串数组
 */
export function getChartColors(): string[] {
  return [
    hslVar(Tokens['chart-1']),
    hslVar(Tokens['chart-2']),
    hslVar(Tokens['chart-3']),
    hslVar(Tokens['chart-4']),
    hslVar(Tokens['chart-5']),
  ]
}