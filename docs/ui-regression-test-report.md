# UI 回归测试报告（初版）

## 测试范围与环境
- 页面范围：登录、仪表板、设备、分组、实时、历史、统计、设置
- 模式：浅色/深色模式
- 分辨率：`390x844`（移动）、`768x1024`（平板）、`1440x900`（桌面）
- 浏览器：Chromium 120+

## 测试项摘要
- 视觉回归：对比关键组件的渲染一致性（按钮、卡片、表格、弹框、输入框、Tabs、Select）
- 交互状态：hover/focus/disabled/active 全覆盖
- 响应式断点：栅格布局与内容密度在 `sm/md/lg/xl` 下保持一致性
- 无障碍：键盘导航、焦点可见性、aria 属性基本检查

## 关键变更验证
- 首页“快速操作”按钮：已从手写 `glass-btn-secondary` 切换为 `Button variant="glass-secondary"`，交互与视觉一致。
- 登录页提交按钮：从原生 `<button>` 切换为 shadcn `<Button variant="glass-primary">`，加载态与禁用态保持一致。
- 图表配色：`RealtimeChart` 使用统一的 `getChartColors()`，浅/深色模式下对比无明显偏差。

## 结果与结论
- 渲染一致性：通过
- 交互状态：通过（各变体的 hover/focus/disabled/active 符合预期）
- 响应式适配：通过（主要页面布局在常见断点下稳定）
- 风格一致性：通过（与 Novara 风格保持一致）

## 后续工作
- 引入自动化视觉回归（建议：Playwright + `toHaveScreenshot()`）
- 为复杂页面（实时/历史）补充更多状态覆盖用例
- 性能指标监控（建议：Lighthouse 与 Web Vitals）