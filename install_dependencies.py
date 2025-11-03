#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
依赖安装脚本
安装系统运行所需的所有依赖
"""

import subprocess
import sys
import os

def install_package(package_name, import_name=None):
    """安装Python包"""
    try:
        if import_name:
            __import__(import_name)
        else:
            __import__(package_name)
        print(f"✅ {package_name} 已安装")
        return True
    except ImportError:
        try:
            print(f"📦 正在安装 {package_name}...")
            subprocess.check_call([sys.executable, "-m", "pip", "install", package_name])
            print(f"✅ {package_name} 安装成功")
            return True
        except subprocess.CalledProcessError as e:
            print(f"❌ {package_name} 安装失败: {e}")
            return False

def main():
    """主函数"""
    print("=" * 60)
    print("PLC Admin 依赖安装")
    print("=" * 60)

    # 必要的依赖包列表
    dependencies = [
        ("fastapi", "fastapi"),
        ("uvicorn", "uvicorn"),
        ("psycopg2-binary", "psycopg2"),
        ("sqlalchemy", "sqlalchemy"),
        ("python-multipart", "multipart"),
        ("python-jose[cryptography]", "jose"),
        ("python-dotenv", "dotenv"),
        ("bcrypt", "bcrypt"),
        ("loguru", "loguru"),
        ("apscheduler", "apscheduler"),
        ("pydantic", "pydantic"),
        ("influxdb-client", "influxdb_client"),
    ]

    # 检查并安装依赖
    failed_packages = []
    for package, import_name in dependencies:
        if not install_package(package, import_name):
            failed_packages.append(package)

    # 显示安装结果
    print("\n" + "=" * 60)
    if failed_packages:
        print(f"❌ 安装失败: {', '.join(failed_packages)}")
        print("\n请手动安装失败的包:")
        for package in failed_packages:
            print(f"   pip install {package}")
        return False
    else:
        print("✅ 所有依赖安装成功!")
        print("\n下一步:")
        print("1. 配置环境变量 (.env 文件)")
        print("2. 初始化数据库: python init_postgresql_db.py")
        print("3. 启动应用: python main.py")
        return True

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)