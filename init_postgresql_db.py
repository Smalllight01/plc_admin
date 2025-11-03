#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
PostgreSQL数据库初始化脚本
创建数据库结构并初始化默认数据
"""

import os
import sys
from datetime import datetime
from loguru import logger

# 添加项目根目录到Python路径
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from config import config
from database_postgresql import PostgreSQLManager
from models import Base, User, Group, Device
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import bcrypt

def init_database():
    """初始化PostgreSQL数据库"""
    try:
        logger.info("开始初始化PostgreSQL数据库...")

        # 1. 创建数据库结构
        logger.info("创建数据库结构...")

        if not os.path.exists('database_migration_postgresql.sql'):
            logger.error("database_migration_postgresql.sql 文件不存在!")
            return False

        with open('database_migration_postgresql.sql', 'r', encoding='utf-8') as f:
            sql_content = f.read()

        # 使用PostgreSQL管理器执行SQL
        db_manager = PostgreSQLManager()

        # 分割SQL语句，更智能的处理
        statements = []
        current_statement = ""

        for line in sql_content.split('\n'):
            line = line.strip()
            # 跳过注释和空行
            if line.startswith('--') or not line:
                continue
            current_statement += line + " "
            # 如果行以分号结尾，表示语句结束
            if line.endswith(';'):
                statements.append(current_statement.strip())
                current_statement = ""

        # 添加最后一个语句（如果没有以分号结尾）
        if current_statement.strip():
            statements.append(current_statement.strip())

        logger.info(f"找到 {len(statements)} 个SQL语句")

        for i, statement in enumerate(statements, 1):
            if statement and not statement.startswith('--'):
                try:
                    logger.debug(f"执行语句 {i}: {statement[:100]}...")
                    with db_manager.get_cursor() as (cursor, conn):
                        cursor.execute(statement)
                        conn.commit()
                        logger.debug(f"语句 {i} 执行成功")
                except Exception as e:
                    # 忽略一些预期的错误（如表已存在）
                    if "already exists" in str(e).lower():
                        logger.info(f"表已存在，跳过: {e}")
                    elif "does not exist" in str(e).lower():
                        logger.warning(f"SQL执行警告 (可能正常): {e}")
                    else:
                        logger.error(f"SQL执行错误: {e}")
                        logger.error(f"失败的语句: {statement}")
                        # 继续执行其他语句

        logger.info("数据库结构创建完成")

        # 2. 创建SQLAlchemy引擎用于ORM操作
        engine = create_engine(config.POSTGRES_DATABASE_URL)
        Session = sessionmaker(bind=engine)
        session = Session()

        try:
            # 3. 创建默认分组
            logger.info("创建默认分组...")
            default_group = session.query(Group).filter(Group.name == "默认分组").first()
            if not default_group:
                default_group = Group(
                    name="默认分组",
                    description="系统默认分组"
                )
                session.add(default_group)
                session.commit()
                logger.info("默认分组创建成功")
            else:
                logger.info("默认分组已存在")

            # 4. 创建超级管理员
            logger.info("创建超级管理员...")
            existing_admin = session.query(User).filter(User.username == config.SUPER_ADMIN_USERNAME).first()
            if not existing_admin:
                password_hash = bcrypt.hashpw(config.SUPER_ADMIN_PASSWORD.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

                super_admin = User(
                    username=config.SUPER_ADMIN_USERNAME,
                    email=config.SUPER_ADMIN_EMAIL,
                    password_hash=password_hash,
                    role='super_admin',
                    is_active=True,
                    group_id=default_group.id
                )
                session.add(super_admin)
                session.commit()
                logger.info(f"超级管理员创建成功: {config.SUPER_ADMIN_USERNAME}")
            else:
                logger.info("超级管理员已存在")

            # 5. 创建示例设备（可选）
            logger.info("创建示例设备...")
            existing_devices = session.query(Device).count()
            if existing_devices == 0:
                sample_devices = [
                    Device(
                        name="示例PLC-001",
                        plc_type="Modbus",
                        protocol="TCP",
                        ip_address="192.168.1.100",
                        port=502,
                        addresses=[{"address": "40001", "name": "温度", "unit": "°C"}],
                        byte_order="CDAB",
                        description="示例温度监测设备",
                        is_active=True,
                        is_connected=False,
                        status="offline",
                        group_id=default_group.id
                    ),
                    Device(
                        name="示例PLC-002",
                        plc_type="Modbus",
                        protocol="TCP",
                        ip_address="192.168.1.101",
                        port=502,
                        addresses=[{"address": "40002", "name": "压力", "unit": "MPa"}],
                        byte_order="CDAB",
                        description="示例压力监测设备",
                        is_active=True,
                        is_connected=False,
                        status="offline",
                        group_id=default_group.id
                    )
                ]

                for device in sample_devices:
                    session.add(device)

                session.commit()
                logger.info(f"创建 {len(sample_devices)} 个示例设备")
            else:
                logger.info(f"已存在 {existing_devices} 个设备")

            # 6. 验证初始化结果
            users_count = session.query(User).count()
            groups_count = session.query(Group).count()
            devices_count = session.query(Device).count()

            logger.info("=== 数据库初始化完成 ===")
            logger.info(f"用户数量: {users_count}")
            logger.info(f"分组数量: {groups_count}")
            logger.info(f"设备数量: {devices_count}")
            logger.info("========================")

            return True

        except Exception as e:
            logger.error(f"数据初始化失败: {e}")
            session.rollback()
            return False
        finally:
            session.close()

    except Exception as e:
        logger.error(f"数据库初始化异常: {e}")
        return False

def check_database():
    """检查数据库连接和结构"""
    try:
        logger.info("检查PostgreSQL数据库连接...")
        db_manager = PostgreSQLManager()

        # 测试连接
        with db_manager.get_cursor() as (cursor, conn):
            cursor.execute("SELECT version()")
            version = cursor.fetchone()
            logger.info(f"PostgreSQL连接成功: {version[0]}")

        # 检查表结构
        with db_manager.get_cursor() as (cursor, conn):
            cursor.execute("""
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = 'public'
                ORDER BY table_name
            """)
            tables = [row[0] for row in cursor.fetchall()]
            logger.info(f"发现表: {', '.join(tables)}")

        return True

    except Exception as e:
        logger.error(f"数据库检查失败: {e}")
        return False

def main():
    """主函数"""
    print("=" * 60)
    print("PLC Admin PostgreSQL数据库初始化")
    print(f"时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("=" * 60)

    # 检查环境变量
    required_env_vars = ['POSTGRES_HOST', 'POSTGRES_PORT', 'POSTGRES_DATABASE', 'POSTGRES_USER', 'POSTGRES_PASSWORD']
    missing_vars = [var for var in required_env_vars if not os.getenv(var)]

    if missing_vars:
        print("❌ 缺少必要的环境变量:")
        for var in missing_vars:
            print(f"   {var}")
        print("\n请设置PostgreSQL连接配置:")
        print("export POSTGRES_HOST=localhost")
        print("export POSTGRES_PORT=5432")
        print("export POSTGRES_DATABASE=plc_admin")
        print("export POSTGRES_USER=postgres")
        print("export POSTGRES_PASSWORD=your_password")
        return False

    # 检查数据库连接
    if not check_database():
        print("❌ 数据库连接失败")
        return False

    # 确认初始化
    print("⚠️  这将创建/更新数据库结构")
    print("   - 创建表结构")
    print("   - 创建默认分组")
    print("   - 创建超级管理员")
    print("   - 创建示例设备")
    print()

    confirm = input("是否继续? (yes/no): ")
    if confirm.lower() != 'yes':
        print("初始化已取消")
        return False

    # 执行初始化
    success = init_database()

    if success:
        print("✅ 数据库初始化成功!")
        print("\n下一步:")
        print("1. 启动应用: python main.py")
        print("2. 访问系统: http://localhost:8000")
        print("3. 使用管理员账号登录")
        print(f"   用户名: {config.SUPER_ADMIN_USERNAME}")
        print(f"   密码: {config.SUPER_ADMIN_PASSWORD}")
    else:
        print("❌ 数据库初始化失败!")
        return False

    return True

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)