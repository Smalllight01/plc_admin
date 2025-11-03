#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
连接池诊断工具
帮助诊断和解决psycopg2连接池问题
"""

import sys
import subprocess
from loguru import logger

def run_python_code(code, description=""):
    """运行Python代码并显示结果"""
    print(f"🔍 {description}")
    try:
        result = subprocess.run([sys.executable, "-c", code],
                              capture_output=True, text=True)
        if result.returncode == 0:
            print(f"✅ 成功: {description}")
            if result.stdout.strip():
                print(f"   输出: {result.stdout.strip()}")
            return True
        else:
            print(f"❌ 失败: {description}")
            if result.stderr.strip():
                print(f"   错误: {result.stderr.strip()}")
            return False
    except Exception as e:
        print(f"❌ 异常: {description} - {e}")
        return False

def check_psycopg2_installation():
    """检查psycopg2安装情况"""
    print("=" * 60)
    print("检查psycopg2安装情况")
    print("=" * 60)

    tests = [
        ("import psycopg2; print('psycopg2基础模块可用')", "基础模块"),
        ("import psycopg2; print(f'psycopg2版本: {psycopg2.__version__}')", "版本信息"),
        ("from psycopg2.extras import RealDictCursor; print('RealDictCursor可用')", "扩展模块"),
        ("from psycopg2.extras import Json; print('Json类型可用')", "JSON支持"),
    ]

    success_count = 0
    for code, desc in tests:
        if run_python_code(code, f"检查{desc}"):
            success_count += 1

    return success_count == len(tests)

def check_connection_pool_imports():
    """检查连接池导入情况"""
    print("\n" + "=" * 60)
    print("检查连接池导入情况")
    print("=" * 60)

    import_methods = [
        ("from psycopg2 import pool; print('psycopg2.pool导入成功')", "pool模块"),
        ("from psycopg2 import connection_pool; print('psycopg2.connection_pool导入成功')", "connection_pool模块"),
        ("import psycopg2.pool; print('psycopg2.pool导入成功')", "pool包"),
    ]

    working_method = None
    for code, desc in import_methods:
        if run_python_code(code, f"尝试{desc}"):
            working_method = desc
            break

    if working_method:
        print(f"\n✅ 连接池导入方式: {working_method}")
        return True
    else:
        print(f"\n❌ 所有连接池导入方式都失败")
        return False

def test_simple_connection():
    """测试简单连接"""
    print("\n" + "=" * 60)
    print("测试简单数据库连接")
    print("=" * 60)

    test_code = '''
import os
from psycopg2 import extras

# 从环境变量或默认值获取配置
pg_config = {
    'host': os.getenv('POSTGRES_HOST', 'localhost'),
    'port': int(os.getenv('POSTGRES_PORT', 5432)),
    'database': os.getenv('POSTGRES_DATABASE', 'plc_admin'),
    'user': os.getenv('POSTGRES_USER', 'postgres'),
    'password': os.getenv('POSTGRES_PASSWORD', 'password'),
}

try:
    conn = psycopg2.connect(**pg_config)
    cursor = conn.cursor(cursor_factory=extras.RealDictCursor)
    cursor.execute("SELECT version() as version")
    version = cursor.fetchone()
    print(f"✅ 数据库连接成功: {version['version']}")
    cursor.close()
    conn.close()
    return True
except Exception as e:
    print(f"❌ 数据库连接失败: {e}")
    return False
'''

    return run_python_code(test_code, "测试PostgreSQL连接")

def suggest_solutions():
    """提供解决方案建议"""
    print("\n" + "=" * 60)
    print("解决方案建议")
    print("=" * 60)

    solutions = [
        {
            "title": "安装正确版本的psycopg2",
            "description": "使用psycopg2-binary而不是psycopg2",
            "commands": [
                "pip uninstall psycopg2",
                "pip install psycopg2-binary==2.9.9"
            ]
        },
        {
            "title": "从requirements.txt安装",
            "description": "确保使用正确的依赖",
            "commands": [
                "pip uninstall psycopg2",
                "pip install -r requirements.txt"
            ]
        },
        {
            "title": "更新pip和setuptools",
            "description": "有时候是pip版本问题",
            "commands": [
                "python -m pip install --upgrade pip setuptools wheel"
            ]
        },
        {
            "title": "使用虚拟环境",
            "description": "避免全局环境污染",
            "commands": [
                "python -m venv venv",
                "source venv/bin/activate  # Linux/Mac",
                "# venv\\Scripts\\activate  # Windows",
                "pip install -r requirements.txt"
            ]
        }
    ]

    for i, solution in enumerate(solutions, 1):
        print(f"\n{i}. {solution['title']}")
        print(f"   {solution['description']}")
        print("   命令:")
        for cmd in solution['commands']:
            print(f"   {cmd}")

def main():
    """主诊断函数"""
    print("PostgreSQL连接池诊断工具")
    print("用于解决psycopg2连接池相关问题")

    # 检查基础安装
    if not check_psycopg2_installation():
        print("\n❌ psycopg2基础安装有问题，请先解决安装问题")
        return

    # 检查连接池
    if not check_connection_pool_imports():
        print("\n❌ 连接池导入失败，可能是安装了错误的版本")
        suggest_solutions()
        return

    # 测试数据库连接
    if not test_simple_connection():
        print("\n❌ 数据库连接失败，请检查:")
        print("   1. PostgreSQL服务是否运行")
        print("   2. 连接配置是否正确")
        print("   3. 网络是否可达")
        print("   4. 用户权限是否足够")
        return

    print("\n" + "=" * 60)
    print("✅ 所有检查通过！")
    print("连接池应该可以正常工作了")
    print("=" * 60)

if __name__ == "__main__":
    main()