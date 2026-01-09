# -*- coding: utf-8 -*-
"""
系统功能测试脚本
"""

import os
import sys
import time
import requests
import asyncio
from pathlib import Path

# 添加项目根目录到Python路径
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

from app.config import config
from core.database import db_manager
from utils.logger import logger
from utils.validators import validate_ip_address, validate_port

class SystemTester:
    """系统测试类"""
    
    def __init__(self):
        self.base_url = f"http://localhost:{config.PORT}"
        self.test_results = []
        
    def log_test_result(self, test_name, success, message=""):
        """记录测试结果"""
        result = {
            'test': test_name,
            'success': success,
            'message': message,
            'timestamp': time.time()
        }
        self.test_results.append(result)
        
        status = "✓ PASS" if success else "✗ FAIL"
        logger.info(f"{status} {test_name}: {message}")
    
    def test_imports(self):
        """测试模块导入"""
        logger.info("=== 测试模块导入 ===")
        
        modules_to_test = [
            ('app.config', 'config'),
            ('app.main', 'app'),
            ('core.database', 'db_manager'),
            ('core.auth', 'AuthManager'),
            ('core.collector', 'PLCCollector'),
            ('core.models', 'User'),
            ('utils.logger', 'logger'),
            ('utils.cache', 'MemoryCache'),
            ('utils.validators', 'validate_ip_address'),
            ('utils.helpers', 'safe_json_loads'),
            ('services.report_service', 'ReportGenerator'),
        ]
        
        for module_path, item_name in modules_to_test:
            try:
                module = __import__(module_path, fromlist=[item_name])
                getattr(module, item_name)
                self.log_test_result(f"导入 {module_path}.{item_name}", True)
            except Exception as e:
                self.log_test_result(f"导入 {module_path}.{item_name}", False, str(e))
    
    def test_config(self):
        """测试配置加载"""
        logger.info("=== 测试配置加载 ===")
        
        try:
            # 测试基本配置项
            required_configs = [
                'DATABASE_URL', 'SECRET_KEY', 'PORT', 
                'SUPER_ADMIN_USERNAME', 'SUPER_ADMIN_PASSWORD'
            ]
            
            for config_name in required_configs:
                value = getattr(config, config_name, None)
                if value:
                    self.log_test_result(f"配置项 {config_name}", True, "已加载")
                else:
                    self.log_test_result(f"配置项 {config_name}", False, "未找到或为空")
            
            # 测试数据库URL格式
            if hasattr(config, 'DATABASE_URL') and config.DATABASE_URL:
                if config.DATABASE_URL.startswith('postgresql://'):
                    self.log_test_result("数据库URL格式", True, "PostgreSQL格式正确")
                else:
                    self.log_test_result("数据库URL格式", False, "不是PostgreSQL格式")
            
        except Exception as e:
            self.log_test_result("配置加载", False, str(e))
    
    def test_database_connection(self):
        """测试数据库连接"""
        logger.info("=== 测试数据库连接 ===")
        
        try:
            # 测试基本连接
            result = db_manager.fetch_one('SELECT version()')
            if result:
                self.log_test_result("数据库连接", True, f"PostgreSQL版本: {result['version'][:50]}...")
            else:
                self.log_test_result("数据库连接", False, "无法获取版本信息")
            
            # 测试表是否存在
            tables_to_check = ['users', 'groups', 'devices', 'device_data', 'system_configs']
            
            for table in tables_to_check:
                try:
                    result = db_manager.fetch_one(
                        "SELECT COUNT(*) as count FROM information_schema.tables WHERE table_name = %s",
                        (table,)
                    )
                    if result and result['count'] > 0:
                        self.log_test_result(f"表 {table}", True, "存在")
                    else:
                        self.log_test_result(f"表 {table}", False, "不存在")
                except Exception as e:
                    self.log_test_result(f"表 {table}", False, str(e))
            
        except Exception as e:
            self.log_test_result("数据库连接", False, str(e))
    
    def test_utilities(self):
        """测试工具函数"""
        logger.info("=== 测试工具函数 ===")
        
        try:
            # 测试验证器
            from utils.validators import validate_ip_address, validate_port
            
            # IP地址验证测试
            test_cases = [
                ('192.168.1.1', True),
                ('256.1.1.1', False),
                ('invalid_ip', False),
            ]
            
            for ip, expected in test_cases:
                result = validate_ip_address(ip)
                success = result == expected
                self.log_test_result(f"IP验证 {ip}", success, f"期望: {expected}, 实际: {result}")
            
            # 端口验证测试
            port_cases = [
                (80, True),
                (65535, True),
                (0, False),
                (70000, False),
            ]
            
            for port, expected in port_cases:
                result = validate_port(port)
                success = result == expected
                self.log_test_result(f"端口验证 {port}", success, f"期望: {expected}, 实际: {result}")
            
            # 测试缓存
            from utils.cache import MemoryCache
            cache = MemoryCache()
            cache.set('test_key', 'test_value', ttl=60)
            value = cache.get('test_key')
            self.log_test_result("缓存功能", value == 'test_value', f"缓存值: {value}")
            
            # 测试辅助函数
            from utils.helpers import safe_json_loads, format_timestamp
            
            json_result = safe_json_loads('{"test": "value"}')
            self.log_test_result("JSON解析", isinstance(json_result, dict), f"解析结果: {json_result}")
            
            timestamp_result = format_timestamp(time.time())
            self.log_test_result("时间格式化", isinstance(timestamp_result, str), f"格式化结果: {timestamp_result}")
            
        except Exception as e:
            self.log_test_result("工具函数测试", False, str(e))
    
    def test_api_server(self):
        """测试API服务器"""
        logger.info("=== 测试API服务器 ===")
        
        try:
            # 测试健康检查端点
            response = requests.get(f"{self.base_url}/health", timeout=5)
            if response.status_code == 200:
                data = response.json()
                self.log_test_result("健康检查API", True, f"状态: {data.get('status')}")
            else:
                self.log_test_result("健康检查API", False, f"状态码: {response.status_code}")
        
        except requests.exceptions.ConnectionError:
            self.log_test_result("API服务器连接", False, "服务器未启动或无法连接")
        except Exception as e:
            self.log_test_result("API服务器测试", False, str(e))
    
    def test_plc_protocols(self):
        """测试PLC协议"""
        logger.info("=== 测试PLC协议 ===")
        
        try:
            from protocols.protocol_factory import ProtocolFactory
            from protocols.modbus_protocol import ModbusProtocol
            
            # 测试协议工厂
            modbus_protocol = ProtocolFactory.create_protocol('modbus')
            self.log_test_result("Modbus协议创建", isinstance(modbus_protocol, ModbusProtocol), 
                               f"协议类型: {type(modbus_protocol)}")
            
            # 测试协议配置验证
            test_config = {
                'ip_address': '192.168.1.100',
                'port': 502,
                'addresses': ['40001', '40002']
            }
            
            is_valid = modbus_protocol.validate_config(test_config)
            self.log_test_result("协议配置验证", is_valid, f"配置有效性: {is_valid}")
            
        except Exception as e:
            self.log_test_result("PLC协议测试", False, str(e))
    
    def test_authentication(self):
        """测试认证系统"""
        logger.info("=== 测试认证系统 ===")
        
        try:
            from core.auth import AuthManager
            
            auth_manager = AuthManager()
            
            # 测试密码哈希
            password = "test_password"
            hashed = auth_manager.hash_password(password)
            self.log_test_result("密码哈希", len(hashed) > 0, f"哈希长度: {len(hashed)}")
            
            # 测试密码验证
            is_valid = auth_manager.verify_password(password, hashed)
            self.log_test_result("密码验证", is_valid, f"验证结果: {is_valid}")
            
            # 测试JWT令牌
            user_data = {'user_id': 1, 'username': 'test_user'}
            token = auth_manager.create_access_token(user_data)
            self.log_test_result("JWT令牌创建", len(token) > 0, f"令牌长度: {len(token)}")
            
            # 测试令牌验证
            decoded = auth_manager.verify_token(token)
            self.log_test_result("JWT令牌验证", decoded is not None, f"解码结果: {decoded}")
            
        except Exception as e:
            self.log_test_result("认证系统测试", False, str(e))
    
    def run_all_tests(self):
        """运行所有测试"""
        logger.info("开始系统功能测试...")
        
        # 运行各项测试
        self.test_imports()
        self.test_config()
        self.test_database_connection()
        self.test_utilities()
        self.test_plc_protocols()
        self.test_authentication()
        self.test_api_server()
        
        # 统计测试结果
        total_tests = len(self.test_results)
        passed_tests = sum(1 for result in self.test_results if result['success'])
        failed_tests = total_tests - passed_tests
        
        logger.info("=== 测试结果汇总 ===")
        logger.info(f"总测试数: {total_tests}")
        logger.info(f"通过: {passed_tests}")
        logger.info(f"失败: {failed_tests}")
        logger.info(f"成功率: {passed_tests/total_tests*100:.1f}%")
        
        if failed_tests > 0:
            logger.warning("失败的测试:")
            for result in self.test_results:
                if not result['success']:
                    logger.warning(f"  - {result['test']}: {result['message']}")
        
        return failed_tests == 0

def main():
    """主函数"""
    import argparse
    
    parser = argparse.ArgumentParser(description='系统功能测试脚本')
    parser.add_argument('--test', choices=['imports', 'config', 'database', 'utils', 'api', 'protocols', 'auth', 'all'], 
                       default='all', help='要运行的测试类型')
    parser.add_argument('--verbose', action='store_true', help='详细输出')
    
    args = parser.parse_args()
    
    tester = SystemTester()
    
    try:
        if args.test == 'all':
            success = tester.run_all_tests()
        else:
            # 运行特定测试
            test_methods = {
                'imports': tester.test_imports,
                'config': tester.test_config,
                'database': tester.test_database_connection,
                'utils': tester.test_utilities,
                'api': tester.test_api_server,
                'protocols': tester.test_plc_protocols,
                'auth': tester.test_authentication,
            }
            
            if args.test in test_methods:
                test_methods[args.test]()
                success = all(result['success'] for result in tester.test_results)
            else:
                logger.error(f"未知的测试类型: {args.test}")
                sys.exit(1)
        
        if success:
            logger.info("所有测试通过！")
            sys.exit(0)
        else:
            logger.error("部分测试失败！")
            sys.exit(1)
            
    except Exception as e:
        logger.error(f"测试执行失败: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()