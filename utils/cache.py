# -*- coding: utf-8 -*-
"""
缓存工具
"""

import time
import threading
from typing import Any, Dict, Optional, Callable
from loguru import logger

class MemoryCache:
    """内存缓存类"""
    
    def __init__(self, default_ttl: int = 300):
        """
        初始化缓存
        
        Args:
            default_ttl: 默认过期时间（秒）
        """
        self.cache: Dict[str, Dict[str, Any]] = {}
        self.default_ttl = default_ttl
        self._lock = threading.RLock()
    
    def get(self, key: str) -> Optional[Any]:
        """获取缓存值"""
        with self._lock:
            if key not in self.cache:
                return None
            
            item = self.cache[key]
            
            # 检查是否过期
            if item['expires_at'] < time.time():
                del self.cache[key]
                return None
            
            return item['value']
    
    def set(self, key: str, value: Any, ttl: Optional[int] = None) -> None:
        """设置缓存值"""
        if ttl is None:
            ttl = self.default_ttl
        
        expires_at = time.time() + ttl
        
        with self._lock:
            self.cache[key] = {
                'value': value,
                'expires_at': expires_at,
                'created_at': time.time()
            }
    
    def delete(self, key: str) -> bool:
        """删除缓存值"""
        with self._lock:
            if key in self.cache:
                del self.cache[key]
                return True
            return False
    
    def clear(self) -> None:
        """清空所有缓存"""
        with self._lock:
            self.cache.clear()
    
    def cleanup_expired(self) -> int:
        """清理过期缓存"""
        current_time = time.time()
        expired_keys = []
        
        with self._lock:
            for key, item in self.cache.items():
                if item['expires_at'] < current_time:
                    expired_keys.append(key)
            
            for key in expired_keys:
                del self.cache[key]
        
        if expired_keys:
            logger.debug(f"清理了 {len(expired_keys)} 个过期缓存项")
        
        return len(expired_keys)
    
    def get_stats(self) -> Dict[str, Any]:
        """获取缓存统计信息"""
        with self._lock:
            current_time = time.time()
            total_items = len(self.cache)
            expired_items = sum(1 for item in self.cache.values() 
                              if item['expires_at'] < current_time)
            
            return {
                'total_items': total_items,
                'active_items': total_items - expired_items,
                'expired_items': expired_items,
                'memory_usage': len(str(self.cache))  # 简单的内存使用估算
            }

# 全局缓存实例
cache = MemoryCache()

def cached(ttl: int = 300, key_func: Optional[Callable] = None):
    """缓存装饰器"""
    def decorator(func: Callable) -> Callable:
        def wrapper(*args, **kwargs):
            # 生成缓存键
            if key_func:
                cache_key = key_func(*args, **kwargs)
            else:
                cache_key = f"{func.__name__}:{hash(str(args) + str(sorted(kwargs.items())))}"
            
            # 尝试从缓存获取
            result = cache.get(cache_key)
            if result is not None:
                logger.debug(f"缓存命中: {cache_key}")
                return result
            
            # 执行函数并缓存结果
            try:
                result = func(*args, **kwargs)
                cache.set(cache_key, result, ttl)
                logger.debug(f"缓存设置: {cache_key}")
                return result
            except Exception as e:
                logger.error(f"函数执行失败: {func.__name__}, 错误: {e}")
                raise
        
        return wrapper
    return decorator

class DeviceDataCache:
    """设备数据专用缓存"""
    
    def __init__(self, max_size: int = 10000):
        """
        初始化设备数据缓存
        
        Args:
            max_size: 最大缓存条目数
        """
        self.cache: Dict[str, Dict[str, Any]] = {}
        self.max_size = max_size
        self._lock = threading.RLock()
        self.access_order = []  # LRU访问顺序
    
    def get_device_data(self, device_id: str, address: str) -> Optional[Dict[str, Any]]:
        """获取设备数据"""
        key = f"{device_id}:{address}"
        
        with self._lock:
            if key in self.cache:
                # 更新访问顺序
                self.access_order.remove(key)
                self.access_order.append(key)
                return self.cache[key]
            return None
    
    def set_device_data(self, device_id: str, address: str, data: Dict[str, Any]) -> None:
        """设置设备数据"""
        key = f"{device_id}:{address}"
        
        with self._lock:
            # 如果缓存已满，移除最久未访问的项
            if len(self.cache) >= self.max_size and key not in self.cache:
                oldest_key = self.access_order.pop(0)
                del self.cache[oldest_key]
            
            # 添加或更新数据
            self.cache[key] = {
                **data,
                'cached_at': time.time()
            }
            
            # 更新访问顺序
            if key in self.access_order:
                self.access_order.remove(key)
            self.access_order.append(key)
    
    def get_device_latest_data(self, device_id: str) -> Dict[str, Any]:
        """获取设备所有最新数据"""
        with self._lock:
            device_data = {}
            for key, data in self.cache.items():
                if key.startswith(f"{device_id}:"):
                    address = key.split(':', 1)[1]
                    device_data[address] = data
            return device_data
    
    def clear_device_data(self, device_id: str) -> int:
        """清除指定设备的所有缓存数据"""
        with self._lock:
            keys_to_remove = [key for key in self.cache.keys() 
                             if key.startswith(f"{device_id}:")]
            
            for key in keys_to_remove:
                del self.cache[key]
                if key in self.access_order:
                    self.access_order.remove(key)
            
            return len(keys_to_remove)

# 全局设备数据缓存实例
device_cache = DeviceDataCache()

def get_or_set_cache(key: str, func: Callable, ttl: int = 300) -> Any:
    """获取缓存或设置缓存的便捷函数"""
    result = cache.get(key)
    if result is None:
        result = func()
        cache.set(key, result, ttl)
    return result