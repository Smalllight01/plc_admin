# 更新后的 UI 组件使用规范

## 总则
- 所有页面统一使用 `src/components/ui` 下的 shadcn 组件。
- 风格覆盖优先通过组件 `variant` 与 `className` 层实现，避免直接在页面中散落大量定制类。
- 所有交互状态（hover/focus/disabled/active）保持与当前视觉一致；必要时通过 `focus-visible` 与 `ring` 变量统一处理。

## 按组件规范
- Button
  - 统一使用：`<Button variant="glass-primary|glass-secondary|default|outline|ghost" />`
  - 行为：`disabled` 时降低不透明度并禁用指针事件；`focus-visible` 使用 `--ring`。
  - 示例：`<Button variant="glass-secondary" className="w-full">操作</Button>`
- Card
  - 使用 `<Card>` 作为容器，默认内置 `glass-card` 风格。
  - 标题/描述/内容/页脚使用 `CardTitle/CardDescription/CardContent/CardFooter`。
- Table
  - 使用 `<Table>` 包裹，`TableHead/TableRow/TableCell` 保持 hover/selected 状态一致。
  - 在数据量较大时注意宽度与滚动容器。
- Dialog/Alert/Tooltip
  - 出场/退场动画统一使用 tailwind-animate；背景采用玻璃风格（`glass-card`）。
- Form/Input/Select/Checkbox
  - 输入框 `placeholder` 使用 `text-muted-foreground`；焦点边框与 ring 使用 `--ring`。
  - Select 的 Trigger 支持 `glass` 风格时通过组件 className 扩展。
- Tabs
  - 保持尺寸与颜色一致，`TabsList/TabsTrigger` 使用统一的间距与字体层级。

## 响应式与布局
- 容器：`container` 配置已在 `tailwind.config.ts` 设置，优先使用。
- 断点：`sm/md/lg/xl` 下保持内容密度与点击区域合理。

## 设计标记（Design Tokens）
- CSS 变量集中在 `globals.css`；运行时读取与 HSL 封装在 `src/lib/design-tokens.ts`。
- 图表配色统一使用 `getChartColors()`。

## 示例代码片段
```tsx
import { Button } from '@/components/ui/button'

export function Actions() {
  return (
    <div className="grid gap-3">
      <Button variant="glass-primary">主要操作</Button>
      <Button variant="glass-secondary" className="justify-start w-full">辅助操作</Button>
      <Button variant="outline">边框按钮</Button>
    </div>
  )
}
```