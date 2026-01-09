import { NextRequest, NextResponse } from 'next/server'

/**
 * 获取仪表板时序数据（不缓存，实时）
 *
 * 该路由转发到后端 FastAPI 的 `/api/dashboard/timeseries`，
 * 强制使用实时获取（`cache: 'no-store'`），确保趋势图随选择范围即时更新。
 */
export async function GET(request: NextRequest) {
  try {
    const apiBase = process.env.INTERNAL_API_URL || 
      (process.env.NEXT_PUBLIC_API_URL?.startsWith('http') 
        ? process.env.NEXT_PUBLIC_API_URL 
        : 'http://localhost:8000')
        
    const { searchParams } = new URL(request.url)
    const timeRange = searchParams.get('time_range') || '24h'
    const upstream = `${apiBase}/api/dashboard/timeseries?time_range=${encodeURIComponent(timeRange)}`

    const headers = new Headers()
    const auth = request.headers.get('authorization')
    const cookie = request.headers.get('cookie')
    if (auth) headers.set('authorization', auth)
    if (cookie) headers.set('cookie', cookie)

    // 强制不使用缓存，获取最新趋势数据
    const res = await fetch(upstream, {
      method: 'GET',
      headers,
      cache: 'no-store',
    })

    const data = await res.json()
    return NextResponse.json(data, { status: res.status })
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      data: { time_range: '24h', series: [], bucket: 'hour' },
      message: `Dashboard timeseries proxy failed: ${error?.message || 'Unknown error'}`,
      code: 'PROXY_ERROR',
    }, { status: 500 })
  }
}