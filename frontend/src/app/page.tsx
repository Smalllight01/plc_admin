'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'
import { Button } from "@/components/ui/button"
import { Progress } from '@/components/ui/progress'
import { useToast } from '@/components/ui/use-toast'
import { apiService } from '@/services/api'
import { DashboardStats } from '@/lib/api'
import {
  Activity,
  BarChart3,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp,
  Download,
  Settings,
  Wifi,
  WifiOff,
  HardDrive,
  Zap,
  Shield,
} from 'lucide-react'
import Link from 'next/link'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'

/**
 * 优化后的仪表板页面组件
 * 聚焦系统监控和关键指标
 */
/**
 * DashboardPage 仪表板页面
 * 布局调整：三个图表并排；移除快速操作；系统状态加长
 */
export default function DashboardPage() {
  const [stats, setStats] = useState({
    total_devices: 0,
    online_devices: 0,
    offline_devices: 0,
    data_points_last_hour: 0,
    anomalies_today: 0,
    avg_response_time: 0,
  })
  const [timeseries, setTimeseries] = useState<{ timestamp: string; data_points: number; avg_response_time: number }[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSeriesLoading, setIsSeriesLoading] = useState(true)
  const [lastUpdateTime, setLastUpdateTime] = useState(new Date())
  const [timeRange, setTimeRange] = useState<'1h' | '24h' | '7d' | '30d'>('24h')
  const [showResponseTime, setShowResponseTime] = useState(true)
  // 异常类型统计摘要（用于异常类型分布图）
  const [anomalySummary, setAnomalySummary] = useState<any>(null)
  const { toast } = useToast()

  /**
   * 加载仪表板数据
   */
  const loadDashboardData = async () => {
    try {
      setIsLoading(true)

      // 使用PostgreSQL的仪表板API
      const dashboardStats = await apiService.getDashboardStats()
      setStats(dashboardStats)
      setLastUpdateTime(new Date())

    } catch (error) {
      console.error('加载仪表板数据失败:', error)
      toast({
        title: '数据加载失败',
        description: '无法加载仪表板数据，请刷新页面重试',
        variant: 'destructive',
      })
      // 使用空数据避免页面崩溃
      setStats({
        total_devices: 0,
        online_devices: 0,
        offline_devices: 0,
        data_points_last_hour: 0,
        anomalies_today: 0,
        avg_response_time: 0,
      })
    } finally {
      setIsLoading(false)
    }
  }

  /**
   * 加载仪表板时序数据
   * @description 根据当前选择的时间范围从后端获取趋势数据
   */
  const loadTimeseriesData = async () => {
    try {
      setIsSeriesLoading(true)
      const ts = await apiService.getDashboardTimeseries(timeRange)
      setTimeseries(ts.series || [])
    } catch (error) {
      console.error('加载时序数据失败:', error)
      toast({
        title: '时序数据加载失败',
        description: '无法加载趋势数据，稍后重试',
        variant: 'destructive',
      })
      setTimeseries([])
    } finally {
      setIsSeriesLoading(false)
    }
  }

  /**
   * 加载异常类型分布数据
   * @description 调用后端异常分析接口，获取指定时间范围内各异常类型的数量
   */
  const loadAnomalyData = async () => {
    try {
      const data = await apiService.getAnomalies({ time_range: timeRange })
      const summary = data?.summary?.anomaly_types || null
      setAnomalySummary(summary)
    } catch (error) {
      console.error('加载异常类型数据失败:', error)
      // 保持已有UI不崩溃，回退为空
      setAnomalySummary(null)
    }
  }

  /**
   * 格式化时间标签
   * @param ts ISO时间字符串
   * @param range 时间范围
   * @returns 适配范围的X轴标签
   */
  const formatTimestampLabel = (ts: string, range: '1h' | '24h' | '7d' | '30d') => {
    const d = new Date(ts)
    if (range === '1h') {
      const mm = d.getMinutes().toString().padStart(2, '0')
      return `${d.getHours().toString().padStart(2, '0')}:${mm}`
    }
    if (range === '24h') {
      return `${d.getHours().toString().padStart(2, '0')}:00`
    }
    if (range === '7d' || range === '30d') {
      const m = d.getMonth() + 1
      const day = d.getDate()
      return `${m}/${day}`
    }
    return d.toLocaleString('zh-CN')
  }

  /**
   * 处理时间范围切换
   * @param value 新的时间范围
   */
  const onTimeRangeChange = (value: '1h' | '24h' | '7d' | '30d') => {
    setTimeRange(value)
  }

  /**
   * 一键扫描所有设备状态
   */
  const scanAllDevices = async () => {
    try {
      toast({
        title: '开始扫描',
        description: '正在扫描所有设备状态...',
      })

      // 这里调用设备扫描API
      await apiService.scanAllDevices()

      toast({
        title: '扫描完成',
        description: '设备状态扫描完成',
      })

      // 重新加载数据
      loadDashboardData()

    } catch (error) {
      console.error('设备扫描失败:', error)
      toast({
        title: '扫描失败',
        description: '设备状态扫描失败，请稍后重试',
        variant: 'destructive',
      })
    }
  }

  /**
   * 导出报告
   */
  const exportReport = async () => {
    try {
      toast({
        title: '生成报告',
        description: '正在生成系统状态报告...',
      })

      // 这里调用报告生成API
      await apiService.exportReport({
        type: 'dashboard',
        format: 'json'
      })

      toast({
        title: '报告生成成功',
        description: '系统状态报告已生成并下载',
      })

    } catch (error) {
      console.error('导出报告失败:', error)
      toast({
        title: '导出失败',
        description: '报告生成失败，请稍后重试',
        variant: 'destructive',
      })
    }
  }

  /**
   * 计算设备在线率
   */
  const onlineRate = stats.total_devices > 0
    ? Math.round((stats.online_devices / stats.total_devices) * 100)
    : 0

  /**
   * 计算系统健康度
   */
  const healthScore = Math.min(100, Math.round(
    (onlineRate * 0.6) +
    ((stats.avg_response_time > 0 && stats.avg_response_time < 500 ? 100 - (stats.avg_response_time / 10) : 50) * 0.3) +
    ((stats.total_devices > 0 && stats.anomalies_today === 0 ? 100 : Math.max(0, 100 - stats.anomalies_today * 10)) * 0.1)
  ))

  /**
   * 设备状态饼图数据
   */
  const deviceStatusData = [
    { name: '在线设备', value: stats.online_devices, color: '#10b981' },
    { name: '离线设备', value: stats.offline_devices, color: '#ef4444' },
  ].filter(item => item.value > 0)

  /**
   * 数据采集趋势数据（模拟）
   */
  const dataTrendData = timeseries.map(item => {
    const label = formatTimestampLabel(item.timestamp, timeRange)
    return {
      label,
      data_points: item.data_points,
      avg_response_time: item.avg_response_time,
    }
  })

  /**
   * 响应时间分布数据（模拟）
   */
  const responseTimeData = [
    { range: '0-100ms', count: Math.floor(stats.total_devices * 0.7) },
    { range: '100-300ms', count: Math.floor(stats.total_devices * 0.2) },
    { range: '300-500ms', count: Math.floor(stats.total_devices * 0.08) },
    { range: '500ms+', count: Math.floor(stats.total_devices * 0.02) },
  ].filter(item => item.count > 0)

  /**
   * 异常类型分布数据
   * @description 基于异常摘要构建图表数据
   */
  const anomalyTypeData = [
    { type: '数值突变', count: anomalySummary?.value_spike || 0 },
    { type: '数据中断', count: anomalySummary?.data_interruption || 0 },
    { type: '超范围值', count: anomalySummary?.out_of_range || 0 },
    { type: '通信错误', count: anomalySummary?.communication_error || 0 },
  ].filter(item => item.count > 0)

  /**
   * 获取健康状态颜色和图标
   */
  const getHealthStatus = (score: number) => {
    if (score >= 90) {
      return {
        color: 'text-emerald-500',
        bgColor: 'bg-emerald-500/10',
        icon: CheckCircle,
        label: '优秀',
        progressColor: 'bg-emerald-500'
      }
    } else if (score >= 70) {
      return {
        color: 'text-amber-500',
        bgColor: 'bg-amber-500/10',
        icon: Shield,
        label: '良好',
        progressColor: 'bg-amber-500'
      }
    } else {
      return {
        color: 'text-red-500',
        bgColor: 'bg-red-500/10',
        icon: AlertTriangle,
        label: '需要关注',
        progressColor: 'bg-red-500'
      }
    }
  }

  const healthStatus = getHealthStatus(healthScore)
  const HealthIcon = healthStatus.icon

  useEffect(() => {
    loadDashboardData()
    loadTimeseriesData()
    loadAnomalyData()

    // 设置定时刷新（30秒）
    const interval = setInterval(() => {
      loadDashboardData()
      loadTimeseriesData()
      loadAnomalyData()
    }, 30000)

    return () => clearInterval(interval)
  }, [timeRange])

  return (
    <div className="w-full max-w-none space-y-6 lg:space-y-8">
      {/* 页面标题 - Novara风格 */}
      <div className="animate-[fadeInUp_0.6s_ease-out_0.5s_both]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl tracking-tight text-white">系统监控仪表板</h1>
            <p className="text-sm md:text-base text-white/70 font-medium mt-1 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              最后更新: {lastUpdateTime.toLocaleTimeString('zh-CN')}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              onClick={scanAllDevices}
              disabled={isLoading}
              variant="glass-primary"
              size="default"
            >
              <Activity className={`w-4 h-4 mr-2 ${isLoading ? 'animate-pulse' : ''}`} />
              一键扫描
            </Button>
            <Button
              onClick={exportReport}
              disabled={isLoading}
              variant="glass-secondary"
              size="default"
            >
              <Download className="w-4 h-4 mr-2" />
              导出报告
            </Button>
            <Button
              onClick={loadDashboardData}
              disabled={isLoading}
              variant="ghost"
              size="icon"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </div>

      {/* 核心指标卡片 - Novara风格 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 设备总数 */}
        <Card className="p-4 hover:scale-[1.02] transition-all duration-300 animate-[fadeInUp_0.6s_ease-out_0.6s_both]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-white/70 font-medium">设备总数</p>
              <p className="text-3xl font-bold text-white mt-1">
                {isLoading ? (
                  <div className="h-8 w-16 loading-skeleton"></div>
                ) : (
                  stats.total_devices
                )}
              </p>
              <p className="text-xs text-white/50 mt-1">系统管理设备数量</p>
            </div>
            <div className="p-2 rounded-xl bg-blue-500/20 backdrop-blur ring-1 ring-blue-500/30">
              <HardDrive className="w-5 h-5 text-blue-400" />
            </div>
          </div>
        </Card>

        {/* 在线设备 */}
        <Card className="p-4 hover:scale-[1.02] transition-all duration-300 animate-[fadeInUp_0.6s_ease-out_0.7s_both]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-white/70 font-medium">在线设备</p>
              <p className="text-3xl font-bold text-emerald-400 mt-1">
                {isLoading ? (
                  <div className="h-8 w-16 loading-skeleton"></div>
                ) : (
                  stats.online_devices
                )}
              </p>
              <p className="text-xs text-white/50 mt-1">在线率: {onlineRate}%</p>
            </div>
            <div className="p-2 rounded-xl bg-emerald-500/20 backdrop-blur ring-1 ring-emerald-500/30">
              <Wifi className="w-5 h-5 text-emerald-400" />
            </div>
          </div>
        </Card>

        {/* 数据采集率 */}
        <Card className="p-4 hover:scale-[1.02] transition-all duration-300 animate-[fadeInUp_0.6s_ease-out_0.8s_both]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-white/70 font-medium">数据采集率</p>
              <p className="text-3xl font-bold text-cyan-400 mt-1">
                {isLoading ? (
                  <div className="h-8 w-16 loading-skeleton"></div>
                ) : (
                  stats.data_points_last_hour.toLocaleString()
                )}
              </p>
              <p className="text-xs text-white/50 mt-1">过去1小时数据点</p>
            </div>
            <div className="p-2 rounded-xl bg-cyan-500/20 backdrop-blur ring-1 ring-cyan-500/30">
              <BarChart3 className="w-5 h-5 text-cyan-400" />
            </div>
          </div>
        </Card>

        {/* 系统健康度 */}
        <Card className="p-4 hover:scale-[1.02] transition-all duration-300 animate-[fadeInUp_0.6s_ease-out_0.9s_both]">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-sm text-white/70 font-medium">系统健康度</p>
              <div className="flex items-center gap-2 mt-1">
                <p className={`text-3xl font-bold ${
                  healthScore >= 90 ? 'text-emerald-400' :
                  healthScore >= 70 ? 'text-amber-400' : 'text-red-400'
                }`}>
                  {isLoading ? (
                    <div className="h-8 w-16 loading-skeleton"></div>
                  ) : (
                    healthScore
                  )}
                </p>
                <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                  healthScore >= 90 ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/30' :
                  healthScore >= 70 ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/30' :
                  'bg-red-500/20 text-red-300 ring-1 ring-red-500/30'
                }`}>
                  {healthStatus.label}
                </div>
              </div>
              <div className="mt-2 h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    healthScore >= 90 ? 'bg-emerald-400' :
                    healthScore >= 70 ? 'bg-amber-400' : 'bg-red-400'
                  }`}
                  style={{ width: `${healthScore}%` }}
                ></div>
              </div>
            </div>
            <div className={`p-2 rounded-xl ml-2 ${
              healthScore >= 90 ? 'bg-emerald-500/20 ring-1 ring-emerald-500/30' :
              healthScore >= 70 ? 'bg-amber-500/20 ring-1 ring-amber-500/30' :
              'bg-red-500/20 ring-1 ring-red-500/30'
            }`}>
              <HealthIcon className={`w-5 h-5 ${
                healthScore >= 90 ? 'text-emerald-400' :
                healthScore >= 70 ? 'text-amber-400' : 'text-red-400'
              }`} />
            </div>
          </div>
        </Card>
      </div>

      {/* 监控图表区域 - Novara风格（三个图表并排） */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* 设备状态分布 */}
        <Card className="p-6 hover:scale-[1.01] transition-all duration-300 animate-[fadeInUp_0.6s_ease-out_1.0s_both]">
          <CardHeader className="flex flex-row items-center gap-2 p-0 mb-4">
            <Activity className="w-5 h-5 text-emerald-400" />
            <CardTitle className="text-lg font-semibold text-white">设备状态分布</CardTitle>
          </CardHeader>
          <CardDescription className="text-sm text-white/60 mb-6">当前设备在线/离线状态</CardDescription>
          <div className="h-64">
            {deviceStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={deviceStatusData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value, percent }) => `${name}: ${value} (${(percent * 100).toFixed(0)}%)`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {deviceStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(39, 39, 42, 0.95)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '8px',
                      backdropFilter: 'blur(10px)'
                    }}
                    labelStyle={{ color: '#fff' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-white/50">
                暂无设备数据
              </div>
            )}
          </div>
        </Card>

        {/* 数据采集趋势 */}
        <Card className="p-6 hover:scale-[1.01] transition-all duration-300 animate-[fadeInUp_0.6s_ease-out_1.1s_both]">
          <CardHeader className="flex flex-row items-center gap-2 p-0 mb-4">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            <CardTitle className="text-lg font-semibold text-white">
              {timeRange === '1h' && '1小时数据采集趋势'}
              {timeRange === '24h' && '24小时数据采集趋势'}
              {timeRange === '7d' && '7天数据采集趋势'}
              {timeRange === '30d' && '30天数据采集趋势'}
            </CardTitle>
          </CardHeader>
          <CardDescription className="text-sm text-white/60 mb-6">
            数据点与平均响应时间趋势（可切换范围）
          </CardDescription>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <span className="text-sm text-white/70">显示响应时间</span>
              <Switch checked={showResponseTime} onCheckedChange={setShowResponseTime} />
            </div>
            <div className="w-40">
              <Select value={timeRange} onValueChange={(val) => onTimeRangeChange(val as '1h' | '24h' | '7d' | '30d')}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white">
                  <SelectValue placeholder="选择时间范围" />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 text-white border-white/10">
                  <SelectItem value="1h">近1小时</SelectItem>
                  <SelectItem value="24h">近24小时</SelectItem>
                  <SelectItem value="7d">近7天</SelectItem>
                  <SelectItem value="30d">近30天</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dataTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.1)" />
                <XAxis dataKey="label" stroke="rgba(255, 255, 255, 0.6)" />
                <YAxis yAxisId="left" stroke="rgba(255, 255, 255, 0.6)" />
                <YAxis yAxisId="right" orientation="right" stroke="rgba(255, 255, 255, 0.6)" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(39, 39, 42, 0.95)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '8px',
                    backdropFilter: 'blur(10px)'
                  }}
                  labelStyle={{ color: '#fff' }}
                />
                <Line
                  type="monotone"
                  dataKey="data_points"
                  yAxisId="left"
                  stroke="#06b6d4"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="avg_response_time"
                  yAxisId="right"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={false}
                  hide={!showResponseTime}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        {/* 异常类型分布 */}
        <Card className="p-6 hover:scale-[1.01] transition-all duration-300 animate-[fadeInUp_0.6s_ease-out_1.2s_both]">
          <CardHeader className="flex flex-row items-center gap-2 p-0 mb-4">
            <AlertTriangle className="w-5 h-5 text-emerald-400" />
            <CardTitle className="text-lg font-semibold text-white">异常类型分布</CardTitle>
          </CardHeader>
          <CardDescription className="text-sm text-white/60 mb-6">最近时段异常类型分布</CardDescription>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={anomalyTypeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.1)" />
                <XAxis dataKey="type" stroke="rgba(255, 255, 255, 0.6)" />
                <YAxis stroke="rgba(255, 255, 255, 0.6)" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(39, 39, 42, 0.95)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '8px',
                    backdropFilter: 'blur(10px)'
                  }}
                  labelStyle={{ color: '#fff' }}
                />
                <Bar dataKey="count" fill="#ef4444" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* 异常类型分布和快速操作 - 已移除（隐藏整块） */}
      <div className="hidden">
        {/* 异常类型分布 */}
        <Card className="lg:col-span-2 p-6 hover:scale-[1.01] transition-all duration-300 animate-[fadeInUp_0.6s_ease-out_1.2s_both]">
          <CardHeader className="flex flex-row items-center gap-2 p-0 mb-4">
            <AlertTriangle className="w-5 h-5 text-emerald-400" />
            <CardTitle className="text-lg font-semibold text-white">异常类型分布</CardTitle>
          </CardHeader>
          <CardDescription className="text-sm text-white/60 mb-6">最近时段异常类型分布</CardDescription>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={anomalyTypeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.1)" />
                <XAxis dataKey="type" stroke="rgba(255, 255, 255, 0.6)" />
                <YAxis stroke="rgba(255, 255, 255, 0.6)" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(39, 39, 42, 0.95)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '8px',
                    backdropFilter: 'blur(10px)'
                  }}
                  labelStyle={{ color: '#fff' }}
                />
                <Bar dataKey="count" fill="#ef4444" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* 快速操作面板 */}
        <Card className="p-6 hover:scale-[1.01] transition-all duration-300 animate-[fadeInUp_0.6s_ease-out_1.3s_both]">
          <CardHeader className="flex flex-row items-center gap-2 p-0 mb-4">
            <Zap className="w-5 h-5 text-emerald-400" />
            <CardTitle className="text-lg font-semibold text-white">快速操作</CardTitle>
          </CardHeader>
          <CardDescription className="text-sm text-white/60 mb-6">常用系统操作</CardDescription>
          <div className="space-y-3">
            <Link href="/statistics" className="block">
              <Button variant="glass-secondary" size="default" className="w-full justify-start">
                <BarChart3 className="w-4 h-4 mr-2" />
                数据统计分析
              </Button>
            </Link>

            <Link href="/devices" className="block">
              <Button variant="glass-secondary" size="default" className="w-full justify-start">
                <HardDrive className="w-4 h-4 mr-2" />
                设备管理
              </Button>
            </Link>

            <Link href="/realtime" className="block">
              <Button variant="glass-secondary" size="default" className="w-full justify-start">
                <Activity className="w-4 h-4 mr-2" />
                实时监控
              </Button>
            </Link>

            <Link href="/anomalies" className="block">
              <Button variant="glass-secondary" size="default" className="w-full justify-start">
                <AlertTriangle className="w-4 h-4 mr-2" />
                异常处理
              </Button>
            </Link>

            <Link href="/settings" className="block">
              <Button variant="glass-secondary" size="default" className="w-full justify-start">
                <Settings className="w-4 h-4 mr-2" />
                系统设置
              </Button>
            </Link>
          </div>
        </Card>

      </div>

      {/* 实时动态信息栏 - Novara风格（系统状态拉长） */}
      <Card className="p-8 min-h-[140px] hover:scale-[1.01] transition-all duration-300 animate-[fadeInUp_0.6s_ease-out_1.4s_both]">
        <CardHeader className="flex flex-row items-center gap-2 p-0 mb-6">
          <Activity className="w-5 h-5 text-emerald-400" />
          <CardTitle className="text-lg font-semibold text-white">系统状态</CardTitle>
        </CardHeader>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${
              stats.anomalies_today === 0 ? 'bg-emerald-500' : 'bg-red-500'
            } animate-pulse`}></div>
            <span className="text-sm text-white/80">
              今日异常: {stats.anomalies_today} 条
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${
              stats.avg_response_time > 0 && stats.avg_response_time < 500 ? 'bg-emerald-500' : 'bg-amber-500'
            } animate-pulse`}></div>
            <span className="text-sm text-white/80">
              平均响应时间: {stats.avg_response_time.toFixed(0)}ms
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-sm text-white/80">
              系统运行正常
            </span>
          </div>
        
      </div>
      </Card>
    </div>
  )
}