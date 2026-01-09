# PLC采集平台后端系统重构计划

## 1. 当前系统分析

### 1.1 核心功能模块识别

基于代码分析，当前系统包含以下核心功能模块：

#### 核心业务模块
- **主程序入口**: `main.py` - FastAPI应用主程序
- **PLC数据采集**: `plc_collector.py` - PLC设备连接和数据采集
- **数据库管理**: `database_postgresql.py` - PostgreSQL数据库操作
- **配置管理**: `config.py` - 系统配置管理
- **数据模型**: `models.py` - SQLAlchemy数据模型定义
- **认证授权**: `auth.py` - 用户认证和权限管理
- **报告生成**: `report_generator.py` - 数据报告生成

#### API路由模块
- `api/auth_routes.py` - 认证相关API
- `api/user_routes.py` - 用户管理API
- `api/group_routes.py` - 分组管理API
- `api/device_routes.py` - 设备管理API
- `api/data_routes.py` - 数据查询API
- `api/settings_routes.py` - 系统设置API
- `api/dashboard_routes.py` - 仪表板API
- `api/performance_routes.py` - 性能监控API
- `api/connection_routes.py` - 连接管理API

#### 协议支持模块
- `protocols/base_protocol.py` - 协议基类
- `protocols/modbus_protocol.py` - Modbus协议实现
- `protocols/omron_protocol.py` - 欧姆龙协议实现
- `protocols/siemens_protocol.py` - 西门子协议实现
- `protocols/protocol_factory.py` - 协议工厂

### 1.2 冗余和未使用文件分析

#### 需要删除的文件（已过时或冗余）

**旧数据库架构文件**
- `database.py` - 旧的SQLite+InfluxDB架构（已被PostgreSQL替代）
- `database_unified.py` - 数据库统一接口（功能已整合到database_postgresql.py）

**迁移和初始化脚本（一次性使用）**
- `migrate_to_postgresql.py` - PostgreSQL迁移脚本
- `migrate_modbus_config.py` - Modbus配置迁移脚本
- `migrate_byte_order.py` - 字节顺序迁移脚本
- `check_migration_status.py` - 迁移状态检查脚本
- `init_db.py` - 旧数据库初始化脚本
- `init_postgresql_db.py` - PostgreSQL初始化脚本（功能已整合）

**依赖和构建脚本（开发工具）**
- `install_dependencies.py` - 依赖安装脚本
- `setup_dependencies.py` - 依赖设置脚本
- `fix_dependencies.py` - 依赖修复脚本
- `pyinstaller_build.py` - PyInstaller构建脚本
- `build.spec` - PyInstaller配置文件
- `build.bat` - 构建批处理文件

**诊断和测试脚本（开发工具）**
- `diagnose_connection_pool.py` - 连接池诊断脚本
- `test_db_connection.py` - 数据库连接测试脚本
- `test_system.py` - 系统测试脚本
- `config_validator.py` - 配置验证脚本

**其他工具脚本**
- `add_response_time_column.py` - 数据库列添加脚本
- `fix_group_assignment.py` - 分组分配修复脚本
- `modbus_config_examples.py` - Modbus配置示例

#### 保留但需要重新组织的文件

**启动脚本**
- `start.py` - 启动脚本（需要简化和优化）

**数据库相关**
- `init_db_simple.py` - 简化的数据库初始化（需要整合到主程序）
- `database_migration_postgresql.sql` - PostgreSQL迁移SQL（作为参考保留）

## 2. 文件分类和重组计划

### 2.1 新的目录结构设计

```
plc_admin/
├── app/                          # 应用核心代码
│   ├── __init__.py
│   ├── main.py                   # 应用入口
│   ├── config.py                 # 配置管理
│   └── dependencies.py           # 依赖注入
├── core/                         # 核心业务逻辑
│   ├── __init__.py
│   ├── auth.py                   # 认证授权
│   ├── database.py               # 数据库管理（重命名自database_postgresql.py）
│   ├── models.py                 # 数据模型
│   └── collector.py              # PLC数据采集（重命名自plc_collector.py）
├── api/                          # API路由（保持现有结构）
│   ├── __init__.py
│   ├── auth_routes.py
│   ├── user_routes.py
│   ├── group_routes.py
│   ├── device_routes.py
│   ├── data_routes.py
│   ├── settings_routes.py
│   ├── dashboard_routes.py
│   ├── performance_routes.py
│   └── connection_routes.py
├── protocols/                    # 协议支持（保持现有结构）
│   ├── __init__.py
│   ├── base_protocol.py
│   ├── modbus_protocol.py
│   ├── omron_protocol.py
│   ├── siemens_protocol.py
│   └── protocol_factory.py
├── services/                     # 业务服务层
│   ├── __init__.py
│   ├── report_service.py         # 报告服务（重命名自report_generator.py）
│   ├── data_service.py           # 数据处理服务
│   └── device_service.py         # 设备管理服务
├── utils/                        # 工具函数
│   ├── __init__.py
│   ├── logger.py                 # 日志配置
│   └── helpers.py                # 辅助函数
├── scripts/                      # 管理脚本
│   ├── __init__.py
│   ├── init_database.py          # 数据库初始化
│   └── start_server.py           # 服务启动脚本
├── sql/                          # SQL脚本
│   ├── init_schema.sql           # 数据库架构初始化
│   └── sample_data.sql           # 示例数据
├── docs/                         # 文档
│   ├── README.md
│   ├── API.md
│   └── DEPLOYMENT.md
├── tests/                        # 测试代码
│   ├── __init__.py
│   ├── test_api.py
│   ├── test_database.py
│   └── test_collector.py
├── requirements.txt              # Python依赖
├── .env.example                  # 环境变量示例
├── .gitignore                    # Git忽略文件
├── docker-compose.yml            # Docker编排
├── Dockerfile                    # Docker镜像
└── nginx.conf                    # Nginx配置
```

### 2.2 文件迁移映射表

| 原文件路径 | 新文件路径 | 操作 |
|-----------|-----------|------|
| `main.py` | `app/main.py` | 移动 |
| `config.py` | `app/config.py` | 移动 |
| `auth.py` | `core/auth.py` | 移动 |
| `database_postgresql.py` | `core/database.py` | 移动+重命名 |
| `models.py` | `core/models.py` | 移动 |
| `plc_collector.py` | `core/collector.py` | 移动+重命名 |
| `report_generator.py` | `services/report_service.py` | 移动+重命名 |
| `start.py` | `scripts/start_server.py` | 移动+重构 |
| `init_db_simple.py` | `scripts/init_database.py` | 移动+重构 |
| `database_migration_postgresql.sql` | `sql/init_schema.sql` | 移动+重命名 |

## 3. PostgreSQL数据库优化方案

### 3.1 统一数据库架构设计

#### 核心表结构优化

**用户和权限表**
```sql
-- 用户表
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    is_superuser BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 用户组表
CREATE TABLE groups (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 用户组关联表
CREATE TABLE user_groups (
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    group_id INTEGER REFERENCES groups(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, group_id)
);
```

**设备管理表**
```sql
-- 设备表
CREATE TABLE devices (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    device_type VARCHAR(50) NOT NULL,
    protocol VARCHAR(50) NOT NULL,
    host VARCHAR(255) NOT NULL,
    port INTEGER NOT NULL,
    station_id INTEGER DEFAULT 1,
    connection_config JSONB,
    address_config JSONB,
    is_active BOOLEAN DEFAULT true,
    group_id INTEGER REFERENCES groups(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 设备状态表
CREATE TABLE device_status (
    device_id INTEGER PRIMARY KEY REFERENCES devices(id) ON DELETE CASCADE,
    is_connected BOOLEAN DEFAULT false,
    last_connected_at TIMESTAMP WITH TIME ZONE,
    last_error TEXT,
    connection_count INTEGER DEFAULT 0,
    error_count INTEGER DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**时间序列数据表（分区表）**
```sql
-- 设备数据主表（按月分区）
CREATE TABLE device_data (
    id BIGSERIAL,
    device_id INTEGER NOT NULL,
    device_name VARCHAR(100) NOT NULL,
    address VARCHAR(100) NOT NULL,
    station_id INTEGER,
    value NUMERIC,
    raw_value NUMERIC,
    scaled_value NUMERIC,
    data_type VARCHAR(50),
    unit VARCHAR(20),
    quality INTEGER DEFAULT 1,
    response_time NUMERIC,
    register_type VARCHAR(50),
    function_code INTEGER,
    byte_order VARCHAR(20),
    word_swap BOOLEAN,
    scan_rate INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
) PARTITION BY RANGE (created_at);

-- 创建分区表（示例：按月分区）
CREATE TABLE device_data_2024_01 PARTITION OF device_data
    FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
```

**日志和监控表**
```sql
-- 采集日志表
CREATE TABLE collect_logs (
    id BIGSERIAL PRIMARY KEY,
    device_id INTEGER REFERENCES devices(id),
    log_level VARCHAR(20) NOT NULL,
    message TEXT NOT NULL,
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 异常记录表
CREATE TABLE anomaly_records (
    id BIGSERIAL PRIMARY KEY,
    device_id INTEGER REFERENCES devices(id),
    address VARCHAR(100),
    anomaly_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) DEFAULT 'medium',
    description TEXT,
    value_before NUMERIC,
    value_after NUMERIC,
    threshold_config JSONB,
    is_resolved BOOLEAN DEFAULT false,
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 性能指标表
CREATE TABLE performance_metrics (
    id BIGSERIAL PRIMARY KEY,
    metric_type VARCHAR(50) NOT NULL,
    metric_name VARCHAR(100) NOT NULL,
    metric_value NUMERIC NOT NULL,
    device_id INTEGER REFERENCES devices(id),
    tags JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### 3.2 索引优化策略

```sql
-- 设备数据表索引
CREATE INDEX idx_device_data_device_id ON device_data (device_id);
CREATE INDEX idx_device_data_created_at ON device_data (created_at DESC);
CREATE INDEX idx_device_data_address ON device_data (address);
CREATE INDEX idx_device_data_device_time ON device_data (device_id, created_at DESC);

-- 复合索引用于常见查询
CREATE INDEX idx_device_data_query ON device_data (device_id, address, created_at DESC);

-- 日志表索引
CREATE INDEX idx_collect_logs_device_id ON collect_logs (device_id);
CREATE INDEX idx_collect_logs_created_at ON collect_logs (created_at DESC);
CREATE INDEX idx_collect_logs_level ON collect_logs (log_level);

-- 异常记录索引
CREATE INDEX idx_anomaly_records_device_id ON anomaly_records (device_id);
CREATE INDEX idx_anomaly_records_created_at ON anomaly_records (created_at DESC);
CREATE INDEX idx_anomaly_records_resolved ON anomaly_records (is_resolved);
```

### 3.3 性能优化配置

**PostgreSQL配置优化**
```ini
# postgresql.conf 优化配置
shared_buffers = 256MB                    # 共享缓冲区
effective_cache_size = 1GB                # 有效缓存大小
work_mem = 4MB                           # 工作内存
maintenance_work_mem = 64MB              # 维护工作内存
max_connections = 100                    # 最大连接数
checkpoint_completion_target = 0.9       # 检查点完成目标
wal_buffers = 16MB                       # WAL缓冲区
default_statistics_target = 100          # 统计信息目标
random_page_cost = 1.1                   # 随机页面成本
effective_io_concurrency = 200           # 有效IO并发
```

**连接池配置**
```python
# 数据库连接池配置
POOL_CONFIG = {
    'minconn': 5,        # 最小连接数
    'maxconn': 20,       # 最大连接数
    'host': 'localhost',
    'port': 5432,
    'database': 'plc_admin',
    'user': 'plc_user',
    'password': 'secure_password'
}
```

### 3.4 数据迁移策略

#### 阶段1：架构迁移
1. 创建新的PostgreSQL数据库架构
2. 迁移用户、分组、设备等基础数据
3. 验证数据完整性

#### 阶段2：历史数据迁移
1. 从InfluxDB导出历史时间序列数据
2. 批量导入到PostgreSQL分区表
3. 建立索引和约束

#### 阶段3：应用切换
1. 更新应用配置指向新数据库
2. 停止旧数据库写入
3. 验证新系统功能

## 4. 重构实施步骤

### 4.1 第一阶段：文件清理和重组（1-2天）

**步骤1：备份当前系统**
```bash
# 创建完整备份
cp -r plc_admin plc_admin_backup_$(date +%Y%m%d)
```

**步骤2：删除冗余文件**
```bash
# 删除旧数据库文件
rm database.py database_unified.py

# 删除迁移脚本
rm migrate_*.py check_migration_status.py

# 删除构建脚本
rm pyinstaller_build.py build.spec build.bat

# 删除诊断脚本
rm diagnose_*.py test_*.py config_validator.py

# 删除工具脚本
rm add_response_time_column.py fix_*.py install_dependencies.py setup_dependencies.py
```

**步骤3：创建新目录结构**
```bash
mkdir -p app core api protocols services utils scripts sql docs tests
```

**步骤4：移动和重命名文件**
```bash
# 移动核心文件
mv main.py app/
mv config.py app/
mv auth.py core/
mv database_postgresql.py core/database.py
mv models.py core/
mv plc_collector.py core/collector.py
mv report_generator.py services/report_service.py

# 移动API文件
mv api/* api/

# 移动协议文件
mv protocols/* protocols/

# 移动脚本文件
mv start.py scripts/start_server.py
mv init_db_simple.py scripts/init_database.py
mv database_migration_postgresql.sql sql/init_schema.sql
```

### 4.2 第二阶段：代码重构和优化（2-3天）

**步骤1：更新导入路径**
- 修改所有文件中的import语句
- 更新相对路径引用
- 确保模块间依赖正确

**步骤2：优化数据库层**
- 重构database.py，优化连接池管理
- 添加数据库健康检查
- 实现自动重连机制

**步骤3：重构服务层**
- 创建独立的服务类
- 实现依赖注入
- 添加错误处理和日志

**步骤4：优化API层**
- 统一错误响应格式
- 添加请求验证
- 实现API版本控制

### 4.3 第三阶段：数据库优化（1-2天）

**步骤1：优化数据库架构**
- 创建优化的表结构
- 添加必要的索引
- 实现分区策略

**步骤2：数据迁移**
- 迁移现有数据到新架构
- 验证数据完整性
- 性能测试

**步骤3：配置优化**
- 调整PostgreSQL配置
- 优化连接池参数
- 监控性能指标

### 4.4 第四阶段：测试和部署（1-2天）

**步骤1：功能测试**
- 单元测试
- 集成测试
- 性能测试

**步骤2：部署验证**
- 更新部署脚本
- 验证Docker配置
- 测试生产环境

## 5. 风险控制措施

### 5.1 数据安全
- 完整备份现有系统
- 分阶段迁移，可随时回滚
- 数据完整性验证

### 5.2 服务可用性
- 蓝绿部署策略
- 健康检查机制
- 自动故障转移

### 5.3 性能保障
- 性能基准测试
- 监控关键指标
- 容量规划

## 6. 预期收益

### 6.1 代码质量提升
- 更清晰的模块结构
- 更好的可维护性
- 更强的可扩展性

### 6.2 性能优化
- 统一的数据库架构
- 优化的查询性能
- 更好的并发处理

### 6.3 运维简化
- 简化的部署流程
- 统一的监控体系
- 更好的错误处理

## 7. 后续优化建议

### 7.1 短期优化（1个月内）
- 实现API缓存机制
- 添加数据压缩
- 优化批量操作

### 7.2 中期优化（3个月内）
- 实现读写分离
- 添加数据归档
- 实现自动扩容

### 7.3 长期优化（6个月内）
- 微服务架构改造
- 分布式部署
- 智能监控告警

---

**重构完成标准**
- [ ] 所有冗余文件已删除
- [ ] 文件结构重组完成
- [ ] 代码导入路径更新
- [ ] 数据库架构优化
- [ ] 功能测试通过
- [ ] 性能测试达标
- [ ] 部署验证成功
- [ ] 文档更新完成