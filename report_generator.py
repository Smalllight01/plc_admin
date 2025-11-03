# -*- coding: utf-8 -*-
"""
报告生成服务
提供数据分析和报告生成功能
"""

import json
import csv
import io
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
from loguru import logger

from database_postgresql import db_manager


class ReportGenerator:
    """报告生成器"""

    def __init__(self):
        self.db_manager = db_manager

    def generate_comprehensive_report(self,
                                    time_range: str = '24h',
                                    device_id: Optional[int] = None,
                                    group_id: Optional[int] = None,
                                    user_id: Optional[int] = None) -> Dict:
        """生成综合分析报告"""
        try:
            logger.info(f"开始生成综合报告: time_range={time_range}, device_id={device_id}")

            report = {
                'report_type': 'comprehensive',
                'time_range': time_range,
                'generated_at': datetime.now().isoformat(),
                'summary': {},
                'sections': {}
            }

            # 1. 概览分析
            overview = self.db_manager.get_device_statistics(
                device_id=device_id,
                group_id=group_id,
                time_range=time_range
            )
            report['sections']['overview'] = overview

            # 2. 异常分析
            anomaly_analysis = self.db_manager.get_anomaly_analysis(
                time_range=time_range,
                device_id=device_id
            )
            report['sections']['anomaly_analysis'] = anomaly_analysis

            # 3. 性能指标
            performance_metrics = self.db_manager.get_performance_metrics(
                time_range=time_range,
                group_id=group_id
            )
            report['sections']['performance_metrics'] = performance_metrics

            # 4. 生成摘要
            report['summary'] = self._generate_summary(report['sections'])

            # 5. 添加建议
            report['recommendations'] = self._generate_recommendations(report['sections'])

            logger.info("综合报告生成完成")
            return report

        except Exception as e:
            logger.error(f"生成综合报告失败: {e}")
            raise

    def generate_anomaly_report(self,
                              time_range: str = '24h',
                              device_id: Optional[int] = None) -> Dict:
        """生成异常分析报告"""
        try:
            logger.info(f"开始生成异常报告: time_range={time_range}, device_id={device_id}")

            anomaly_analysis = self.db_manager.get_anomaly_analysis(
                time_range=time_range,
                device_id=device_id
            )

            report = {
                'report_type': 'anomaly',
                'time_range': time_range,
                'generated_at': datetime.now().isoformat(),
                'data': anomaly_analysis,
                'analysis': self._analyze_anomaly_patterns(anomaly_analysis),
                'recommendations': self._generate_anomaly_recommendations(anomaly_analysis)
            }

            logger.info("异常报告生成完成")
            return report

        except Exception as e:
            logger.error(f"生成异常报告失败: {e}")
            raise

    def generate_performance_report(self,
                                  time_range: str = '24h',
                                  group_id: Optional[int] = None) -> Dict:
        """生成性能分析报告"""
        try:
            logger.info(f"开始生成性能报告: time_range={time_range}, group_id={group_id}")

            performance_metrics = self.db_manager.get_performance_metrics(
                time_range=time_range,
                group_id=group_id
            )

            report = {
                'report_type': 'performance',
                'time_range': time_range,
                'generated_at': datetime.now().isoformat(),
                'data': performance_metrics,
                'analysis': self._analyze_performance_patterns(performance_metrics),
                'recommendations': self._generate_performance_recommendations(performance_metrics)
            }

            logger.info("性能报告生成完成")
            return report

        except Exception as e:
            logger.error(f"生成性能报告失败: {e}")
            raise

    def export_to_json(self, report_data: Dict) -> str:
        """导出为JSON格式"""
        try:
            return json.dumps(report_data, ensure_ascii=False, indent=2)
        except Exception as e:
            logger.error(f"JSON导出失败: {e}")
            raise

    def export_to_csv(self, report_data: Dict) -> str:
        """导出为CSV格式（简化版）"""
        try:
            output = io.StringIO()
            writer = csv.writer(output)

            # 写入报告基本信息
            writer.writerow(['报告类型', report_data.get('report_type', 'N/A')])
            writer.writerow(['时间范围', report_data.get('time_range', 'N/A')])
            writer.writerow(['生成时间', report_data.get('generated_at', 'N/A')])
            writer.writerow([])

            # 根据报告类型写入不同数据
            if report_data.get('report_type') == 'comprehensive':
                self._write_comprehensive_csv(writer, report_data)
            elif report_data.get('report_type') == 'anomaly':
                self._write_anomaly_csv(writer, report_data)
            elif report_data.get('report_type') == 'performance':
                self._write_performance_csv(writer, report_data)

            return output.getvalue()

        except Exception as e:
            logger.error(f"CSV导出失败: {e}")
            raise

    def _generate_summary(self, sections: Dict) -> Dict:
        """生成报告摘要"""
        try:
            summary = {
                'key_metrics': {},
                'health_score': 0,
                'issues_found': 0,
                'recommendations_count': 0
            }

            # 从概览数据中提取关键指标
            if 'overview' in sections:
                overview = sections['overview']
                summary['key_metrics'] = {
                    'total_data_points': overview.get('data_points', {}).get('total', 0),
                    'active_devices': overview.get('data_points', {}).get('active_devices', 0),
                    'data_completeness': overview.get('data_points', {}).get('completeness', 0),
                }

            # 从异常分析中统计问题
            if 'anomaly_analysis' in sections:
                anomaly_data = sections['anomaly_analysis']
                summary['issues_found'] = anomaly_data.get('summary', {}).get('total_anomalies', 0)

            # 从性能指标中计算健康评分
            if 'performance_metrics' in sections:
                perf_data = sections['performance_metrics']
                success_rate = perf_data.get('summary', {}).get('overall_success_rate', 0)
                # 健康评分基于成功率
                summary['health_score'] = round(success_rate, 1)

            return summary

        except Exception as e:
            logger.error(f"生成摘要失败: {e}")
            return {}

    def _generate_recommendations(self, sections: Dict) -> List[str]:
        """生成改进建议"""
        recommendations = []

        try:
            # 基于异常分析的建议
            if 'anomaly_analysis' in sections:
                anomaly_data = sections['anomaly_analysis']
                total_anomalies = anomaly_data.get('summary', {}).get('total_anomalies', 0)

                if total_anomalies > 10:
                    recommendations.append(f"检测到{total_anomalies}个异常，建议检查设备状态和网络连接")
                elif total_anomalies > 0:
                    recommendations.append(f"检测到{total_anomalies}个异常，建议关注相关设备")

            # 基于性能指标的建议
            if 'performance_metrics' in sections:
                perf_data = sections['performance_metrics']
                success_rate = perf_data.get('summary', {}).get('overall_success_rate', 100)
                avg_response_time = perf_data.get('summary', {}).get('avg_response_time', 0)

                if success_rate < 95:
                    recommendations.append(f"设备采集成功率{success_rate}%，建议检查设备配置和连接状态")

                if avg_response_time > 1000:
                    recommendations.append(f"平均响应时间{avg_response_time}ms，建议优化网络或设备性能")

            # 基于数据完整性的建议
            if 'overview' in sections:
                overview = sections['overview']
                completeness = overview.get('data_points', {}).get('completeness', 100)

                if completeness < 90:
                    recommendations.append(f"数据完整性{completeness}%，建议检查数据采集配置")

            if not recommendations:
                recommendations.append("系统运行良好，继续保持当前配置")

            return recommendations

        except Exception as e:
            logger.error(f"生成建议失败: {e}")
            return ["生成建议时出现错误"]

    def _analyze_anomaly_patterns(self, anomaly_data: Dict) -> Dict:
        """分析异常模式"""
        try:
            analysis = {
                'patterns': [],
                'severity_distribution': {},
                'time_patterns': {}
            }

            # 分析异常类型分布
            if 'anomaly_types' in anomaly_data:
                types = anomaly_data['anomaly_types']
                if types:
                    most_common = max(types, key=lambda x: x['count'])
                    analysis['patterns'].append(f"最常见的异常类型: {most_common['anomaly_type']}")

            # 分析时间趋势
            if 'anomaly_trend' in anomaly_data:
                trend = anomaly_data['anomaly_trend']
                if len(trend) > 1:
                    recent = trend[-1]['anomaly_count']
                    previous = trend[-2]['anomaly_count']
                    if recent > previous:
                        analysis['time_patterns']['trend'] = 'increasing'
                    elif recent < previous:
                        analysis['time_patterns']['trend'] = 'decreasing'
                    else:
                        analysis['time_patterns']['trend'] = 'stable'

            return analysis

        except Exception as e:
            logger.error(f"分析异常模式失败: {e}")
            return {}

    def _analyze_performance_patterns(self, performance_data: Dict) -> Dict:
        """分析性能模式"""
        try:
            analysis = {
                'response_patterns': {},
                'reliability_patterns': {},
                'device_rankings': {}
            }

            # 分析响应时间分布
            if 'response_distribution' in performance_data:
                distribution = performance_data['response_distribution']
                if distribution:
                    slow_requests = sum(d['count'] for d in distribution if '>1s' in d['response_category'])
                    total_requests = sum(d['count'] for d in distribution)
                    if total_requests > 0:
                        slow_percentage = (slow_requests / total_requests) * 100
                        analysis['response_patterns']['slow_request_percentage'] = round(slow_percentage, 2)

            # 分析可靠性
            if 'success_trend' in performance_data:
                trend = performance_data['success_trend']
                if trend:
                    avg_success_rate = sum(t['success_rate'] for t in trend) / len(trend)
                    analysis['reliability_patterns']['average_success_rate'] = round(avg_success_rate, 2)

            return analysis

        except Exception as e:
            logger.error(f"分析性能模式失败: {e}")
            return {}

    def _generate_anomaly_recommendations(self, anomaly_data: Dict) -> List[str]:
        """生成异常相关建议"""
        recommendations = []

        try:
            summary = anomaly_data.get('summary', {})
            total_anomalies = summary.get('total_anomalies', 0)
            affected_devices = summary.get('total_affected_devices', 0)

            if total_anomalies == 0:
                recommendations.append("未检测到异常，系统运行正常")
            else:
                recommendations.append(f"检测到{total_anomalies}个异常，涉及{affected_devices}个设备")

                # 根据异常类型给出具体建议
                anomaly_types = anomaly_data.get('anomaly_types', [])
                for anomaly_type in anomaly_types[:3]:  # 只取前3个最常见的
                    if '通信' in anomaly_type['anomaly_type']:
                        recommendations.append("建议检查网络连接和设备配置")
                    elif '数据' in anomaly_type['anomaly_type']:
                        recommendations.append("建议检查数据采集配置和传感器状态")
                    elif '性能' in anomaly_type['anomaly_type']:
                        recommendations.append("建议优化设备性能或升级硬件")

            return recommendations

        except Exception as e:
            logger.error(f"生成异常建议失败: {e}")
            return ["生成建议时出现错误"]

    def _generate_performance_recommendations(self, performance_data: Dict) -> List[str]:
        """生成性能相关建议"""
        recommendations = []

        try:
            summary = performance_data.get('summary', {})
            success_rate = summary.get('overall_success_rate', 100)
            avg_response_time = summary.get('avg_response_time', 0)

            if success_rate >= 99:
                recommendations.append("设备可靠性优秀，继续保持")
            elif success_rate >= 95:
                recommendations.append("设备可靠性良好，可考虑优化")
            else:
                recommendations.append(f"设备可靠性需要改善，当前成功率{success_rate}%")

            if avg_response_time <= 100:
                recommendations.append("响应时间优秀")
            elif avg_response_time <= 500:
                recommendations.append("响应时间良好")
            elif avg_response_time <= 1000:
                recommendations.append("响应时间一般，建议优化")
            else:
                recommendations.append(f"响应时间较慢({avg_response_time}ms)，建议检查网络和设备性能")

            return recommendations

        except Exception as e:
            logger.error(f"生成性能建议失败: {e}")
            return ["生成建议时出现错误"]

    def _write_comprehensive_csv(self, writer, report_data: Dict):
        """写入综合报告CSV数据"""
        writer.writerow(['=== 综合分析报告 ==='])
        writer.writerow([])

        # 概览数据
        if 'overview' in report_data.get('sections', {}):
            overview = report_data['sections']['overview']
            writer.writerow(['数据点统计'])
            writer.writerow(['总数据点', overview.get('data_points', {}).get('total', 0)])
            writer.writerow(['活跃设备', overview.get('data_points', {}).get('active_devices', 0)])
            writer.writerow(['数据完整性', f"{overview.get('data_points', {}).get('completeness', 0)}%"])
            writer.writerow([])

        # 异常数据
        if 'anomaly_analysis' in report_data.get('sections', {}):
            anomaly = report_data['sections']['anomaly_analysis']
            writer.writerow(['异常统计'])
            writer.writerow(['总异常数', anomaly.get('summary', {}).get('total_anomalies', 0)])
            writer.writerow(['异常类型数', anomaly.get('summary', {}).get('unique_anomaly_types', 0)])
            writer.writerow([])

        # 性能数据
        if 'performance_metrics' in report_data.get('sections', {}):
            perf = report_data['sections']['performance_metrics']
            writer.writerow(['性能指标'])
            writer.writerow(['整体成功率', f"{perf.get('summary', {}).get('overall_success_rate', 0)}%"])
            writer.writerow(['平均响应时间', f"{perf.get('summary', {}).get('avg_response_time', 0)}ms"])
            writer.writerow([])

    def _write_anomaly_csv(self, writer, report_data: Dict):
        """写入异常报告CSV数据"""
        writer.writerow(['=== 异常分析报告 ==='])
        writer.writerow([])

        if 'data' in report_data:
            data = report_data['data']
            writer.writerow(['异常类型', '数量', '平均置信度', '影响设备数'])

            for anomaly_type in data.get('anomaly_types', []):
                writer.writerow([
                    anomaly_type.get('anomaly_type', 'N/A'),
                    anomaly_type.get('count', 0),
                    f"{anomaly_type.get('avg_confidence', 0):.2f}",
                    anomaly_type.get('affected_devices', 0)
                ])
            writer.writerow([])

    def _write_performance_csv(self, writer, report_data: Dict):
        """写入性能报告CSV数据"""
        writer.writerow(['=== 性能分析报告 ==='])
        writer.writerow([])

        if 'data' in report_data:
            data = report_data['data']
            writer.writerow(['响应时间分布', '请求数'])

            for dist in data.get('response_distribution', []):
                writer.writerow([
                    dist.get('response_category', 'N/A'),
                    dist.get('count', 0)
                ])
            writer.writerow([])


# 创建全局报告生成器实例
report_generator = ReportGenerator()