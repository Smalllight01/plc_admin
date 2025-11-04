#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
导入路径更新脚本
"""

import os
import re
from pathlib import Path

def update_imports():
    """更新所有Python文件的导入路径"""
    
    # 导入路径映射
    import_mappings = {
        'from database_postgresql import': 'from core.database import',
        'from plc_collector import': 'from core.collector import',
        'from report_generator import': 'from services.report_service import',
        'from config import': 'from app.config import',
        'from auth import': 'from core.auth import',
        'from models import': 'from core.models import',
        'import database_postgresql': 'import core.database',
        'import plc_collector': 'import core.collector',
        'import report_generator': 'import services.report_service',
        'import config': 'import app.config',
        'import auth': 'import core.auth',
        'import models': 'import core.models',
        
        # 处理相对导入
        'database_postgresql': 'core.database',
        'plc_collector': 'core.collector',
        'report_generator': 'services.report_service',
    }
    
    # 获取所有Python文件
    python_files = []
    for root, dirs, files in os.walk('.'):
        # 跳过特定目录
        dirs[:] = [d for d in dirs if d not in ['.git', '__pycache__', '.trae', 'venv', 'frontend']]
        for file in files:
            if file.endswith('.py') and file not in ['cleanup_files.py', 'create_structure.py', 'move_files.py', 'update_imports.py']:
                python_files.append(os.path.join(root, file))
    
    updated_files = []
    for file_path in python_files:
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                content = f.read()
            
            original_content = content
            
            # 应用导入路径映射
            for old_import, new_import in import_mappings.items():
                content = content.replace(old_import, new_import)
            
            # 如果内容有变化，写回文件
            if content != original_content:
                with open(file_path, 'w', encoding='utf-8') as f:
                    f.write(content)
                updated_files.append(file_path)
                print(f"✓ 更新导入: {file_path}")
        
        except Exception as e:
            print(f"✗ 更新失败 {file_path}: {e}")
    
    print(f"\n总共更新了 {len(updated_files)} 个文件的导入路径")
    return updated_files

if __name__ == "__main__":
    update_imports()