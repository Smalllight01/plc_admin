#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
目录结构创建脚本
"""

import os
from pathlib import Path

def create_directory_structure():
    """创建新的目录结构"""
    
    directories = [
        'app',
        'core',
        'services',
        'utils',
        'scripts',
        'sql',
        'docs',
        'tests',
        'tests/unit',
        'tests/integration',
        'logs',
    ]
    
    for directory in directories:
        Path(directory).mkdir(parents=True, exist_ok=True)
        
        # 创建__init__.py文件
        if directory not in ['sql', 'docs', 'logs', 'tests/unit', 'tests/integration']:
            init_file = Path(directory) / '__init__.py'
            if not init_file.exists():
                init_file.write_text('# -*- coding: utf-8 -*-\n')
        
        print(f"✓ 创建目录: {directory}")
    
    print(f"\n目录结构创建完成")

if __name__ == "__main__":
    create_directory_structure()