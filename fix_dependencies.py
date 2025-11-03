#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
快速修复依赖问题
安装缺失的psycopg2-binary和其他依赖
"""

import subprocess
import sys

def run_command(command, description=""):
    """运行命令并显示结果"""
    print(f"🔄 {description}")
    try:
        result = subprocess.run(command, shell=True, capture_output=True, text=True)
        if result.returncode == 0:
            print(f"✅ 成功: {description}")
            return True
        else:
            print(f"❌ 失败: {description}")
            print(f"错误信息: {result.stderr}")
            return False
    except Exception as e:
        print(f"❌ 异常: {description} - {e}")
        return False

def main():
    """主函数"""
    print("=" * 60)
    print("PLC Admin 依赖修复工具")
    print("=" * 60)

    commands = [
        (sys.executable + " -m pip install psycopg2-binary==2.9.9", "安装 psycopg2-binary"),
        (sys.executable + " -m pip install -r requirements.txt", "安装所有依赖"),
        (sys.executable + " -c \"import psycopg2; print('psycopg2安装成功')\"", "验证 psycopg2安装"),
        (sys.executable + " -c \"from psycopg2 import pool; print('psycopg2.pool可用')\"", "验证连接池"),
    ]

    success_count = 0
    total_commands = len(commands)

    for i, (command, description) in enumerate(commands, 1):
        print(f"\n[{i}/{total_commands}] {description}")
        if run_command(command, description):
            success_count += 1

    print("\n" + "=" * 60)
    if success_count == total_commands:
        print("🎉 所有依赖修复成功!")
        print("\n现在可以运行:")
        print("  python init_postgresql_db.py")
        print("  python main.py")
    else:
        print(f"⚠️  部分依赖修复失败 ({success_count}/{total_commands})")
        print("\n请手动运行:")
        print("  pip install psycopg2-binary")
        print("  pip install -r requirements.txt")

    print("=" * 60)

if __name__ == "__main__":
    main()