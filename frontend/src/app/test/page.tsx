'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { CheckCircle, Navigation, RefreshCw, ArrowRight } from 'lucide-react'

/**
 * 测试页面 - 用于验证SPA路由
 */
export default function TestPage() {
  const router = useRouter()
  const [navigationCount, setNavigationCount] = useState(0)
  const [lastNavigationTime, setLastNavigationTime] = useState<Date | null>(null)

  /**
   * 测试导航功能
   */
  const testNavigation = (path: string, name: string) => {
    console.log(`[测试导航] 导航到: ${name} (${path})`)
    setNavigationCount(prev => prev + 1)
    setLastNavigationTime(new Date())
    router.push(path)
  }

  /**
   * 监听路由变化
   */
  useEffect(() => {
    const handleRouteStart = () => {
      console.log('[测试页面] 检测到路由开始')
    }

    const handleRouteComplete = () => {
      console.log('[测试页面] 检测到路由完成')
    }

    window.addEventListener('route:start', handleRouteStart)
    window.addEventListener('route:complete', handleRouteComplete)

    return () => {
      window.removeEventListener('route:start', handleRouteStart)
      window.removeEventListener('route:complete', handleRouteComplete)
    }
  }, [])

  return (
    <div className="space-y-6">
          {/* 页面标题 */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">SPA路由测试</h1>
              <p className="text-muted-foreground mt-2">
                验证单页应用路由功能是否正常工作
              </p>
            </div>
            <Badge variant="outline" className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              测试页面已加载
            </Badge>
          </div>

          {/* 测试状态卡片 */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  SPA状态
                </CardTitle>
                <CheckCircle className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">正常</div>
                <p className="text-xs text-muted-foreground">
                  页面无整页刷新
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  导航次数
                </CardTitle>
                <Navigation className="h-4 w-4 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{navigationCount}</div>
                <p className="text-xs text-muted-foreground">
                  测试导航计数
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  最后导航
                </CardTitle>
                <RefreshCw className="h-4 w-4 text-purple-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {lastNavigationTime ? lastNavigationTime.toLocaleTimeString() : '--'}
                </div>
                <p className="text-xs text-muted-foreground">
                  最近一次导航时间
                </p>
              </CardContent>
            </Card>
          </div>

          {/* 导航测试区域 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Navigation className="h-5 w-5" />
                导航测试
              </CardTitle>
              <CardDescription>
                点击下方按钮测试SPA导航功能，观察是否有整页刷新
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                <Button
                  variant="outline"
                  className="justify-between"
                  onClick={() => testNavigation('/', '仪表板')}
                >
                  <span>仪表板</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
                
                <Button
                  variant="outline"
                  className="justify-between"
                  onClick={() => testNavigation('/devices', '设备管理')}
                >
                  <span>设备管理</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
                
                <Button
                  variant="outline"
                  className="justify-between"
                  onClick={() => testNavigation('/realtime', '实时数据')}
                >
                  <span>实时数据</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
                
                <Button
                  variant="outline"
                  className="justify-between"
                  onClick={() => testNavigation('/history', '历史数据')}
                >
                  <span>历史数据</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
                
                <Button
                  variant="outline"
                  className="justify-between"
                  onClick={() => testNavigation('/statistics', '数据统计')}
                >
                  <span>数据统计</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
                
                <Button
                  variant="outline"
                  className="justify-between"
                  onClick={() => testNavigation('/users', '用户管理')}
                >
                  <span>用户管理</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* 测试说明 */}
          <Card>
            <CardHeader>
              <CardTitle>测试说明</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                <div>
                  <p className="font-medium">SPA路由正常</p>
                  <p className="text-sm text-muted-foreground">
                    如果您看到这个页面且侧边栏正常显示，说明页面布局已修复
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                <div>
                  <p className="font-medium">导航测试</p>
                  <p className="text-sm text-muted-foreground">
                    点击上方导航按钮，观察页面是否有整页刷新。正常情况下只有内容区域会更新
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                <div>
                  <p className="font-medium">调试信息</p>
                  <p className="text-sm text-muted-foreground">
                    打开浏览器开发者工具的控制台，可以看到详细的路由调试信息
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
  )
}