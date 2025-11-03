#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
PostgreSQL数据库连接测试脚本
用于诊断数据库连接问题
"""

import os
import psycopg2
from loguru import logger


def test_database_connection():
    """测试数据库连接"""
    # 从环境变量或配置文件读取数据库配置
    host = os.getenv('POSTGRES_HOST', 'localhost')
    port = int(os.getenv('POSTGRES_PORT', 5432))
    database = os.getenv('POSTGRES_DATABASE', 'plc_admin')
    user = os.getenv('POSTGRES_USER', 'postgres')
    password = os.getenv('POSTGRES_PASSWORD', 'password')

    logger.info("=== PostgreSQL数据库连接测试 ===")
    logger.info(f"主机: {host}")
    logger.info(f"端口: {port}")
    logger.info(f"数据库: {database}")
    logger.info(f"用户: {user}")
    logger.info("=" * 50)

    try:
        # 尝试连接
        logger.info("正在尝试连接数据库...")
        conn = psycopg2.connect(
            host=host,
            port=port,
            database=database,
            user=user,
            password=password
        )

        logger.info("✅ 数据库连接成功!")

        # 获取数据库版本
        cursor = conn.cursor()
        cursor.execute("SELECT version();")
        version = cursor.fetchone()[0]
        logger.info(f"数据库版本: {version}")

        # 检查现有表
        cursor.execute("""
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'public'
            ORDER BY table_name;
        """)
        tables = cursor.fetchall()
        if tables:
            logger.info(f"现有表: {[table[0] for table in tables]}")
        else:
            logger.info("数据库中暂无表")

        cursor.close()
        conn.close()

        logger.info("✅ 连接测试完成")
        return True

    except psycopg2.OperationalError as e:
        logger.error(f"❌ 数据库连接失败: {e}")
        logger.info("\n故障排除建议:")

        if "connection refused" in str(e):
            logger.info("1. 检查PostgreSQL服务是否启动")
            logger.info("   Windows: services.msc 查看postgresql-x64-13 服务")
            logger.info("   Linux: sudo systemctl status postgresql")
            logger.info("2. 检查端口5432是否被占用")
            logger.info("3. 检查防火墙设置")

        elif "authentication failed" in str(e):
            logger.info("1. 检查用户名和密码是否正确")
            logger.info("2. 检查用户是否有数据库访问权限")

        elif "database" in str(e) and "does not exist" in str(e):
            logger.info("1. 数据库不存在，需要创建数据库")
            logger.info("   连接到postgres数据库执行: CREATE DATABASE plc_admin;")

        elif "could not translate host name" in str(e):
            logger.info("1. 检查主机名是否正确")
            logger.info("2. 检查DNS解析或网络连接")
            logger.info("3. 尝试使用IP地址而不是主机名")

        return False

    except Exception as e:
        logger.error(f"❌ 其他错误: {e}")
        return False


def test_connection_pool():
    """测试连接池"""
    logger.info("\n=== 测试连接池 ===")

    try:
        from psycopg2 import pool

        host = os.getenv('POSTGRES_HOST', 'localhost')
        port = int(os.getenv('POSTGRES_PORT', 5432))
        database = os.getenv('POSTGRES_DATABASE', 'plc_admin')
        user = os.getenv('POSTGRES_USER', 'postgres')
        password = os.getenv('POSTGRES_PASSWORD', 'password')

        # 创建连接池
        connection_pool = psycopg2.pool.ThreadedConnectionPool(
            minconn=2,
            maxconn=5,
            host=host,
            port=port,
            database=database,
            user=user,
            password=password
        )

        logger.info("✅ 连接池创建成功")

        # 测试从连接池获取连接
        conn = connection_pool.getconn()
        logger.info("✅ 从连接池获取连接成功")

        cursor = conn.cursor()
        cursor.execute("SELECT 1 as test;")
        result = cursor.fetchone()
        logger.info(f"✅ 查询测试成功: {result}")

        cursor.close()
        connection_pool.putconn(conn)
        logger.info("✅ 连接已归还连接池")

        connection_pool.closeall()
        logger.info("✅ 连接池已关闭")

        return True

    except ImportError as e:
        logger.error(f"❌ 无法导入psycopg2.pool: {e}")
        logger.info("请确保安装了psycopg2-binary: pip install psycopg2-binary>=2.9.9")
        return False

    except Exception as e:
        logger.error(f"❌ 连接池测试失败: {e}")
        return False


def main():
    """主函数"""
    logger.info("PostgreSQL连接诊断工具")
    logger.info("=" * 60)

    # 加载.env文件（如果存在）
    try:
        from dotenv import load_dotenv
        load_dotenv()
        logger.info("✅ 已加载.env配置文件")
    except ImportError:
        logger.warning("⚠️  未安装python-dotenv，跳过.env文件加载")
    except Exception as e:
        logger.warning(f"⚠️  加载.env文件失败: {e}")

    # 运行测试
    test1_result = test_database_connection()
    test2_result = test_connection_pool()

    # 总结
    logger.info("\n" + "=" * 60)
    logger.info("测试总结:")
    logger.info(f"基础连接测试: {'✅ 通过' if test1_result else '❌ 失败'}")
    logger.info(f"连接池测试: {'✅ 通过' if test2_result else '❌ 失败'}")

    if test1_result and test2_result:
        logger.info("🎉 所有测试通过，数据库连接正常!")
        logger.info("现在可以运行: python init_postgresql_db.py")
    else:
        logger.info("⚠️  部分测试失败，请根据上述建议解决问题")


if __name__ == "__main__":
    main()