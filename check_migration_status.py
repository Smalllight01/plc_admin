#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
数据库迁移状态检查工具
用于检查数据库迁移的完成状态和数据完整性
"""

import sys
import os
from datetime import datetime
from typing import Dict, List, Any
import json

# 添加项目根目录到Python路径
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from config import config
from models import Base, User, Group, Device
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
import psycopg2
from psycopg2.extras import RealDictCursor

try:
    from influxdb_client import InfluxDBClient
    INFLUXDB_AVAILABLE = True
except ImportError:
    INFLUXDB_AVAILABLE = False

class MigrationStatusChecker:
    """迁移状态检查器"""

    def __init__(self):
        self.sqlite_engine = create_engine(config.SQLITE_DATABASE_URL)
        self.sqlite_session = sessionmaker(bind=self.sqlite_engine)

        # PostgreSQL配置
        self.pg_config = {
            'host': os.getenv('POSTGRES_HOST', 'localhost'),
            'port': int(os.getenv('POSTGRES_PORT', 5432)),
            'database': os.getenv('POSTGRES_DATABASE', 'plc_admin'),
            'user': os.getenv('POSTGRES_USER', 'postgres'),
            'password': os.getenv('POSTGRES_PASSWORD', 'password'),
        }

        # InfluxDB配置
        self.influx_client = None
        if INFLUXDB_AVAILABLE and config.INFLUXDB_TOKEN:
            try:
                self.influx_client = InfluxDBClient(
                    url=config.INFLUXDB_URL,
                    token=config.INFLUXDB_TOKEN,
                    org=config.INFLUXDB_ORG
                )
            except Exception as e:
                print(f"InfluxDB连接失败: {e}")

    def check_sqlite_data(self) -> Dict[str, Any]:
        """检查SQLite数据"""
        try:
            with self.sqlite_session() as session:
                # 检查用户数据
                users = session.query(User).all()
                user_count = len(users)

                # 检查分组数据
                groups = session.query(Group).all()
                group_count = len(groups)

                # 检查设备数据
                devices = session.query(Device).all()
                device_count = len(devices)

                # 按类型统计设备
                device_types = {}
                for device in devices:
                    plc_type = device.plc_type
                    device_types[plc_type] = device_types.get(plc_type, 0) + 1

                return {
                    'status': 'success',
                    'users': {
                        'count': user_count,
                        'active': len([u for u in users if u.is_active]),
                        'roles': {u.role: len([x for x in users if x.role == u.role]) for u in users}
                    },
                    'groups': {
                        'count': group_count,
                        'names': [g.name for g in groups]
                    },
                    'devices': {
                        'count': device_count,
                        'active': len([d for d in devices if d.is_active]),
                        'online': len([d for d in devices if d.status == 'online']),
                        'types': device_types,
                        'protocols': {d.protocol: len([x for x in devices if x.protocol == d.protocol]) for d in devices}
                    }
                }
        except Exception as e:
            return {
                'status': 'error',
                'error': str(e),
                'users': {'count': 0},
                'groups': {'count': 0},
                'devices': {'count': 0}
            }

    def check_postgresql_connection(self) -> Dict[str, Any]:
        """检查PostgreSQL连接和结构"""
        try:
            conn = psycopg2.connect(**self.pg_config)
            cursor = conn.cursor(cursor_factory=RealDictCursor)

            # 检查表是否存在
            cursor.execute("""
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = 'public'
                ORDER BY table_name
            """)
            tables = [row['table_name'] for row in cursor.fetchall()]

            expected_tables = [
                'groups', 'users', 'devices', 'device_data',
                'collect_logs', 'anomaly_records', 'performance_metrics',
                'statistics_cache', 'system_configs', 'report_templates', 'report_records'
            ]

            missing_tables = [t for t in expected_tables if t not in tables]
            extra_tables = [t for t in tables if t not in expected_tables]

            # 检查数据统计
            data_stats = {}
            for table in ['users', 'groups', 'devices', 'device_data', 'anomaly_records']:
                if table in tables:
                    try:
                        cursor.execute(f"SELECT COUNT(*) as count FROM {table}")
                        data_stats[table] = cursor.fetchone()['count']
                    except Exception as e:
                        data_stats[table] = f"Error: {e}"
                else:
                    data_stats[table] = 0

            # 检查分区表
            partition_info = {}
            if 'device_data' in tables:
                try:
                    cursor.execute("""
                        SELECT inhrelid::regclass AS partition_name
                        FROM pg_inherits
                        WHERE inhparent = 'public.device_data'::regclass
                        ORDER BY partition_name
                    """)
                    partitions = [row['partition_name'] for row in cursor.fetchall()]
                    partition_info = {
                        'count': len(partitions),
                        'partitions': partitions
                    }
                except Exception as e:
                    partition_info = {'error': str(e)}

            conn.close()

            return {
                'status': 'success',
                'connection': True,
                'tables': {
                    'expected': expected_tables,
                    'existing': tables,
                    'missing': missing_tables,
                    'extra': extra_tables
                },
                'data_stats': data_stats,
                'partition_info': partition_info
            }

        except Exception as e:
            return {
                'status': 'error',
                'connection': False,
                'error': str(e),
                'tables': {'existing': []},
                'data_stats': {}
            }

    def check_influxdb_data(self) -> Dict[str, Any]:
        """检查InfluxDB数据"""
        if not self.influx_client:
            return {
                'status': 'unavailable',
                'connection': False,
                'message': 'InfluxDB客户端未配置或不可用'
            }

        try:
            query_api = self.influx_client.query_api()

            # 检查PLC数据
            query = f'''
            from(bucket: "{config.INFLUXDB_BUCKET}")
            |> range(start: -30d)
            |> limit(1)
            '''

            result = query_api.query(query)
            data_points = 0
            measurements = set()

            for table in result:
                data_points += len(table.records)
                for record in table.records:
                    measurements.add(record.get_measurement())

            return {
                'status': 'success',
                'connection': True,
                'data_points': data_points,
                'measurements': list(measurements),
                'bucket': config.INFLUXDB_BUCKET,
                'org': config.INFLUXDB_ORG
            }

        except Exception as e:
            return {
                'status': 'error',
                'connection': False,
                'error': str(e),
                'data_points': 0
            }

    def check_data_consistency(self) -> Dict[str, Any]:
        """检查数据一致性"""
        try:
            # 获取SQLite数据
            sqlite_data = self.check_sqlite_data()
            if sqlite_data['status'] != 'success':
                return {
                    'status': 'error',
                    'message': '无法获取SQLite数据',
                    'sqlite_error': sqlite_data.get('error')
                }

            # 获取PostgreSQL数据
            pg_data = self.check_postgresql_connection()
            if pg_data['status'] != 'success':
                return {
                    'status': 'error',
                    'message': '无法连接PostgreSQL',
                    'pg_error': pg_data.get('error')
                }

            # 比较数据
            consistency = {
                'users': {
                    'sqlite': sqlite_data['users']['count'],
                    'postgresql': pg_data['data_stats'].get('users', 0),
                    'consistent': sqlite_data['users']['count'] == pg_data['data_stats'].get('users', 0)
                },
                'groups': {
                    'sqlite': sqlite_data['groups']['count'],
                    'postgresql': pg_data['data_stats'].get('groups', 0),
                    'consistent': sqlite_data['groups']['count'] == pg_data['data_stats'].get('groups', 0)
                },
                'devices': {
                    'sqlite': sqlite_data['devices']['count'],
                    'postgresql': pg_data['data_stats'].get('devices', 0),
                    'consistent': sqlite_data['devices']['count'] == pg_data['data_stats'].get('devices', 0)
                }
            }

            # 计算总体一致性
            all_consistent = all([
                consistency['users']['consistent'],
                consistency['groups']['consistent'],
                consistency['devices']['consistent']
            ])

            return {
                'status': 'success',
                'overall_consistent': all_consistent,
                'details': consistency
            }

        except Exception as e:
            return {
                'status': 'error',
                'error': str(e)
            }

    def generate_report(self) -> str:
        """生成迁移状态报告"""
        report = []
        report.append("=" * 60)
        report.append("PLC Admin 数据库迁移状态报告")
        report.append(f"生成时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        report.append("=" * 60)

        # SQLite数据检查
        report.append("\n📊 SQLite 数据源检查")
        report.append("-" * 30)
        sqlite_data = self.check_sqlite_data()
        if sqlite_data['status'] == 'success':
            report.append(f"✅ SQLite连接正常")
            report.append(f"👥 用户: {sqlite_data['users']['count']} (活跃: {sqlite_data['users']['active']})")
            report.append(f"📁 分组: {sqlite_data['groups']['count']}")
            report.append(f"🖥️  设备: {sqlite_data['devices']['count']} (在线: {sqlite_data['devices']['online']})")

            if sqlite_data['devices']['types']:
                report.append("📋 设备类型分布:")
                for plc_type, count in sqlite_data['devices']['types'].items():
                    report.append(f"   {plc_type}: {count}")
        else:
            report.append(f"❌ SQLite连接失败: {sqlite_data.get('error')}")

        # PostgreSQL检查
        report.append("\n🐘 PostgreSQL 目标数据库检查")
        report.append("-" * 30)
        pg_data = self.check_postgresql_connection()
        if pg_data['status'] == 'success':
            report.append(f"✅ PostgreSQL连接正常")
            report.append(f"📋 表数量: {len(pg_data['tables']['existing'])}")

            if pg_data['tables']['missing']:
                report.append(f"⚠️  缺失表: {', '.join(pg_data['tables']['missing'])}")

            if pg_data['tables']['extra']:
                report.append(f"ℹ️  额外表: {', '.join(pg_data['tables']['extra'])}")

            report.append("📊 数据统计:")
            for table, count in pg_data['data_stats'].items():
                if isinstance(count, int):
                    report.append(f"   {table}: {count} 条记录")
                else:
                    report.append(f"   {table}: {count}")

            if pg_data['partition_info'].get('count', 0) > 0:
                report.append(f"📂 分区表: {pg_data['partition_info']['count']} 个分区")
        else:
            report.append(f"❌ PostgreSQL连接失败: {pg_data.get('error')}")

        # InfluxDB检查
        report.append("\n📈 InfluxDB 时序数据检查")
        report.append("-" * 30)
        influx_data = self.check_influxdb_data()
        if influx_data['status'] == 'success':
            report.append(f"✅ InfluxDB连接正常")
            report.append(f"📊 数据点: {influx_data['data_points']:,} (最近30天)")
            if influx_data['measurements']:
                report.append(f"📋 测量值: {', '.join(influx_data['measurements'])}")
        elif influx_data['status'] == 'unavailable':
            report.append(f"⚠️  InfluxDB未配置或不可用")
        else:
            report.append(f"❌ InfluxDB连接失败: {influx_data.get('error')}")

        # 数据一致性检查
        if sqlite_data['status'] == 'success' and pg_data['status'] == 'success':
            report.append("\n🔍 数据一致性检查")
            report.append("-" * 30)
            consistency = self.check_data_consistency()
            if consistency['status'] == 'success':
                if consistency['overall_consistent']:
                    report.append("✅ 数据迁移一致")
                else:
                    report.append("⚠️  数据存在不一致")

                for table, data in consistency['details'].items():
                    status = "✅" if data['consistent'] else "❌"
                    report.append(f"   {status} {table}: SQLite({data['sqlite']}) vs PostgreSQL({data['postgresql']})")
            else:
                report.append(f"❌ 一致性检查失败: {consistency.get('error')}")

        # 迁移建议
        report.append("\n💡 迁移建议")
        report.append("-" * 30)

        if sqlite_data['status'] == 'success' and pg_data['status'] == 'error':
            report.append("1. 需要创建PostgreSQL数据库结构")
            report.append("   执行: psql -h localhost -U plc_user -d plc_admin -f database_migration_postgresql.sql")

        elif sqlite_data['status'] == 'success' and pg_data['status'] == 'success':
            if pg_data['tables']['missing']:
                report.append("1. 需要创建缺失的表结构")
            else:
                report.append("1. PostgreSQL结构已就绪")

            if not all([
                sqlite_data['users']['count'] == pg_data['data_stats'].get('users', 0),
                sqlite_data['groups']['count'] == pg_data['data_stats'].get('groups', 0),
                sqlite_data['devices']['count'] == pg_data['data_stats'].get('devices', 0)
            ]):
                report.append("2. 需要迁移SQLite数据到PostgreSQL")
                report.append("   执行: python migrate_to_postgresql.py")
            else:
                report.append("2. SQLite数据已迁移完成")

            if influx_data['status'] == 'success' and pg_data['data_stats'].get('device_data', 0) == 0:
                report.append("3. 需要迁移InfluxDB时序数据")
                report.append("   执行: python migrate_to_postgresql.py")
            elif pg_data['data_stats'].get('device_data', 0) > 0:
                report.append("3. 时序数据已迁移完成")

        # 配置检查
        report.append("\n⚙️  配置检查")
        report.append("-" * 30)
        report.append(f"DATABASE_ARCHITECTURE: {config.DATABASE_ARCHITECTURE}")

        if config.DATABASE_ARCHITECTURE == 'postgresql':
            report.append("✅ 已配置使用PostgreSQL")
        elif config.DATABASE_ARCHITECTURE == 'sqlite_influxdb':
            report.append("⚠️  仍使用SQLite+InfluxDB架构")
            report.append("   建议: 设置 DATABASE_ARCHITECTURE=postgresql")
        elif config.DATABASE_ARCHITECTURE == 'migration':
            report.append("ℹ️  使用迁移模式")

        report.append("\n" + "=" * 60)

        return "\n".join(report)

def main():
    """主函数"""
    checker = MigrationStatusChecker()

    print(checker.generate_report())

    # 保存报告到文件
    report_file = f"migration_status_{datetime.now().strftime('%Y%m%d_%H%M%S')}.txt"
    with open(report_file, 'w', encoding='utf-8') as f:
        f.write(checker.generate_report())

    print(f"\n📄 报告已保存到: {report_file}")

if __name__ == "__main__":
    main()