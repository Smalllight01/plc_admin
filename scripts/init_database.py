#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
简化的PostgreSQL数据库初始化脚本
直接使用psycopg2连接，绕过连接池问题
"""

import os
import psycopg2
from loguru import logger
from app.config import config


def create_tables():
    """创建数据库表结构"""
    try:
        # 连接数据库
        conn = psycopg2.connect(
            host=config.POSTGRES_HOST,
            port=config.POSTGRES_PORT,
            database=config.POSTGRES_DATABASE,
            user=config.POSTGRES_USER,
            password=config.POSTGRES_PASSWORD
        )
        cursor = conn.cursor()
        logger.info("✅ 数据库连接成功")

        # 创建表结构
        tables_sql = [
            # 分组表
            """
            CREATE TABLE IF NOT EXISTS groups (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) UNIQUE NOT NULL,
                description TEXT,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
            """,

            # 用户表
            """
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                username VARCHAR(50) UNIQUE NOT NULL,
                email VARCHAR(100) UNIQUE,
                password_hash VARCHAR(255) NOT NULL,
                role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('super_admin', 'admin', 'user')),
                is_active BOOLEAN DEFAULT TRUE,
                group_id INTEGER REFERENCES groups(id) ON DELETE SET NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
            """,

            # 设备表
            """
            CREATE TABLE IF NOT EXISTS devices (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                plc_type VARCHAR(50) NOT NULL,
                protocol VARCHAR(20) NOT NULL,
                ip_address VARCHAR(15) NOT NULL,
                port INTEGER NOT NULL,
                addresses JSONB NOT NULL DEFAULT '[]',
                byte_order VARCHAR(10) DEFAULT 'CDAB',
                description TEXT,
                -- 多站点配置（初始化即包含，兼容旧库将由下方迁移补充）
                is_multi_station BOOLEAN DEFAULT FALSE,
                default_station_id INTEGER DEFAULT 1,
                is_active BOOLEAN DEFAULT TRUE,
                is_connected BOOLEAN DEFAULT FALSE,
                status VARCHAR(20) DEFAULT 'offline',
                last_collect_time TIMESTAMP WITH TIME ZONE,
                collect_interval INTEGER DEFAULT 5,
                group_id INTEGER REFERENCES groups(id) ON DELETE SET NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
            """,

            # 设备数据表（分区表）
            """
            CREATE TABLE IF NOT EXISTS device_data (
                id BIGSERIAL,
                device_id INTEGER NOT NULL,
                address VARCHAR(50) NOT NULL,
                value DOUBLE PRECISION,
                raw_value TEXT,
                unit VARCHAR(20),
                data_type VARCHAR(20),
                quality INTEGER DEFAULT 100,
                timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (id, timestamp)
            ) PARTITION BY RANGE (timestamp);
            """,

            # 异常记录表
            """
            CREATE TABLE IF NOT EXISTS anomaly_records (
                id SERIAL PRIMARY KEY,
                device_id INTEGER NOT NULL,
                address VARCHAR(50),
                anomaly_type VARCHAR(50) NOT NULL,
                description TEXT,
                severity VARCHAR(20) DEFAULT 'medium',
                confidence_score DECIMAL(3,2),
                detected_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                resolved_at TIMESTAMP WITH TIME ZONE,
                status VARCHAR(20) DEFAULT 'active',
                metadata JSONB
            );
            """,

            # 采集日志表
            """
            CREATE TABLE IF NOT EXISTS collect_logs (
                id SERIAL PRIMARY KEY,
                device_id INTEGER NOT NULL,
                success BOOLEAN NOT NULL,
                response_time INTEGER,
                error_message TEXT,
                timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
            """,

            # 统计缓存表
            """
            CREATE TABLE IF NOT EXISTS statistics_cache (
                id SERIAL PRIMARY KEY,
                cache_key VARCHAR(255) UNIQUE NOT NULL,
                cache_data JSONB NOT NULL,
                cache_type VARCHAR(50) NOT NULL,
                device_id INTEGER,
                group_id INTEGER,
                time_range VARCHAR(20),
                expire_at TIMESTAMP WITH TIME ZONE NOT NULL,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
            """
        ]

        # 创建索引
        indexes_sql = [
            "CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);",
            "CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);",
            "CREATE INDEX IF NOT EXISTS idx_devices_group_id ON devices(group_id);",
            "CREATE INDEX IF NOT EXISTS idx_devices_ip_address ON devices(ip_address);",
            "CREATE INDEX IF NOT EXISTS idx_device_data_device_id ON device_data(device_id);",
            "CREATE INDEX IF NOT EXISTS idx_device_data_timestamp ON device_data(timestamp);",
            "CREATE INDEX IF NOT EXISTS idx_anomaly_records_device_id ON anomaly_records(device_id);",
            "CREATE INDEX IF NOT EXISTS idx_anomaly_records_detected_at ON anomaly_records(detected_at);",
            "CREATE INDEX IF NOT EXISTS idx_collect_logs_device_id ON collect_logs(device_id);",
            "CREATE INDEX IF NOT EXISTS idx_collect_logs_timestamp ON collect_logs(timestamp);",
            "CREATE INDEX IF NOT EXISTS idx_statistics_cache_key ON statistics_cache(cache_key);",
            "CREATE INDEX IF NOT EXISTS idx_statistics_cache_expire_at ON statistics_cache(expire_at);"
        ]

        # 执行创建表
        logger.info("创建数据库表...")
        for i, sql in enumerate(tables_sql):
            try:
                cursor.execute(sql)
                conn.commit()
                logger.info(f"✅ 表 {i+1} 创建成功")
            except Exception as e:
                logger.error(f"❌ 表 {i+1} 创建失败: {e}")
                conn.rollback()
                return False

        # 执行创建索引
        logger.info("创建数据库索引...")
        for i, sql in enumerate(indexes_sql):
            try:
                cursor.execute(sql)
                conn.commit()
                logger.debug(f"✅ 索引 {i+1} 创建成功")
            except Exception as e:
                logger.warning(f"⚠️  索引 {i+1} 创建警告: {e}")
                conn.rollback()

        # 迁移：为设备与历史数据添加多站点相关列（幂等）
        logger.info("检查并迁移多站点相关列...")
        migrations_sql = [
            # 设备表新增多站点配置
            "ALTER TABLE devices ADD COLUMN IF NOT EXISTS is_multi_station BOOLEAN DEFAULT FALSE;",
            "ALTER TABLE devices ADD COLUMN IF NOT EXISTS default_station_id INTEGER DEFAULT 1;",
            # 历史数据表补充站点ID（旧版本缺失）
            "ALTER TABLE device_data ADD COLUMN IF NOT EXISTS station_id INTEGER DEFAULT 1;",
        ]
        for i, sql in enumerate(migrations_sql):
            try:
                cursor.execute(sql)
                conn.commit()
                logger.info(f"✅ 迁移 {i+1} 应用成功")
            except Exception as e:
                logger.warning(f"⚠️  迁移 {i+1} 应用失败或已存在: {e}")
                conn.rollback()

        logger.info("✅ 数据库表结构创建完成")
        return True, conn, cursor

    except Exception as e:
        logger.error(f"❌ 数据库连接失败: {e}")
        return False, None, None


def create_default_data(conn, cursor):
    """创建默认数据"""
    try:
        import bcrypt

        # 创建默认分组
        logger.info("创建默认分组...")
        cursor.execute("""
            INSERT INTO groups (name, description, created_at, updated_at)
            VALUES ('默认分组', '系统默认分组', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ON CONFLICT (name) DO NOTHING
            RETURNING id
        """)
        result = cursor.fetchone()
        if result:
            group_id = result[0]
            logger.info(f"✅ 默认分组创建成功，ID: {group_id}")
        else:
            # 获取已存在的默认分组
            cursor.execute("SELECT id FROM groups WHERE name = '默认分组' LIMIT 1")
            group_id = cursor.fetchone()[0]
            logger.info(f"✅ 使用已存在的默认分组，ID: {group_id}")

        # 创建超级管理员
        logger.info("创建超级管理员...")
        password_hash = bcrypt.hashpw(config.SUPER_ADMIN_PASSWORD.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

        cursor.execute("""
            INSERT INTO users (username, email, password_hash, role, is_active, group_id, created_at, updated_at)
            VALUES (%s, %s, %s, 'super_admin', TRUE, %s, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ON CONFLICT (username) DO NOTHING
        """, (
            config.SUPER_ADMIN_USERNAME,
            config.SUPER_ADMIN_EMAIL,
            password_hash,
            group_id
        ))

        if cursor.rowcount > 0:
            logger.info(f"✅ 超级管理员创建成功: {config.SUPER_ADMIN_USERNAME}")
        else:
            logger.info("✅ 超级管理员已存在")

        conn.commit()
        return True

    except Exception as e:
        logger.error(f"❌ 创建默认数据失败: {e}")
        conn.rollback()
        return False


def main():
    """主函数"""
    print("=" * 60)
    print("PLC Admin PostgreSQL数据库初始化")
    print(f"时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("=" * 60)

    # 创建表结构
    success, conn, cursor = create_tables()
    if not success:
        logger.error("❌ 数据库表结构创建失败")
        return

    # 创建默认数据
    if not create_default_data(conn, cursor):
        logger.error("❌ 默认数据创建失败")
        return

    # 关闭连接
    cursor.close()
    conn.close()

    print("\n" + "=" * 60)
    print("🎉 数据库初始化完成!")
    print(f"✅ 数据库: {config.POSTGRES_HOST}:{config.POSTGRES_PORT}/{config.POSTGRES_DATABASE}")
    print(f"✅ 超级管理员: {config.SUPER_ADMIN_USERNAME} / {config.SUPER_ADMIN_PASSWORD}")
    print("=" * 60)
    print("\n下一步:")
    print("1. 启动应用: python main.py")
    print("2. 访问: http://localhost:8000")


if __name__ == "__main__":
    from datetime import datetime
    main()