# -*- coding: utf-8 -*-
"""
数据验证工具
"""

import re
from typing import Any, Dict, List, Optional, Union
from datetime import datetime
from loguru import logger

class ValidationError(Exception):
    """验证错误异常"""
    pass

def validate_device_config(config: Dict[str, Any]) -> bool:
    """验证设备配置"""
    required_fields = ['name', 'protocol', 'host', 'port']
    
    for field in required_fields:
        if field not in config:
            raise ValidationError(f"缺少必需字段: {field}")
    
    # 验证协议类型
    valid_protocols = ['modbus_tcp', 'modbus_rtu', 'omron_fins', 'siemens_s7']
    if config['protocol'] not in valid_protocols:
        raise ValidationError(f"不支持的协议类型: {config['protocol']}")
    
    # 验证主机地址
    if not validate_ip_address(config['host']):
        raise ValidationError(f"无效的IP地址: {config['host']}")
    
    # 验证端口
    if not validate_port(config['port']):
        raise ValidationError(f"无效的端口号: {config['port']}")
    
    return True

def validate_ip_address(ip: str) -> bool:
    """验证IP地址"""
    pattern = r'^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$'
    return bool(re.match(pattern, ip))

def validate_port(port: Union[str, int]) -> bool:
    """验证端口号"""
    try:
        port_num = int(port)
        return 1 <= port_num <= 65535
    except (ValueError, TypeError):
        return False

def validate_modbus_address(address: Union[str, int]) -> bool:
    """验证Modbus地址"""
    try:
        addr = int(address)
        return 0 <= addr <= 65535
    except (ValueError, TypeError):
        return False

def validate_data_type(data_type: str) -> bool:
    """验证数据类型"""
    valid_types = [
        'int16', 'uint16', 'int32', 'uint32', 'int64', 'uint64',
        'float32', 'float64', 'bool', 'string'
    ]
    return data_type.lower() in valid_types

def validate_scan_rate(scan_rate: Union[str, int, float]) -> bool:
    """验证扫描频率（秒）"""
    try:
        rate = float(scan_rate)
        return 0.1 <= rate <= 3600  # 0.1秒到1小时
    except (ValueError, TypeError):
        return False

def validate_user_data(user_data: Dict[str, Any]) -> bool:
    """验证用户数据"""
    required_fields = ['username', 'password']
    
    for field in required_fields:
        if field not in user_data or not user_data[field]:
            raise ValidationError(f"缺少必需字段: {field}")
    
    # 验证用户名格式
    username = user_data['username']
    if not re.match(r'^[a-zA-Z0-9_]{3,20}$', username):
        raise ValidationError("用户名必须是3-20位字母、数字或下划线")
    
    # 验证密码强度
    password = user_data['password']
    if len(password) < 6:
        raise ValidationError("密码长度至少6位")
    
    return True

def validate_time_range(start_time: str, end_time: str) -> bool:
    """验证时间范围"""
    try:
        start_dt = datetime.fromisoformat(start_time.replace('Z', '+00:00'))
        end_dt = datetime.fromisoformat(end_time.replace('Z', '+00:00'))
        
        if start_dt >= end_dt:
            raise ValidationError("开始时间必须早于结束时间")
        
        # 限制查询范围不超过30天
        if (end_dt - start_dt).days > 30:
            raise ValidationError("查询时间范围不能超过30天")
        
        return True
    except ValueError as e:
        raise ValidationError(f"时间格式错误: {e}")

def validate_pagination(page: Union[str, int], page_size: Union[str, int]) -> tuple:
    """验证分页参数"""
    try:
        page_num = int(page) if page else 1
        size_num = int(page_size) if page_size else 20
        
        if page_num < 1:
            page_num = 1
        
        if size_num < 1:
            size_num = 20
        elif size_num > 1000:
            size_num = 1000
        
        return page_num, size_num
    except (ValueError, TypeError):
        return 1, 20

def validate_device_data(data: Dict[str, Any]) -> bool:
    """验证设备数据"""
    required_fields = ['device_id', 'address', 'value']
    
    for field in required_fields:
        if field not in data:
            raise ValidationError(f"缺少必需字段: {field}")
    
    # 验证设备ID
    if not isinstance(data['device_id'], str) or not data['device_id'].strip():
        raise ValidationError("设备ID必须是非空字符串")
    
    # 验证地址
    if not validate_modbus_address(data['address']):
        raise ValidationError(f"无效的地址: {data['address']}")
    
    return True

def sanitize_input(value: str, max_length: int = 255) -> str:
    """清理输入数据"""
    if not isinstance(value, str):
        value = str(value)
    
    # 移除危险字符
    value = re.sub(r'[<>"\';]', '', value)
    
    # 限制长度
    if len(value) > max_length:
        value = value[:max_length]
    
    return value.strip()

def validate_json_data(data: str) -> Dict[str, Any]:
    """验证JSON数据"""
    import json
    try:
        parsed_data = json.loads(data)
        if not isinstance(parsed_data, dict):
            raise ValidationError("JSON数据必须是对象格式")
        return parsed_data
    except json.JSONDecodeError as e:
        raise ValidationError(f"JSON格式错误: {e}")

def validate_file_upload(filename: str, allowed_extensions: List[str] = None) -> bool:
    """验证文件上传"""
    if not filename:
        raise ValidationError("文件名不能为空")
    
    # 检查文件扩展名
    if allowed_extensions:
        ext = filename.lower().split('.')[-1] if '.' in filename else ''
        if ext not in allowed_extensions:
            raise ValidationError(f"不支持的文件类型: {ext}")
    
    # 检查文件名安全性
    dangerous_chars = ['..', '/', '\\', '<', '>', ':', '"', '|', '?', '*']
    for char in dangerous_chars:
        if char in filename:
            raise ValidationError(f"文件名包含危险字符: {char}")
    
    return True