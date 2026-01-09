'use client'

import { usePathname } from 'next/navigation'
import { AuthGuard } from '@/components/auth/auth-guard'
import { MainLayout } from '@/components/layout/main-layout'
import { RouteLoading } from '@/components/layout/route-loading'

interface LayoutWrapperProps {
  children: React.ReactNode
}

/**
 * 智能布局包装器组件
 * 根据当前路由智能决定是否显示侧边栏和导航
 */
export function LayoutWrapper({ children }: LayoutWrapperProps) {
  const pathname = usePathname()

  // 不需要主布局的页面路径
  const noLayoutPages = ['/login']
  
  // 检查当前页面是否需要主布局
  const needsMainLayout = !noLayoutPages.includes(pathname)

  // 如果是登录页面，直接返回子组件，不需要认证和主布局
  if (!needsMainLayout) {
    return (
      <>
        <RouteLoading />
        {children}
      </>
    )
  }

  // 其他页面需要认证和主布局
  return (
    <>
      <RouteLoading />
      <AuthGuard>
        <MainLayout>
          {children}
        </MainLayout>
      </AuthGuard>
    </>
  )
}