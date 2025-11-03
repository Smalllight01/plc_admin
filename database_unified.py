# -*- coding: utf-8 -*-
"""
PostgreSQL数据库管理器
使用统一的PostgreSQL架构
"""

from loguru import logger
from config import config

# 直接使用PostgreSQL数据库管理器
logger.info("使用PostgreSQL数据库架构")
from database_postgresql import PostgreSQLManager as DatabaseManager

# 创建全局数据库管理器实例
db_manager = DatabaseManager()

# 导出接口
__all__ = ['db_manager', 'DatabaseManager']