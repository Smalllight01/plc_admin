# Shadcn UI 重构计划与路线图

## 概述
- 目标：逐步将现有 UI 组件替换为 shadcn UI 组件库，同时保持 Novara 风格的玻璃拟态与新拟态视觉特性、交互状态一致性与响应式适配。
- 范围：`frontend/src/app` 下的各页面与 `src/components` 中的通用组件。

## 项目现状分析
- 组件使用：项目已广泛使用 shadcn UI（button/card/table/select/tabs/alert 等），同时保留自定义类（`glass-card`、`glass-btn-*`、`neumorphic-card`）。
- 风格体系：`globals.css` 定义了完整 CSS 变量（色彩、半径、阴影、动画），`tailwind.config.ts` 依赖变量并扩展动画与阴影。
- 兼容性与差异：shadcn 默认样式与项目的玻璃拟态存在差异，当前通过组件变体与自定义类实现。

## 组件映射关系（示例）
- Button：使用 `variant`（`default`/`glass`/`glass-primary`/`glass-secondary`）替代直接写 `glass-btn-*`。
- Card：统一使用 `Card` + `glass-card` 风格（已集成到组件）。
- Table：保留 hover、selected 状态，统一底色与分隔线（已集成）。
- Dialog/Alert/Tooltip：使用 shadcn 组件并覆盖背景与阴影为玻璃效果。
- Form/Input/Select/Checkbox：保持焦点、禁用状态一致，统一边框与占位符颜色。
- Tabs：继续使用 Radix Tabs，统一尺寸与色彩变量。

## 分阶段替换策略
1. 第一阶段（低风险，高收益）
   - 登录页、仪表板快捷入口按钮：改用 Button 的 `glass-*` 变体
   - 统计/设备/分组页的列表按钮与操作条：消除直接 `glass-btn-*` 类的使用
2. 第二阶段（组件层统一）
   - 整理 `src/components/ui` 的变体与样式，减少页面内联类
   - 抽象 Badge/Chip 风格为可复用组件（保留 `glass-btn` 圆角标签风格）
3. 第三阶段（复杂页面）
   - 实时页与历史页的状态标记、分页与工具条统一到 shadcn 组件
   - 图表配色统一接入 Design Tokens（已完成示例接入）
4. 第四阶段（收尾与回归）
   - 统一交互状态（hover/focus/disabled/active）核验
   - 响应式断点与容器集成核验

## 样式覆盖方案
- 规则：尽量通过组件变体（class-variance-authority）实现覆盖，减少页面上的自定义类。
- Token：持续使用 `globals.css` 中的 CSS 变量，并通过 `src/lib/design-tokens.ts` 暴露 `hslVar()/getChartColors()` 供组件使用。
- Tailwind：保留 `tailwindcss-animate`，统一动画命名与时长；保持 `borderRadius`、`boxShadow` 与 CSS 变量一致。

## 回归测试方案（摘要）
- 视觉回归：关键页面的按钮、卡片、表格、弹框、输入框在浅色/深色模式下截图对比。
- 功能测试：按钮点击、表单校验、表格排序/分页、对话框打开/关闭、Tabs 切换、Select 展开。
- 响应式测试：`sm/md/lg/xl` 断点下主布局与关键组件的可读性与交互。
- 无障碍与焦点：键盘导航、`focus-visible` 与 `aria-*` 属性校验。

## 里程碑与交付
- M1：按钮与图表接入 Design Tokens，首页与登录页变体替换（已完成）。
- M2：组件层统一与映射文档完善。
- M3：复杂页面收敛与全面回归测试。
- M4：使用规范与培训材料完善，输出最终报告与对比文档。