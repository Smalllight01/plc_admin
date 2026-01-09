'use client'

import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'

/**
 * 路由切换加载指示器组件
 * 在路由切换时显示顶部进度条
 */
export function RouteLoading() {
  const [isLoading, setIsLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    console.log(`[RouteLoading] 路由变化: ${pathname}`)
    
    // 路由开始变化时显示加载状态
    setIsLoading(true)
    setProgress(10)

    // 模拟加载进度
    const progressTimer = setInterval(() => {
      setProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressTimer)
          return 90
        }
        return prev + Math.random() * 30
      })
    }, 100)

    // 路由变化完成后隐藏加载状态
    const completeTimer = setTimeout(() => {
      setProgress(100)
      setTimeout(() => {
        setIsLoading(false)
        setProgress(0)
        console.log(`[RouteLoading] 路由加载完成: ${pathname}`)
      }, 200)
      clearInterval(progressTimer)
    }, 300)

    return () => {
      clearInterval(progressTimer)
      clearTimeout(completeTimer)
    }
  }, [pathname])

  // 监听路由事件
  useEffect(() => {
    const handleRouteStart = () => {
      console.log('[RouteLoading] 路由开始切换')
      setIsLoading(true)
      setProgress(10)
    }

    const handleRouteComplete = () => {
      console.log('[RouteLoading] 路由切换完成')
      setProgress(100)
      setTimeout(() => {
        setIsLoading(false)
        setProgress(0)
      }, 200)
    }

    // 监听自定义路由事件
    window.addEventListener('route:start', handleRouteStart)
    window.addEventListener('route:complete', handleRouteComplete)

    return () => {
      window.removeEventListener('route:start', handleRouteStart)
      window.removeEventListener('route:complete', handleRouteComplete)
    }
  }, [])

  if (!isLoading) return null

  return (
    <div className="fixed top-0 left-0 right-0 z-[9999] h-1">
      <div
        className={cn(
          'h-full bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 transition-all duration-300 ease-out',
          'shadow-lg shadow-blue-500/20'
        )}
        style={{ width: `${progress}%` }}
      />
    </div>
  )
}