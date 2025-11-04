#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
文件移动脚本
"""

import os
import shutil
from pathlib import Path

def move_files():
    """移动文件到新的目录结构"""
    
    # 文件移动映射
    file_moves = [
        # 应用层文件
        ('main.py', 'app/main.py'),
        ('config.py', 'app/config.py'),
        
        # 核心业务文件
        ('auth.py', 'core/auth.py'),
        ('database_postgresql.py', 'core/database.py'),
        ('models.py', 'core/models.py'),
        ('plc_collector.py', 'core/collector.py'),
        
        # 服务层文件
        ('report_generator.py', 'services/report_service.py'),
        
        # 脚本文件
        ('start.py', 'scripts/start_server.py'),
        ('init_db_simple.py', 'scripts/init_database.py'),
        
        # SQL文件
        ('database_migration_postgresql.sql', 'sql/init_schema.sql'),
        
        # 文档文件
        ('README.md', 'docs/README.md'),
    ]
    
    moved_files = []
    for src, dst in file_moves:
        if os.path.exists(src):
            try:
                # 确保目标目录存在
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                shutil.move(src, dst)
                moved_files.append((src, dst))
                print(f"✓ 移动: {src} -> {dst}")
            except Exception as e:
                print(f"✗ 移动失败 {src} -> {dst}: {e}")
        else:
            print(f"- 源文件不存在: {src}")
    
    print(f"\n总共移动了 {len(moved_files)} 个文件")
    return moved_files

if __name__ == "__main__":
    move_files()