#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
数据库迁移脚本：为 devices 表添加多站点相关列

- 添加列 `is_multi_station`，用于标记设备是否启用多站点
- 添加列 `default_station_id`，用于记录设备的默认站号

该脚本是幂等的（使用 IF NOT EXISTS），可在已有数据环境安全执行。
"""

import os
import sys
from pathlib import Path
from loguru import logger

# 将项目根目录加入 Python 路径，便于导入核心模块
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

from core.database import db_manager


def add_multistation_columns():
    """
    执行迁移：为 `devices` 表添加多站点相关列。

    - `is_multi_station`：BOOLEAN，默认 FALSE
    - `default_station_id`：INTEGER，默认 1

    如果列已存在，ALTER TABLE 不会抛出错误（IF NOT EXISTS）。
    """
    try:
        with db_manager.get_cursor() as (cursor, conn):
            cursor.execute(
                """
                ALTER TABLE devices
                ADD COLUMN IF NOT EXISTS is_multi_station BOOLEAN DEFAULT FALSE;
                """
            )
            cursor.execute(
                """
                ALTER TABLE devices
                ADD COLUMN IF NOT EXISTS default_station_id INTEGER DEFAULT 1;
                """
            )
            conn.commit()
            logger.info("✅ 已为 devices 表添加多站点相关列（幂等）")
    except Exception as e:
        logger.error(f"❌ 添加多站点列失败: {e}")
        raise


def verify_columns_exist() -> bool:
    """
    验证 `devices` 表中是否存在目标列。

    返回：
    - True：两列均存在
    - False：任意一列缺失
    """
    try:
        with db_manager.get_cursor() as (cursor, _):
            cursor.execute(
                """
                SELECT column_name
                FROM information_schema.columns
                WHERE table_name = 'devices'
                  AND column_name IN ('is_multi_station', 'default_station_id')
                """
            )
            cols = {row[0] for row in cursor.fetchall()}
            missing = {"is_multi_station", "default_station_id"} - cols
            if missing:
                logger.warning(f"⚠️  缺失列: {', '.join(sorted(missing))}")
                return False
            logger.info("✅ 验证通过：两列已存在")
            return True
    except Exception as e:
        logger.error(f"❌ 验证列存在性失败: {e}")
        return False


def verify_orm_query():
    """
    使用 SQLAlchemy ORM 执行一次简单查询以验证映射与表结构兼容。
    查询 `Device` 记录数量，若成功说明 ORM 字段与数据库列一致。
    """
    try:
        from core.models import Device
        with db_manager.get_db() as session:
            count = session.query(Device).count()
            logger.info(f"✅ ORM 验证成功，Device 记录数: {count}")
            return True
    except Exception as e:
        logger.error(f"❌ ORM 验证失败: {e}")
        return False


def main():
    """
    迁移主流程：添加列 -> 验证列 -> 验证 ORM 查询。
    """
    logger.info("开始执行设备表多站点列迁移...")
    add_multistation_columns()
    ok = verify_columns_exist()
    if not ok:
        raise RuntimeError("迁移后列仍缺失，请检查数据库权限与连接配置")

    # 可选的 ORM 兼容性验证（便于发现模型/表不一致问题）
    verify_orm_query()
    logger.info("🎉 迁移完成")


if __name__ == "__main__":
    main()