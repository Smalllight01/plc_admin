#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
数据迁移工具
从SQLite + InfluxDB 迁移到 PostgreSQL
"""

import sys
import os
import json
import asyncio
from datetime import datetime, timedelta
from typing import Dict, List, Any
import logging
from loguru import logger

# 添加项目根目录到Python路径
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

import psycopg2
from psycopg2.extras import RealDictCursor
import psycopg2.extras
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from influxdb_client import InfluxDBClient
import pandas as pd

from config import config
from models import Base, User, Group, Device

# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class DatabaseMigrator:
    """数据库迁移器"""

    def __init__(self):
        # PostgreSQL连接配置
        self.pg_config = {
            'host': os.getenv('POSTGRES_HOST', 'localhost'),
            'port': int(os.getenv('POSTGRES_PORT', 5432)),
            'database': os.getenv('POSTGRES_DATABASE', 'plc_admin'),
            'user': os.getenv('POSTGRES_USER', 'postgres'),
            'password': os.getenv('POSTGRES_PASSWORD', 'password'),
        }

        # SQLite配置
        self.sqlite_engine = create_engine(config.SQLITE_DATABASE_URL)
        self.sqlite_session = sessionmaker(bind=self.sqlite_engine)

        # InfluxDB配置
        self.influx_client = None
        if config.INFLUXDB_TOKEN:
            self.influx_client = InfluxDBClient(
                url=config.INFLUXDB_URL,
                token=config.INFLUXDB_TOKEN,
                org=config.INFLUXDB_ORG
            )

        self.pg_conn = None
        self.pg_cursor = None

    def connect_postgresql(self):
        """连接PostgreSQL数据库"""
        try:
            self.pg_conn = psycopg2.connect(**self.pg_config)
            self.pg_conn.autocommit = False
            self.pg_cursor = self.pg_conn.cursor(cursor_factory=RealDictCursor)
            logger.info("PostgreSQL连接成功")
            return True
        except Exception as e:
            logger.error(f"PostgreSQL连接失败: {e}")
            return False

    def execute_sql_file(self, file_path: str):
        """执行SQL文件"""
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                sql_content = f.read()

            # 分割SQL语句（简单分割）
            statements = [stmt.strip() for stmt in sql_content.split(';') if stmt.strip()]

            for statement in statements:
                if statement:
                    try:
                        self.pg_cursor.execute(statement)
                        logger.debug(f"执行SQL: {statement[:50]}...")
                    except psycopg2.Error as e:
                        # 忽略一些预期的错误（如表已存在）
                        if "already exists" not in str(e):
                            logger.warning(f"SQL执行警告: {e}")

            self.pg_conn.commit()
            logger.info("SQL文件执行成功")
            return True
        except Exception as e:
            logger.error(f"SQL文件执行失败: {e}")
            self.pg_conn.rollback()
            return False

    def migrate_users_and_groups(self):
        """迁移用户和分组数据"""
        try:
            logger.info("开始迁移用户和分组数据...")

            with self.sqlite_session() as sqlite_session:
                # 迁移分组
                groups = sqlite_session.execute(text("SELECT * FROM groups")).fetchall()
                for group in groups:
                    insert_query = """
                    INSERT INTO groups (id, name, description, created_at, updated_at)
                    VALUES (%s, %s, %s, %s, %s)
                    ON CONFLICT (id) DO NOTHING
                    """
                    self.pg_cursor.execute(insert_query, (
                        group.id, group.name, group.description,
                        group.created_at, group.updated_at
                    ))

                # 迁移用户
                users = sqlite_session.execute(text("SELECT * FROM users")).fetchall()
                for user in users:
                    insert_query = """
                    INSERT INTO users (id, username, email, password_hash, role, is_active, group_id, created_at, updated_at)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (id) DO NOTHING
                    """
                    self.pg_cursor.execute(insert_query, (
                        user.id, user.username, user.email, user.password_hash,
                        user.role, user.is_active, user.group_id,
                        user.created_at, user.updated_at
                    ))

            self.pg_conn.commit()
            logger.info(f"用户和分组数据迁移完成: {len(groups)}个分组, {len(users)}个用户")
            return True

        except Exception as e:
            logger.error(f"用户和分组数据迁移失败: {e}")
            self.pg_conn.rollback()
            return False

    def migrate_devices(self):
        """迁移设备数据"""
        try:
            logger.info("开始迁移设备数据...")

            with self.sqlite_session() as sqlite_session:
                devices = sqlite_session.execute(text("SELECT * FROM devices")).fetchall()

                for device in devices:
                    insert_query = """
                    INSERT INTO devices (
                        id, name, plc_type, protocol, ip_address, port, addresses,
                        byte_order, description, is_active, is_connected, status,
                        last_collect_time, group_id, created_at, updated_at
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (id) DO NOTHING
                    """
                    self.pg_cursor.execute(insert_query, (
                        device.id, device.name, device.plc_type, device.protocol,
                        device.ip_address, device.port, device.addresses,
                        device.byte_order, device.description, device.is_active,
                        device.is_connected, device.status, device.last_collect_time,
                        device.group_id, device.created_at, device.updated_at
                    ))

            self.pg_conn.commit()
            logger.info(f"设备数据迁移完成: {len(devices)}个设备")
            return True

        except Exception as e:
            logger.error(f"设备数据迁移失败: {e}")
            self.pg_conn.rollback()
            return False

    def migrate_collect_logs(self):
        """迁移采集日志数据"""
        try:
            logger.info("开始迁移采集日志数据...")

            with self.sqlite_session() as sqlite_session:
                # 批量迁移采集日志
                offset = 0
                batch_size = 1000
                total_migrated = 0

                while True:
                    logs = sqlite_session.execute(
                        text(f"SELECT * FROM collect_logs ORDER BY id LIMIT {batch_size} OFFSET {offset}")
                    ).fetchall()

                    if not logs:
                        break

                    insert_data = []
                    for log in logs:
                        insert_data.append((
                            log.id, log.device_id, log.status, log.message,
                            log.response_time, log.collect_time
                        ))

                    insert_query = """
                    INSERT INTO collect_logs (id, device_id, status, message, response_time, collect_time)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    ON CONFLICT (id) DO NOTHING
                    """

                    psycopg2.extras.execute_batch(self.pg_cursor, insert_query, insert_data)
                    self.pg_conn.commit()

                    total_migrated += len(insert_data)
                    offset += batch_size
                    logger.info(f"已迁移采集日志: {total_migrated}条")

            logger.info(f"采集日志数据迁移完成: {total_migrated}条")
            return True

        except Exception as e:
            logger.error(f"采集日志数据迁移失败: {e}")
            self.pg_conn.rollback()
            return False

    async def migrate_influxdb_data(self, start_date: datetime = None, end_date: datetime = None):
        """从InfluxDB迁移时间序列数据"""
        if not self.influx_client:
            logger.warning("InfluxDB未配置，跳过时间序列数据迁移")
            return True

        try:
            logger.info("开始从InfluxDB迁移时间序列数据...")

            # 设置默认时间范围（最近30天）
            if not end_date:
                end_date = datetime.now()
            if not start_date:
                start_date = end_date - timedelta(days=30)

            query_api = self.influx_client.query_api()

            # 查询PLC数据
            query = f'''
            from(bucket: "{config.INFLUXDB_BUCKET}")
            |> range(start: {start_date.isoformat()}Z, stop: {end_date.isoformat()}Z)
            |> filter(fn: (r) => r._measurement == "plc_data")
            |> sort(columns: ["_time"])
            '''

            result = query_api.query(query)
            total_migrated = 0
            batch_size = 1000
            insert_data = []

            for table in result:
                for record in table.records:
                    # 构建插入数据
                    insert_data.append((
                        int(record.values.get('device_id')),
                        record.values.get('device_name'),
                        record.values.get('address'),
                        int(record.values.get('station_id', 1)),
                        float(record.get_value()) if record.get_value() is not None else None,
                        float(record.values.get('raw_value')) if record.values.get('raw_value') is not None else None,
                        float(record.values.get('scaled_value')) if record.values.get('scaled_value') is not None else None,
                        record.values.get('data_type'),
                        record.values.get('unit'),
                        record.values.get('quality', 'good'),
                        float(record.values.get('response_time')) if record.values.get('response_time') is not None else None,
                        record.values.get('register_type'),
                        int(record.values.get('function_code')) if record.values.get('function_code') is not None else None,
                        record.values.get('byte_order'),
                        record.values.get('word_swap', False) == 'true',
                        int(record.values.get('scan_rate')) if record.values.get('scan_rate') is not None else None,
                        record.get_time()
                    ))

                    # 批量插入
                    if len(insert_data) >= batch_size:
                        await self._insert_device_data_batch(insert_data)
                        total_migrated += len(insert_data)
                        insert_data = []
                        logger.info(f"已迁移设备数据: {total_migrated}条")

            # 插入剩余数据
            if insert_data:
                await self._insert_device_data_batch(insert_data)
                total_migrated += len(insert_data)

            logger.info(f"InfluxDB数据迁移完成: {total_migrated}条")
            return True

        except Exception as e:
            logger.error(f"InfluxDB数据迁移失败: {e}")
            return False

    async def _insert_device_data_batch(self, insert_data: List[tuple]):
        """批量插入设备数据"""
        insert_query = """
        INSERT INTO device_data (
            device_id, device_name, address, station_id, value, raw_value, scaled_value,
            data_type, unit, quality, response_time, register_type, function_code,
            byte_order, word_swap, scan_rate, created_at
        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """

        try:
            psycopg2.extras.execute_batch(self.pg_cursor, insert_query, insert_data)
            self.pg_conn.commit()
        except Exception as e:
            logger.error(f"批量插入设备数据失败: {e}")
            self.pg_conn.rollback()
            raise

    def migrate_anomaly_records(self):
        """迁移异常记录（从InfluxDB的communication_errors表）"""
        if not self.influx_client:
            logger.warning("InfluxDB未配置，跳过异常记录迁移")
            return True

        try:
            logger.info("开始迁移异常记录...")

            query_api = self.influx_client.query_api()

            # 查询通信异常数据
            query = f'''
            from(bucket: "{config.INFLUXDB_BUCKET}")
            |> range(start: -30d)
            |> filter(fn: (r) => r._measurement == "communication_errors")
            |> sort(columns: ["_time"])
            '''

            result = query_api.query(query)
            total_migrated = 0

            for table in result:
                for record in table.records:
                    if record.values.get('_field') == 'error_message':
                        insert_query = """
                        INSERT INTO anomaly_records (
                            device_id, device_name, address, station_id,
                            anomaly_type, anomaly_description, value, severity, detected_at
                        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                        """

                        self.pg_cursor.execute(insert_query, (
                            int(record.values.get('device_id')),
                            record.values.get('device_name'),
                            record.values.get('address', 'communication'),
                            int(record.values.get('station_id', 1)),
                            'communication_error',
                            f"通信异常: {record.get_value()}",
                            None,
                            record.values.get('severity', 'medium'),
                            record.get_time()
                        ))
                        total_migrated += 1

            self.pg_conn.commit()
            logger.info(f"异常记录迁移完成: {total_migrated}条")
            return True

        except Exception as e:
            logger.error(f"异常记录迁移失败: {e}")
            self.pg_conn.rollback()
            return False

    def update_sequences(self):
        """更新序列值"""
        try:
            logger.info("更新序列值...")

            sequences = [
                ('groups_id_seq', 'groups'),
                ('users_id_seq', 'users'),
                ('devices_id_seq', 'devices'),
                ('collect_logs_id_seq', 'collect_logs'),
                ('anomaly_records_id_seq', 'anomaly_records'),
            ]

            for seq_name, table_name in sequences:
                # 获取最大ID
                self.pg_cursor.execute(f"SELECT MAX(id) FROM {table_name}")
                max_id = self.pg_cursor.fetchone()[0]

                if max_id:
                    # 更新序列
                    self.pg_cursor.execute(f"""
                        SELECT setval(pg_get_serial_sequence('{table_name}', 'id'), {max_id + 1}, true)
                    """)
                    logger.info(f"更新序列 {seq_name} 到 {max_id + 1}")

            self.pg_conn.commit()
            logger.info("序列值更新完成")
            return True

        except Exception as e:
            logger.error(f"更新序列值失败: {e}")
            return False

    def verify_migration(self):
        """验证迁移结果"""
        try:
            logger.info("验证迁移结果...")

            # 验证用户和分组
            self.pg_cursor.execute("SELECT COUNT(*) as count FROM groups")
            groups_count = self.pg_cursor.fetchone()['count']

            self.pg_cursor.execute("SELECT COUNT(*) as count FROM users")
            users_count = self.pg_cursor.fetchone()['count']

            self.pg_cursor.execute("SELECT COUNT(*) as count FROM devices")
            devices_count = self.pg_cursor.fetchone()['count']

            self.pg_cursor.execute("SELECT COUNT(*) as count FROM device_data")
            data_count = self.pg_cursor.fetchone()['count']

            # 检查视图
            self.pg_cursor.execute("SELECT * FROM statistics_overview LIMIT 1")
            stats = self.pg_cursor.fetchone()

            logger.info(f"迁移验证结果:")
            logger.info(f"  分组: {groups_count}")
            logger.info(f"  用户: {users_count}")
            logger.info(f"  设备: {devices_count}")
            logger.info(f"  数据点: {data_count}")
            logger.info(f"  统计概览: {dict(stats) if stats else '无数据'}")

            return True

        except Exception as e:
            logger.error(f"验证迁移结果失败: {e}")
            return False

    async def run_migration(self):
        """执行完整迁移"""
        try:
            logger.info("开始数据库迁移...")

            # 1. 连接PostgreSQL
            if not self.connect_postgresql():
                return False

            # 2. 执行建表脚本
            if not self.execute_sql_file('database_migration_postgresql.sql'):
                return False

            # 3. 迁移基础数据
            if not self.migrate_users_and_groups():
                return False

            if not self.migrate_devices():
                return False

            if not self.migrate_collect_logs():
                return False

            # 4. 迁移时间序列数据
            if not await self.migrate_influxdb_data():
                return False

            # 5. 迁移异常记录
            if not self.migrate_anomaly_records():
                return False

            # 6. 更新序列
            if not self.update_sequences():
                return False

            # 7. 验证迁移
            if not self.verify_migration():
                return False

            logger.info("数据库迁移完成!")
            return True

        except Exception as e:
            logger.error(f"数据库迁移失败: {e}")
            return False
        finally:
            # 清理连接
            if self.pg_cursor:
                self.pg_cursor.close()
            if self.pg_conn:
                self.pg_conn.close()
            if self.influx_client:
                self.influx_client.close()

async def main():
    """主函数"""
    # 检查必要的环境变量
    required_env_vars = [
        'POSTGRES_HOST', 'POSTGRES_DATABASE', 'POSTGRES_USER', 'POSTGRES_PASSWORD'
    ]

    missing_vars = [var for var in required_env_vars if not os.getenv(var)]
    if missing_vars:
        logger.error(f"缺少必要的环境变量: {missing_vars}")
        logger.error("请设置PostgreSQL连接配置:")
        for var in missing_vars:
            logger.error(f"  export {var}=your_value")
        return False

    # 确认迁移
    print("⚠️  警告: 此操作将迁移SQLite和InfluxDB数据到PostgreSQL")
    print("请确保PostgreSQL数据库已准备好，并已备份现有数据")

    confirm = input("是否继续迁移? (yes/no): ")
    if confirm.lower() != 'yes':
        logger.info("迁移已取消")
        return False

    # 执行迁移
    migrator = DatabaseMigrator()
    success = await migrator.run_migration()

    if success:
        print("✅ 数据库迁移成功!")
        print("建议:")
        print("1. 验证数据完整性")
        print("2. 测试应用程序功能")
        print("3. 备份PostgreSQL数据库")
        print("4. 更新应用程序配置文件")
    else:
        print("❌ 数据库迁移失败!")
        return False

    return True

if __name__ == "__main__":
    # 设置事件循环策略（Windows兼容性）
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsProactorEventLoopPolicy())

    # 运行迁移
    success = asyncio.run(main())
    sys.exit(0 if success else 1)