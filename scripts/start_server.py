# -*- coding: utf-8 -*-
"""
PLC采集平台启动脚本
检查环境并启动服务
"""

import os
import sys
import subprocess
from pathlib import Path

def check_python_version():
    """检查Python版本"""
    if sys.version_info < (3, 8):
        print("错误: 需要Python 3.8或更高版本")
        print(f"当前版本: {sys.version}")
        return False
    return True

def check_dependencies():
    """检查依赖包"""
    required_packages = [
        'fastapi',
        'uvicorn',
        'loguru',
        'psycopg2-binary',
        'pymodbus',
        'python-multipart'
    ]
    
    missing_packages = []
    for package in required_packages:
        try:
            __import__(package.replace('-', '_'))
        except ImportError:
            missing_packages.append(package)
    
    if missing_packages:
        print(f"错误: 缺少以下依赖包: {', '.join(missing_packages)}")
        print("请运行: pip install -r requirements.txt")
        return False
    
    return True

def check_env_file():
    """检查环境配置文件"""
    env_file = Path('.env')
    if not env_file.exists():
        print("警告: .env文件不存在，将使用默认配置")
        return True
    
    # 检查关键配置项
    with open(env_file, 'r', encoding='utf-8') as f:
        content = f.read()
    
    required_vars = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER']
    missing_vars = []
    
    for var in required_vars:
        if f"{var}=" not in content:
            missing_vars.append(var)
    
    if missing_vars:
        print(f"警告: .env文件缺少以下配置: {', '.join(missing_vars)}")
    
    return True

def check_database():
    """检查数据库连接"""
    try:
        # 添加项目根目录到路径
        project_root = Path(__file__).parent.parent
        sys.path.insert(0, str(project_root))
        
        from core.database import db_manager
        
        # 尝试连接数据库
        if hasattr(db_manager, 'test_connection'):
            if not db_manager.test_connection():
                print("警告: 数据库连接失败，请检查配置")
                return False
        
        print("✓ 数据库连接正常")
        return True
        
    except Exception as e:
        print(f"数据库检查失败: {e}")
        return False

def main():
    """主函数"""
    print("=" * 50)
    print("PLC采集平台启动检查")
    print("=" * 50)
    
    # 检查Python版本
    print("检查Python版本...")
    if not check_python_version():
        sys.exit(1)
    print("✓ Python版本检查通过")
    
    # 检查依赖包
    print("检查依赖包...")
    if not check_dependencies():
        sys.exit(1)
    print("✓ 依赖包检查通过")
    
    # 检查环境文件
    print("检查环境配置...")
    check_env_file()
    print("✓ 环境配置检查完成")
    
    # 检查数据库
    print("检查数据库连接...")
    if not check_database():
        print("警告: 数据库连接失败，但仍将尝试启动服务")
    
    print("=" * 50)
    print("启动PLC采集平台...")
    print("=" * 50)
    
    # 切换到项目根目录
    project_root = Path(__file__).parent.parent
    os.chdir(project_root)
    
    # 启动主程序
    try:
        from app.main import main as app_main
        app_main()
    except KeyboardInterrupt:
        print("\n服务已停止")
    except Exception as e:
        print(f"启动失败: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()