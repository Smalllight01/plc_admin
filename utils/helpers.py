# -*- coding: utf-8 -*-
"""
通用工具函数
"""

import json
import time
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional, Union
from loguru import logger

def safe_json_loads(data: str, default: Any = None) -> Any:
    """安全的JSON解析"""
    try:
        return json.loads(data)
    except (json.JSONDecodeError, TypeError) as e:
        logger.warning(f"JSON解析失败: {e}")
        return default

def safe_json_dumps(data: Any, default: str = "{}") -> str:
    """安全的JSON序列化"""
    try:
        return json.dumps(data, ensure_ascii=False, default=str)
    except (TypeError, ValueError) as e:
        logger.warning(f"JSON序列化失败: {e}")
        return default

def format_timestamp(timestamp: Union[int, float, datetime], format_str: str = "%Y-%m-%d %H:%M:%S") -> str:
    """格式化时间戳"""
    try:
        if isinstance(timestamp, (int, float)):
            dt = datetime.fromtimestamp(timestamp)
        elif isinstance(timestamp, datetime):
            dt = timestamp
        else:
            return str(timestamp)
        return dt.strftime(format_str)
    except Exception as e:
        logger.warning(f"时间格式化失败: {e}")
        return str(timestamp)

def get_time_range(hours: int = 24) -> tuple:
    """获取时间范围（结束时间为当前时间，开始时间为指定小时数之前）"""
    end_time = datetime.now()
    start_time = end_time - timedelta(hours=hours)
    return start_time, end_time

def validate_ip_address(ip: str) -> bool:
    """验证IP地址格式"""
    try:
        parts = ip.split('.')
        if len(parts) != 4:
            return False
        for part in parts:
            if not 0 <= int(part) <= 255:
                return False
        return True
    except (ValueError, AttributeError):
        return False

def validate_port(port: Union[str, int]) -> bool:
    """验证端口号"""
    try:
        port_num = int(port)
        return 1 <= port_num <= 65535
    except (ValueError, TypeError):
        return False

def sanitize_filename(filename: str) -> str:
    """清理文件名，移除不安全字符"""
    import re
    # 移除或替换不安全字符
    filename = re.sub(r'[<>:"/\\|?*]', '_', filename)
    # 移除控制字符
    filename = re.sub(r'[\x00-\x1f\x7f-\x9f]', '', filename)
    # 限制长度
    if len(filename) > 255:
        filename = filename[:255]
    return filename.strip()

def retry_on_failure(max_retries: int = 3, delay: float = 1.0):
    """重试装饰器"""
    def decorator(func):
        def wrapper(*args, **kwargs):
            last_exception = None
            for attempt in range(max_retries):
                try:
                    return func(*args, **kwargs)
                except Exception as e:
                    last_exception = e
                    if attempt < max_retries - 1:
                        logger.warning(f"函数 {func.__name__} 第 {attempt + 1} 次尝试失败: {e}")
                        time.sleep(delay)
                    else:
                        logger.error(f"函数 {func.__name__} 所有重试都失败了")
            raise last_exception
        return wrapper
    return decorator

def chunk_list(lst: List[Any], chunk_size: int) -> List[List[Any]]:
    """将列表分块"""
    for i in range(0, len(lst), chunk_size):
        yield lst[i:i + chunk_size]

def deep_merge_dict(dict1: Dict, dict2: Dict) -> Dict:
    """深度合并字典"""
    result = dict1.copy()
    for key, value in dict2.items():
        if key in result and isinstance(result[key], dict) and isinstance(value, dict):
            result[key] = deep_merge_dict(result[key], value)
        else:
            result[key] = value
    return result

def calculate_response_time(start_time: float, end_time: Optional[float] = None) -> float:
    """计算响应时间（毫秒）"""
    if end_time is None:
        end_time = time.time()
    return round((end_time - start_time) * 1000, 2)

def format_bytes(bytes_value: int) -> str:
    """格式化字节数为人类可读格式"""
    for unit in ['B', 'KB', 'MB', 'GB', 'TB']:
        if bytes_value < 1024.0:
            return f"{bytes_value:.1f} {unit}"
        bytes_value /= 1024.0
    return f"{bytes_value:.1f} PB"

def is_valid_modbus_address(address: Union[str, int]) -> bool:
    """验证Modbus地址格式"""
    try:
        addr = int(address)
        return 0 <= addr <= 65535
    except (ValueError, TypeError):
        return False

def parse_device_config(config_str: str) -> Dict[str, Any]:
    """解析设备配置字符串"""
    try:
        if isinstance(config_str, str):
            return json.loads(config_str)
        return config_str if isinstance(config_str, dict) else {}
    except json.JSONDecodeError:
        logger.warning(f"设备配置解析失败: {config_str}")
        return {}

def generate_device_key(device_id: str, address: str) -> str:
    """生成设备数据键"""
    return f"{device_id}:{address}"