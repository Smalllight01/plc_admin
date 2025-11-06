# -*- coding: utf-8 -*-
"""
数据查询API路由
提供PLC采集数据的查询功能
"""

import json
from datetime import datetime, timedelta
from loguru import logger
from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel

from core.auth import get_current_user, get_super_admin_user
from core.database import db_manager
from core.models import Device, User
from services.report_service import ReportGenerator

# 创建路由器
router = APIRouter(prefix="/api/data", tags=["data"])

# Pydantic 模型
class ApiResponse(BaseModel):
    error: Optional[str] = None
    code: Optional[str] = None
    message: Optional[str] = None
    data: Optional[dict] = None

class RealtimeDataResponse(BaseModel):
    device_id: int
    device_name: str
    data: dict
    timestamp: str

class HistoryDataResponse(BaseModel):
    device_id: int
    device_name: str
    data: List[dict]
    total: int
    page: int
    page_size: int

@router.get("/realtime")
def get_realtime_data(
    device_id: Optional[int] = Query(None, description="设备ID"),
    group_id: Optional[int] = Query(None, description="分组ID"),
    current_user: User = Depends(get_current_user)
):
    """获取实时数据"""
    try:
            
        with db_manager.get_db() as db:
            query = db.query(Device)
            
            # 权限过滤
            if current_user.role != 'super_admin':
                query = query.filter(Device.group_id == current_user.group_id)
            
            # 设备过滤
            if device_id:
                query = query.filter(Device.id == device_id)
            elif group_id:
                query = query.filter(Device.group_id == group_id)
            
            devices = query.filter(Device.is_active == True).all()
            
            if not devices:
                raise HTTPException(
                    status_code=404,
                    detail={
                        'error': '未找到符合条件的设备',
                        'code': 'NO_DEVICES_FOUND'
                    }
                )
                
            # 获取实时数据
            realtime_data = []
            for device in devices:
                # 权限检查
                if current_user.role != 'super_admin' and device.group_id != current_user.group_id:
                    continue
                
                try:
                    # 从PostgreSQL获取最新数据（基于设备配置）
                    latest_data = db_manager.query_latest_data_by_device_config(
                        device_id=device.id,
                        limit=100
                    )
                    
                    device_data = {
                        'device_id': device.id,
                        'device_name': device.name,
                        'plc_type': device.plc_type,
                        'ip_address': device.ip_address,
                        'is_connected': device.is_connected,
                        'last_collect_time': device.last_collect_time.isoformat() if device.last_collect_time else None,
                        'data': latest_data
                    }
                    
                    realtime_data.append(device_data)
                    
                except Exception as e:
                    logger.error(f"获取设备 {device.id} 实时数据异常: {e}")
                    device_data = {
                        'device_id': device.id,
                        'device_name': device.name,
                        'plc_type': device.plc_type,
                        'ip_address': device.ip_address,
                        'is_connected': device.is_connected,
                        'last_collect_time': device.last_collect_time.isoformat() if device.last_collect_time else None,
                        'data': [],
                        'error': '数据获取失败'
                    }
                    realtime_data.append(device_data)
            
            return {
                'success': True,
                'data': {
                    'realtime_data': realtime_data,
                    'timestamp': datetime.now().isoformat()
                },
                'message': '获取实时数据成功'
            }
            
    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail={
                'error': '参数格式错误',
                'code': 'INVALID_PARAMETERS'
            }
        )
    except Exception as e:
        logger.error(f"获取实时数据异常: {e}")
        raise HTTPException(
            status_code=500,
            detail={
                'error': '服务器内部错误',
                'code': 'INTERNAL_ERROR'
            }
        )
    
@router.get("/history")
def get_history_data(
    device_id: int = Query(..., description="设备ID"),
    start_time: Optional[str] = Query(None, description="开始时间(ISO格式)"),
    end_time: Optional[str] = Query(None, description="结束时间(ISO格式)"),
    address: Optional[str] = Query(None, description="地址过滤(可为组合地址，如 100_s1)"),
    station_id: Optional[int] = Query(None, description="站号过滤(与address配合使用)"),
    limit: int = Query(1000, description="数据条数限制"),
    offset: int = Query(0, description="数据偏移量"),
    current_user: User = Depends(get_current_user)
):
    """获取历史数据
    要求：当提供 address 时，必须提供 station_id 或者使用带站号后缀的组合地址（如 100_s1）。
    查询逻辑：统一按分离的 address 与 station_id 两个字段过滤，避免不带站号造成多条数据返回。
    """
    try:
            
        with db_manager.get_db() as db:
            device = db.query(Device).filter(Device.id == device_id).first()
            
            if not device:
                raise HTTPException(
                    status_code=404,
                    detail={
                        'error': '设备不存在',
                        'code': 'DEVICE_NOT_FOUND'
                    }
                )
            
            # 权限检查
            if current_user.role != 'super_admin' and device.group_id != current_user.group_id:
                raise HTTPException(
                    status_code=403,
                    detail={
                        'error': '无权访问该设备数据',
                        'code': 'ACCESS_DENIED'
                    }
                )
                
            # 解析时间参数
            try:
                if start_time:
                    start_time_dt = datetime.fromisoformat(start_time.replace('Z', '+00:00'))
                else:
                    # 默认查询最近24小时
                    start_time_dt = datetime.now() - timedelta(hours=24)
                
                if end_time:
                    end_time_dt = datetime.fromisoformat(end_time.replace('Z', '+00:00'))
                else:
                    end_time_dt = datetime.now()
                    
            except ValueError:
                raise HTTPException(
                    status_code=400,
                    detail={
                        'error': '时间格式错误，请使用ISO格式',
                        'code': 'INVALID_TIME_FORMAT'
                    }
                )
            
            # 限制查询范围（最多30天）
            if (end_time_dt - start_time_dt).days > 30:
                raise HTTPException(
                    status_code=400,
                    detail={
                        'error': '查询时间范围不能超过30天',
                        'code': 'TIME_RANGE_TOO_LARGE'
                    }
                )
                
            # 限制返回数据量
            if limit > 10000:
                limit = 10000
            
            try:
                # 解析组合地址（如 100_s1），统一分离为 address 和 station_id
                if address and station_id is None:
                    import re
                    m = re.match(r"^(.+)_s(\d+)$", address)
                    if m:
                        address = m.group(1)
                        station_id = int(m.group(2))
                        logger.info(f"解析组合地址: 原始='{m.group(0)}' -> address='{address}', station_id={station_id}")
                    else:
                        # 未提供站号且地址不含站号后缀，拒绝查询以避免返回多站号数据
                        raise HTTPException(
                            status_code=400,
                            detail={
                                'error': '缺少站号参数',
                                'code': 'STATION_ID_REQUIRED',
                                'message': '当提供address时，必须提供station_id或使用形如 address_s{station} 的组合地址'
                            }
                        )

                # 从PostgreSQL查询历史数据（按地址+站号过滤）
                history_data = db_manager.query_history_data_by_device_config(
                    device_id=device_id,
                    start_time=start_time_dt,
                    end_time=end_time_dt,
                    address=address,
                    station_id=station_id,
                    limit=limit,
                    offset=offset
                )

                return {
                    'device_id': device_id,
                    'device_name': device.name,
                    'start_time': start_time_dt.isoformat(),
                    'end_time': end_time_dt.isoformat(),
                    'address': address,
                    'station_id': station_id,
                    'data_count': len(history_data),
                    'data': history_data
                }
                
            except Exception as e:
                logger.error(f"查询历史数据异常: {e}")
                raise HTTPException(
                    status_code=500,
                    detail={
                        'error': '数据查询失败',
                        'code': 'QUERY_FAILED'
                    }
                )
            
    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail={
                'error': '参数格式错误',
                'code': 'INVALID_PARAMETERS'
            }
        )
    except Exception as e:
        logger.error(f"获取历史数据异常: {e}")
        raise HTTPException(
            status_code=500,
            detail={
                'error': '服务器内部错误',
                'code': 'INTERNAL_ERROR'
            }
        )
    
@router.get("/statistics")
def get_data_statistics(
    device_id: Optional[int] = Query(None, description="设备ID"),
    group_id: Optional[int] = Query(None, description="分组ID"),
    time_range: str = Query("24h", description="时间范围: 10m, 30m, 1h, 24h, 7d, 30d"),
    current_user: User = Depends(get_current_user)
):
    """获取数据统计信息"""
    try:
        # 计算时间范围
        now = datetime.now()
        if time_range == '10m':
            start_time = now - timedelta(minutes=10)
        elif time_range == '30m':
            start_time = now - timedelta(minutes=30)
        elif time_range == '1h':
            start_time = now - timedelta(hours=1)
        elif time_range == '24h':
            start_time = now - timedelta(hours=24)
        elif time_range == '7d':
            start_time = now - timedelta(days=7)
        elif time_range == '30d':
            start_time = now - timedelta(days=30)
        else:
            raise HTTPException(
                status_code=400,
                detail={
                    'error': '无效的时间范围',
                    'code': 'INVALID_TIME_RANGE'
                }
            )
            
        with db_manager.get_db() as db:
            query = db.query(Device)
            
            # 权限过滤
            if current_user.role != 'super_admin':
                query = query.filter(Device.group_id == current_user.group_id)
            
            # 设备过滤
            if device_id:
                query = query.filter(Device.id == device_id)
            elif group_id:
                query = query.filter(Device.group_id == group_id)
            
            devices = query.filter(Device.is_active == True).all()
            
            # 获取统计数据
            statistics = []
            
            if not devices:
                # 如果没有设备，返回空的统计数据而不是抛出异常
                return {
                    'statistics': [],
                    'timestamp': now.isoformat(),
                    'message': '未找到符合条件的设备'
                }
                
            for device in devices:
                # 权限检查
                if current_user.role != 'super_admin' and device.group_id != current_user.group_id:
                    continue
                
                try:
                    # 从PostgreSQL获取统计数据
                    device_stats = db_manager.query_statistics(
                        device_id=device.id,
                        start_time=start_time,
                        end_time=now
                    )
                    
                    device_statistics = {
                        'device_id': device.id,
                        'device_name': device.name,
                        'plc_type': device.plc_type,
                        'time_range': time_range,
                        'start_time': start_time.isoformat(),
                        'end_time': now.isoformat(),
                        'statistics': device_stats
                    }
                    
                    statistics.append(device_statistics)
                    
                except Exception as e:
                    logger.error(f"获取设备 {device.id} 统计数据异常: {e}")
                    device_statistics = {
                        'device_id': device.id,
                        'device_name': device.name,
                        'plc_type': device.plc_type,
                        'time_range': time_range,
                        'start_time': start_time.isoformat(),
                        'end_time': now.isoformat(),
                        'statistics': {},
                        'error': '统计数据获取失败'
                    }
                    statistics.append(device_statistics)
                
            return {
                'statistics': statistics,
                'timestamp': now.isoformat()
            }
            
    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail={
                'error': '参数格式错误',
                'code': 'INVALID_PARAMETERS'
            }
        )
    except Exception as e:
        logger.error(f"获取数据统计异常: {e}")
        raise HTTPException(
            status_code=500,
            detail={
                'error': '服务器内部错误',
                'code': 'INTERNAL_ERROR'
            }
        )
    
@router.get("/addresses/{device_id}")
def get_device_addresses(
    device_id: int,
    current_user: User = Depends(get_current_user)
):
    """获取设备的采集地址列表"""
    try:
        with db_manager.get_db() as db:
            device = db.query(Device).filter(Device.id == device_id).first()
            
            if not device:
                raise HTTPException(
                    status_code=404,
                    detail={
                        'error': '设备不存在',
                        'code': 'DEVICE_NOT_FOUND'
                    }
                )
            
            # 权限检查
            if current_user.role != 'super_admin' and device.group_id != current_user.group_id:
                raise HTTPException(
                    status_code=403,
                    detail={
                        'error': '无权访问该设备',
                        'code': 'ACCESS_DENIED'
                    }
                )
            
            addresses = device.get_addresses()
            
            return {
                'device_id': device_id,
                'device_name': device.name,
                'addresses': addresses
            }
            
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail={
                'error': '无效的设备ID',
                'code': 'INVALID_DEVICE_ID'
            }
        )
    except Exception as e:
        logger.error(f"获取设备地址列表异常: {e}")
        raise HTTPException(
            status_code=500,
            detail={
                'error': '服务器内部错误',
                'code': 'INTERNAL_ERROR'
            }
        )

@router.get("/anomalies")
def get_anomaly_analysis(
    device_id: Optional[int] = Query(None, description="设备ID"),
    group_id: Optional[int] = Query(None, description="分组ID"),
    time_range: str = Query("24h", description="时间范围"),
    current_user: User = Depends(get_current_user)
):
    """获取异常分析数据
    
    根据用户权限和分组筛选异常数据：
    - 超级管理员：可查看所有设备异常
    - 普通用户：只能查看所属分组的设备异常
    """
    try:
        # 解析时间范围
        now = datetime.now()
        if time_range == "10m":
            start_time = now - timedelta(minutes=10)
        elif time_range == "30m":
            start_time = now - timedelta(minutes=30)
        elif time_range == "1h":
            start_time = now - timedelta(hours=1)
        elif time_range == "6h":
            start_time = now - timedelta(hours=6)
        elif time_range == "24h":
            start_time = now - timedelta(hours=24)
        elif time_range == "7d":
            start_time = now - timedelta(days=7)
        elif time_range == "30d":
            start_time = now - timedelta(days=30)
        else:
            start_time = now - timedelta(hours=24)
        
        # 权限控制：普通用户只能查看自己分组的数据
        if current_user.role != 'super_admin':
            if group_id and group_id != current_user.group_id:
                raise HTTPException(
                    status_code=403,
                    detail={
                        'error': '无权访问该分组数据',
                        'code': 'ACCESS_DENIED'
                    }
                )
            # 如果没有指定分组，默认使用用户所属分组
            if not group_id:
                group_id = current_user.group_id
            
            # 如果指定了设备，检查设备是否属于用户分组
            if device_id:
                with db_manager.get_db() as db:
                    device = db.query(Device).filter(Device.id == device_id).first()
                    if not device or device.group_id != current_user.group_id:
                        raise HTTPException(
                            status_code=403,
                            detail={
                                'error': '无权访问该设备',
                                'code': 'ACCESS_DENIED'
                            }
                        )
        
        # 查询异常数据
        anomaly_data = db_manager.query_anomalies(
            device_id=device_id,
            group_id=group_id,
            start_time=start_time,
            end_time=now
        )
        
        # 添加额外的统计信息
        anomaly_data['query_info'] = {
            'device_id': device_id,
            'group_id': group_id,
            'time_range': time_range,
            'user_role': current_user.role,
            'query_time': now.isoformat()
        }
        
        return anomaly_data
        
    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail={
                'error': '参数格式错误',
                'code': 'INVALID_PARAMETERS',
                'message': str(e)
            }
        )
    except Exception as e:
        logger.error(f"获取异常分析数据异常: {e}")
        raise HTTPException(
            status_code=500,
            detail={
                'error': '服务器内部错误',
                'code': 'INTERNAL_ERROR'
            }
        )

@router.post("/scan-all-devices")
def scan_all_devices(
    current_user: User = Depends(get_current_user)
):
    """一键扫描所有设备状态"""
    try:
        # 获取用户可访问的设备
        with db_manager.get_db() as db:
            if current_user.role == 'super_admin':
                devices = db.query(Device).filter(Device.is_active == True).all()
            else:
                devices = db.query(Device).filter(
                    Device.is_active == True,
                    Device.group_id == current_user.group_id
                ).all()

        scan_results = []
        for device in devices:
            try:
                # 这里可以添加实际的设备扫描逻辑
                # 暂时返回模拟结果
                scan_results.append({
                    'device_id': device.id,
                    'device_name': device.name,
                    'status': device.status,
                    'is_connected': device.is_connected,
                    'last_scan': datetime.now().isoformat(),
                    'scan_result': 'success'
                })
            except Exception as e:
                logger.warning(f"扫描设备 {device.name} 失败: {e}")
                scan_results.append({
                    'device_id': device.id,
                    'device_name': device.name,
                    'status': device.status,
                    'is_connected': device.is_connected,
                    'last_scan': datetime.now().isoformat(),
                    'scan_result': 'failed',
                    'error': str(e)
                })

        return {
            'success': True,
            'message': f'设备扫描完成，共扫描 {len(devices)} 个设备',
            'scan_results': scan_results,
            'scan_time': datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"一键扫描设备异常: {e}")
        raise HTTPException(
            status_code=500,
            detail={
                'error': '设备扫描失败',
                'code': 'SCAN_ERROR',
                'message': str(e)
            }
        )

@router.post("/export-report")
def export_report(
    report_data: dict,
    current_user: User = Depends(get_current_user)
):
    """生成分析报告"""
    try:
        report_type = report_data.get('type', 'comprehensive')
        time_range = report_data.get('time_range', '24h')
        device_id = report_data.get('device_id')
        group_id = report_data.get('group_id')
        analysis_mode = report_data.get('analysis_mode', 'overview')

        # 生成报告数据
        now = datetime.now()
        report_content = {
            'report_type': report_type,
            'generated_at': now.isoformat(),
            'generated_by': current_user.username,
            'user_role': current_user.role,
            'parameters': {
                'time_range': time_range,
                'device_id': device_id,
                'group_id': group_id,
                'analysis_mode': analysis_mode
            }
        }

        # 根据报告类型生成不同的内容
        if report_type == 'dashboard':
            # 仪表板报告
            try:
                stats = db_manager.get_dashboard_stats()
                report_content['dashboard_stats'] = stats
            except Exception as e:
                logger.warning(f"获取仪表板统计失败: {e}")
                report_content['dashboard_stats'] = {}

        elif report_type == 'comprehensive':
            # 综合报告
            try:
                # 获取统计概览
                stats = db_manager.get_dashboard_stats()
                report_content['overview'] = stats

                # 获取异常数据
                if time_range:
                    start_time = now - timedelta(hours=24)  # 默认24小时
                    anomaly_data = db_manager.query_anomalies(
                        device_id=device_id,
                        group_id=group_id,
                        start_time=start_time,
                        end_time=now
                    )
                    report_content['anomaly_analysis'] = anomaly_data

                # 获取设备列表
                with db_manager.get_db() as db:
                    if current_user.role == 'super_admin':
                        devices = db.query(Device).filter(Device.is_active == True).all()
                    else:
                        devices = db.query(Device).filter(
                            Device.is_active == True,
                            Device.group_id == current_user.group_id
                        ).all()

                    report_content['device_list'] = [
                        {
                            'id': device.id,
                            'name': device.name,
                            'plc_type': device.plc_type,
                            'protocol': device.protocol,
                            'ip_address': device.ip_address,
                            'status': device.status,
                            'is_connected': device.is_connected
                        }
                        for device in devices
                    ]

            except Exception as e:
                logger.warning(f"生成综合报告内容失败: {e}")
                report_content['error'] = str(e)

        # 生成文件名
        filename = f"plc_report_{report_type}_{now.strftime('%Y%m%d_%H%M%S')}.json"

        # 这里可以实现实际的文件保存和下载逻辑
        # 暂时返回报告内容供前端处理

        return {
            'success': True,
            'message': '报告生成成功',
            'filename': filename,
            'report_content': report_content
        }

    except Exception as e:
        logger.error(f"生成报告异常: {e}")
        raise HTTPException(
            status_code=500,
            detail={
                'error': '报告生成失败',
                'code': 'REPORT_ERROR',
                'message': str(e)
            }
        )

@router.get("/cache/clear")
def clear_expired_cache(
    current_user: User = Depends(get_super_admin_user)
):
    """清理过期缓存（仅超级管理员）"""
    try:
        # 如果使用PostgreSQL管理器，清理缓存
        if hasattr(db_manager, 'clear_expired_cache'):
            cleared_count = db_manager.clear_expired_cache()
            return {
                'success': True,
                'message': f'缓存清理完成，清理了 {cleared_count} 条过期记录',
                'cleared_count': cleared_count
            }
        else:
            return {
                'success': False,
                'message': '当前数据库架构不支持缓存清理功能'
            }

    except Exception as e:
        logger.error(f"清理缓存异常: {e}")
        raise HTTPException(
            status_code=500,
            detail={
                'error': '缓存清理失败',
                'code': 'CACHE_ERROR',
                'message': str(e)
            }
        )

# 新的统计分析API端点

@router.get("/statistics/v2")
def get_data_statistics_v2(
    device_id: Optional[int] = Query(None, description="设备ID"),
    group_id: Optional[int] = Query(None, description="分组ID"),
    time_range: str = Query("24h", description="时间范围: 10m, 30m, 1h, 24h, 7d, 30d"),
    analysis_mode: str = Query("overview", description="分析模式: overview, anomaly, performance"),
    current_user: User = Depends(get_current_user)
):
    """获取数据统计信息（新版本，使用PostgreSQL）"""
    try:
        # 权限过滤 - 非超级管理员只能访问自己分组的设备
        if current_user.role != 'super_admin':
            if group_id and group_id != current_user.group_id:
                raise HTTPException(
                    status_code=403,
                    detail={'error': '无权访问该分组', 'code': 'ACCESS_DENIED'}
                )
            group_id = current_user.group_id

        # 根据分析模式获取不同的统计数据
        if analysis_mode == "overview":
            statistics = db_manager.get_device_statistics(
                device_id=device_id,
                group_id=group_id,
                time_range=time_range
            )
        elif analysis_mode == "anomaly":
            statistics = db_manager.get_anomaly_analysis(
                time_range=time_range,
                device_id=device_id
            )
        elif analysis_mode == "performance":
            statistics = db_manager.get_performance_metrics(
                time_range=time_range,
                group_id=group_id
            )
        else:
            raise HTTPException(
                status_code=400,
                detail={'error': '无效的分析模式', 'code': 'INVALID_ANALYSIS_MODE'}
            )

        return {
            'success': True,
            'data': statistics,
            'analysis_mode': analysis_mode,
            'time_range': time_range,
            'timestamp': datetime.now().isoformat()
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"获取统计数据失败: {e}")
        raise HTTPException(
            status_code=500,
            detail={
                'error': '统计数据获取失败',
                'code': 'STATISTICS_ERROR',
                'message': str(e)
            }
        )

@router.get("/anomaly-analysis")
def get_anomaly_analysis(
    device_id: Optional[int] = Query(None, description="设备ID"),
    time_range: str = Query("24h", description="时间范围: 10m, 30m, 1h, 24h, 7d, 30d"),
    current_user: User = Depends(get_current_user)
):
    """获取异常分析数据"""
    try:
        # 权限检查会在数据库查询时处理
        statistics = db_manager.get_anomaly_analysis(
            time_range=time_range,
            device_id=device_id
        )

        return {
            'success': True,
            'data': statistics,
            'timestamp': datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"获取异常分析失败: {e}")
        raise HTTPException(
            status_code=500,
            detail={
                'error': '异常分析获取失败',
                'code': 'ANALYSIS_ERROR',
                'message': str(e)
            }
        )

@router.get("/performance-metrics")
def get_performance_metrics(
    group_id: Optional[int] = Query(None, description="分组ID"),
    time_range: str = Query("24h", description="时间范围: 10m, 30m, 1h, 24h, 7d, 30d"),
    current_user: User = Depends(get_current_user)
):
    """获取性能指标数据"""
    try:
        # 权限过滤
        if current_user.role != 'super_admin':
            group_id = current_user.group_id

        statistics = db_manager.get_performance_metrics(
            time_range=time_range,
            group_id=group_id
        )

        return {
            'success': True,
            'data': statistics,
            'timestamp': datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"获取性能指标失败: {e}")
        raise HTTPException(
            status_code=500,
            detail={
                'error': '性能指标获取失败',
                'code': 'PERFORMANCE_ERROR',
                'message': str(e)
            }
        )

@router.post("/export-report")
def export_analysis_report(
    report_type: str = Query(..., description="报告类型: comprehensive, anomaly, performance"),
    time_range: str = Query("24h", description="时间范围: 10m, 30m, 1h, 24h, 7d, 30d"),
    device_id: Optional[int] = Query(None, description="设备ID"),
    group_id: Optional[int] = Query(None, description="分组ID"),
    format: str = Query("json", description="导出格式: json, csv"),
    current_user: User = Depends(get_current_user)
):
    """导出分析报告"""
    try:
        # 权限过滤
        if current_user.role != 'super_admin':
            group_id = current_user.group_id

        # 创建报告生成器实例
        report_generator = ReportGenerator()
        
        # 使用报告生成器生成报告
        if report_type == 'comprehensive':
            report_data = report_generator.generate_comprehensive_report(
                time_range=time_range,
                device_id=device_id,
                group_id=group_id,
                user_id=current_user.id
            )
        elif report_type == 'anomaly':
            report_data = report_generator.generate_anomaly_report(
                time_range=time_range,
                device_id=device_id
            )
        elif report_type == 'performance':
            report_data = report_generator.generate_performance_report(
                time_range=time_range,
                group_id=group_id
            )
        else:
            raise HTTPException(
                status_code=400,
                detail={'error': '不支持的报告类型', 'code': 'INVALID_REPORT_TYPE'}
            )

        # 添加用户信息
        report_data['generated_by'] = current_user.username

        # 根据格式返回数据
        if format == 'json':
            content = report_generator.export_to_json(report_data)
            return {
                'success': True,
                'data': json.loads(content),
                'filename': f"report_{report_type}_{time_range}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
            }
        elif format == 'csv':
            content = report_generator.export_to_csv(report_data)
            return {
                'success': True,
                'data': content,
                'filename': f"report_{report_type}_{time_range}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
            }
        else:
            raise HTTPException(
                status_code=400,
                detail={'error': '不支持的导出格式', 'code': 'INVALID_FORMAT'}
            )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"导出报告失败: {e}")
        raise HTTPException(
            status_code=500,
            detail={
                'error': '报告导出失败',
                'code': 'EXPORT_ERROR',
                'message': str(e)
            }
        )

@router.get("/latest")
def get_latest_data(
    device_id: int = Query(..., description="设备ID"),
    limit: int = Query(10, description="返回数据条数"),
    current_user: User = Depends(get_current_user)
):
    """获取设备最新数据"""
    try:
        # 验证设备存在
        device = db_manager.get_device_by_id(device_id)
        if not device:
            return {
                "error": "DEVICE_NOT_FOUND",
                "message": f"设备ID {device_id} 不存在"
            }
        
        # 查询最新数据
        latest_data = db_manager.query_latest_data(device_id, limit)
        
        if not latest_data:
            return {
                "data": [],
                "total": 0,
                "device_id": device_id,
                "device_name": device.get("name", f"设备{device_id}")
            }
        
        # 格式化数据
        formatted_data = []
        for row in latest_data:
            formatted_data.append({
                "timestamp": row.get("time", "").isoformat() if row.get("time") else "",
                "address": row.get("address", ""),
                "value": row.get("value", 0),
                "quality": 1,  # 默认质量为好
                "station_id": row.get("station_id", 1),
                "device_name": row.get("device_name", device.get("name", f"设备{device_id}")),
                "device_id": row.get("device_id", device_id)
            })
        
        return {
            "data": formatted_data,
            "total": len(formatted_data),
            "device_id": device_id,
            "device_name": device.get("name", f"设备{device_id}")
        }
        
    except Exception as e:
        logger.error(f"获取最新数据失败: {e}")
        return {
            "error": "QUERY_FAILED",
            "message": f"查询失败: {str(e)}"
        }

# 导出路由器
__all__ = ['router']