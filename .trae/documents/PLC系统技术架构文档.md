# PLC采集平台技术架构文档

## 1. 架构设计

```mermaid
graph TD
    A[用户浏览器] --> B[Nginx反向代理]
    B --> C[FastAPI应用服务器]
    C --> D[业务服务层]
    C --> E[数据访问层]
    E --> F[PostgreSQL数据库]
    
    D --> G[PLC采集服务]
    G --> H[协议适配器]
    H --> I[PLC设备]
    
    C --> J[Redis缓存]
    
    subgraph "前端层"
        A
        B
    end
    
    subgraph "应用层"
        C
    end
    
    subgraph "业务层"
        D
        G
    end
    
    subgraph "数据层"
        E
        F
        J
    end
    
    subgraph "设备层"
        H
        I
    end
```

## 2. 技术描述

### 2.1 核心技术栈

**后端框架**
- FastAPI@0.104+ - 现代化Python Web框架
- Uvicorn - ASGI服务器
- Pydantic@2.0+ - 数据验证和序列化

**数据库**
- PostgreSQL@15+ - 主数据库
- psycopg2-binary@2.9+ - PostgreSQL适配器
- SQLAlchemy@2.0+ - ORM框架

**缓存和消息**
- Redis@7.0+ - 缓存和会话存储

**认证和安全**
- python-jose[cryptography] - JWT令牌处理
- bcrypt - 密码哈希
- python-multipart - 文件上传支持

**日志和监控**
- loguru - 结构化日志
- prometheus-client - 指标收集

**PLC通信**
- pymodbus - Modbus协议支持
- pythonnet - .NET互操作（西门子/欧姆龙）

### 2.2 系统架构层次

**表现层（Presentation Layer）**
- RESTful API接口
- WebSocket实时数据推送
- 统一的错误处理和响应格式

**业务逻辑层（Business Logic Layer）**
- 设备管理服务
- 数据采集服务
- 报告生成服务
- 用户权限管理

**数据访问层（Data Access Layer）**
- 数据库连接池管理
- ORM映射和查询优化
- 缓存策略实现

**基础设施层（Infrastructure Layer）**
- 协议适配器
- 日志记录
- 配置管理
- 健康检查

## 3. 路由定义

| 路由 | 方法 | 功能描述 |
|------|------|----------|
| `/health` | GET | 系统健康检查 |
| `/api/auth/login` | POST | 用户登录认证 |
| `/api/auth/logout` | POST | 用户登出 |
| `/api/auth/refresh` | POST | 刷新访问令牌 |
| `/api/users` | GET/POST | 用户管理 |
| `/api/users/{id}` | GET/PUT/DELETE | 单个用户操作 |
| `/api/groups` | GET/POST | 分组管理 |
| `/api/groups/{id}` | GET/PUT/DELETE | 单个分组操作 |
| `/api/devices` | GET/POST | 设备管理 |
| `/api/devices/{id}` | GET/PUT/DELETE | 单个设备操作 |
| `/api/devices/{id}/connect` | POST | 连接设备 |
| `/api/devices/{id}/disconnect` | POST | 断开设备 |
| `/api/data/latest` | GET | 获取最新数据 |
| `/api/data/history` | GET | 获取历史数据 |
| `/api/data/statistics` | GET | 获取统计数据 |
| `/api/dashboard/stats` | GET | 仪表板统计 |
| `/api/dashboard/charts` | GET | 图表数据 |
| `/api/performance/metrics` | GET | 性能指标 |
| `/api/settings/system` | GET/PUT | 系统设置 |
| `/api/reports/generate` | POST | 生成报告 |
| `/api/reports/{id}` | GET | 获取报告 |

## 4. API定义

### 4.1 认证相关API

**用户登录**
```
POST /api/auth/login
```

请求参数：
| 参数名 | 参数类型 | 是否必需 | 描述 |
|--------|----------|----------|------|
| username | string | true | 用户名 |
| password | string | true | 密码 |

响应参数：
| 参数名 | 参数类型 | 描述 |
|--------|----------|------|
| access_token | string | 访问令牌 |
| token_type | string | 令牌类型 |
| expires_in | integer | 过期时间（秒） |

示例：
```json
{
  "username": "admin",
  "password": "password123"
}
```

响应：
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "expires_in": 3600
}
```

### 4.2 设备管理API

**获取设备列表**
```
GET /api/devices
```

查询参数：
| 参数名 | 参数类型 | 是否必需 | 描述 |
|--------|----------|----------|------|
| page | integer | false | 页码（默认1） |
| size | integer | false | 每页大小（默认20） |
| group_id | integer | false | 分组ID筛选 |
| is_active | boolean | false | 激活状态筛选 |

响应：
```json
{
  "items": [
    {
      "id": 1,
      "name": "PLC设备1",
      "device_type": "modbus",
      "protocol": "modbus_tcp",
      "host": "192.168.1.100",
      "port": 502,
      "is_active": true,
      "is_connected": false,
      "created_at": "2024-01-01T00:00:00Z"
    }
  ],
  "total": 1,
  "page": 1,
  "size": 20,
  "pages": 1
}
```

### 4.3 数据查询API

**获取实时数据**
```
GET /api/data/latest
```

查询参数：
| 参数名 | 参数类型 | 是否必需 | 描述 |
|--------|----------|----------|------|
| device_id | integer | false | 设备ID |
| address | string | false | 地址筛选 |
| limit | integer | false | 返回数量限制 |

响应：
```json
{
  "data": [
    {
      "device_id": 1,
      "device_name": "PLC设备1",
      "address": "40001",
      "value": 123.45,
      "unit": "°C",
      "quality": 1,
      "timestamp": "2024-01-01T12:00:00Z"
    }
  ],
  "count": 1
}
```

## 5. 服务器架构图

```mermaid
graph TD
    A[HTTP请求] --> B[Nginx]
    B --> C[FastAPI应用]
    
    C --> D[认证中间件]
    D --> E[路由处理器]
    E --> F[业务服务层]
    
    F --> G[设备服务]
    F --> H[数据服务]
    F --> I[用户服务]
    F --> J[报告服务]
    
    G --> K[数据访问层]
    H --> K
    I --> K
    J --> K
    
    K --> L[PostgreSQL]
    K --> M[Redis缓存]
    
    G --> N[PLC采集器]
    N --> O[协议工厂]
    O --> P[Modbus协议]
    O --> Q[欧姆龙协议]
    O --> R[西门子协议]
    
    subgraph "Web服务器"
        B
    end
    
    subgraph "应用服务器"
        C
        D
        E
    end
    
    subgraph "业务服务"
        F
        G
        H
        I
        J
    end
    
    subgraph "数据层"
        K
        L
        M
    end
    
    subgraph "采集服务"
        N
        O
        P
        Q
        R
    end
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    USERS ||--o{ USER_GROUPS : belongs_to
    GROUPS ||--o{ USER_GROUPS : contains
    GROUPS ||--o{ DEVICES : owns
    DEVICES ||--o{ DEVICE_DATA : generates
    DEVICES ||--o{ DEVICE_STATUS : has
    DEVICES ||--o{ COLLECT_LOGS : logs
    DEVICES ||--o{ ANOMALY_RECORDS : triggers
    
    USERS {
        int id PK
        string username UK
        string email UK
        string password_hash
        boolean is_active
        boolean is_superuser
        timestamp created_at
        timestamp updated_at
    }
    
    GROUPS {
        int id PK
        string name UK
        string description
        timestamp created_at
    }
    
    USER_GROUPS {
        int user_id PK,FK
        int group_id PK,FK
    }
    
    DEVICES {
        int id PK
        string name
        string device_type
        string protocol
        string host
        int port
        int station_id
        jsonb connection_config
        jsonb address_config
        boolean is_active
        int group_id FK
        timestamp created_at
        timestamp updated_at
    }
    
    DEVICE_STATUS {
        int device_id PK,FK
        boolean is_connected
        timestamp last_connected_at
        string last_error
        int connection_count
        int error_count
        timestamp updated_at
    }
    
    DEVICE_DATA {
        bigint id PK
        int device_id FK
        string device_name
        string address
        int station_id
        numeric value
        numeric raw_value
        numeric scaled_value
        string data_type
        string unit
        int quality
        numeric response_time
        timestamp created_at
    }
    
    COLLECT_LOGS {
        bigint id PK
        int device_id FK
        string log_level
        string message
        jsonb details
        timestamp created_at
    }
    
    ANOMALY_RECORDS {
        bigint id PK
        int device_id FK
        string address
        string anomaly_type
        string severity
        string description
        numeric value_before
        numeric value_after
        jsonb threshold_config
        boolean is_resolved
        timestamp resolved_at
        timestamp created_at
    }
```

### 6.2 数据定义语言

**用户表 (users)**
```sql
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

-- 创建索引
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_active ON users(is_active);

-- 创建更新触发器
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE
    ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 初始化数据
INSERT INTO users (username, password_hash, is_superuser) VALUES
('admin', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj6QJw.2Oy2u', true)
ON CONFLICT DO NOTHING;
```

**分组表 (groups)**
```sql
CREATE TABLE groups (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_groups_name ON groups(name);

-- 初始化数据
INSERT INTO groups (name, description) VALUES
('默认分组', '系统默认分组'),
('生产线A', '生产线A设备分组'),
('生产线B', '生产线B设备分组')
ON CONFLICT DO NOTHING;
```

**设备表 (devices)**
```sql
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

-- 创建索引
CREATE INDEX idx_devices_name ON devices(name);
CREATE INDEX idx_devices_type ON devices(device_type);
CREATE INDEX idx_devices_protocol ON devices(protocol);
CREATE INDEX idx_devices_group ON devices(group_id);
CREATE INDEX idx_devices_active ON devices(is_active);

-- 创建更新触发器
CREATE TRIGGER update_devices_updated_at BEFORE UPDATE
    ON devices FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

**设备数据表 (device_data) - 分区表**
```sql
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

-- 创建分区表（按月分区）
CREATE TABLE device_data_2024_01 PARTITION OF device_data
    FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');

CREATE TABLE device_data_2024_02 PARTITION OF device_data
    FOR VALUES FROM ('2024-02-01') TO ('2024-03-01');

-- 创建索引
CREATE INDEX idx_device_data_device_id ON device_data (device_id);
CREATE INDEX idx_device_data_created_at ON device_data (created_at DESC);
CREATE INDEX idx_device_data_address ON device_data (address);
CREATE INDEX idx_device_data_device_time ON device_data (device_id, created_at DESC);
CREATE INDEX idx_device_data_query ON device_data (device_id, address, created_at DESC);
```

**采集日志表 (collect_logs)**
```sql
CREATE TABLE collect_logs (
    id BIGSERIAL PRIMARY KEY,
    device_id INTEGER REFERENCES devices(id),
    log_level VARCHAR(20) NOT NULL,
    message TEXT NOT NULL,
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_collect_logs_device_id ON collect_logs (device_id);
CREATE INDEX idx_collect_logs_created_at ON collect_logs (created_at DESC);
CREATE INDEX idx_collect_logs_level ON collect_logs (log_level);
```

**异常记录表 (anomaly_records)**
```sql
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

-- 创建索引
CREATE INDEX idx_anomaly_records_device_id ON anomaly_records (device_id);
CREATE INDEX idx_anomaly_records_created_at ON anomaly_records (created_at DESC);
CREATE INDEX idx_anomaly_records_resolved ON anomaly_records (is_resolved);
CREATE INDEX idx_anomaly_records_type ON anomaly_records (anomaly_type);
```

**性能指标表 (performance_metrics)**
```sql
CREATE TABLE performance_metrics (
    id BIGSERIAL PRIMARY KEY,
    metric_type VARCHAR(50) NOT NULL,
    metric_name VARCHAR(100) NOT NULL,
    metric_value NUMERIC NOT NULL,
    device_id INTEGER REFERENCES devices(id),
    tags JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_performance_metrics_type ON performance_metrics (metric_type);
CREATE INDEX idx_performance_metrics_name ON performance_metrics (metric_name);
CREATE INDEX idx_performance_metrics_created_at ON performance_metrics (created_at DESC);
CREATE INDEX idx_performance_metrics_device ON performance_metrics (device_id);
```

## 7. 配置管理

### 7.1 环境变量配置

```bash
# 应用配置
APP_NAME=PLC采集平台
APP_VERSION=2.0.0
HOST=0.0.0.0
PORT=8000
DEBUG=false

# 数据库配置
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DATABASE=plc_admin
POSTGRES_USER=plc_user
POSTGRES_PASSWORD=secure_password

# Redis配置
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# 安全配置
SECRET_KEY=your-secret-key-here
ACCESS_TOKEN_EXPIRE_MINUTES=60
REFRESH_TOKEN_EXPIRE_DAYS=7

# 日志配置
LOG_LEVEL=INFO
LOG_FILE=logs/plc_admin.log

# CORS配置
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000

# PLC采集配置
COLLECTION_INTERVAL=5
MAX_RETRY_ATTEMPTS=3
CONNECTION_TIMEOUT=10
```

### 7.2 数据库连接池配置

```python
# 连接池配置
DATABASE_CONFIG = {
    'pool_size': 10,          # 连接池大小
    'max_overflow': 20,       # 最大溢出连接数
    'pool_timeout': 30,       # 获取连接超时时间
    'pool_recycle': 3600,     # 连接回收时间
    'pool_pre_ping': True,    # 连接预检查
}
```

## 8. 部署架构

### 8.1 Docker部署

```yaml
# docker-compose.yml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "8000:8000"
    environment:
      - POSTGRES_HOST=db
      - REDIS_HOST=redis
    depends_on:
      - db
      - redis
    volumes:
      - ./logs:/app/logs
    restart: unless-stopped

  db:
    image: postgres:15
    environment:
      - POSTGRES_DB=plc_admin
      - POSTGRES_USER=plc_user
      - POSTGRES_PASSWORD=secure_password
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./sql:/docker-entrypoint-initdb.d
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - app
    restart: unless-stopped

volumes:
  postgres_data:
```

### 8.2 生产环境优化

**Nginx配置**
```nginx
upstream plc_backend {
    server app:8000;
}

server {
    listen 80;
    server_name your-domain.com;
    
    location / {
        proxy_pass http://plc_backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    location /ws {
        proxy_pass http://plc_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

**监控和日志**
```yaml
# 添加到docker-compose.yml
  prometheus:
    image: prom/prometheus
    ports:
      - "9090:9090"
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml

  grafana:
    image: grafana/grafana
    ports:
      - "3001:3000"
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=admin
    volumes:
      - grafana_data:/var/lib/grafana
```

## 9. 安全考虑

### 9.1 认证和授权
- JWT令牌认证
- 基于角色的访问控制（RBAC）
- API密钥管理
- 会话管理

### 9.2 数据安全
- 数据库连接加密
- 敏感数据加密存储
- SQL注入防护
- 输入验证和清理

### 9.3 网络安全
- HTTPS强制使用
- CORS策略配置
- 防火墙规则
- 访问日志记录

## 10. 性能优化

### 10.1 数据库优化
- 查询索引优化
- 分区表策略
- 连接池管理
- 慢查询监控

### 10.2 应用优化
- 异步处理
- 缓存策略
- 批量操作
- 资源池管理

### 10.3 系统监控
- 性能指标收集
- 健康检查
- 告警机制
- 容量规划