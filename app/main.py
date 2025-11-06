# -*- coding: utf-8 -*-
"""
PLC采集平台主程序
提供Web API服务和PLC数据采集功能
"""

import os
import sys
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger
import uvicorn
from datetime import datetime

# 添加项目根目录到Python路径
project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, project_root)

from app.config import config
from core.database import db_manager
from core.collector import PLCCollector
from utils.logger import setup_logging
from api.auth_routes import setup_auth_routes
from api.user_routes import router as user_router
from api.group_routes import router as group_router
from api.device_routes import router as device_router
from api.data_routes import router as data_router
from api.settings_routes import router as settings_router
from api.dashboard_routes import router as dashboard_router
from api.performance_routes import router as performance_router
from api.connection_routes import router as connection_router

def create_app(plc_collector=None):
    """创建并配置FastAPI应用"""
    app = FastAPI(
        title=config.APP_NAME,
        version=config.APP_VERSION,
        description="PLC采集平台API服务"
    )
    
    # 配置CORS中间件
    cors_origins = os.getenv('CORS_ORIGINS', 'http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001,http://127.0.0.1:3001').split(',')
    cors_origins.extend([
        "http://zyg.yunziheng.xyz:3000", 
        "https://zyg.yunziheng.xyz:3000"
    ])
    
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins,
        allow_origin_regex=r"http://192\.168\.1\.[0-9]+:(3000|3001)",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    
    # 健康检查端点
    @app.get("/health")
    async def health_check():
        """健康检查接口"""
        return {
            "status": "ok", 
            "timestamp": str(datetime.now()),
            "version": config.APP_VERSION
        }
    
    # 设置PLC采集器（如果提供）
    if plc_collector:
        try:
            from api.device_routes import set_collector
            from api.settings_routes import set_collector as set_settings_collector
            set_collector(plc_collector)
            set_settings_collector(plc_collector)
        except ImportError as e:
            logger.warning(f"无法设置采集器: {e}")
    
    # 注册路由
    setup_auth_routes(app)
    app.include_router(user_router, prefix="/api")
    app.include_router(group_router, prefix="/api")
    app.include_router(device_router, prefix="/api")
    app.include_router(data_router)  # data_router已经有/api/data前缀
    app.include_router(settings_router, prefix="/api")
    app.include_router(dashboard_router, prefix="/api")
    app.include_router(performance_router, prefix="/api")
    app.include_router(connection_router, prefix="/api")

    return app

def main():
    """主函数"""
    # 配置日志
    setup_logging()
    logger.info(f"启动 {config.APP_NAME} v{config.APP_VERSION}")
    
    plc_collector = None
    
    try:
        # 初始化数据库连接
        logger.info("初始化数据库连接...")
        
        # 启动PLC采集服务
        logger.info("启动PLC采集服务...")
        plc_collector = PLCCollector()
        plc_collector.start()

        # 创建应用
        app = create_app(plc_collector)
        
        logger.info(f"服务启动在 http://{config.HOST}:{config.PORT}")
        
        # 启动Web服务
        uvicorn.run(
            app,
            host=config.HOST,
            port=config.PORT,
            log_config=None  # 使用我们自己的日志配置
        )
        
    except KeyboardInterrupt:
        logger.info("收到停止信号，正在关闭服务...")
    except Exception as e:
        logger.error(f"服务启动失败: {e}")
        raise
    finally:
        # 清理资源
        if plc_collector:
            logger.info("停止PLC采集服务...")
            plc_collector.stop()
        
        if hasattr(db_manager, 'close'):
            logger.info("关闭数据库连接...")
            db_manager.close()
        
        logger.info("服务已停止")

# 创建默认应用实例供导入使用
app = create_app()

if __name__ == "__main__":
    main()
