# 团队培训材料：shadcn UI 使用指南

## 目标
- 熟悉 shadcn 组件的使用模式
- 掌握通过变体覆盖风格的最佳实践
- 了解 Design Tokens 接入方法与图表配色统一策略

## 基本概念
- 组件来源：`src/components/ui` 为已定制的 shadcn 组件封装
- 变体系统：通过 `class-variance-authority (cva)` 实现多样风格（如 `glass-*`）
- 风格变量：CSS 变量定义在 `globals.css`；运行时读取在 `src/lib/design-tokens.ts`

## 添加新组件（CLI）
- 在项目根（`frontend`）使用 shadcn CLI 添加：
  - 示例（Button/Card/Tabs）：`npx shadcn@latest add button card tabs`
  - 添加后在 `src/components/ui` 目录下生成组件文件，可按项目风格进行变体扩展。

## 常用组件示例
- Button
```tsx
import { Button } from '@/components/ui/button'

export function DemoButtons() {
  return (
    <div className="grid gap-3">
      <Button variant="glass-primary">主要操作</Button>
      <Button variant="glass-secondary" className="justify-start">辅助操作</Button>
      <Button variant="outline">边框按钮</Button>
    </div>
  )
}
```
- Card
```tsx
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'

export function DemoCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>标题</CardTitle>
      </CardHeader>
      <CardContent>内容</CardContent>
    </Card>
  )
}
```

## Design Tokens 使用
- 统一图表配色：`import { getChartColors } from '@/lib/design-tokens'`
- 在组件中使用 HSL 变量：`const accent = hslVar('accent')`

## 最佳实践
- 优先使用组件的 `variant` 而非在页面堆叠类名
- 保持交互状态一致，使用 `focus-visible` 与 `--ring`
- 复杂页面先抽象通用模块，再替换为组件化实现

## 常见问题
- 组件风格不一致：检查是否绕过了组件封装（直接写类名）；改用变体
- 深色模式偏差：检查 CSS 变量在 `.dark` 上下文的值是否定义
- 响应式问题：统一使用 `container` 与 Tailwind 断点