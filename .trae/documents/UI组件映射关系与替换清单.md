# PLC管理系统 UI组件映射关系与替换清单

## 1. 组件映射总览

### 1.1 已集成的shadcn组件状态
✅ **已完全集成** - 可直接使用，样式已适配Novara风格
🔄 **部分集成** - 需要样式调整或功能扩展
❌ **待集成** - 需要全新集成或替换

### 1.2 映射关系表

#### 基础组件类
| 现有实现 | shadcn对应组件 | 集成状态 | 样式适配要求 | 替换优先级 |
|---------|---------------|----------|-------------|------------|
| `glass-btn-*` 类按钮 | Button | ✅ | 使用glass、glass-primary、glass-secondary变体 | P0 |
| `neumorphic-card` 卡片 | Card | ✅ | 已集成glass-card风格 | P0 |
| 原生 `<input>` | Input | ✅ | 直接替换，保持focus ring效果 | P0 |
| 原生 `<textarea>` | Textarea | ✅ | 保持边框和背景一致性 | P1 |
| 自定义标签 | Badge | ✅ | 颜色映射到accent色系 | P1 |
| 自定义开关 | Switch | ✅ | 保持绿色主题色 | P2 |
| 自定义复选框 | Checkbox | ✅ | 保持勾选动画 | P2 |
| 自定义滑块 | Slider | ✅ | 样式已适配 | P2 |

#### 交互组件类
| 现有实现 | shadcn对应组件 | 集成状态 | 样式适配要求 | 替换优先级 |
|---------|---------------|----------|-------------|------------|
| 自定义模态框 | Dialog | ✅ | 应用玻璃拟态背景 | P0 |
| 自定义下拉菜单 | Select | ✅ | 保持下拉列表玻璃效果 | P0 |
| 自定义标签页 | Tabs | ✅ | 统一尺寸和颜色变量 | P1 |
| 自定义提示框 | Tooltip | ✅ | 应用玻璃背景效果 | P2 |
| 自定义警告框 | Alert | ✅ | 保持图标和颜色一致性 | P2 |
| 进度指示器 | Progress | ✅ | 保持绿色主题色 | P2 |
| 滚动区域 | ScrollArea | ✅ | 自定义滚动条样式 | P3 |

#### 数据展示组件类
| 现有实现 | shadcn对应组件 | 集成状态 | 样式适配要求 | 替换优先级 |
|---------|---------------|----------|-------------|------------|
| 自定义表格 | Table | ✅ | 保持hover和selected状态 | P0 |
| 图表组件 | Chart | ✅ | 基于Recharts的封装 | P1 |
| 加载骨架 | Skeleton | ✅ | 保持渐变动画效果 | P2 |
| 标签页内容 | TabsContent | ✅ | 保持切换动画 | P2 |

#### 反馈组件类
| 现有实现 | shadcn对应组件 | 集成状态 | 样式适配要求 | 替换优先级 |
|---------|---------------|----------|-------------|------------|
| Toast通知 | Toast | ✅ | 集成Sonner通知系统 | P1 |
| 表单验证 | Form | 🔄 | 需要集成Zod验证 | P2 |
| 标签组件 | Label | ✅ | 保持字体和颜色一致性 | P1 |

## 2. 详细替换清单

### 2.1 第一阶段替换清单（P0优先级）

#### Button组件替换
```tsx
// ❌ 现有实现
<button className="glass-btn-primary">主要按钮</button>
<button className="glass-btn-secondary">次要按钮</button>
<button className="glass-btn-outline">边框按钮</button>

// ✅ 替换为
<Button variant="glass-primary">主要按钮</Button>
<Button variant="glass-secondary">次要按钮</Button>
<Button variant="outline">边框按钮</Button>
```

#### Card组件替换
```tsx
// ❌ 现有实现
<div className="neumorphic-card p-6">
  <h3 className="text-lg font-semibold text-white mb-2">卡片标题</h3>
  <p className="text-white/60">卡片内容</p>
</div>

// ✅ 替换为
<Card>
  <CardHeader>
    <CardTitle>卡片标题</CardTitle>
    <CardDescription>卡片描述</CardDescription>
  </CardHeader>
  <CardContent>
    <p>卡片内容</p>
  </CardContent>
</Card>
```

#### Input组件替换
```tsx
// ❌ 现有实现
<input 
  type="text" 
  className="bg-surface-light border border-border rounded-lg px-4 py-2 text-white"
  placeholder="请输入内容"
/>

// ✅ 替换为
<Input 
  placeholder="请输入内容"
  className="bg-background"
/>
```

#### Dialog组件替换
```tsx
// ❌ 现有实现
<div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50">
  <div className="glass-card p-6 mx-auto mt-20 max-w-md">
    <!-- 模态框内容 -->
  </div>
</div>

// ✅ 替换为
<Dialog>
  <DialogContent className="glass-card">
    <DialogHeader>
      <DialogTitle>模态框标题</DialogTitle>
      <DialogDescription>模态框描述</DialogDescription>
    </DialogHeader>
    {/* 模态框内容 */}
  </DialogContent>
</Dialog>
```

### 2.2 第二阶段替换清单（P1优先级）

#### Table组件替换
```tsx
// ❌ 现有实现
<table className="w-full">
  <thead className="bg-surface-light">
    <tr>
      <th className="text-left p-4 text-white">列标题</th>
    </tr>
  </thead>
  <tbody>
    <tr className="border-b border-border hover:bg-surface-light/50">
      <td className="p-4 text-white">单元格内容</td>
    </tr>
  </tbody>
</table>

// ✅ 替换为
<Table>
  <TableHeader>
    <TableRow>
      <TableHead>列标题</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    <TableRow>
      <TableCell>单元格内容</TableCell>
    </TableRow>
  </TableBody>
</Table>
```

#### Select组件替换
```tsx
// ❌ 现有实现
<div className="relative">
  <button className="glass-btn-secondary w-full text-left">
    选择选项
  </button>
  <div className="absolute top-full left-0 right-0 glass-card mt-1 hidden">
    <div className="p-2 hover:bg-white/10 cursor-pointer">选项1</div>
    <div className="p-2 hover:bg-white/10 cursor-pointer">选项2</div>
  </div>
</div>

// ✅ 替换为
<Select>
  <SelectTrigger className="w-full">
    <SelectValue placeholder="选择选项" />
  </SelectTrigger>
  <SelectContent>
    <SelectItem value="option1">选项1</SelectItem>
    <SelectItem value="option2">选项2</SelectItem>
  </SelectContent>
</Select>
```

#### Badge组件替换
```tsx
// ❌ 现有实现
<span className="px-2 py-1 bg-accent/20 text-accent text-xs rounded-full">
  标签文本
</span>

// ✅ 替换为
<Badge variant="secondary">标签文本</Badge>
```

### 2.3 第三阶段替换清单（P2优先级）

#### Tabs组件替换
```tsx
// ❌ 现有实现
<div className="flex border-b border-border">
  <button className="px-4 py-2 text-white border-b-2 border-accent">
    标签1
  </button>
  <button className="px-4 py-2 text-white/60 hover:text-white">
    标签2
  </button>
</div>

// ✅ 替换为
<Tabs defaultValue="tab1" className="w-full">
  <TabsList className="grid w-full grid-cols-2">
    <TabsTrigger value="tab1">标签1</TabsTrigger>
    <TabsTrigger value="tab2">标签2</TabsTrigger>
  </TabsList>
  <TabsContent value="tab1">
    标签1内容
  </TabsContent>
  <TabsContent value="tab2">
    标签2内容
  </TabsContent>
</Tabs>
```

#### Alert组件替换
```tsx
// ❌ 现有实现
<div className="glass-card border-l-4 border-yellow-500 p-4">
  <div className="flex items-center">
    <AlertTriangle className="w-5 h-5 text-yellow-500 mr-3" />
    <span className="text-white">警告信息</span>
  </div>
</div>

// ✅ 替换为
<Alert>
  <AlertTriangle className="h-4 w-4" />
  <AlertTitle>警告</AlertTitle>
  <AlertDescription>警告信息</AlertDescription>
</Alert>
```

#### Progress组件替换
```tsx
// ❌ 现有实现
<div className="w-full bg-surface-light rounded-full h-2">
  <div className="bg-accent h-2 rounded-full" style={{width: '60%'}}></div>
</div>

// ✅ 替换为
<Progress value={60} className="w-full" />
```

## 3. 页面级替换计划

### 3.1 登录页面（Phase 1）
**文件**: `src/app/login/page.tsx`
**替换组件**: Button、Card、Input、Label
**预计时间**: 1天

#### 替换前代码片段：
```tsx
<form onSubmit={handleSubmit}>
  <div className="space-y-4">
    <div>
      <label className="block text-sm font-medium text-white/80 mb-2">
        用户名
      </label>
      <input
        type="text"
        className="w-full px-4 py-3 bg-surface-light border border-border rounded-lg text-white"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
      />
    </div>
    <button 
      type="submit"
      className="w-full glass-btn-primary py-3"
      disabled={isLoading}
    >
      {isLoading ? '登录中...' : '登录'}
    </button>
  </div>
</form>
```

#### 替换后代码片段：
```tsx
<Card className="w-full max-w-md">
  <CardHeader>
    <CardTitle>用户登录</CardTitle>
    <CardDescription>请输入您的登录凭据</CardDescription>
  </CardHeader>
  <CardContent>
    <form onSubmit={handleSubmit}>
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="username">用户名</Label>
          <Input
            id="username"
            type="text"
            placeholder="请输入用户名"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
        <Button 
          type="submit" 
          className="w-full"
          disabled={isLoading}
        >
          {isLoading ? '登录中...' : '登录'}
        </Button>
      </div>
    </form>
  </CardContent>
</Card>
```

### 3.2 仪表板页面（Phase 1）
**文件**: `src/app/page.tsx`
**替换组件**: Button、Card、Badge、Progress
**预计时间**: 2天

### 3.3 设备管理页面（Phase 2）
**文件**: `src/app/devices/page.tsx`
**替换组件**: Table、Dialog、Select、Tabs
**预计时间**: 3天

### 3.4 统计页面（Phase 3）
**文件**: `src/app/statistics/page.tsx`
**替换组件**: Chart、Tabs、Select、Alert
**预计时间**: 3天

### 3.5 实时数据页面（Phase 3）
**文件**: `src/app/realtime/[id]/page.tsx`
**替换组件**: Chart、Table、Badge、Alert
**预计时间**: 3天

### 3.6 历史数据页面（Phase 3）
**文件**: `src/app/history/page.tsx`
**替换组件**: Table、Select、DatePicker、Alert
**预计时间**: 3天

## 4. 样式适配细节

### 4.1 色彩映射表
| 现有色彩类 | shadcn变量 | 色彩值 | 使用场景 |
|-----------|-----------|--------|----------|
| `text-accent` | `--accent-foreground` | `0 0% 100%` | 强调文字 |
| `bg-accent` | `--accent` | `160 84% 39%` | 强调背景 |
| `text-white/60` | `--muted-foreground` | `0 0% 65%` | 次要文字 |
| `bg-surface-light` | `--card` | `rgba(39, 39, 42, 0.8)` | 卡片背景 |
| `border-border` | `--border` | `0 0% 20%` | 边框颜色 |

### 4.2 动画效果保持
```css
/* 现有动画类映射 */
.animate-fadeInUp    -> 保持使用
.animate-fadeInDown  -> 保持使用  
.animate-fadeInLeft  -> 保持使用
.animate-fadeInRight -> 保持使用
.hover:scale-=[1.01] -> hover:-translate-y-1
.transition-all      -> 保持使用
```

### 4.3 玻璃拟态效果
```css
/* 玻璃卡片效果 */
.glass-card {
  @apply rounded-3xl bg-card backdrop-blur-sm border border-white/10 shadow-lg;
}

/* 玻璃按钮效果 */
.glass-btn {
  @apply bg-white/10 backdrop-blur-sm border border-white/20 text-white;
}

.glass-btn-primary {
  @apply bg-accent/20 backdrop-blur-sm border border-accent/30 text-accent;
}

.glass-btn-secondary {
  @apply bg-white/5 backdrop-blur-sm border border-white/10 text-white/90;
}
```

## 5. 测试检查清单

### 5.1 视觉一致性检查
- [ ] 色彩一致性：所有颜色使用CSS变量
- [ ] 圆角一致性：统一使用--radius变量
- [ ] 阴影一致性：使用统一的shadow系统
- [ ] 间距一致性：使用Tailwind间距系统
- [ ] 字体一致性：保持字体层级系统

### 5.2 交互状态检查
- [ ] Hover状态：所有可交互元素都有hover效果
- [ ] Focus状态：焦点环效果统一
- [ ] Active状态：按压效果一致
- [ ] Disabled状态：禁用样式统一
- [ ] Loading状态：加载状态显示正确

### 5.3 响应式检查
- [ ] 移动端断点(390px)：布局正常
- [ ] 平板断点(768px)：布局正常  
- [ ] 桌面断点(1024px)：布局正常
- [ ] 大屏断点(1440px)：布局正常
- [ ] 触摸目标：移动端触摸区域足够大

### 5.4 功能完整性检查
- [ ] 表单功能：所有表单可以正常提交
- [ ] 按钮功能：所有按钮点击有响应
- [ ] 导航功能：页面跳转正常
- [ ] 数据加载：异步数据加载正常
- [ ] 错误处理：错误提示显示正常

通过详细的组件映射关系和替换清单，我们可以确保重构过程的系统性和完整性，保证在替换过程中不遗漏任何组件，同时保持视觉和交互的一致性。