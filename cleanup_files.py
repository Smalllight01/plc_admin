#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
文件清理脚本
删除重构过程中不需要的文件
"""

import os
import shutil
from pathlib import Path

def cleanup_files():
    """删除冗余文件"""
    
    # 需要删除的文件列表
    files_to_delete = [
        # 旧数据库文件
        'database.py',
        'database_unified.py',
        
        # 迁移脚本
        'migrate_to_postgresql.py',
        'migrate_modbus_config.py',
        'migrate_byte_order.py',
        'check_migration_status.py',
        
        # 初始化脚本
        'init_db.py',
        'init_postgresql_db.py',
        
        # 构建脚本
        'pyinstaller_build.py',
        'build.spec',
        'build.bat',
        
        # 诊断脚本
        'diagnose_connection_pool.py',
        'test_db_connection.py',
        'test_system.py',
        'config_validator.py',
        
        # 依赖脚本
        'install_dependencies.py',
        'setup_dependencies.py',
        'fix_dependencies.py',
        
        # 工具脚本
        'add_response_time_column.py',
        'fix_group_assignment.py',
        'modbus_config_examples.py',
        
        # 旧文档文件
        'DATABASE_MIGRATION_GUIDE.md',
        'README_PostgreSQL.md',
        'SYSTEM_UPGRADE_SUMMARY.md',
        'UPGRADE_COMPLETE.md',
    ]
    
    # 删除文件
    deleted_files = []
    for file_path in files_to_delete:
        if os.path.exists(file_path):
            try:
                os.remove(file_path)
                deleted_files.append(file_path)
                print(f"✓ 已删除: {file_path}")
            except Exception as e:
                print(f"✗ 删除失败 {file_path}: {e}")
        else:
            print(f"- 文件不存在: {file_path}")
    
    print(f"\n总共删除了 {len(deleted_files)} 个文件")
    return deleted_files

if __name__ == "__main__":
    cleanup_files()