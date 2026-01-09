'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/store/auth'
import {
  Home,
  Users,
  Layers,
  HardDrive,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Database,
  Activity,
  TrendingUp,
} from 'lucide-react'

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
}

/**
 * 侧边栏导航组件
 * 提供主要的导航功能和菜单项
 */
export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { user } = useAuthStore()

  // 导航菜单项配置
  const navigationItems = [
    {
      title: '仪表板',
      href: '/',
      icon: Home,
      description: '系统概览和统计信息',
    },
    {
      title: '分组管理',
      href: '/groups',
      icon: Layers,
      description: '管理设备分组',
      requireSuperAdmin: true,
    },
    {
      title: '设备管理',
      href: '/devices',
      icon: HardDrive,
      description: '管理PLC设备',
    },
    {
      title: '用户管理',
      href: '/users',
      icon: Users,
      description: '管理系统用户',
      requireAdmin: true,
    },
    {
      title: '实时数据',
      href: '/realtime',
      icon: Activity,
      description: '查看实时数据',
    },
    {
      title: '历史数据',
      href: '/history',
      icon: Database,
      description: '查看历史数据',
    },
    {
      title: '数据统计',
      href: '/statistics',
      icon: TrendingUp,
      description: '数据统计分析',
    },
    {
      title: '系统设置',
      href: '/settings',
      icon: Settings,
      description: '系统配置',
      requireAdmin: true,
    },
    {
      title: '大屏管理',
      href: '/screens/manage',
      icon: BarChart3,
      description: '管理与发布可视化大屏',
    },
  ]

  /**
   * 检查用户是否有权限访问某个菜单项
   */
  const hasPermission = (item: typeof navigationItems[0]) => {
    if (!user) return false

    if (item.requireSuperAdmin && user.role !== 'super_admin') {
      return false
    }

    if (item.requireAdmin && !['super_admin', 'admin'].includes(user.role)) {
      return false
    }

    return true
  }

  /**
   * 判断当前路径是否激活
   */
  const isActive = (href: string) => {
    if (href === '/') {
      return pathname === '/'
    }
    return pathname.startsWith(href)
  }

  /**
   * 处理导航点击事件
   * 添加调试信息和确保客户端路由
   */
  const handleNavClick = (href: string, title: string) => {
    console.log(`[SPA Navigation] 点击导航: ${title} -> ${href}`)
    console.log(`[SPA Navigation] 当前路径: ${pathname}`)

    // 如果是相同路径，不进行导航
    if (pathname === href) {
      console.log(`[SPA Navigation] 已在目标页面，跳过导航`)
      return
    }

    try {
      // 触发路由开始事件
      window.dispatchEvent(new CustomEvent('route:start'))

      // 使用Next.js路由进行客户端导航
      router.push(href)
      console.log(`[SPA Navigation] 路由导航成功: ${href}`)

      // 延迟触发路由完成事件
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('route:complete'))
      }, 100)
    } catch (error) {
      console.error(`[SPA Navigation] 路由导航失败:`, error)
      // 触发路由完成事件，即使失败也要清除加载状态
      window.dispatchEvent(new CustomEvent('route:complete'))
    }
  }

  return (
    <div
      className={cn(
        'glass-panel h-full transition-all duration-300 ease-in-out animate-[slideInLeft_0.8s_ease-out_0.4s_both] flex flex-col border-r border-white/10',
        collapsed ? 'w-20' : 'w-72'
      )}
    >
      {/* 头部 */}
      <div className={cn(
        'border-b border-white/10 transition-all duration-300 flex-shrink-0',
        collapsed ? 'p-5' : 'p-6 pb-5'
      )}>
        {!collapsed ? (
          <div className="flex items-center gap-3 animate-[fadeIn_0.6s_ease-out_0.2s_both]">
            <div className="h-10 w-10 rounded-xl bg-primary/20 backdrop-blur ring-1 ring-primary/30 flex items-center justify-center shadow-lg shadow-primary/20">
              <Database className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-white bg-clip-text text-transparent bg-gradient-to-r from-white to-white/70">
                PLC平台
              </div>
              <div className="text-xs text-white/60 font-medium">
                数据采集系统
              </div>
            </div>
          </div>
        ) : (
          <div className="flex justify-center animate-[fadeIn_0.6s_ease-out_0.2s_both]">
            <div className="h-10 w-10 rounded-xl bg-primary/20 backdrop-blur ring-1 ring-primary/30 flex items-center justify-center shadow-lg shadow-primary/20">
              <Database className="w-5 h-5 text-primary" />
            </div>
          </div>
        )}
      </div>

      {/* 导航菜单 */}
      <nav className={cn(
        'flex-1 custom-scrollbar overflow-y-auto',
        collapsed ? 'p-3' : 'p-4'
      )}>
        {/* 概览部分 */}
        <div className="animate-[fadeIn_0.6s_ease-out_0.6s_both]">
          {!collapsed && (
            <div className="text-xs uppercase tracking-wider text-white/40 mb-2 px-2 font-semibold">
              概览
            </div>
          )}
          <ul className="space-y-1 mb-6">
            {navigationItems
              .filter(item =>
                hasPermission(item) &&
                ['仪表板', '分组管理', '设备管理', '实时数据', '大屏管理'].includes(item.title)
              )
              .map((item, index) => {
                const Icon = item.icon
                const active = isActive(item.href)

                return (
                  <li key={item.href}>
                    <button
                      onClick={(e) => {
                        e.preventDefault()
                        handleNavClick(item.href, item.title)
                      }}
                      className={cn(
                        'w-full group flex items-center justify-between px-3 py-2.5 rounded-xl transition-all duration-300 cursor-pointer relative overflow-hidden',
                        active
                          ? 'bg-primary/20 text-white shadow-lg shadow-primary/10 ring-1 ring-primary/30'
                          : 'text-white/60 hover:text-white hover:bg-white/5'
                      )}
                    >
                      {active && (
                        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-transparent opacity-50" />
                      )}
                      <div className="flex items-center gap-3 relative z-10">
                        <Icon className={cn(
                          "w-5 h-5 transition-colors duration-300",
                          active ? "text-primary-foreground" : "text-current group-hover:text-primary"
                        )} />
                        {!collapsed && (
                          <span className="text-sm font-medium">
                            {item.title}
                          </span>
                        )}
                      </div>
                      {!collapsed && active && (
                        <div className="w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_8px_rgba(var(--primary),0.8)]" />
                      )}
                    </button>
                  </li>
                )
              })}
          </ul>
        </div>

        {/* 数据分析部分 */}
        <div className="animate-[fadeIn_0.6s_ease-out_0.7s_both]">
          {!collapsed && (
            <div className="text-xs uppercase tracking-wider text-white/40 mb-2 px-2 font-semibold">
              数据分析
            </div>
          )}
          <ul className="space-y-1 mb-6">
            {navigationItems
              .filter(item =>
                hasPermission(item) &&
                ['历史数据', '数据统计'].includes(item.title)
              )
              .map((item) => {
                const Icon = item.icon
                const active = isActive(item.href)

                return (
                  <li key={item.href}>
                    <button
                      onClick={(e) => {
                        e.preventDefault()
                        handleNavClick(item.href, item.title)
                      }}
                      className={cn(
                        'w-full group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-300 cursor-pointer relative overflow-hidden',
                        active
                          ? 'bg-primary/20 text-white shadow-lg shadow-primary/10 ring-1 ring-primary/30'
                          : 'text-white/60 hover:text-white hover:bg-white/5'
                      )}
                    >
                      {active && (
                        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-transparent opacity-50" />
                      )}
                      <Icon className={cn(
                        "w-5 h-5 transition-colors duration-300 relative z-10",
                        active ? "text-primary-foreground" : "text-current group-hover:text-primary"
                      )} />
                      {!collapsed && (
                        <span className="text-sm font-medium relative z-10">
                          {item.title}
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
          </ul>
        </div>

        {/* 管理部分 */}
        <div className="animate-[fadeIn_0.6s_ease-out_0.8s_both]">
          {!collapsed && (
            <div className="text-xs uppercase tracking-wider text-white/40 mb-2 px-2 font-semibold">
              管理
            </div>
          )}
          <ul className="space-y-1">
            {navigationItems
              .filter(item =>
                hasPermission(item) &&
                ['用户管理', '系统设置'].includes(item.title)
              )
              .map((item) => {
                const Icon = item.icon
                const active = isActive(item.href)

                return (
                  <li key={item.href}>
                    <button
                      onClick={(e) => {
                        e.preventDefault()
                        handleNavClick(item.href, item.title)
                      }}
                      className={cn(
                        'w-full group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-300 cursor-pointer relative overflow-hidden',
                        active
                          ? 'bg-primary/20 text-white shadow-lg shadow-primary/10 ring-1 ring-primary/30'
                          : 'text-white/60 hover:text-white hover:bg-white/5'
                      )}
                    >
                      {active && (
                        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-transparent opacity-50" />
                      )}
                      <Icon className={cn(
                        "w-5 h-5 transition-colors duration-300 relative z-10",
                        active ? "text-primary-foreground" : "text-current group-hover:text-primary"
                      )} />
                      {!collapsed && (
                        <span className="text-sm font-medium relative z-10">
                          {item.title}
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
          </ul>
        </div>
      </nav>

      {/* 用户信息 */}
      {!collapsed && user && (
        <div className="p-4 border-t border-white/10 animate-[fadeInUp_0.6s_ease-out_0.9s_both] flex-shrink-0">
          <div className="rounded-xl p-3 bg-white/5 border border-white/10 hover:bg-white/10 transition-colors duration-300 cursor-pointer group">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center shadow-lg shadow-primary/20 group-hover:scale-105 transition-transform duration-300">
                <Users className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1 overflow-hidden">
                <div className="text-sm font-semibold text-white truncate group-hover:text-primary transition-colors">
                  {user.username}
                </div>
                <div className="text-xs text-white/50 font-medium truncate">
                  {user.role === 'super_admin'
                    ? '超级管理员'
                    : user.role === 'admin'
                      ? '管理员'
                      : '普通用户'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 收起状态下用户图标 */}
      {collapsed && user && (
        <div className="p-4 border-t border-white/10 animate-[fadeIn_0.6s_ease-out_1s_both] flex-shrink-0">
          <div className="flex justify-center">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center shadow-lg shadow-primary/20 cursor-pointer hover:scale-105 transition-transform duration-300">
              <Users className="w-4 h-4 text-white" />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
