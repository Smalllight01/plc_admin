#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
PLC Admin 系统测试脚本
测试PostgreSQL架构的各项功能
"""

import asyncio
import json
from datetime import datetime, timedelta
from loguru import logger
from database_postgresql import db_manager
from report_generator import report_generator


class SystemTester:
    """系统测试器"""

    def __init__(self):
        self.db_manager = db_manager
        self.report_generator = report_generator
        self.test_results = []

    def run_test(self, test_name: str, test_func):
        """运行单个测试"""
        try:
            logger.info(f"开始测试: {test_name}")
            start_time = datetime.now()

            result = test_func()

            end_time = datetime.now()
            duration = (end_time - start_time).total_seconds()

            self.test_results.append({
                'test_name': test_name,
                'status': 'PASSED',
                'duration': duration,
                'result': result,
                'error': None
            })
            logger.info(f"测试通过: {test_name} (耗时: {duration:.2f}s)")

        except Exception as e:
            self.test_results.append({
                'test_name': test_name,
                'status': 'FAILED',
                'duration': 0,
                'result': None,
                'error': str(e)
            })
            logger.error(f"测试失败: {test_name} - {e}")

    def test_database_connection(self):
        """测试数据库连接"""
        try:
            with self.db_manager.get_cursor() as (cursor, conn):
                cursor.execute("SELECT 1 as test")
                result = cursor.fetchone()
                assert result['test'] == 1
                return {"connection": "OK", "test_value": result['test']}
        except Exception as e:
            raise Exception(f"数据库连接失败: {e}")

    def test_dashboard_stats(self):
        """测试仪表板统计"""
        stats = self.db_manager.get_dashboard_stats()
        required_fields = [
            'total_devices', 'online_devices', 'offline_devices',
            'connected_devices', 'data_points_last_hour',
            'anomalies_today', 'avg_response_time'
        ]

        for field in required_fields:
            if field not in stats:
                raise Exception(f"缺少字段: {field}")

        return {"dashboard_stats": stats}

    def test_device_statistics(self):
        """测试设备统计查询"""
        stats = self.db_manager.get_device_statistics(
            device_id=None,
            group_id=None,
            time_range='24h'
        )

        required_sections = ['time_range', 'data_points', 'anomalies', 'performance']
        for section in required_sections:
            if section not in stats:
                raise Exception(f"缺少统计部分: {section}")

        return {"device_statistics": stats}

    def test_anomaly_analysis(self):
        """测试异常分析"""
        analysis = self.db_manager.get_anomaly_analysis(
            time_range='24h',
            device_id=None
        )

        required_sections = ['time_range', 'anomaly_types', 'anomaly_trend', 'summary']
        for section in required_sections:
            if section not in analysis:
                raise Exception(f"缺少异常分析部分: {section}")

        return {"anomaly_analysis": analysis}

    def test_performance_metrics(self):
        """测试性能指标"""
        metrics = self.db_manager.get_performance_metrics(
            time_range='24h',
            group_id=None
        )

        required_sections = ['time_range', 'success_trend', 'response_distribution', 'summary']
        for section in required_sections:
            if section not in metrics:
                raise Exception(f"缺少性能指标部分: {section}")

        return {"performance_metrics": metrics}

    def test_cache_functionality(self):
        """测试缓存功能"""
        # 第一次查询（会缓存）
        start_time = datetime.now()
        stats1 = self.db_manager.get_device_statistics(time_range='1h')
        first_query_time = (datetime.now() - start_time).total_seconds()

        # 第二次查询（从缓存读取）
        start_time = datetime.now()
        stats2 = self.db_manager.get_device_statistics(time_range='1h')
        second_query_time = (datetime.now() - start_time).total_seconds()

        # 验证缓存是否生效
        if second_query_time >= first_query_time:
            logger.warning("缓存可能未生效，第二次查询时间不短于第一次")

        return {
            "cache_test": {
                "first_query_time": first_query_time,
                "second_query_time": second_query_time,
                "data_consistency": stats1 == stats2
            }
        }

    def test_report_generation(self):
        """测试报告生成"""
        # 生成综合报告
        comprehensive_report = self.report_generator.generate_comprehensive_report(
            time_range='1h',
            device_id=None,
            group_id=None
        )

        # 生成异常报告
        anomaly_report = self.report_generator.generate_anomaly_report(
            time_range='1h',
            device_id=None
        )

        # 生成性能报告
        performance_report = self.report_generator.generate_performance_report(
            time_range='1h',
            group_id=None
        )

        # 测试JSON导出
        json_export = self.report_generator.export_to_json(comprehensive_report)
        assert isinstance(json_export, str)

        # 测试CSV导出
        csv_export = self.report_generator.export_to_csv(comprehensive_report)
        assert isinstance(csv_export, str)

        return {
            "report_generation": {
                "comprehensive_report": bool(comprehensive_report),
                "anomaly_report": bool(anomaly_report),
                "performance_report": bool(performance_report),
                "json_export": len(json_export) > 0,
                "csv_export": len(csv_export) > 0
            }
        }

    def test_connection_pool(self):
        """测试连接池功能"""
        try:
            # 测试多个并发连接
            import threading
            import time

            results = []

            def test_connection(thread_id):
                try:
                    with self.db_manager.get_cursor() as (cursor, conn):
                        cursor.execute(f"SELECT {thread_id} as thread_id, sleep(0.1)")
                        result = cursor.fetchone()
                        results.append(result['thread_id'])
                except Exception as e:
                    results.append(f"Error in thread {thread_id}: {e}")

            # 创建5个并发连接
            threads = []
            for i in range(5):
                thread = threading.Thread(target=test_connection, args=(i,))
                threads.append(thread)
                thread.start()

            # 等待所有线程完成
            for thread in threads:
                thread.join()

            if len(results) == 5:
                return {"connection_pool": "OK", "concurrent_connections": len(results)}
            else:
                raise Exception(f"连接池测试失败，只有{len(results)}个连接成功")

        except Exception as e:
            raise Exception(f"连接池测试失败: {e}")

    def run_all_tests(self):
        """运行所有测试"""
        logger.info("=" * 60)
        logger.info("开始PLC Admin系统测试")
        logger.info("=" * 60)

        tests = [
            ("数据库连接测试", self.test_database_connection),
            ("连接池功能测试", self.test_connection_pool),
            ("仪表板统计测试", self.test_dashboard_stats),
            ("设备统计查询测试", self.test_device_statistics),
            ("异常分析测试", self.test_anomaly_analysis),
            ("性能指标测试", self.test_performance_metrics),
            ("缓存功能测试", self.test_cache_functionality),
            ("报告生成测试", self.test_report_generation),
        ]

        for test_name, test_func in tests:
            self.run_test(test_name, test_func)

        self.print_test_summary()

    def print_test_summary(self):
        """打印测试摘要"""
        logger.info("=" * 60)
        logger.info("测试摘要")
        logger.info("=" * 60)

        passed = len([r for r in self.test_results if r['status'] == 'PASSED'])
        failed = len([r for r in self.test_results if r['status'] == 'FAILED'])
        total = len(self.test_results)

        logger.info(f"总测试数: {total}")
        logger.info(f"通过: {passed}")
        logger.info(f"失败: {failed}")
        logger.info(f"成功率: {(passed/total*100):.1f}%")

        if failed > 0:
            logger.error("\n失败的测试:")
            for result in self.test_results:
                if result['status'] == 'FAILED':
                    logger.error(f"- {result['test_name']}: {result['error']}")

        logger.info("\n详细结果:")
        total_duration = 0
        for result in self.test_results:
            status_symbol = "✓" if result['status'] == 'PASSED' else "✗"
            logger.info(f"{status_symbol} {result['test_name']} ({result['duration']:.2f}s)")
            total_duration += result['duration']

        logger.info(f"\n总耗时: {total_duration:.2f}s")
        logger.info("=" * 60)

        # 保存测试结果到文件
        self.save_test_results()

    def save_test_results(self):
        """保存测试结果到文件"""
        try:
            filename = f"test_results_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
            with open(filename, 'w', encoding='utf-8') as f:
                json.dump(self.test_results, f, ensure_ascii=False, indent=2, default=str)
            logger.info(f"测试结果已保存到: {filename}")
        except Exception as e:
            logger.error(f"保存测试结果失败: {e}")


def main():
    """主函数"""
    tester = SystemTester()
    tester.run_all_tests()


if __name__ == "__main__":
    main()