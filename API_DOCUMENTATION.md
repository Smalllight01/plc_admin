# PLC数据采集平台 API 文档

本文档详细介绍了PLC数据采集平台的所有API接口，包括认证、用户管理、设备管理、数据查询等功能。

## 📋 基本信息

- **Base URL**: `http://localhost:8000` (开发环境)
- **API版本**: v1
- **认证方式**: JWT Bearer Token
- **数据格式**: JSON
- **字符编码**: UTF-8

## 🔐 认证机制

### JWT Token认证

所有需要认证的API都需要在请求头中包含JWT Token：

```http
Authorization: Bearer <your-jwt-token>
```

### 获取Token

```http
POST /api/auth/login
Content-Type: application/json

{
    "username": "admin",
    "password": "admin123"
}
```

**响应示例：**
```json
{
    "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
    "token_type": "bearer",
    "expires_in": 86400,
    "user": {
        "id": 1,
        "username": "admin",
        "role": "super_admin",
        "group_id": null
    }
}
```

## 👤 用户管理 API

### 1. 用户登录

```http
POST /api/auth/login
```

**请求参数：**
```json
{
    "username": "string",
    "password": "string"
}
```

**响应：**
```json
{
    "access_token": "string",
    "token_type": "bearer",
    "expires_in": 86400,
    "user": {
        "id": 1,
        "username": "admin",
        "role": "super_admin",
        "group_id": null,
        "created_at": "2024-01-01T00:00:00Z"
    }
}
```

### 2. 获取当前用户信息

```http
GET /api/auth/me
Authorization: Bearer <token>
```

**响应：**
```json
{
    "id": 1,
    "username": "admin",
    "role": "super_admin",
    "group_id": null,
    "created_at": "2024-01-01T00:00:00Z"
}
```

### 3. 获取用户列表

```http
GET /api/users
Authorization: Bearer <token>
```

**查询参数：**
- `page`: 页码（默认：1）
- `size`: 每页数量（默认：10）
- `group_id`: 分组ID过滤

**响应：**
```json
{
    "items": [
        {
            "id": 1,
            "username": "admin",
            "role": "super_admin",
            "group_id": null,
            "created_at": "2024-01-01T00:00:00Z"
        }
    ],
    "total": 1,
    "page": 1,
    "size": 10,
    "pages": 1
}
```

### 4. 创建用户

```http
POST /api/users
Authorization: Bearer <token>
Content-Type: application/json
```

**请求参数：**
```json
{
    "username": "newuser",
    "password": "password123",
    "role": "user",
    "group_id": 1
}
```

**响应：**
```json
{
    "id": 2,
    "username": "newuser",
    "role": "user",
    "group_id": 1,
    "created_at": "2024-01-01T00:00:00Z"
}
```

### 5. 更新用户

```http
PUT /api/users/{user_id}
Authorization: Bearer <token>
Content-Type: application/json
```

**请求参数：**
```json
{
    "username": "updateduser",
    "role": "admin",
    "group_id": 2
}
```

### 6. 删除用户

```http
DELETE /api/users/{user_id}
Authorization: Bearer <token>
```

**响应：**
```json
{
    "message": "用户删除成功"
}
```

## 🏢 分组管理 API

### 1. 获取分组列表

```http
GET /api/groups
Authorization: Bearer <token>
```

**响应：**
```json
{
    "items": [
        {
            "id": 1,
            "name": "生产车间1",
            "description": "第一生产车间设备分组",
            "created_at": "2024-01-01T00:00:00Z",
            "device_count": 5,
            "user_count": 3
        }
    ],
    "total": 1
}
```

### 2. 创建分组

```http
POST /api/groups
Authorization: Bearer <token>
Content-Type: application/json
```

**请求参数：**
```json
{
    "name": "生产车间2",
    "description": "第二生产车间设备分组"
}
```

### 3. 更新分组

```http
PUT /api/groups/{group_id}
Authorization: Bearer <token>
Content-Type: application/json
```

**请求参数：**
```json
{
    "name": "更新后的分组名",
    "description": "更新后的描述"
}
```

### 4. 删除分组

```http
DELETE /api/groups/{group_id}
Authorization: Bearer <token>
```

## 🔧 设备管理 API

### 1. 获取设备列表

```http
GET /api/devices
Authorization: Bearer <token>
```

**查询参数：**
- `group_id`: 分组ID过滤
- `status`: 状态过滤（online/offline）
- `page`: 页码
- `size`: 每页数量

**响应：**
```json
{
    "items": [
        {
            "id": 1,
            "name": "PLC设备1",
            "ip_address": "192.168.1.100",
            "port": 502,
            "protocol": "modbus_tcp",
            "group_id": 1,
            "status": "online",
            "last_connected": "2024-01-01T12:00:00Z",
            "created_at": "2024-01-01T00:00:00Z",
            "addresses": [
                {
                    "id": 1,
                    "name": "温度传感器",
                    "address": "40001",
                    "data_type": "float",
                    "unit": "°C"
                }
            ]
        }
    ],
    "total": 1,
    "page": 1,
    "size": 10
}
```

### 2. 创建设备

```http
POST /api/devices
Authorization: Bearer <token>
Content-Type: application/json
```

**请求参数：**
```json
{
    "name": "新PLC设备",
    "ip_address": "192.168.1.101",
    "port": 502,
    "protocol": "modbus_tcp",
    "group_id": 1,
    "addresses": [
        {
            "name": "压力传感器",
            "address": "40002",
            "data_type": "float",
            "unit": "Pa"
        }
    ]
}
```

### 3. 更新设备

```http
PUT /api/devices/{device_id}
Authorization: Bearer <token>
Content-Type: application/json
```

### 4. 删除设备

```http
DELETE /api/devices/{device_id}
Authorization: Bearer <token>
```

### 5. 测试设备连接

```http
POST /api/devices/{device_id}/test
Authorization: Bearer <token>
```

**响应：**
```json
{
    "success": true,
    "message": "设备连接成功",
    "response_time": 150,
    "test_data": {
        "40001": 25.6,
        "40002": 1013.25
    }
}
```

## 📊 数据查询 API

### 1. 获取实时数据

```http
GET /api/data/realtime
Authorization: Bearer <token>
```

**查询参数：**
- `device_id`: 设备ID
- `group_id`: 分组ID
- `address`: 地址过滤

**响应：**
```json
{
    "data": [
        {
            "device_id": 1,
            "device_name": "PLC设备1",
            "address": "40001",
            "address_name": "温度传感器",
            "value": 25.6,
            "unit": "°C",
            "timestamp": "2024-01-01T12:00:00Z",
            "quality": "good"
        }
    ],
    "timestamp": "2024-01-01T12:00:00Z"
}
```

### 2. 获取历史数据

```http
GET /api/data/history
Authorization: Bearer <token>
```

**查询参数：**
- `device_id`: 设备ID（必需）
- `address`: 地址（必需）
- `start_time`: 开始时间（ISO格式）
- `end_time`: 结束时间（ISO格式）
- `interval`: 聚合间隔（1m, 5m, 1h, 1d）
- `aggregation`: 聚合方式（mean, max, min, sum）

**响应：**
```json
{
    "data": [
        {
            "timestamp": "2024-01-01T12:00:00Z",
            "value": 25.6
        },
        {
            "timestamp": "2024-01-01T12:01:00Z",
            "value": 25.8
        }
    ],
    "device_id": 1,
    "address": "40001",
    "interval": "1m",
    "aggregation": "mean",
    "total_points": 2
}
```

### 3. 数据统计

```http
GET /api/data/statistics
Authorization: Bearer <token>
```

**查询参数：**
- `device_id`: 设备ID
- `address`: 地址
- `start_time`: 开始时间
- `end_time`: 结束时间

**响应：**
```json
{
    "device_id": 1,
    "address": "40001",
    "statistics": {
        "count": 1440,
        "mean": 25.5,
        "min": 20.1,
        "max": 30.2,
        "std": 2.1,
        "first": 25.0,
        "last": 25.6
    },
    "period": {
        "start": "2024-01-01T00:00:00Z",
        "end": "2024-01-01T23:59:59Z"
    }
}
```

## 📈 仪表板 API

### 1. 获取仪表板概览

```http
GET /api/dashboard/overview
Authorization: Bearer <token>
```

**响应：**
```json
{
    "summary": {
        "total_devices": 10,
        "online_devices": 8,
        "offline_devices": 2,
        "total_groups": 3,
        "total_users": 5,
        "data_points_today": 86400
    },
    "device_status": [
        {
            "group_name": "生产车间1",
            "total": 5,
            "online": 4,
            "offline": 1
        }
    ],
    "recent_alerts": [
        {
            "device_name": "PLC设备1",
            "message": "设备离线",
            "level": "warning",
            "timestamp": "2024-01-01T12:00:00Z"
        }
    ]
}
```

### 2. 获取设备状态统计

```http
GET /api/dashboard/device-status
Authorization: Bearer <token>
```

**响应：**
```json
{
    "by_group": [
        {
            "group_id": 1,
            "group_name": "生产车间1",
            "online": 4,
            "offline": 1,
            "total": 5
        }
    ],
    "by_protocol": [
        {
            "protocol": "modbus_tcp",
            "count": 8
        },
        {
            "protocol": "omron_fins",
            "count": 2
        }
    ],
    "total_summary": {
        "online": 8,
        "offline": 2,
        "total": 10
    }
}
```

## ⚙️ 系统设置 API

### 1. 获取系统设置

```http
GET /api/settings
Authorization: Bearer <token>
```

**响应：**
```json
{
    "collect_interval": 10,
    "collect_timeout": 5000,
    "max_batch_size": 50,
    "log_level": "INFO",
    "data_retention_days": 30,
    "auto_backup": true,
    "backup_interval_hours": 24
}
```

### 2. 更新系统设置

```http
PUT /api/settings
Authorization: Bearer <token>
Content-Type: application/json
```

**请求参数：**
```json
{
    "collect_interval": 15,
    "collect_timeout": 6000,
    "max_batch_size": 100,
    "log_level": "WARNING",
    "data_retention_days": 60
}
```

### 3. 获取系统信息

```http
GET /api/settings/system-info
Authorization: Bearer <token>
```

**响应：**
```json
{
    "app_name": "PLC采集平台",
    "version": "1.0.0",
    "python_version": "3.9.7",
    "system": "Linux",
    "cpu_count": 4,
    "memory_total": "8GB",
    "disk_usage": {
        "total": "100GB",
        "used": "25GB",
        "free": "75GB"
    },
    "uptime": "2 days, 5 hours",
    "database_size": "150MB"
}
```

## 🔍 健康检查 API

### 1. 系统健康检查

```http
GET /health
```

**响应：**
```json
{
    "status": "ok",
    "timestamp": "2024-01-01T12:00:00Z",
    "version": "1.0.0",
    "services": {
        "database": "ok",
        "postgresql": "ok",
        "plc_collector": "ok"
    }
}
```

### 2. 详细健康检查

```http
GET /api/health/detailed
Authorization: Bearer <token>
```

**响应：**
```json
{
    "status": "ok",
    "timestamp": "2024-01-01T12:00:00Z",
    "services": {
        "database": {
            "status": "ok",
            "response_time": 5,
            "connections": 2
        },
        "postgresql": {
            "status": "ok",
            "response_time": 15,
            "database_size": "150MB"
        },
        "plc_collector": {
            "status": "ok",
            "active_connections": 8,
            "last_collection": "2024-01-01T11:59:30Z"
        }
    },
    "system": {
        "cpu_usage": 25.5,
        "memory_usage": 45.2,
        "disk_usage": 25.0
    }
}
```

## 📄 错误响应格式

所有API错误都遵循统一的响应格式：

```json
{
    "error": {
        "code": "VALIDATION_ERROR",
        "message": "请求参数验证失败",
        "details": {
            "field": "username",
            "issue": "用户名不能为空"
        }
    },
    "timestamp": "2024-01-01T12:00:00Z",
    "path": "/api/users"
}
```

### 常见错误代码

| 错误代码 | HTTP状态码 | 描述 |
|----------|------------|------|
| `UNAUTHORIZED` | 401 | 未授权访问 |
| `FORBIDDEN` | 403 | 权限不足 |
| `NOT_FOUND` | 404 | 资源不存在 |
| `VALIDATION_ERROR` | 422 | 请求参数验证失败 |
| `DEVICE_CONNECTION_ERROR` | 500 | 设备连接失败 |
| `DATABASE_ERROR` | 500 | 数据库操作失败 |

## 🔧 使用示例

### Python示例

```python
import requests
import json

# 基础配置
BASE_URL = "http://localhost:8000"
headers = {"Content-Type": "application/json"}

# 1. 登录获取Token
login_data = {
    "username": "admin",
    "password": "admin123"
}

response = requests.post(
    f"{BASE_URL}/api/auth/login",
    headers=headers,
    data=json.dumps(login_data)
)

token = response.json()["access_token"]
auth_headers = {
    "Authorization": f"Bearer {token}",
    "Content-Type": "application/json"
}

# 2. 获取设备列表
devices = requests.get(
    f"{BASE_URL}/api/devices",
    headers=auth_headers
)

print(devices.json())

# 3. 创建新设备
device_data = {
    "name": "新PLC设备",
    "ip_address": "192.168.1.101",
    "port": 502,
    "protocol": "modbus_tcp",
    "group_id": 1
}

new_device = requests.post(
    f"{BASE_URL}/api/devices",
    headers=auth_headers,
    data=json.dumps(device_data)
)

print(new_device.json())
```

### JavaScript示例

```javascript
// 基础配置
const BASE_URL = 'http://localhost:8000';

// 1. 登录获取Token
async function login(username, password) {
    const response = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
    });
    
    const data = await response.json();
    return data.access_token;
}

// 2. 获取设备列表
async function getDevices(token) {
    const response = await fetch(`${BASE_URL}/api/devices`, {
        headers: {
            'Authorization': `Bearer ${token}`,
        },
    });
    
    return await response.json();
}

// 3. 获取实时数据
async function getRealtimeData(token, deviceId) {
    const response = await fetch(
        `${BASE_URL}/api/data/realtime?device_id=${deviceId}`,
        {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        }
    );
    
    return await response.json();
}

// 使用示例
async function main() {
    try {
        const token = await login('admin', 'admin123');
        const devices = await getDevices(token);
        console.log('设备列表:', devices);
        
        if (devices.items.length > 0) {
            const realtimeData = await getRealtimeData(token, devices.items[0].id);
            console.log('实时数据:', realtimeData);
        }
    } catch (error) {
        console.error('API调用失败:', error);
    }
}

main();
```

### cURL示例

```bash
# 1. 登录获取Token
TOKEN=$(curl -s -X POST "http://localhost:8000/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}' | \
  jq -r '.access_token')

# 2. 获取设备列表
curl -X GET "http://localhost:8000/api/devices" \
  -H "Authorization: Bearer $TOKEN"

# 3. 创建新设备
curl -X POST "http://localhost:8000/api/devices" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "新PLC设备",
    "ip_address": "192.168.1.101",
    "port": 502,
    "protocol": "modbus_tcp",
    "group_id": 1
  }'

# 4. 获取实时数据
curl -X GET "http://localhost:8000/api/data/realtime?device_id=1" \
  -H "Authorization: Bearer $TOKEN"
```

## 📚 API文档工具

### Swagger UI

访问 `http://localhost:8000/docs` 可以查看交互式API文档，支持：

- 在线测试API接口
- 查看请求/响应示例
- 下载OpenAPI规范文件

### ReDoc

访问 `http://localhost:8000/redoc` 可以查看更美观的API文档。

## 🔄 版本更新

API版本遵循语义化版本控制：

- **主版本号**：不兼容的API修改
- **次版本号**：向下兼容的功能性新增
- **修订号**：向下兼容的问题修正

当前版本：`v1.0.0`

## 📞 技术支持

如有API使用问题，请：

1. 查看Swagger文档
2. 检查错误响应信息
3. 参考使用示例
4. 提交Issue或联系技术支持

---

**注意事项：**
- 所有时间戳均使用ISO 8601格式（UTC时区）
- 分页查询默认每页10条记录，最大100条
- API限流：每分钟最多1000次请求
- 长时间运行的操作会返回任务ID，需要轮询状态