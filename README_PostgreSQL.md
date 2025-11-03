# PLC Admin - PostgreSQL版本

基于统一PostgreSQL架构的PLC数据采集与管理系统

## 系统特性

- 🚀 **统一数据库架构** - 使用PostgreSQL作为唯一数据存储
- 📊 **专业统计分析** - 多维度数据分析和可视化
- 📈 **实时监控仪表板** - 设备状态实时监控
- 🔍 **异常检测** - 智能异常识别和报警
- 📋 **报告生成** - 自动生成分析报告
- 🎯 **高性能缓存** - 内置缓存机制提升响应速度
- 🔐 **权限管理** - 基于角色的访问控制

## 快速开始

### 1. 环境要求

- Python 3.8+
- PostgreSQL 12+
- Node.js 16+ (前端)

### 2. 安装依赖

```bash
# 后端依赖
pip install fastapi uvicorn psycopg2-binary sqlalchemy bcrypt python-multipart python-jose[cryptography] python-dotenv loguru apscheduler pydantic

# 前端依赖
cd frontend
npm install
npm run build
cd ..
```

### 3. 配置环境变量

```bash
# 复制配置文件
cp .env.example .env

# 编辑配置文件
nano .env
```

配置内容：
```env
# 应用配置
DEBUG=False
HOST=0.0.0.0
PORT=8000

# JWT配置
JWT_SECRET_KEY=your-secret-key-change-in-production
JWT_ALGORITHM=HS256
JWT_EXPIRE_HOURS=24

# PostgreSQL数据库配置
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DATABASE=plc_admin
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_password

# PLC采集配置
PLC_COLLECT_INTERVAL=5
PLC_CONNECT_TIMEOUT=5000
PLC_RECEIVE_TIMEOUT=10000

# 超级管理员配置
SUPER_ADMIN_USERNAME=admin
SUPER_ADMIN_PASSWORD=admin123
SUPER_ADMIN_EMAIL=admin@plc.com
```

### 4. 设置PostgreSQL数据库

```bash
# 连接到PostgreSQL
sudo -u postgres psql

# 创建数据库
CREATE DATABASE plc_admin;

# 创建用户（可选，也可以使用默认postgres用户）
CREATE USER plc_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE plc_admin TO plc_user;

# 退出
\q
```

### 5. 初始化数据库

```bash
# 运行数据库初始化脚本
python init_postgresql_db.py
```

该脚本会：
- 创建所有必要的表结构
- 创建默认分组
- 创建超级管理员账号
- 创建示例设备

### 6. 启动应用

```bash
# 开发模式
python main.py

# 或使用uvicorn
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 7. 访问系统

- **前端界面**: http://localhost:8000
- **API文档**: http://localhost:8000/docs
- **默认账号**:
  - 用户名: `admin`
  - 密码: `admin123`

## 系统架构

### 数据库架构

```
PostgreSQL
├── groups (分组管理)
├── users (用户管理)
├── devices (设备管理)
├── device_data (时间序列数据，分区表)
├── collect_logs (采集日志)
├── anomaly_records (异常记录)
├── performance_metrics (性能指标)
├── statistics_cache (缓存数据)
├── system_configs (系统配置)
├── report_templates (报告模板)
└── report_records (报告记录)
```

### 前端架构

```
Frontend (Next.js + TypeScript)
├── 主页面 (/) - 系统监控仪表板
├── 统计页面 (/statistics) - 数据分析平台
├── 设备管理 (/devices) - 设备配置
├── 实时监控 (/realtime) - 实时数据
├── 用户管理 (/users) - 用户权限
└── 系统设置 (/settings) - 系统配置
```

### 后端架构

```
Backend (FastAPI + Python)
├── API路由
│   ├── auth_routes.py (认证)
│   ├── dashboard_routes.py (仪表板)
│   ├── data_routes.py (数据查询)
│   ├── device_routes.py (设备管理)
│   ├── user_routes.py (用户管理)
│   └── performance_routes.py (性能分析)
├── 数据库层
│   ├── database_postgresql.py (PostgreSQL管理器)
│   └── models.py (SQLAlchemy模型)
├── PLC协议
│   ├── modbus_protocol.py
│   ├── siemens_protocol.py
│   └── omron_protocol.py
└── PLC采集器 (plc_collector.py)
```

## 功能模块

### 1. 仪表板监控

- **设备状态概览**: 在线/离线设备统计
- **数据采集监控**: 实时数据采集率
- **系统健康度**: 综合健康评分
- **异常统计**: 今日异常数量和趋势
- **响应时间分析**: 设备响应时间分布

### 2. 数据统计分析

- **多维度筛选**: 时间、分组、设备筛选
- **智能分析模式**:
  - 概览分析：整体数据统计
  - 异常检测：异常类型和分布
  - 性能分析：设备性能评估
  - 趋势预测：数据趋势分析
- **可视化图表**: 饼图、柱状图、折线图
- **数据导出**: CSV格式数据导出
- **报告生成**: 自动生成分析报告

### 3. 设备管理

- **设备配置**: 添加、编辑、删除设备
- **协议支持**: Modbus、西门子、欧姆龙
- **状态监控**: 实时设备状态
- **批量操作**: 批量扫描、配置更新

### 4. 用户权限

- **角色管理**: 超级管理员、管理员、普通用户
- **分组权限**: 基于分组的访问控制
- **操作审计**: 用户操作日志记录

## PLC设备配置示例

### Modbus TCP设备

```json
{
  "name": "温度监测设备",
  "plc_type": "Modbus",
  "protocol": "TCP",
  "ip_address": "192.168.1.100",
  "port": 502,
  "addresses": [
    {
      "address": "40001",
      "name": "温度传感器1",
      "unit": "°C",
      "data_type": "int16"
    },
    {
      "address": "40002",
      "name": "湿度传感器1",
      "unit": "%RH",
      "data_type": "int16"
    }
  ],
  "byte_order": "CDAB"
}
```

### 西门子S7设备

```json
{
  "name": "西门子PLC",
  "plc_type": "Siemens S7-1200",
  "protocol": "S7",
  "ip_address": "192.168.1.101",
  "port": 102,
  "addresses": [
    {
      "address": "DB1.DBD0",
      "name": "生产线速度",
      "unit": "m/min"
    }
  ]
}
```

## API接口

### 认证接口

```bash
# 登录
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}
```

### 仪表板接口

```bash
# 获取仪表板统计
GET /api/dashboard/stats
Authorization: Bearer <token>

# 响应示例
{
  "success": true,
  "data": {
    "total_devices": 10,
    "online_devices": 8,
    "offline_devices": 2,
    "connected_devices": 8,
    "data_points_last_hour": 2880,
    "anomalies_today": 3,
    "avg_response_time": 156.5
  }
}
```

### 数据查询接口

```bash
# 获取实时数据
GET /api/data/realtime?device_id=1

# 获取历史数据
GET /api/data/history?device_id=1&start_time=2024-01-01T00:00:00&end_time=2024-01-02T00:00:00

# 获取异常数据
GET /api/data/anomalies?time_range=24h

# 一键扫描设备
POST /api/data/scan-all-devices

# 生成报告
POST /api/data/export-report
Content-Type: application/json

{
  "type": "comprehensive",
  "time_range": "24h",
  "analysis_mode": "overview"
}
```

## 性能优化

### 数据库优化

- **分区表**: 按时间自动分区设备数据表
- **索引策略**: 为常用查询字段创建索引
- **缓存机制**: 统计数据缓存5-10分钟
- **连接池**: 数据库连接池管理

### 查询优化

- **批量查询**: 减少数据库查询次数
- **异步处理**: 耗时查询异步执行
- **分页查询**: 大数据集分页处理

### 前端优化

- **懒加载**: 图表和表格按需加载
- **虚拟滚动**: 大列表虚拟滚动
- **缓存策略**: API响应缓存

## 监控和日志

### 日志配置

```python
# 日志文件位置
LOG_FILE=logs/plc_admin.log

# 日志级别
LOG_LEVEL=INFO  # DEBUG, INFO, WARNING, ERROR
```

### 监控指标

- **数据库连接数**: 监控连接池使用情况
- **查询性能**: 慢查询日志记录
- **系统资源**: CPU、内存使用率
- **错误率**: API错误率监控

## 故障排除

### 常见问题

#### 1. 数据库连接失败

```bash
# 检查PostgreSQL服务状态
sudo systemctl status postgresql

# 检查端口
netstat -an | grep 5432

# 测试连接
psql -h localhost -U postgres -d plc_admin
```

#### 2. 设备连接失败

- 检查设备网络连通性
- 确认设备IP地址和端口
- 检查防火墙设置
- 验证设备配置参数

#### 3. 数据采集异常

- 查看PLC采集器日志
- 检查设备地址配置
- 验证协议参数
- 确认设备响应时间

### 日志查看

```bash
# 查看应用日志
tail -f logs/plc_admin.log

# 查看PostgreSQL日志
sudo tail -f /var/log/postgresql/postgresql-*.log
```

## 部署

### Docker部署

```dockerfile
# Dockerfile示例
FROM python:3.9-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .

EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

```yaml
# docker-compose.yml
version: '3.8'
services:
  postgres:
    image: postgres:13
    environment:
      POSTGRES_DB: plc_admin
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  plc-admin:
    build: .
    ports:
      - "8000:8000"
    depends_on:
      - postgres
    environment:
      - POSTGRES_HOST=postgres
      - POSTGRES_PASSWORD=password
    volumes:
      - ./logs:/app/logs

volumes:
  postgres_data:
```

### 系统服务

```bash
# 创建systemd服务
sudo tee /etc/systemd/system/plc-admin.service > /dev/null <<EOF
[Unit]
Description=PLC Admin Service
After=network.target postgresql.service

[Service]
Type=simple
User=plc-admin
WorkingDirectory=/opt/plc-admin
Environment=PATH=/opt/plc-admin/venv/bin
ExecStart=/opt/plc-admin/venv/bin/python main.py
Restart=always

[Install]
WantedBy=multi-user.target
EOF

# 启用并启动服务
sudo systemctl enable plc-admin
sudo systemctl start plc-admin
```

## 贡献指南

1. Fork项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启Pull Request

## 许可证

本项目采用MIT许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 支持

如果您遇到问题或有建议，请：

1. 查看[常见问题](#故障排除)
2. 搜索[Issues](https://github.com/your-repo/plc-admin/issues)
3. 创建新的Issue
4. 联系维护者

---

**PLC Admin** - 让PLC数据管理更简单高效！