# -*- coding: utf-8 -*-
"""
数据库性能优化脚本
"""

import os
import sys
from pathlib import Path
from datetime import datetime, timedelta

# 添加项目根目录到Python路径
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

from core.database import db_manager
from loguru import logger

def analyze_table_sizes():
    """分析表大小和行数"""
    try:
        logger.info("分析表大小...")
        
        query = '''
        SELECT 
            schemaname,
            tablename,
            attname,
            n_distinct,
            correlation
        FROM pg_stats 
        WHERE schemaname = 'public'
        ORDER BY tablename, attname;
        '''
        
        stats = db_manager.fetch_all(query)
        
        # 获取表大小信息
        size_query = '''
        SELECT 
            table_name,
            pg_size_pretty(pg_total_relation_size(quote_ident(table_name))) as size,
            pg_total_relation_size(quote_ident(table_name)) as size_bytes
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        ORDER BY pg_total_relation_size(quote_ident(table_name)) DESC;
        '''
        
        sizes = db_manager.fetch_all(size_query)
        
        logger.info("表大小统计:")
        for row in sizes:
            logger.info(f"  {row['table_name']}: {row['size']}")
        
        return sizes, stats
        
    except Exception as e:
        logger.error(f"分析表大小失败: {e}")
        return [], []

def analyze_index_usage():
    """分析索引使用情况"""
    try:
        logger.info("分析索引使用情况...")
        
        query = '''
        SELECT 
            schemaname,
            tablename,
            indexname,
            idx_tup_read,
            idx_tup_fetch,
            idx_scan
        FROM pg_stat_user_indexes 
        WHERE schemaname = 'public'
        ORDER BY idx_scan DESC;
        '''
        
        indexes = db_manager.fetch_all(query)
        
        logger.info("索引使用统计:")
        for row in indexes:
            logger.info(f"  {row['tablename']}.{row['indexname']}: 扫描次数={row['idx_scan']}")
        
        return indexes
        
    except Exception as e:
        logger.error(f"分析索引使用失败: {e}")
        return []

def optimize_vacuum():
    """执行VACUUM和ANALYZE优化"""
    try:
        logger.info("执行VACUUM ANALYZE优化...")
        
        # 获取所有用户表
        tables_query = '''
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
        '''
        
        tables = db_manager.fetch_all(tables_query)
        
        for table in tables:
            table_name = table['table_name']
            try:
                logger.info(f"优化表: {table_name}")
                db_manager.execute_query(f'VACUUM ANALYZE {table_name}')
            except Exception as e:
                logger.warning(f"优化表 {table_name} 失败: {e}")
        
        logger.info("VACUUM ANALYZE 完成")
        return True
        
    except Exception as e:
        logger.error(f"VACUUM优化失败: {e}")
        return False

def create_missing_indexes():
    """创建缺失的索引"""
    try:
        logger.info("检查并创建缺失的索引...")
        
        # 定义需要的索引
        indexes = [
            # device_data表的复合索引
            ('idx_device_data_device_time', 'device_data', '(device_id, created_at DESC)'),
            ('idx_device_data_address_time', 'device_data', '(address, created_at DESC)'),
            
            # collect_logs表的索引
            ('idx_collect_logs_status_time', 'collect_logs', '(status, collect_time DESC)'),
            
            # devices表的索引
            ('idx_devices_active_status', 'devices', '(is_active, status)'),
            ('idx_devices_group_active', 'devices', '(group_id, is_active)'),
            
            # users表的索引
            ('idx_users_active_role', 'users', '(is_active, role)'),
            
            # statistics_cache表的索引
            ('idx_statistics_cache_key_expire', 'statistics_cache', '(cache_key, expire_at)'),
            
            # performance_metrics表的索引
            ('idx_performance_metrics_time', 'performance_metrics', '(created_at DESC)'),
        ]
        
        for index_name, table_name, columns in indexes:
            try:
                # 检查索引是否存在
                check_query = '''
                SELECT 1 FROM pg_indexes 
                WHERE schemaname = 'public' 
                AND tablename = %s 
                AND indexname = %s
                '''
                
                exists = db_manager.fetch_one(check_query, (table_name, index_name))
                
                if not exists:
                    create_sql = f'CREATE INDEX CONCURRENTLY IF NOT EXISTS {index_name} ON {table_name} {columns}'
                    logger.info(f"创建索引: {index_name}")
                    db_manager.execute_query(create_sql)
                else:
                    logger.info(f"索引已存在: {index_name}")
                    
            except Exception as e:
                logger.warning(f"创建索引 {index_name} 失败: {e}")
        
        logger.info("索引检查完成")
        return True
        
    except Exception as e:
        logger.error(f"创建索引失败: {e}")
        return False

def cleanup_old_data():
    """清理过期数据"""
    try:
        logger.info("清理过期数据...")
        
        # 获取数据保留天数配置
        config_query = '''
        SELECT config_value FROM system_configs 
        WHERE config_key = 'data_retention_days'
        '''
        
        result = db_manager.fetch_one(config_query)
        retention_days = int(result['config_value']) if result else 90
        
        cutoff_date = datetime.now() - timedelta(days=retention_days)
        
        # 清理过期的设备数据
        cleanup_queries = [
            ('device_data', 'created_at', cutoff_date),
            ('collect_logs', 'collect_time', cutoff_date),
            ('statistics_cache', 'expire_at', datetime.now()),
            ('performance_metrics', 'created_at', cutoff_date - timedelta(days=30)),  # 性能指标保留更短时间
        ]
        
        total_deleted = 0
        for table, time_column, cutoff in cleanup_queries:
            try:
                delete_query = f'DELETE FROM {table} WHERE {time_column} < %s'
                result = db_manager.execute_query(delete_query, (cutoff,))
                deleted_count = result if result else 0
                total_deleted += deleted_count
                logger.info(f"从 {table} 删除了 {deleted_count} 条过期记录")
            except Exception as e:
                logger.warning(f"清理表 {table} 失败: {e}")
        
        logger.info(f"总共清理了 {total_deleted} 条过期记录")
        return True
        
    except Exception as e:
        logger.error(f"清理过期数据失败: {e}")
        return False

def create_monthly_partitions():
    """创建未来几个月的分区表"""
    try:
        logger.info("创建月度分区表...")
        
        # 创建未来3个月的分区
        current_date = datetime.now().replace(day=1)
        
        for i in range(3):
            # 计算分区日期
            partition_date = current_date + timedelta(days=32 * i)
            partition_date = partition_date.replace(day=1)
            
            partition_name = f"device_data_{partition_date.strftime('%Y_%m')}"
            start_date = partition_date.strftime('%Y-%m-%d')
            
            # 计算下个月的第一天
            next_month = partition_date + timedelta(days=32)
            next_month = next_month.replace(day=1)
            end_date = next_month.strftime('%Y-%m-%d')
            
            # 检查分区是否存在
            check_query = '''
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = %s
            '''
            
            exists = db_manager.fetch_one(check_query, (partition_name,))
            
            if not exists:
                # 创建分区表
                create_partition_sql = f'''
                CREATE TABLE {partition_name} PARTITION OF device_data
                FOR VALUES FROM ('{start_date}') TO ('{end_date}')
                '''
                
                db_manager.execute_query(create_partition_sql)
                logger.info(f"创建分区表: {partition_name}")
                
                # 创建分区索引
                index_sqls = [
                    f'CREATE INDEX idx_{partition_name}_device_id ON {partition_name}(device_id)',
                    f'CREATE INDEX idx_{partition_name}_created_at ON {partition_name}(created_at)',
                    f'CREATE INDEX idx_{partition_name}_address ON {partition_name}(address)',
                ]
                
                for index_sql in index_sqls:
                    try:
                        db_manager.execute_query(index_sql)
                    except Exception as e:
                        logger.warning(f"创建分区索引失败: {e}")
            else:
                logger.info(f"分区表已存在: {partition_name}")
        
        logger.info("分区表创建完成")
        return True
        
    except Exception as e:
        logger.error(f"创建分区表失败: {e}")
        return False

def update_table_statistics():
    """更新表统计信息"""
    try:
        logger.info("更新表统计信息...")
        
        # 更新统计信息
        db_manager.execute_query('ANALYZE')
        
        # 重新计算表统计信息
        tables = ['device_data', 'devices', 'users', 'collect_logs', 'statistics_cache']
        
        for table in tables:
            try:
                db_manager.execute_query(f'ANALYZE {table}')
                logger.info(f"更新表统计: {table}")
            except Exception as e:
                logger.warning(f"更新表统计 {table} 失败: {e}")
        
        logger.info("统计信息更新完成")
        return True
        
    except Exception as e:
        logger.error(f"更新统计信息失败: {e}")
        return False

def main():
    """主函数"""
    import argparse
    
    parser = argparse.ArgumentParser(description='数据库性能优化脚本')
    parser.add_argument('action', choices=['analyze', 'optimize', 'cleanup', 'partition', 'all'], 
                       help='操作类型')
    parser.add_argument('--force', action='store_true', help='强制执行')
    
    args = parser.parse_args()
    
    try:
        if args.action in ['analyze', 'all']:
            logger.info("=== 数据库分析 ===")
            analyze_table_sizes()
            analyze_index_usage()
        
        if args.action in ['optimize', 'all']:
            logger.info("=== 数据库优化 ===")
            create_missing_indexes()
            optimize_vacuum()
            update_table_statistics()
        
        if args.action in ['cleanup', 'all']:
            logger.info("=== 数据清理 ===")
            cleanup_old_data()
        
        if args.action in ['partition', 'all']:
            logger.info("=== 分区管理 ===")
            create_monthly_partitions()
        
        logger.info("数据库优化完成")
        
    except Exception as e:
        logger.error(f"数据库优化失败: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()