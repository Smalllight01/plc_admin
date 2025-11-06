'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { AuthGuard } from '@/components/auth/auth-guard'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ScatterChart,
  Scatter
} from 'recharts'
import {
  BarChart3,
  TrendingUp,
  Activity,
  Clock,
  AlertTriangle,
  RefreshCw,
  Download,
  Filter,
  Search,
  ChevronLeft,
  ChevronRight,
  Monitor,
  HardDrive,
  CheckCircle,
  FileText,
  Calendar,
  Zap,
  Target,
  Brain,
  Eye,
  Settings,
  Share2,
  Database,
  Layers,
  Globe,
  Cpu,
  Network,
  TrendingDown,
  Shield,
} from 'lucide-react'
import { toast } from 'sonner'

import { dataService, deviceService, groupService } from '@/services/api'
import { StatisticsData, Device, Group, StatisticsQueryParams } from '@/lib/api'
import { useAuthStore } from '@/store/auth'
import { performanceService } from '@/services/performanceService'

/**
 * 专业统计分析平台组件
 * 提供全面的数据分析功能和可视化展示
 */
export default function StatisticsPage() {
  // 状态管理
  const [loading, setLoading] = useState(false)
  const [statistics, setStatistics] = useState<StatisticsData[]>([])
  const [devices, setDevices] = useState<Device[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [selectedDevice, setSelectedDevice] = useState<string>('all')
  const [selectedGroup, setSelectedGroup] = useState<string>('all')
  const [timeRange, setTimeRange] = useState<'10m' | '30m' | '1h' | '24h' | '7d' | '30d'>('24h')
  const [error, setError] = useState<string | null>(null)

  // 高级筛选状态
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [dataQualityFilter, setDataQualityFilter] = useState<string>('all')
  const [performanceFilter, setPerformanceFilter] = useState<string>('all')

  // 分析功能状态
  const [analysisMode, setAnalysisMode] = useState<'overview' | 'exploration' | 'anomaly' | 'performance' | 'trends' | 'comparison'>('overview')
  const [anomalyLoading, setAnomalyLoading] = useState(false)
  const [anomalyData, setAnomalyData] = useState<any>(null)
  const [performanceData, setPerformanceData] = useState<any>(null)
  const [trends, setTrends] = useState<any[]>([])

  // 报告生成状态
  const [isGeneratingReport, setIsGeneratingReport] = useState(false)

  const { user, isAuthenticated, token } = useAuthStore()

  /**
   * 获取统计数据
   */
  const fetchStatistics = async () => {
    try {
      setLoading(true)
      setError(null)

      const params: StatisticsQueryParams = {
        time_range: timeRange
      }

      if (selectedDevice !== 'all') {
        params.device_id = parseInt(selectedDevice)
      }

      if (selectedGroup !== 'all') {
        params.group_id = parseInt(selectedGroup)
      }

      const data = await dataService.getStatistics(params)
      setStatistics(data || [])

    } catch (error: any) {
      console.error('获取统计数据失败:', error)
      const errorMessage = error.response?.data?.detail?.error || error.message || '获取统计数据失败'
      setError(errorMessage)
      setStatistics([])
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  /**
   * 获取异常分析数据
   */
  const fetchAnomalies = async () => {
    try {
      setAnomalyLoading(true)

      const params: any = {
        time_range: timeRange
      }

      if (selectedDevice !== 'all') {
        params.device_id = parseInt(selectedDevice)
      }

      if (selectedGroup !== 'all') {
        params.group_id = parseInt(selectedGroup)
      }

      const data = await dataService.getAnomalies(params)
      setAnomalyData(data || { anomalies: [], summary: {} })

    } catch (error: any) {
      console.error('获取异常分析数据失败:', error)
      const errorMessage = error.response?.data?.detail?.error || error.message || '获取异常分析数据失败'
      setAnomalyData({ anomalies: [], summary: {} })
      toast.error(errorMessage)
    } finally {
      setAnomalyLoading(false)
    }
  }

  /**
   * 获取性能分析数据
   */
  const fetchPerformanceData = async () => {
    try {
      const params = {
        hours: timeRangeToHours(timeRange),
        ...(selectedGroup !== 'all' && { group_id: parseInt(selectedGroup) })
      }

      const response = await performanceService.getPerformanceOverview(params)

      if (response.success) {
        setPerformanceData(response.data)
      } else {
        toast.error(response.message || '加载性能数据失败')
      }
    } catch (error: any) {
      console.error('获取性能概览失败:', error)
      toast.error('获取性能数据失败')
    }
  }

  /**
   * 获取趋势数据
   */
  const fetchTrendsData = async () => {
    try {
      const params = {
        hours: timeRangeToHours(timeRange),
        interval: Math.max(1, Math.floor(timeRangeToHours(timeRange) / 24)),
        ...(selectedGroup !== 'all' && { group_id: parseInt(selectedGroup) }),
        ...(selectedDevice !== 'all' && { device_id: parseInt(selectedDevice) })
      }

      const response = await performanceService.getPerformanceTrends(params)

      if (response.success) {
        setTrends(response.data?.trends || [])
      } else {
        toast.error(response.message || '加载趋势数据失败')
      }
    } catch (error: any) {
      console.error('获取性能趋势数据失败:', error)
      setTrends([])
    }
  }

  /**
   * 获取设备列表
   */
  const fetchDevices = async (retryCount = 0) => {
    try {
      const response = await deviceService.getDevices({ page_size: 1000 })
      setDevices(response.data || [])
    } catch (error: any) {
      console.error('获取设备列表失败:', error)
      setDevices([])

      if (retryCount < 3 && (error.code === 'NETWORK_ERROR' || error.response?.status >= 500)) {
        setTimeout(() => fetchDevices(retryCount + 1), 1000 * (retryCount + 1))
      } else {
        toast.error('获取设备列表失败，请刷新页面重试')
      }
    }
  }

  /**
   * 获取分组列表
   */
  const fetchGroups = async (retryCount = 0) => {
    try {
      const response = await groupService.getGroups({ page_size: 1000 })
      setGroups(response.data || [])
    } catch (error: any) {
      console.error('获取分组列表失败:', error)
      setGroups([])

      if (retryCount < 3 && (error.code === 'NETWORK_ERROR' || error.response?.status >= 500)) {
        setTimeout(() => fetchGroups(retryCount + 1), 1000 * (retryCount + 1))
      } else {
        toast.error('获取分组列表失败，请刷新页面重试')
      }
    }
  }

  /**
   * 生成分析报告
   */
  const generateReport = async (reportType: string) => {
    try {
      setIsGeneratingReport(true)

      toast.loading(`正在生成${reportType}报告...`)

      // 调用报告生成API
      await dataService.generateReport({
        type: reportType,
        time_range: timeRange,
        device_id: selectedDevice !== 'all' ? parseInt(selectedDevice) : undefined,
        group_id: selectedGroup !== 'all' ? parseInt(selectedGroup) : undefined,
        analysis_mode: analysisMode
      })

      toast.success(`${reportType}报告已生成并下载`)

    } catch (error: any) {
      console.error('生成报告失败:', error)
      toast.error('报告生成失败，请稍后重试')
    } finally {
      setIsGeneratingReport(false)
    }
  }

  /**
   * 导出数据
   */
  const exportStatistics = () => {
    try {
      const csvContent = generateCSV(statistics)
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', `statistics_${timeRange}_${new Date().toISOString().split('T')[0]}.csv`)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      toast.success('统计数据导出成功')
    } catch (error) {
      console.error('导出失败:', error)
      toast.error('导出失败')
    }
  }

  /**
   * 生成CSV内容
   */
  const generateCSV = (data: StatisticsData[]): string => {
    const headers = ['设备ID', '设备名称', '总数据点', '地址数量', 'PLC类型', '时间范围', '开始时间']
    const rows = data.map(item => [
      item.device_id,
      item.device_name,
      item.statistics?.total_points || 0,
      Object.keys(item.statistics?.addresses || {}).length,
      item.plc_type,
      item.time_range,
      item.start_time || 'N/A'
    ])

    return [headers, ...rows].map(row => row.join(',')).join('\n')
  }

  /**
   * 获取时间范围显示文本
   */
  const getTimeRangeText = (range: string): string => {
    const timeRangeMap = {
      '10m': '最近10分钟',
      '30m': '最近30分钟',
      '1h': '最近1小时',
      '24h': '最近24小时',
      '7d': '最近7天',
      '30d': '最近30天'
    }
    return timeRangeMap[range as keyof typeof timeRangeMap] || range
  }

  /**
   * 将时间范围转换为小时数
   */
  const timeRangeToHours = (range: string): number => {
    switch (range) {
      case '10m': return 0.17
      case '30m': return 0.5
      case '1h': return 1
      case '24h': return 24
      case '7d': return 168
      case '30d': return 720
      default: return 24
    }
  }

  /**
   * 计算总体统计
   */
  const calculateOverallStats = () => {
    if (statistics.length === 0) {
      return {
        totalPoints: 0,
        avgSuccessRate: 0,
        activeDevices: 0,
        totalDevices: 0
      }
    }

    const totalPoints = statistics.reduce((sum, item) => sum + (item.statistics?.total_points || 0), 0)
    const activeDevices = statistics.filter(item => (item.statistics?.total_points || 0) > 0).length
    const avgSuccessRate = statistics.length > 0 ? activeDevices / statistics.length : 0
    const totalDevices = statistics.length

    return {
      totalPoints,
      avgSuccessRate,
      activeDevices,
      totalDevices
    }
  }

  /**
   * 准备图表数据
   */
  const prepareChartData = () => {
    return statistics.map(item => ({
      name: item.device_name,
      device_id: item.device_id,
      total_points: item.statistics?.total_points || 0,
      address_count: Object.keys(item.statistics?.addresses || {}).length,
      plc_type: item.plc_type
    }))
  }

  /**
   * 准备饼图数据
   */
  const preparePieData = () => {
    const overallStats = calculateOverallStats()
    return [
      {
        name: '活跃设备',
        value: overallStats.activeDevices,
        color: '#10b981'
      },
      {
        name: '非活跃设备',
        value: overallStats.totalDevices - overallStats.activeDevices,
        color: '#ef4444'
      }
    ]
  }

  /**
   * 过滤统计数据
   */
  const filteredStatistics = useMemo(() => {
    let filtered = [...statistics]

    // 搜索过滤
    if (searchTerm) {
      filtered = filtered.filter(item =>
        item.device_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.plc_type.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // 数据质量过滤
    if (dataQualityFilter !== 'all') {
      filtered = filtered.filter(item => {
        const points = item.statistics?.total_points || 0
        switch (dataQualityFilter) {
          case 'high':
            return points >= 100
          case 'medium':
            return points >= 10 && points < 100
          case 'low':
            return points < 10
          default:
            return true
        }
      })
    }

    return filtered
  }, [statistics, searchTerm, dataQualityFilter])

  const overallStats = calculateOverallStats()
  const chartData = prepareChartData()
  const pieData = preparePieData()

  // 页面加载时获取数据
  useEffect(() => {
    fetchDevices()
    fetchGroups()
  }, [])

  // 当筛选条件变化时重新获取数据
  useEffect(() => {
    // 始终加载统计、异常与性能概览，保证概览KPI可用
    fetchStatistics()
    fetchAnomalies()
    fetchPerformanceData()
    if (analysisMode === 'trends') {
      fetchTrendsData()
    }
  }, [selectedDevice, selectedGroup, timeRange, analysisMode])

  return (
        <div className="w-full max-w-none space-y-6 lg:space-y-8">
      {/* 页面标题 - Novara风格 */}
      <div className="animate-[fadeInUp_0.6s_ease-out_0.5s_both]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl tracking-tight text-white">数据统计分析平台</h1>
            <p className="text-sm md:text-base text-white/70 font-medium mt-1">专业的PLC数据分析与洞察</p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              onClick={() => generateReport('comprehensive')}
              disabled={isGeneratingReport}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors"
            >
              <FileText className={`w-4 h-4 mr-2 ${isGeneratingReport ? 'animate-pulse' : ''}`} />
              生成报告
            </Button>
            <Button
              onClick={exportStatistics}
              disabled={loading || statistics.length === 0}
              variant="glass-secondary"
            >
              <Download className="w-4 h-4 mr-2" />
              导出数据
            </Button>
            <Button
              onClick={() => {
                // 刷新时同步统计、异常与性能概览
                fetchStatistics()
                fetchAnomalies()
                fetchPerformanceData()
                if (analysisMode === 'trends') {
                  fetchTrendsData()
                }
              }}
              disabled={loading}
              className="text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </div>

      {/* 智能筛选面板 - Novara风格 */}
      <div className="animate-[fadeInUp_0.6s_ease-out_0.6s_both]">
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-500/20 backdrop-blur ring-1 ring-blue-500/30">
                <Filter className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">智能筛选</h3>
                <p className="text-sm text-white/60">选择分析维度和范围</p>
              </div>
            </div>

            <Button
              variant="glass-secondary"
              size="sm"
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            >
              <Settings className="w-4 h-4 mr-2" />
              高级筛选
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* 时间范围选择 */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-white/80">时间范围</label>
                <Select value={timeRange} onValueChange={(value: any) => setTimeRange(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10m">最近10分钟</SelectItem>
                    <SelectItem value="30m">最近30分钟</SelectItem>
                    <SelectItem value="1h">最近1小时</SelectItem>
                    <SelectItem value="24h">最近24小时</SelectItem>
                    <SelectItem value="7d">最近7天</SelectItem>
                    <SelectItem value="30d">最近30天</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* 分组选择 */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-white/80">设备分组</label>
                <Select value={selectedGroup} onValueChange={setSelectedGroup}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部分组</SelectItem>
                    {groups.map(group => (
                      <SelectItem key={group.id} value={group.id.toString()}>
                        {group.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 设备选择 */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-white/80">目标设备</label>
                <Select value={selectedDevice} onValueChange={setSelectedDevice}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部设备</SelectItem>
                    {devices.map(device => (
                      <SelectItem key={device.id} value={device.id.toString()}>
                        {device.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 分析模式选择 */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-white/80">分析模式</label>
                <Select value={analysisMode} onValueChange={(value: any) => setAnalysisMode(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="overview">
                      <div className="flex items-center gap-2">
                        <BarChart3 className="w-4 h-4" />
                        概览分析
                      </div>
                    </SelectItem>
                    <SelectItem value="exploration">
                      <div className="flex items-center gap-2">
                        <Eye className="w-4 h-4" />
                        数据探索
                      </div>
                    </SelectItem>
                    <SelectItem value="anomaly">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" />
                        异常检测
                      </div>
                    </SelectItem>
                    <SelectItem value="performance">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="w-4 h-4" />
                        性能分析
                      </div>
                    </SelectItem>
                    <SelectItem value="trends">
                      <div className="flex items-center gap-2">
                        <Brain className="w-4 h-4" />
                        趋势预测
                      </div>
                    </SelectItem>
                    <SelectItem value="comparison">
                      <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4" />
                        对比分析
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* 高级筛选选项 */}
            {showAdvancedFilters && (
              <div className="mt-6 pt-6 border-t border-slate-200">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-white/80">搜索设备</label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-white/50" />
                      <Input
                        placeholder="搜索设备名称或类型..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-white/80">数据质量</label>
                    <Select value={dataQualityFilter} onValueChange={setDataQualityFilter}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">全部质量</SelectItem>
                        <SelectItem value="high">高质量 (≥100数据点)</SelectItem>
                        <SelectItem value="medium">中等质量 (10-100数据点)</SelectItem>
                        <SelectItem value="low">低质量 (&lt;10数据点)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-white/80">性能筛选</label>
                    <Select value={performanceFilter} onValueChange={setPerformanceFilter}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">全部性能</SelectItem>
                        <SelectItem value="excellent">优秀 (&lt;100ms)</SelectItem>
                        <SelectItem value="good">良好 (100-300ms)</SelectItem>
                        <SelectItem value="poor">较差 (&gt;300ms)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            )}
        </div>
      </div>

      {/* 错误提示 */}
      {error && (
        <div className="max-w-7xl mx-auto mb-6">
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription className="flex items-center justify-between">
              <span>{error}</span>
              <Button
                onClick={() => {
                  setError(null)
                  fetchStatistics()
                }}
                variant="outline"
                size="sm"
              >
                重试
              </Button>
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* 核心指标概览 - Novara风格 */}
      <div className="animate-[fadeInUp_0.6s_ease-out_0.7s_both]">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* 总数据点 */}
          <div className="glass-card p-4 hover:scale-[1.02] transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/70 font-medium">总数据点</p>
                <p className="text-3xl font-bold text-white mt-1">
                  {loading ? (
                    <div className="h-8 w-16 loading-skeleton"></div>
                  ) : (
                    overallStats.totalPoints.toLocaleString()
                  )}
                </p>
                <p className="text-xs text-white/50 mt-1">{getTimeRangeText(timeRange)}</p>
              </div>
              <div className="p-2 rounded-xl bg-blue-500/20 backdrop-blur ring-1 ring-blue-500/30">
                <Database className="w-5 h-5 text-blue-400" />
              </div>
            </div>
          </div>

          {/* 活跃设备 */}
          <div className="glass-card p-4 hover:scale-[1.02] transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/70 font-medium">活跃设备</p>
                <p className="text-3xl font-bold text-emerald-400 mt-1">
                  {loading ? (
                    <div className="h-8 w-16 loading-skeleton"></div>
                  ) : (
                    overallStats.activeDevices
                  )}
                </p>
                <p className="text-xs text-white/50 mt-1">
                  成功率: {(overallStats.avgSuccessRate * 100).toFixed(1)}%
                </p>
              </div>
              <div className="p-2 rounded-xl bg-emerald-500/20 backdrop-blur ring-1 ring-emerald-500/30">
                <Activity className="w-5 h-5 text-emerald-400" />
              </div>
            </div>
          </div>

          {/* 设备总数 */}
          <div className="glass-card p-4 hover:scale-[1.02] transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/70 font-medium">设备总数</p>
                <p className="text-3xl font-bold text-purple-400 mt-1">
                  {loading ? (
                    <div className="h-8 w-16 loading-skeleton"></div>
                  ) : (
                    overallStats.totalDevices
                  )}
                </p>
                <p className="text-xs text-white/50 mt-1">当前筛选范围</p>
              </div>
              <div className="p-2 rounded-xl bg-purple-500/20 backdrop-blur ring-1 ring-purple-500/30">
                <HardDrive className="w-5 h-5 text-purple-400" />
              </div>
            </div>
          </div>

          {/* 分析质量 */}
          <div className="glass-card p-4 hover:scale-[1.02] transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/70 font-medium">分析质量</p>
                <p className="text-3xl font-bold text-amber-400 mt-1">
                  {loading ? (
                    <div className="h-8 w-16 loading-skeleton"></div>
                  ) : (
                    filteredStatistics.length
                  )}
                </p>
                <p className="text-xs text-white/50 mt-1">符合条件设备</p>
              </div>
              <div className="p-2 rounded-xl bg-amber-500/20 backdrop-blur ring-1 ring-amber-500/30">
                <Target className="w-5 h-5 text-amber-400" />
              </div>
            </div>
          </div>

          {/* 异常总数 */}
          <div className="glass-card p-4 hover:scale-[1.02] transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/70 font-medium">异常总数</p>
                <p className="text-3xl font-bold text-red-400 mt-1">
                  {anomalyLoading ? (
                    <div className="h-8 w-16 loading-skeleton"></div>
                  ) : (
                    anomalyData?.summary?.total_anomalies || 0
                  )}
                </p>
                <p className="text-xs text-white/50 mt-1">{getTimeRangeText(timeRange)}</p>
              </div>
              <div className="p-2 rounded-xl bg-red-500/20 backdrop-blur ring-1 ring-red-500/30">
                <AlertTriangle className="w-5 h-5 text-red-400" />
              </div>
            </div>
          </div>

          {/* 采集成功率 */}
          <div className="glass-card p-4 hover:scale-[1.02] transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/70 font-medium">采集成功率</p>
                <p className="text-3xl font-bold text-purple-400 mt-1">
                  {performanceData ? (
                    (performanceData?.summary?.avg_collection_rate?.toFixed(1) || 0) + '%'
                  ) : (
                    <span className="block h-8 w-16 loading-skeleton"></span>
                  )}
                </p>
                <p className="text-xs text-white/50 mt-1">平均成功率</p>
              </div>
              <div className="p-2 rounded-xl bg-purple-500/20 backdrop-blur ring-1 ring-purple-500/30">
                <CheckCircle className="w-5 h-5 text-purple-400" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 主要分析工作区 */}
      <div className="max-w-7xl mx-auto">
        {/* 概览分析模式 - Novara风格 */}
        {analysisMode === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* 设备数据点统计 */}
            <div className="glass-card p-6 hover:scale-[1.01] transition-all duration-300 animate-[fadeInUp_0.6s_ease-out_1.1s_both]">
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="w-5 h-5 text-emerald-400" />
                <h3 className="text-lg font-semibold text-white">设备数据点统计</h3>
              </div>
              <p className="text-sm text-white/60 mb-6">各设备数据采集情况</p>
              <div className="h-80">
                {loading ? (
                  <div className="h-full flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-400"></div>
                  </div>
                ) : chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.1)" />
                      <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} stroke="rgba(255, 255, 255, 0.6)" />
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
                      <Bar dataKey="total_points" fill="#3b82f6" name="数据点数" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-white/50">
                    暂无数据
                  </div>
                )}
              </div>
            </div>

            {/* 设备活跃状态分布 */}
            <div className="glass-card p-6 hover:scale-[1.01] transition-all duration-300 animate-[fadeInUp_0.6s_ease-out_1.2s_both]">
              <div className="flex items-center gap-2 mb-4">
                <Activity className="w-5 h-5 text-emerald-400" />
                <h3 className="text-lg font-semibold text-white">设备活跃状态分布</h3>
              </div>
              <p className="text-sm text-white/60 mb-6">设备活跃度分析</p>
              <div className="h-80">
                {loading ? (
                  <div className="h-full flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-400"></div>
                  </div>
                ) : pieData.some(item => item.value > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value, percent }) => `${name}: ${value} (${(percent * 100).toFixed(0)}%)`}
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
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
            </div>
          </div>
        )}

        {/* 异常检测模式 */}
        {analysisMode === 'anomaly' && anomalyData && (
          <div className="space-y-6">
            {/* 异常统计概览 - Novara风格 */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-[fadeInUp_0.6s_ease-out_1.3s_both]">
              {/* 异常总数 */}
              <div className="glass-card p-4 hover:scale-[1.02] transition-all duration-300">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-white/70 font-medium">异常总数</p>
                    <p className="text-3xl font-bold text-red-400 mt-1">
                      {anomalyLoading ? (
                        <div className="h-8 w-16 loading-skeleton"></div>
                      ) : (
                        anomalyData?.summary?.total_anomalies || 0
                      )}
                    </p>
                  </div>
                  <div className="p-2 rounded-xl bg-red-500/20 backdrop-blur ring-1 ring-red-500/30">
                    <AlertTriangle className="w-5 h-5 text-red-400" />
                  </div>
                </div>
              </div>

              {/* 数值突变 */}
              <div className="glass-card p-4 hover:scale-[1.02] transition-all duration-300">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-white/70 font-medium">数值突变</p>
                    <p className="text-3xl font-bold text-orange-400 mt-1">
                      {anomalyLoading ? (
                        <div className="h-8 w-16 loading-skeleton"></div>
                      ) : (
                        anomalyData?.summary?.anomaly_types?.value_spike || 0
                      )}
                    </p>
                  </div>
                  <div className="p-2 rounded-xl bg-orange-500/20 backdrop-blur ring-1 ring-orange-500/30">
                    <TrendingUp className="w-5 h-5 text-orange-400" />
                  </div>
                </div>
              </div>

              {/* 数据中断 */}
              <div className="glass-card p-4 hover:scale-[1.02] transition-all duration-300">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-white/70 font-medium">数据中断</p>
                    <p className="text-3xl font-bold text-amber-400 mt-1">
                      {anomalyLoading ? (
                        <div className="h-8 w-16 loading-skeleton"></div>
                      ) : (
                        anomalyData?.summary?.anomaly_types?.data_interruption || 0
                      )}
                    </p>
                  </div>
                  <div className="p-2 rounded-xl bg-amber-500/20 backdrop-blur ring-1 ring-amber-500/30">
                    <Activity className="w-5 h-5 text-amber-400" />
                  </div>
                </div>
              </div>

              {/* 超范围值 */}
              <div className="glass-card p-4 hover:scale-[1.02] transition-all duration-300">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-white/70 font-medium">超范围值</p>
                    <p className="text-3xl font-bold text-purple-400 mt-1">
                      {anomalyLoading ? (
                        <div className="h-8 w-16 loading-skeleton"></div>
                      ) : (
                        anomalyData?.summary?.anomaly_types?.out_of_range || 0
                      )}
                    </p>
                  </div>
                  <div className="p-2 rounded-xl bg-purple-500/20 backdrop-blur ring-1 ring-purple-500/30">
                    <BarChart3 className="w-5 h-5 text-purple-400" />
                  </div>
                </div>
              </div>
            </div>

            {/* 异常详情列表 */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" />
                  异常详情
                </CardTitle>
                <CardDescription>
                  显示{getTimeRangeText(timeRange)}内检测到的异常情况
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-96">
                  {anomalyLoading ? (
                    <div className="space-y-4">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className="flex items-center space-x-4">
                          <div className="animate-pulse h-12 w-12 bg-slate-200 rounded-full"></div>
                          <div className="space-y-2 flex-1">
                            <div className="animate-pulse h-4 w-3/4 bg-slate-200 rounded"></div>
                            <div className="animate-pulse h-4 w-1/2 bg-slate-200 rounded"></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : anomalyData?.anomalies?.length > 0 ? (
                    <div className="space-y-4">
                      {anomalyData.anomalies.slice(0, 20).map((anomaly: any, index: number) => (
                        <div key={index} className="border-l-4 border-red-500 pl-4 py-2">
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="font-semibold text-slate-900">{anomaly.device_name}</h4>
                              <p className="text-sm text-slate-600">{anomaly.anomaly_description}</p>
                              <p className="text-xs text-slate-500 mt-1">
                                地址: {anomaly.address} | 时间: {new Date(anomaly.timestamp).toLocaleString('zh-CN')}
                              </p>
                            </div>
                            <Badge variant={
                              anomaly.severity === 'high' ? 'destructive' :
                              anomaly.severity === 'medium' ? 'default' : 'secondary'
                            }>
                              {anomaly.severity === 'high' ? '高' : anomaly.severity === 'medium' ? '中' : '低'}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-slate-400">
                      <AlertTriangle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>在{getTimeRangeText(timeRange)}内未检测到异常</p>
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        )}

        {/* 性能分析模式 */}
        {analysisMode === 'performance' && performanceData && (
          <div className="space-y-6">
            {/* 性能概览 */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-600">平均响应时间</p>
                      <p className="text-3xl font-bold text-blue-600 mt-2">
                        {performanceData?.summary?.avg_response_time?.toFixed(0) || 0}ms
                      </p>
                    </div>
                    <div className="p-3 bg-blue-100 rounded-lg">
                      <Clock className="w-6 h-6 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-600">正常运行时间</p>
                      <p className="text-3xl font-bold text-emerald-600 mt-2">
                        {performanceData?.summary?.avg_uptime?.toFixed(1) || 0}%
                      </p>
                    </div>
                    <div className="p-3 bg-emerald-100 rounded-lg">
                      <Shield className="w-6 h-6 text-emerald-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-600">采集成功率</p>
                      <p className="text-3xl font-bold text-purple-600 mt-2">
                        {performanceData?.summary?.avg_collection_rate?.toFixed(1) || 0}%
                      </p>
                    </div>
                    <div className="p-3 bg-purple-100 rounded-lg">
                      <CheckCircle className="w-6 h-6 text-purple-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-600">设备状态分布</p>
                      <p className="text-3xl font-bold text-amber-600 mt-2">
                        {performanceData?.summary?.healthy_devices || 0}
                      </p>
                    </div>
                    <div className="p-3 bg-amber-100 rounded-lg">
                      <Activity className="w-6 h-6 text-amber-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* 性能趋势图 */}
            {trends.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    性能趋势分析
                  </CardTitle>
                  <CardDescription>
                    {getTimeRangeText(timeRange)}内的性能变化趋势
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trends}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis
                          dataKey="timestamp"
                          tickFormatter={(value) => new Date(value).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                        />
                        <YAxis yAxisId="left" />
                        <YAxis yAxisId="right" orientation="right" />
                        <Tooltip
                          labelFormatter={(value) => new Date(value).toLocaleString('zh-CN')}
                        />
                        <Legend />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="avg_response_time"
                          stroke="#f59e0b"
                          strokeWidth={2}
                          name="响应时间(ms)"
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="avg_uptime"
                          stroke="#10b981"
                          strokeWidth={2}
                          name="正常运行时间(%)"
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="avg_collection_rate"
                          stroke="#3b82f6"
                          strokeWidth={2}
                          name="采集成功率(%)"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 设备性能排行 */}
            {performanceData?.devices && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* 最佳性能设备 */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-emerald-600" />
                      最佳性能设备
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {performanceData.devices
                        .sort((a: any, b: any) => b.health_score - a.health_score)
                        .slice(0, 5)
                        .map((device: any, index: number) => (
                          <div key={device.device_id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center text-sm font-semibold">
                                {index + 1}
                              </div>
                              <div>
                                <h4 className="font-medium text-slate-900">{device.device_name}</h4>
                                <p className="text-xs text-slate-500">ID: {device.device_id}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-semibold text-emerald-600">{device.health_score?.toFixed(0)}</div>
                              <p className="text-xs text-slate-500">健康评分</p>
                            </div>
                          </div>
                        ))}
                    </div>
                  </CardContent>
                </Card>

                {/* 需要关注设备 */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-red-600" />
                      需要关注设备
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {performanceData.devices
                        .sort((a: any, b: any) => a.health_score - b.health_score)
                        .slice(0, 5)
                        .map((device: any, index: number) => (
                          <div key={device.device_id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 bg-red-100 text-red-700 rounded-full flex items-center justify-center text-sm font-semibold">
                                {index + 1}
                              </div>
                              <div>
                                <h4 className="font-medium text-slate-900">{device.device_name}</h4>
                                <p className="text-xs text-slate-500">ID: {device.device_id}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-semibold text-red-600">{device.health_score?.toFixed(0)}</div>
                              <p className="text-xs text-slate-500">健康评分</p>
                            </div>
                          </div>
                        ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        )}

        {/* 其他分析模式的占位符 */}
        {(analysisMode === 'exploration' || analysisMode === 'trends' || analysisMode === 'comparison') && (
          <Card>
            <CardContent className="p-12 text-center">
              <div className="flex flex-col items-center space-y-4">
                <div className="p-4 bg-blue-100 rounded-full">
                  <Brain className="w-12 h-12 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-slate-900">
                    {analysisMode === 'exploration' ? '数据探索' :
                     analysisMode === 'trends' ? '趋势预测' : '对比分析'}
                  </h3>
                  <p className="text-slate-600 mt-2">
                    {analysisMode === 'exploration' ? '交互式数据探索功能正在开发中' :
                     analysisMode === 'trends' ? '智能趋势预测功能正在开发中' : '多维度对比分析功能正在开发中'}
                  </p>
                </div>
                <Badge variant="outline">即将推出</Badge>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 详细数据表格 */}
        {analysisMode === 'overview' && filteredStatistics.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="w-5 h-5" />
                详细统计数据
              </CardTitle>
              <CardDescription>
                {getTimeRangeText(timeRange)}内各设备的详细统计信息
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="w-full">
                <Table className="w-full">
                  <TableHeader>
                    <TableRow className="border-b border-white/10">
                      <TableHead className="text-left px-6 py-4 text-sm font-semibold text-white/90">设备名称</TableHead>
                      <TableHead className="text-left px-6 py-4 text-sm font-semibold text-white/90">PLC类型</TableHead>
                      <TableHead className="text-left px-6 py-4 text-sm font-semibold text-white/90">数据点数</TableHead>
                      <TableHead className="text-left px-6 py-4 text-sm font-semibold text-white/90">地址数量</TableHead>
                      <TableHead className="text-left px-6 py-4 text-sm font-semibold text-white/90">时间范围</TableHead>
                      <TableHead className="text-left px-6 py-4 text-sm font-semibold text-white/90">状态</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="divide-y divide-white/5">
                    {filteredStatistics.map((stat) => {
                      const hasData = (stat.statistics?.total_points || 0) > 0
                      return (
                        <TableRow key={stat.device_id} className="hover:bg-white/5 transition-colors duration-200">
                          <TableCell className="px-6 py-4">
                            <div className="font-semibold text-white text-sm">{stat.device_name}</div>
                          </TableCell>
                          <TableCell className="px-6 py-4 text-sm text-white/80">{stat.plc_type}</TableCell>
                          <TableCell className="px-6 py-4 text-sm text-white/80">{stat.statistics?.total_points || 0}</TableCell>
                          <TableCell className="px-6 py-4 text-sm text-white/80">{Object.keys(stat.statistics?.addresses || {}).length}</TableCell>
                          <TableCell className="px-6 py-4 text-sm text-white/60">{stat.time_range}</TableCell>
                          <TableCell className="px-6 py-4">
                            <Badge variant={hasData ? 'glass-success' : 'outline'} className="gap-1.5 px-2.5 py-1.5">
                              <span className="text-xs font-semibold">{hasData ? '有数据' : '无数据'}</span>
                            </Badge>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
        </div>
  )
}