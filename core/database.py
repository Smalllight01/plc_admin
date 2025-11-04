# -*- coding: utf-8 -*-
"""
PostgreSQL数据库管理器
统一的PostgreSQL数据库架构，替代SQLite+InfluxDB
"""

import psycopg2
from psycopg2.extras import RealDictCursor, Json
import psycopg2.extras
from contextlib import contextmanager
from typing import Generator, List, Dict, Any, Optional, Union
import os
import json
from datetime import datetime, timedelta, timezone
from loguru import logger
import asyncio
from concurrent.futures import ThreadPoolExecutor

from app.config import config

# 强制使用连接池
try:
    # psycopg2-binary 2.7+
    from psycopg2 import pool as psycopg2_pool
    logger.info("使用 psycopg2.pool 连接池")
except ImportError as e:
    logger.error(f"无法导入psycopg2连接池模块: {e}")
    logger.error("请安装psycopg2-binary: pip install psycopg2-binary>=2.9.9")
    raise ImportError("psycopg2连接池模块不可用，请安装psycopg2-binary")

class PostgreSQLManager:
    """PostgreSQL数据库管理器"""

    def __init__(self):
        # PostgreSQL连接配置
        self.pg_config = {
            'host': os.getenv('POSTGRES_HOST', 'localhost'),
            'port': int(os.getenv('POSTGRES_PORT', 5432)),
            'database': os.getenv('POSTGRES_DATABASE', 'plc_admin'),
            'user': os.getenv('POSTGRES_USER', 'postgres'),
            'password': os.getenv('POSTGRES_PASSWORD', 'password'),
        }

        # 连接池配置
        self.pool_config = {
            'minconn': 5,
            'maxconn': 20,
            'host': self.pg_config['host'],
            'port': self.pg_config['port'],
            'database': self.pg_config['database'],
            'user': self.pg_config['user'],
            'password': self.pg_config['password'],
        }

        self.pool = None
        self.executor = ThreadPoolExecutor(max_workers=10)

        # 初始化数据库
        self.init_database()

    def init_database(self):
        """初始化数据库（仅支持连接池模式）"""
        try:
            logger.info("正在初始化PostgreSQL数据库连接...")
            logger.info(f"数据库配置: {self.pg_config['host']}:{self.pg_config['port']}/{self.pg_config['database']}")
            logger.info(f"用户: {self.pg_config['user']}")

            # 创建连接池
            self.pool = psycopg2_pool.ThreadedConnectionPool(
                **self.pool_config
            )
            logger.info("PostgreSQL连接池创建成功")
            logger.info(f"连接池配置: minconn={self.pool_config['minconn']}, maxconn={self.pool_config['maxconn']}")

            # 测试连接
            with self.get_cursor() as (cursor, conn):
                cursor.execute("SELECT version()")
                version = cursor.fetchone()
                logger.info(f"PostgreSQL版本: {version['version']}")

            logger.info("PostgreSQL数据库连接初始化成功")
            logger.info("注意：表结构和超级管理员需要通过 init_postgresql_db.py 创建")

        except Exception as e:
            logger.error(f"PostgreSQL数据库初始化失败: {e}")
            logger.info("可能的解决方案:")
            logger.info("1. 检查PostgreSQL服务是否运行")
            logger.info("2. 检查连接配置是否正确 (.env文件)")
            logger.info("3. 检查网络连接和防火墙设置")
            logger.info("4. 确认数据库用户权限和密码")
            logger.info("5. 确认数据库已创建: CREATE DATABASE plc_admin;")

            raise

    @contextmanager
    def get_connection(self):
        """获取数据库连接（仅支持连接池模式）"""
        conn = None
        try:
            # 强制使用连接池
            conn = self.pool.getconn()
            yield conn
        except Exception as e:
            if conn:
                conn.rollback()
            logger.error(f"数据库连接失败: {e}")
            raise
        finally:
            if conn:
                self.pool.putconn(conn)

    @contextmanager
    def get_cursor(self):
        """获取数据库游标"""
        with self.get_connection() as conn:
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            try:
                yield cursor, conn
            except Exception as e:
                conn.rollback()
                raise
            finally:
                cursor.close()

    def create_super_admin(self):
        """创建超级管理员"""
        try:
            with self.get_cursor() as (cursor, conn):
                # 检查是否已存在超级管理员
                cursor.execute("SELECT id FROM users WHERE role = 'super_admin' LIMIT 1")
                if cursor.fetchone():
                    logger.info("超级管理员已存在")
                    return

                # 创建默认分组
                cursor.execute("""
                    INSERT INTO groups (name, description, created_at, updated_at)
                    VALUES ('默认分组', '系统默认分组', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                    ON CONFLICT (name) DO NOTHING
                    RETURNING id
                """)
                result = cursor.fetchone()
                if result:
                    group_id = result['id']

                    # 创建超级管理员
                    import bcrypt
                    password_hash = bcrypt.hashpw(config.SUPER_ADMIN_PASSWORD.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

                    cursor.execute("""
                        INSERT INTO users (username, email, password_hash, role, is_active, group_id, created_at, updated_at)
                        VALUES (%s, %s, %s, 'super_admin', TRUE, %s, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                    """, (
                        config.SUPER_ADMIN_USERNAME,
                        config.SUPER_ADMIN_EMAIL,
                        password_hash,
                        group_id
                    ))

                    conn.commit()
                    logger.info(f"超级管理员创建成功: {config.SUPER_ADMIN_USERNAME}")

        except Exception as e:
            logger.error(f"创建超级管理员失败: {e}")
            raise

    def write_plc_data(self, device_id: int, device_name: str, address: str, value: float,
                       station_id: int = 1, timestamp=None, metadata=None):
        """写入PLC数据到PostgreSQL

        Args:
            device_id: 设备ID
            device_name: 设备名称
            address: 地址
            value: 数值
            station_id: 站号，默认为1
            timestamp: 时间戳，如果为None则使用当前时间
            metadata: 额外的元数据字典

        Returns:
            bool: 写入是否成功
        """
        try:
            with self.get_cursor() as (cursor, conn):
                # 根据实际表结构调整SQL插入语句
                # 实际列顺序: id, device_id, address, value, raw_value, unit, data_type, quality, timestamp, 
                #           device_name, station_id, scaled_value, response_time, register_type, function_code, 
                #           byte_order, word_swap, scan_rate, created_at
                insert_query = """
                INSERT INTO device_data (
                    device_id, address, value, raw_value, unit, data_type, quality, timestamp,
                    device_name, station_id, scaled_value, response_time, register_type, function_code,
                    byte_order, word_swap, scan_rate, created_at
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """

                # 提取元数据
                raw_value = None
                scaled_value = value
                data_type = None
                unit = None
                quality = 1  # 修改为整数类型，1表示good
                response_time = None
                register_type = None
                function_code = None
                byte_order = None
                word_swap = False
                scan_rate = None

                if metadata:
                    raw_value = metadata.get('rawValue')
                    data_type = metadata.get('dataType')
                    unit = metadata.get('unit')
                    # quality映射：good=1, bad=0, uncertain=2
                    quality_str = metadata.get('quality', 'good')
                    if quality_str == 'good':
                        quality = 1
                    elif quality_str == 'bad':
                        quality = 0
                    elif quality_str == 'uncertain':
                        quality = 2
                    else:
                        quality = 1  # 默认为good
                    response_time = metadata.get('responseTime')
                    register_type = metadata.get('registerType')
                    function_code = metadata.get('functionCode')
                    byte_order = metadata.get('byteOrder')
                    word_swap = metadata.get('wordSwap', False)
                    scan_rate = metadata.get('scanRate')

                # 设置时间戳，使用UTC时区
                if not timestamp:
                    timestamp = datetime.now(timezone.utc)

                cursor.execute(insert_query, (
                    device_id, address, value, raw_value, unit, data_type, quality, timestamp,
                    device_name, station_id, scaled_value, response_time, register_type, function_code,
                    byte_order, word_swap, scan_rate, timestamp  # created_at使用相同的timestamp
                ))

                conn.commit()

                # 记录日志
                logger.info(f"写入PLC数据到PostgreSQL: {device_name}({device_id}) 地址:{address} 值:{value} 时间:{timestamp}")
                return True

        except Exception as e:
            logger.error(f"写入PLC数据到PostgreSQL失败: {e}")
            return False

    def write_batch_plc_data(self, device_id: int, device_name: str, data_points: List[Dict]):
        """批量写入PLC数据

        Args:
            device_id: 设备ID
            device_name: 设备名称
            data_points: 数据点列表

        Returns:
            bool: 写入是否成功
        """
        try:
            if not data_points:
                return True

            with self.get_cursor() as (cursor, conn):
                insert_query = """
                INSERT INTO device_data (
                    device_id, device_name, address, station_id, value,
                    raw_value, scaled_value, data_type, unit, quality,
                    response_time, register_type, function_code,
                    byte_order, word_swap, scan_rate, created_at
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """

                insert_data = []
                current_time = datetime.now(timezone.utc)

                for data_point in data_points:
                    address = data_point.get('address', '')
                    value = data_point.get('value', 0.0)
                    timestamp = data_point.get('timestamp', current_time)
                    metadata = data_point.get('metadata', {})

                    # 提取元数据
                    raw_value = metadata.get('rawValue')
                    scaled_value = value
                    data_type = metadata.get('dataType')
                    unit = metadata.get('unit')
                    quality = metadata.get('quality', 'good')
                    response_time = metadata.get('responseTime')
                    register_type = metadata.get('registerType')
                    function_code = metadata.get('functionCode')
                    byte_order = metadata.get('byteOrder')
                    word_swap = metadata.get('wordSwap', False)
                    scan_rate = metadata.get('scanRate')
                    station_id = metadata.get('stationId', 1)

                    insert_data.append((
                        device_id, device_name, address, station_id, value,
                        raw_value, scaled_value, data_type, unit, quality,
                        response_time, register_type, function_code,
                        byte_order, word_swap, scan_rate, timestamp
                    ))

                # 批量插入
                psycopg2.extras.execute_batch(cursor, insert_query, insert_data)
                conn.commit()

                logger.info(f"批量写入PLC数据: {device_name}({device_id}) 共{len(insert_data)}个数据点")
                return True

        except Exception as e:
            logger.error(f"批量写入PLC数据失败: {e}")
            return False

    def write_enhanced_plc_data(self, device_id: int, device_name: str, address_config: dict,
                                 raw_value: float, scaled_value: float, timestamp=None,
                                 response_time=None):
        """写入增强的PLC数据（包含完整地址配置信息）

        Args:
            device_id: 设备ID
            device_name: 设备名称
            address_config: 地址配置字典
            raw_value: 原始数值
            scaled_value: 缩放后的数值
            timestamp: 时间戳
            response_time: 响应时间（毫秒）

        Returns:
            bool: 写入是否成功
        """
        try:
            # 构建元数据
            metadata = {
                'stationId': address_config.get('stationId', 1),
                'registerType': address_config.get('registerType', 'holding'),
                'functionCode': address_config.get('functionCode', 3),
                'dataType': address_config.get('type', 'int16'),
                'unit': address_config.get('unit', ''),
                'rawValue': raw_value,
                'scaledValue': scaled_value,
                'scanRate': address_config.get('scanRate', 1000),
                'byteOrder': address_config.get('byteOrder', 'CDAB'),
                'wordSwap': address_config.get('wordSwap', False),
                'quality': 'good' if scaled_value is not None else 'bad'
            }

            if response_time is not None:
                metadata['responseTime'] = response_time

            # 使用分离的地址和站号字段
            address = address_config.get('address', '')
            station_id = address_config.get('stationId', 1)

            # 使用现有的写入方法
            return self.write_plc_data(
                device_id=device_id,
                device_name=device_name,
                address=address,
                station_id=station_id,
                value=scaled_value,
                timestamp=timestamp,
                metadata=metadata
            )

        except Exception as e:
            logger.error(f"写入增强PLC数据失败: {e}")
            return False

    def write_communication_error(self, device_id: int, device_name: str, error_message: str,
                                 error_type: str = "connection_failed", severity: str = "high",
                                 address: str = None, station_id: int = None, timestamp=None):
        """写入通信异常数据"""
        try:
            with self.get_cursor() as (cursor, conn):
                insert_query = """
                INSERT INTO anomaly_records (
                    device_id, device_name, address, station_id,
                    anomaly_type, anomaly_description, value, severity, detected_at
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                """

                if not timestamp:
                    timestamp = datetime.now(timezone.utc)

                cursor.execute(insert_query, (
                    device_id, device_name, address or 'communication', station_id or 1,
                    'communication_error', f"通信异常: {error_message}", None,
                    severity, timestamp
                ))

                conn.commit()
                logger.info(f"记录通信异常: {device_name}({device_id}) - {error_type}: {error_message}")
                return True

        except Exception as e:
            logger.error(f"写入通信异常失败: {e}")
            return False

    def query_latest_data(self, device_id: int, limit: int = 100):
        """查询设备最新数据"""
        try:
            with self.get_cursor() as (cursor, conn):
                # 检查设备状态
                cursor.execute("""
                    SELECT is_connected, status FROM devices
                    WHERE id = %s AND is_active = TRUE
                """, (device_id,))
                device = cursor.fetchone()

                if not device or not device['is_connected'] or device['status'] != 'online':
                    logger.info(f"设备 {device_id} 不在线或未激活，跳过数据查询")
                    return []

                query = """
                SELECT device_id, device_name, address, station_id, value, created_at
                FROM device_data
                WHERE device_id = %s AND created_at > CURRENT_TIMESTAMP - INTERVAL '5 minutes'
                ORDER BY created_at DESC
                LIMIT %s
                """

                cursor.execute(query, (device_id, limit))
                data = cursor.fetchall()

                # 转换为字典格式
                result = []
                # 使用UTC时区的当前时间，与数据库时间戳保持一致
                current_time = datetime.now(timezone.utc)

                for row in data:
                    # 检查数据时间有效性（最近3分钟内）
                    # 确保row['created_at']也是timezone-aware的datetime
                    created_at = row['created_at']
                    if created_at.tzinfo is None:
                        # 如果数据库返回的是naive datetime，假设它是UTC时间
                        created_at = created_at.replace(tzinfo=timezone.utc)
                    
                    time_diff = current_time - created_at
                    if time_diff.total_seconds() > 180:  # 超过3分钟的数据不返回
                        continue

                    result.append({
                        'time': row['created_at'],
                        'device_id': row['device_id'],
                        'device_name': row['device_name'],
                        'address': row['address'],
                        'station_id': row['station_id'],
                        'value': row['value']
                    })

                return result

        except Exception as e:
            logger.error(f"查询最新数据失败: {e}")
            return []

    def query_history_data(self, device_id: int, start_time: datetime, end_time: datetime,
                          address: str = None, limit: int = 1000, offset: int = 0):
        """查询历史数据"""
        try:
            with self.get_cursor() as (cursor, conn):
                query = """
                SELECT device_id, device_name, address, station_id, value, created_at
                FROM device_data
                WHERE device_id = %s AND created_at BETWEEN %s AND %s
                """

                params = [device_id, start_time, end_time]

                if address:
                    query += " AND address = %s"
                    params.append(address)

                query += " ORDER BY created_at DESC"

                # 添加分页
                if offset > 0:
                    query += " LIMIT %s OFFSET %s"
                    params.extend([limit, offset])
                else:
                    query += " LIMIT %s"
                    params.append(limit)

                cursor.execute(query, params)
                data = cursor.fetchall()

                result = []
                for row in data:
                    result.append({
                        'time': row['created_at'],
                        'device_id': row['device_id'],
                        'device_name': row['device_name'],
                        'address': row['address'],
                        'station_id': row['station_id'],
                        'value': row['value']
                    })

                return result

        except Exception as e:
            logger.error(f"查询历史数据失败: {e}")
            return []

    def query_latest_data_by_device_config(self, device_id: int, limit: int = 100):
        """根据设备配置查询最新数据（兼容方法）"""
        return self.query_latest_data(device_id, limit)

    def query_history_data_by_device_config(self, device_id: int, start_time: datetime, end_time: datetime,
                                          address: str = None, station_id: int = None, limit: int = 1000, offset: int = 0):
        """根据设备配置查询历史数据（兼容方法）"""
        # 忽略station_id参数，因为现有的query_history_data方法不支持
        return self.query_history_data(device_id, start_time, end_time, address, limit, offset)

    def query_statistics(self, device_id: int, start_time: datetime, end_time: datetime):
        """查询统计数据"""
        try:
            with self.get_cursor() as (cursor, conn):
                query = """
                SELECT
                    COUNT(*) as total_points,
                    COUNT(DISTINCT address) as unique_addresses,
                    MIN(created_at) as start_time,
                    MAX(created_at) as end_time,
                    AVG(value) as avg_value,
                    MAX(value) as max_value,
                    MIN(value) as min_value
                FROM device_data
                WHERE device_id = %s AND created_at BETWEEN %s AND %s
                """

                cursor.execute(query, (device_id, start_time, end_time))
                stats = cursor.fetchone()

                # 查询每个地址的统计
                address_query = """
                SELECT address, COUNT(*) as count, AVG(value) as avg_value
                FROM device_data
                WHERE device_id = %s AND created_at BETWEEN %s AND %s
                GROUP BY address
                ORDER BY count DESC
                """

                cursor.execute(address_query, (device_id, start_time, end_time))
                address_stats = cursor.fetchall()

                addresses = {}
                for addr_stat in address_stats:
                    addresses[addr_stat['address']] = {
                        'count': addr_stat['count'],
                        'avg_value': float(addr_stat['avg_value']) if addr_stat['avg_value'] else 0
                    }

                return {
                    'total_points': stats['total_points'],
                    'unique_addresses': stats['unique_addresses'],
                    'start_time': stats['start_time'].isoformat() if stats['start_time'] else None,
                    'end_time': stats['end_time'].isoformat() if stats['end_time'] else None,
                    'avg_value': float(stats['avg_value']) if stats['avg_value'] else 0,
                    'max_value': float(stats['max_value']) if stats['max_value'] else 0,
                    'min_value': float(stats['min_value']) if stats['min_value'] else 0,
                    'addresses': addresses
                }

        except Exception as e:
            logger.error(f"查询统计数据失败: {e}")
            return {
                'total_points': 0,
                'unique_addresses': 0,
                'addresses': {},
                'error': str(e)
            }

    def query_anomalies(self, device_id: int = None, group_id: int = None,
                       start_time: datetime = None, end_time: datetime = None):
        """查询异常数据"""
        try:
            with self.get_cursor() as (cursor, conn):
                # 设置默认时间范围，使用UTC时区
                if not end_time:
                    end_time = datetime.now(timezone.utc)
                if not start_time:
                    start_time = end_time - timedelta(hours=24)

                # 构建查询条件
                conditions = ["detected_at BETWEEN %s AND %s"]
                params = [start_time, end_time]

                if device_id:
                    conditions.append("device_id = %s")
                    params.append(device_id)
                elif group_id:
                    # 如果指定了分组，查询该分组下的设备
                    conditions.append("device_id IN (SELECT id FROM devices WHERE group_id = %s)")
                    params.append(group_id)

                query = f"""
                SELECT
                    device_id, device_name, address, station_id,
                    anomaly_type, anomaly_description, value, severity, detected_at
                FROM anomaly_records
                WHERE {' AND '.join(conditions)}
                ORDER BY detected_at DESC
                """

                cursor.execute(query, params)
                anomalies = cursor.fetchall()

                # 获取异常统计
                summary_query = f"""
                SELECT
                    COUNT(*) as total_anomalies,
                    COUNT(CASE WHEN anomaly_type = 'value_spike' THEN 1 END) as value_spike,
                    COUNT(CASE WHEN anomaly_type = 'data_interruption' THEN 1 END) as data_interruption,
                    COUNT(CASE WHEN anomaly_type = 'out_of_range' THEN 1 END) as out_of_range,
                    COUNT(CASE WHEN anomaly_type = 'communication_error' THEN 1 END) as communication_error
                FROM anomaly_records
                WHERE {' AND '.join(conditions)}
                """

                cursor.execute(summary_query, params)
                summary = cursor.fetchone()

                # 转换结果
                result_anomalies = []
                for anomaly in anomalies:
                    result_anomalies.append({
                        'device_id': anomaly['device_id'],
                        'device_name': anomaly['device_name'],
                        'address': anomaly['address'],
                        'station_id': anomaly['station_id'],
                        'anomaly_type': anomaly['anomaly_type'],
                        'anomaly_description': anomaly['anomaly_description'],
                        'value': anomaly['value'],
                        'severity': anomaly['severity'],
                        'timestamp': anomaly['detected_at'].isoformat()
                    })

                return {
                    'anomalies': result_anomalies,
                    'summary': {
                        'total_anomalies': summary['total_anomalies'],
                        'anomaly_types': {
                            'value_spike': summary['value_spike'],
                            'data_interruption': summary['data_interruption'],
                            'out_of_range': summary['out_of_range'],
                            'communication_error': summary['communication_error']
                        }
                    },
                    'time_range': {
                        'start': start_time.isoformat(),
                        'end': end_time.isoformat()
                    }
                }

        except Exception as e:
            logger.error(f"查询异常数据失败: {e}")
            return {
                'anomalies': [],
                'summary': {
                    'total_anomalies': 0,
                    'anomaly_types': {
                        'value_spike': 0,
                        'data_interruption': 0,
                        'out_of_range': 0,
                        'communication_error': 0
                    }
                },
                'error': str(e)
            }

    def get_cache(self, cache_key: str) -> Optional[Dict]:
        """获取缓存数据"""
        try:
            with self.get_cursor() as (cursor, conn):
                query = """
                SELECT cache_data FROM statistics_cache
                WHERE cache_key = %s AND expire_at > CURRENT_TIMESTAMP
                """

                cursor.execute(query, (cache_key,))
                result = cursor.fetchone()

                if result:
                    return dict(result['cache_data'])
                return None

        except Exception as e:
            logger.error(f"获取缓存失败: {e}")
            return None

    def set_cache(self, cache_key: str, cache_data: Dict, cache_type: str,
                  device_id: int = None, group_id: int = None,
                  time_range: str = None, expire_seconds: int = 300):
        """设置缓存数据"""
        try:
            with self.get_cursor() as (cursor, conn):
                expire_at = datetime.now(timezone.utc) + timedelta(seconds=expire_seconds)

                query = """
                INSERT INTO statistics_cache
                (cache_key, cache_data, cache_type, device_id, group_id, time_range, expire_at)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (cache_key)
                DO UPDATE SET
                    cache_data = EXCLUDED.cache_data,
                    expire_at = EXCLUDED.expire_at
                """

                cursor.execute(query, (
                    cache_key, Json(cache_data), cache_type,
                    device_id, group_id, time_range, expire_at
                ))

                conn.commit()
                return True

        except Exception as e:
            logger.error(f"设置缓存失败: {e}")
            return False

    def clear_expired_cache(self):
        """清理过期缓存"""
        try:
            with self.get_cursor() as (cursor, conn):
                cursor.execute("""
                    DELETE FROM statistics_cache
                    WHERE expire_at < CURRENT_TIMESTAMP
                """)

                deleted_count = cursor.rowcount
                conn.commit()

                if deleted_count > 0:
                    logger.info(f"清理过期缓存: {deleted_count}条")

                return deleted_count

        except Exception as e:
            logger.error(f"清理过期缓存失败: {e}")
            return 0

    def get_dashboard_stats(self) -> Dict:
        """获取仪表板统计数据"""
        try:
            # 尝试从缓存获取
            cache_key = "dashboard_stats"
            cached_data = self.get_cache(cache_key)
            if cached_data:
                return cached_data

            with self.get_cursor() as (cursor, conn):
                # 从统计概览视图获取数据
                cursor.execute("SELECT * FROM statistics_overview LIMIT 1")
                stats = cursor.fetchone()

                if stats:
                    result = dict(stats)

                    # 设置缓存
                    self.set_cache(cache_key, result, 'dashboard', expire_seconds=300)
                    return result
                else:
                    # 如果视图没有数据，手动计算
                    return self._calculate_dashboard_stats()

        except Exception as e:
            logger.error(f"获取仪表板统计数据失败: {e}")
            return self._get_empty_dashboard_stats()

    def _calculate_dashboard_stats(self) -> Dict:
        """手动计算仪表板统计数据"""
        try:
            with self.get_cursor() as (cursor, conn):
                result = {}

                # 设备统计
                cursor.execute("SELECT COUNT(*) as total FROM devices WHERE is_active = TRUE")
                result['total_devices'] = cursor.fetchone()['total']

                cursor.execute("SELECT COUNT(*) as connected FROM devices WHERE is_active = TRUE AND is_connected = TRUE")
                result['connected_devices'] = cursor.fetchone()['connected']

                cursor.execute("SELECT COUNT(*) as online FROM devices WHERE is_active = TRUE AND status = 'online'")
                result['online_devices'] = cursor.fetchone()['online']

                cursor.execute("SELECT COUNT(*) as offline FROM devices WHERE is_active = TRUE AND status = 'offline'")
                result['offline_devices'] = cursor.fetchone()['offline']

                # 数据点统计
                cursor.execute("""
                    SELECT COUNT(*) as count
                    FROM device_data
                    WHERE created_at > CURRENT_TIMESTAMP - INTERVAL '1 hour'
                """)
                result['data_points_last_hour'] = cursor.fetchone()['count']

                # 异常统计
                cursor.execute("""
                    SELECT COUNT(*) as count
                    FROM anomaly_records
                    WHERE detected_at >= CURRENT_DATE
                """)
                result['anomalies_today'] = cursor.fetchone()['count']

                # 响应时间统计
                cursor.execute("""
                    SELECT AVG(response_time) as avg_time
                    FROM device_data
                    WHERE created_at > CURRENT_TIMESTAMP - INTERVAL '1 hour'
                    AND response_time IS NOT NULL
                """)
                avg_time = cursor.fetchone()['avg_time']
                result['avg_response_time'] = float(avg_time) if avg_time else 0

                return result

        except Exception as e:
            logger.error(f"计算仪表板统计数据失败: {e}")
            return self._get_empty_dashboard_stats()

    def _get_empty_dashboard_stats(self) -> Dict:
        """获取空的仪表板统计数据"""
        return {
            'total_devices': 0,
            'connected_devices': 0,
            'online_devices': 0,
            'offline_devices': 0,
            'data_points_last_hour': 0,
            'anomalies_today': 0,
            'avg_response_time': 0
        }

    def get_device_statistics(self, device_id: Optional[int] = None,
                             group_id: Optional[int] = None,
                             time_range: str = '24h') -> Dict:
        """获取设备统计信息"""
        try:
            # 生成缓存键
            cache_key = f"device_stats_{device_id}_{group_id}_{time_range}"
            cached_data = self.get_cache(cache_key)
            if cached_data:
                return cached_data

            # 计算时间范围
            time_mapping = {
                '10m': 10, '30m': 30, '1h': 60, '24h': 1440,
                '7d': 10080, '30d': 43200
            }
            minutes = time_mapping.get(time_range, 1440)

            with self.get_cursor() as (cursor, conn):
                # 基础查询条件
                base_conditions = []
                params = []

                if device_id:
                    base_conditions.append("dd.device_id = %s")
                    params.append(device_id)
                if group_id:
                    base_conditions.append("d.group_id = %s")
                    params.append(group_id)

                where_clause = "AND " + " AND ".join(base_conditions) if base_conditions else ""

                # 获取数据点统计
                cursor.execute(f"""
                    SELECT
                        COUNT(*) as total_data_points,
                        COUNT(DISTINCT dd.device_id) as active_devices,
                        AVG(CASE WHEN dd.value IS NOT NULL THEN 1 ELSE 0 END) * 100 as data_completeness,
                        MIN(dd.timestamp) as earliest_record,
                        MAX(dd.timestamp) as latest_record
                    FROM device_data dd
                    JOIN devices d ON dd.device_id = d.id
                    WHERE dd.timestamp >= NOW() - INTERVAL '{minutes} minutes'
                    {where_clause}
                """, params)

                basic_stats = cursor.fetchone() or {}

                # 获取异常统计
                cursor.execute(f"""
                    SELECT
                        COUNT(*) as total_anomalies,
                        COUNT(DISTINCT ar.device_id) as affected_devices,
                        AVG(ar.confidence_score) as avg_confidence
                    FROM anomaly_records ar
                    JOIN devices d ON ar.device_id = d.id
                    WHERE ar.detected_at >= NOW() - INTERVAL '{minutes} minutes'
                    {where_clause}
                """, params)

                anomaly_stats = cursor.fetchone() or {}

                # 获取响应时间统计
                cursor.execute(f"""
                    SELECT
                        AVG(response_time) as avg_response_time,
                        MIN(response_time) as min_response_time,
                        MAX(response_time) as max_response_time,
                        COUNT(*) as total_requests
                    FROM collect_logs cl
                    JOIN devices d ON cl.device_id = d.id
                    WHERE cl.timestamp >= NOW() - INTERVAL '{minutes} minutes'
                    AND cl.success = TRUE
                    {where_clause}
                """, params)

                performance_stats = cursor.fetchone() or {}

                result = {
                    'time_range': time_range,
                    'data_points': {
                        'total': basic_stats.get('total_data_points', 0),
                        'active_devices': basic_stats.get('active_devices', 0),
                        'completeness': round(basic_stats.get('data_completeness', 0), 2),
                        'earliest_record': basic_stats.get('earliest_record').isoformat() if basic_stats.get('earliest_record') else None,
                        'latest_record': basic_stats.get('latest_record').isoformat() if basic_stats.get('latest_record') else None,
                    },
                    'anomalies': {
                        'total': anomaly_stats.get('total_anomalies', 0),
                        'affected_devices': anomaly_stats.get('affected_devices', 0),
                        'avg_confidence': round(anomaly_stats.get('avg_confidence', 0), 2),
                    },
                    'performance': {
                        'avg_response_time': round(performance_stats.get('avg_response_time', 0), 2),
                        'min_response_time': round(performance_stats.get('min_response_time', 0), 2),
                        'max_response_time': round(performance_stats.get('max_response_time', 0), 2),
                        'total_requests': performance_stats.get('total_requests', 0),
                    }
                }

                # 缓存结果（根据时间范围设置不同的缓存时间）
                expire_seconds = min(300, minutes * 2)  # 最多缓存5分钟
                self.set_cache(cache_key, result, 'device_statistics',
                             device_id=device_id, group_id=group_id,
                             time_range=time_range, expire_seconds=expire_seconds)

                return result

        except Exception as e:
            logger.error(f"获取设备统计失败: {e}")
            return {}

    def get_anomaly_analysis(self, time_range: str = '24h',
                           device_id: Optional[int] = None) -> Dict:
        """获取异常分析数据"""
        try:
            cache_key = f"anomaly_analysis_{time_range}_{device_id}"
            cached_data = self.get_cache(cache_key)
            if cached_data:
                return cached_data

            time_mapping = {
                '10m': 10, '30m': 30, '1h': 60, '24h': 1440,
                '7d': 10080, '30d': 43200
            }
            minutes = time_mapping.get(time_range, 1440)

            with self.get_cursor() as (cursor, conn):
                params = [minutes]
                device_filter = ""
                if device_id:
                    device_filter = "AND ar.device_id = %s"
                    params.append(device_id)

                # 异常类型分布
                cursor.execute(f"""
                    SELECT
                        ar.anomaly_type,
                        COUNT(*) as count,
                        AVG(ar.confidence_score) as avg_confidence,
                        COUNT(DISTINCT ar.device_id) as affected_devices
                    FROM anomaly_records ar
                    WHERE ar.detected_at >= NOW() - INTERVAL %s 'minutes'
                    {device_filter}
                    GROUP BY ar.anomaly_type
                    ORDER BY count DESC
                """, params)

                anomaly_types = [dict(row) for row in cursor.fetchall()]

                # 异常趋势（按小时）
                cursor.execute(f"""
                    SELECT
                        DATE_TRUNC('hour', ar.detected_at) as hour_bucket,
                        COUNT(*) as anomaly_count,
                        COUNT(DISTINCT ar.device_id) as affected_devices
                    FROM anomaly_records ar
                    WHERE ar.detected_at >= NOW() - INTERVAL %s 'minutes'
                    {device_filter}
                    GROUP BY DATE_TRUNC('hour', ar.detected_at)
                    ORDER BY hour_bucket
                """, params)

                anomaly_trend = [dict(row) for row in cursor.fetchall()]

                # 设备异常排行
                cursor.execute(f"""
                    SELECT
                        d.name as device_name,
                        COUNT(ar.id) as anomaly_count,
                        AVG(ar.confidence_score) as avg_confidence,
                        MAX(ar.detected_at) as last_anomaly
                    FROM devices d
                    LEFT JOIN anomaly_records ar ON d.id = ar.device_id
                        AND ar.detected_at >= NOW() - INTERVAL %s 'minutes'
                    GROUP BY d.id, d.name
                    HAVING COUNT(ar.id) > 0
                    ORDER BY anomaly_count DESC
                    LIMIT 10
                """, params[:1])  # 只使用minutes参数

                top_devices = [dict(row) for row in cursor.fetchall()]

                result = {
                    'time_range': time_range,
                    'anomaly_types': anomaly_types,
                    'anomaly_trend': anomaly_trend,
                    'top_anomalous_devices': top_devices,
                    'summary': {
                        'total_anomalies': sum(t['count'] for t in anomaly_types),
                        'unique_anomaly_types': len(anomaly_types),
                        'total_affected_devices': len(set(t['affected_devices'] for t in anomaly_types))
                    }
                }

                # 缓存结果
                expire_seconds = min(600, minutes * 3)  # 最多缓存10分钟
                self.set_cache(cache_key, result, 'anomaly_analysis',
                             device_id=device_id, time_range=time_range,
                             expire_seconds=expire_seconds)

                return result

        except Exception as e:
            logger.error(f"获取异常分析失败: {e}")
            return {}

    def get_performance_metrics(self, time_range: str = '24h',
                              group_id: Optional[int] = None) -> Dict:
        """获取性能指标数据"""
        try:
            cache_key = f"performance_metrics_{time_range}_{group_id}"
            cached_data = self.get_cache(cache_key)
            if cached_data:
                return cached_data

            time_mapping = {
                '10m': 10, '30m': 30, '1h': 60, '24h': 1440,
                '7d': 10080, '30d': 43200
            }
            minutes = time_mapping.get(time_range, 1440)

            with self.get_cursor() as (cursor, conn):
                params = [minutes]
                group_filter = ""
                if group_id:
                    group_filter = "AND d.group_id = %s"
                    params.append(group_id)

                # 采集成功率趋势
                cursor.execute(f"""
                    SELECT
                        DATE_TRUNC('hour', cl.timestamp) as hour_bucket,
                        COUNT(*) as total_requests,
                        COUNT(CASE WHEN cl.success THEN 1 END) as successful_requests,
                        AVG(CASE WHEN cl.success THEN cl.response_time END) as avg_response_time
                    FROM collect_logs cl
                    JOIN devices d ON cl.device_id = d.id
                    WHERE cl.timestamp >= NOW() - INTERVAL %s 'minutes'
                    {group_filter}
                    GROUP BY DATE_TRUNC('hour', cl.timestamp)
                    ORDER BY hour_bucket
                """, params)

                success_trend = []
                for row in cursor.fetchall():
                    total = row['total_requests']
                    successful = row['successful_requests']
                    success_rate = (successful / total * 100) if total > 0 else 0

                    success_trend.append({
                        'hour_bucket': row['hour_bucket'].isoformat(),
                        'total_requests': total,
                        'successful_requests': successful,
                        'success_rate': round(success_rate, 2),
                        'avg_response_time': round(row['avg_response_time'] or 0, 2)
                    })

                # 响应时间分布
                cursor.execute(f"""
                    SELECT
                        CASE
                            WHEN cl.response_time < 100 THEN '<100ms'
                            WHEN cl.response_time < 500 THEN '100-500ms'
                            WHEN cl.response_time < 1000 THEN '500ms-1s'
                            WHEN cl.response_time < 5000 THEN '1-5s'
                            ELSE '>5s'
                        END as response_category,
                        COUNT(*) as count
                    FROM collect_logs cl
                    JOIN devices d ON cl.device_id = d.id
                    WHERE cl.timestamp >= NOW() - INTERVAL %s 'minutes'
                    AND cl.success = TRUE
                    {group_filter}
                    GROUP BY response_category
                    ORDER BY
                        CASE
                            WHEN cl.response_time < 100 THEN 1
                            WHEN cl.response_time < 500 THEN 2
                            WHEN cl.response_time < 1000 THEN 3
                            WHEN cl.response_time < 5000 THEN 4
                            ELSE 5
                        END
                """, params)

                response_distribution = [dict(row) for row in cursor.fetchall()]

                # 设备性能排行
                cursor.execute(f"""
                    SELECT
                        d.name as device_name,
                        COUNT(cl.id) as total_requests,
                        COUNT(CASE WHEN cl.success THEN 1 END) as successful_requests,
                        AVG(CASE WHEN cl.success THEN cl.response_time END) as avg_response_time,
                        (COUNT(CASE WHEN cl.success THEN 1 END) * 100.0 / COUNT(cl.id)) as success_rate
                    FROM devices d
                    LEFT JOIN collect_logs cl ON d.id = cl.device_id
                        AND cl.timestamp >= NOW() - INTERVAL %s 'minutes'
                    WHERE d.is_active = TRUE
                    {group_filter}
                    GROUP BY d.id, d.name
                    HAVING COUNT(cl.id) > 0
                    ORDER BY success_rate DESC, avg_response_time ASC
                    LIMIT 10
                """, params)

                device_performance = []
                for row in cursor.fetchall():
                    device_performance.append({
                        'device_name': row['device_name'],
                        'total_requests': row['total_requests'],
                        'successful_requests': row['successful_requests'],
                        'success_rate': round(row['success_rate'], 2),
                        'avg_response_time': round(row['avg_response_time'] or 0, 2)
                    })

                result = {
                    'time_range': time_range,
                    'success_trend': success_trend,
                    'response_distribution': response_distribution,
                    'device_performance': device_performance,
                    'summary': {
                        'overall_success_rate': round(
                            sum(d['success_rate'] * d['total_requests'] for d in device_performance) /
                            sum(d['total_requests'] for d in device_performance) if device_performance else 0, 2
                        ),
                        'avg_response_time': round(
                            sum(d['avg_response_time'] * d['total_requests'] for d in device_performance) /
                            sum(d['total_requests'] for d in device_performance) if device_performance else 0, 2
                        )
                    }
                }

                # 缓存结果
                expire_seconds = min(300, minutes * 2)  # 最多缓存5分钟
                self.set_cache(cache_key, result, 'performance_metrics',
                             group_id=group_id, time_range=time_range,
                             expire_seconds=expire_seconds)

                return result

        except Exception as e:
            logger.error(f"获取性能指标失败: {e}")
            return {}

    def get_active_devices(self):
        """获取所有活跃设备"""
        try:
            with self.get_cursor() as (cursor, conn):
                cursor.execute("""
                    SELECT id, name, plc_type, protocol, ip_address, port,
                           addresses, byte_order, description, is_active,
                           is_connected, status, last_collect_time,
                           collect_interval, group_id
                    FROM devices
                    WHERE is_active = TRUE
                    ORDER BY id
                """)

                devices = []
                for row in cursor.fetchall():
                    devices.append(dict(row))

                return devices
        except Exception as e:
            logger.error(f"获取活跃设备失败: {e}")
            return []

    def get_device_by_id(self, device_id):
        """根据ID获取设备"""
        try:
            with self.get_cursor() as (cursor, conn):
                cursor.execute("""
                    SELECT id, name, plc_type, protocol, ip_address, port,
                           addresses, byte_order, description, is_active,
                           is_connected, status, last_collect_time,
                           collect_interval, group_id
                    FROM devices
                    WHERE id = %s
                """, (device_id,))

                result = cursor.fetchone()
                return dict(result) if result else None
        except Exception as e:
            logger.error(f"获取设备失败: {e}")
            return None

    def save_device_data(self, device_id, address_data, timestamp):
        """保存设备数据"""
        try:
            with self.get_cursor() as (cursor, conn):
                for address, data in address_data.items():
                    cursor.execute("""
                        INSERT INTO device_data
                        (device_id, address, value, raw_value, unit,
                         data_type, quality, timestamp)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    """, (
                        device_id, address,
                        data.get('value'),
                        data.get('raw_value'),
                        data.get('unit'),
                        data.get('data_type'),
                        data.get('quality', 100),
                        timestamp
                    ))

                conn.commit()
                return True
        except Exception as e:
            logger.error(f"保存设备数据失败: {e}")
            return False

    def save_collect_log(self, device_id, success, response_time, error_message):
        """保存采集日志"""
        try:
            with self.get_cursor() as (cursor, conn):
                cursor.execute("""
                    INSERT INTO collect_logs
                    (device_id, success, response_time, error_message, timestamp)
                    VALUES (%s, %s, %s, %s, CURRENT_TIMESTAMP)
                """, (device_id, success, response_time, error_message))

                conn.commit()
                return True
        except Exception as e:
            logger.error(f"保存采集日志失败: {e}")
            return False

    def get_db(self):
        """提供SQLAlchemy兼容的数据库会话接口"""
        try:
            from sqlalchemy import create_engine
            from sqlalchemy.orm import sessionmaker

            if not hasattr(self, '_engine'):
                self._engine = create_engine(config.POSTGRES_DATABASE_URL)
                self._SessionLocal = sessionmaker(bind=self._engine)

            return self._SessionLocal()
        except Exception as e:
            logger.error(f"创建SQLAlchemy会话失败: {e}")
            raise

    def close(self):
        """关闭数据库连接（仅支持连接池模式）"""
        try:
            if self.pool:
                self.pool.closeall()
                logger.info("PostgreSQL连接池已关闭")

            if self.executor:
                self.executor.shutdown(wait=True)

            # 关闭SQLAlchemy引擎
            if hasattr(self, '_engine'):
                self._engine.dispose()

        except Exception as e:
            logger.error(f"关闭数据库连接失败: {e}")

# 创建全局数据库管理器实例
db_manager = PostgreSQLManager()