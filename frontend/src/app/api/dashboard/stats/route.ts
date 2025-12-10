import { NextRequest, NextResponse } from 'next/server'

/**
 * 获取仪表板概览（启用ISR缓存）
 *
 * 该路由作为前端的代理层，转发到后端 FastAPI 的 `/api/dashboard/stats`。
 * 使用 Next.js App Router 的 `fetch` 选项 `next.revalidate` 启用按60秒的增量静态再生成（ISR），
 * 从而减少后端压力并提升首次渲染与后续访问性能。
 */
export async function GET(request: NextRequest) {
  try {
    // 读取后端 API 地址
    // 优先使用 INTERNAL_API_URL (Docker内部通信)
    // 其次使用 NEXT_PUBLIC_API_URL (如果包含完整协议主机)
    // 最后回退到 localhost:8000
    const apiBase = process.env.INTERNAL_API_URL || 
      (process.env.NEXT_PUBLIC_API_URL?.startsWith('http') 
        ? process.env.NEXT_PUBLIC_API_URL 
        : 'http://localhost:8000')
        
    const upstream = `${apiBase}/api/dashboard/stats`

    // 透传认证等头部信息（如Cookie/Authorization）
    const headers = new Headers()
    const auth = request.headers.get('authorization')
    const cookie = request.headers.get('cookie')
    if (auth) headers.set('authorization', auth)
    if (cookie) headers.set('cookie', cookie)

    // 使用ISR缓存（60秒）
    const res = await fetch(upstream, {
      method: 'GET',
      headers,
      // 启用 Next.js 的增量再生成缓存策略
      next: { revalidate: 60 },
    })

    // 将后端响应原样返回给前端
    const data = await res.json()
    return NextResponse.json(data, { status: res.status })
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      message: `Dashboard overview proxy failed: ${error?.message || 'Unknown error'}`,
      code: 'PROXY_ERROR',
    }, { status: 500 })
  }
}