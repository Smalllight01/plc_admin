# -*- coding: utf-8 -*-
"""
仪表板API路由
提供仪表板统计数据功能
"""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from loguru import logger
from datetime import datetime, timedelta

from core.auth import get_current_user
from core.database import db_manager
from core.models import User, Device, Group, CollectLog

# 创建路由器
router = APIRouter(tags=["dashboard"])

class DashboardStats(BaseModel):
    """仪表板统计数据模型（PostgreSQL优化版）"""
    total_devices: int
    online_devices: int
    offline_devices: int
    connected_devices: int
    data_points_last_hour: int
    anomalies_today: int
    avg_response_time: float
    # 兼容旧字段
    total_users: int = 0
    total_groups: int = 0
    recent_alerts: int = 0
    user_group_name: Optional[str] = None

class ApiResponse(BaseModel):
    """API响应模型"""
    success: bool
    data: Optional[DashboardStats] = None
    message: str
    code: str = "SUCCESS"

class TimeseriesItem(BaseModel):
    """仪表板时序数据项模型"""
    timestamp: str
    data_points: int
    avg_response_time: float

class TimeseriesResponse(BaseModel):
    """仪表板时序响应模型"""
    success: bool
    data: Optional[dict] = None
    message: str
    code: str = "SUCCESS"

@router.get("/dashboard/stats")
async def get_dashboard_stats(
    current_user: User = Depends(get_current_user)
) -> ApiResponse:
    """获取仪表板统计数据"""
    try:
        # 从PostgreSQL获取统计概览
        stats_data = db_manager.get_dashboard_stats()
        logger.info(f"从PostgreSQL获取仪表板统计成功")

        # 根据用户权限过滤数据
        if current_user.role != 'super_admin':
            # 非超级管理员只能看到自己分组的数据
            # 这里可以根据需要添加权限过滤逻辑
            stats_data['total_users'] = 1  # 当前用户
            stats_data['total_groups'] = 1
        else:
            # 超级管理员可以看到所有数据
            with db_manager.get_db() as db:
                stats_data['total_users'] = db.query(User).filter(User.is_active == True).count()
                stats_data['total_groups'] = db.query(Group).count()

        stats_data['recent_alerts'] = stats_data.get('anomalies_today', 0)

        return ApiResponse(
            success=True,
            data=DashboardStats(**stats_data),
            message="获取仪表板统计数据成功"
        )

    except Exception as e:
        logger.error(f"获取仪表板统计数据异常: {e}")
        # 返回空数据而不是抛出异常，避免前端崩溃
        empty_stats = DashboardStats(
            total_devices=0,
            online_devices=0,
            offline_devices=0,
            connected_devices=0,
            data_points_last_hour=0,
            anomalies_today=0,
            avg_response_time=0.0
        )

        return ApiResponse(
            success=False,
            data=empty_stats,
            message=f"获取统计数据失败: {str(e)}",
            code="STATS_ERROR"
        )

@router.get("/dashboard/timeseries")
async def get_dashboard_timeseries(
    time_range: str = '24h',
    current_user: User = Depends(get_current_user)
) -> TimeseriesResponse:
    """获取仪表板时序统计数据

    支持时间范围：'10m', '30m', '1h', '24h', '7d', '30d'。
    返回字段包含 series 列表与分桶类型 bucket。
    """
    try:
        ts_data = db_manager.get_dashboard_timeseries(time_range=time_range)
        # 直接返回组合结果，series为TimeseriesItem列表结构
        return TimeseriesResponse(
            success=True,
            data=ts_data,
            message="获取仪表板时序数据成功"
        )
    except Exception as e:
        logger.error(f"获取仪表板时序数据异常: {e}")
        return TimeseriesResponse(
            success=False,
            data={"time_range": time_range, "series": [], "bucket": "hour"},
            message=f"获取时序数据失败: {str(e)}",
            code="TS_ERROR"
        )