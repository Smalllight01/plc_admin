# PLC数据采集管理平台

一个基于Python FastAPI和Next.js的现代化PLC数据采集平台，支持多种PLC设备的数据采集、存储和管理，提供美观的Web界面。

## 🚀 功能特性

### 核心功能
- **多PLC支持**: 支持西门子、欧姆龙等主流PLC设备
- **实时数据采集**: 定时采集PLC数据并存储到PostgreSQL
- **分组管理**: 支持设备分组管理，便于组织和权限控制
- **用户管理**: 多级用户权限管理，支持管理员和普通用户
- **RESTful API**: 完整的API接口，便于前端集成
- **现代化界面**: 基于Next.js和Tailwind CSS的响应式Web界面
- **实时监控**: 实时数据展示和图表可视化
- **系统设置**: 灵活的系统配置管理
- **数据报表**: 支持数据导出和报表生成

### 技术架构

#### 后端技术栈
- **后端框架**: FastAPI (现代高性能Python Web框架)
- **统一数据库**: PostgreSQL (存储PLC采集数据和元数据)
- **PLC通信**: HslCommunication (支持多种PLC协议)
- **认证授权**: JWT Token
- **日志系统**: Loguru

#### 前端技术栈
- **前端框架**: Next.js 14 (React框架)
- **UI组件**: Tailwind CSS + shadcn/ui
- **状态管理**: Zustand
- **图表库**: Chart.js / Recharts
- **图标库**: Lucide React
- **类型检查**: TypeScript

## 📁 项目结构

```
plc_admin/
├── app/                    # 应用核心
│   ├── main.py            # 主程序入口
│   └── config.py          # 配置管理
├── core/                   # 核心模块
│   ├── database.py        # 数据库管理
│   ├── models.py          # 数据模型
│   ├── auth.py            # 认证授权
│   └── collector.py       # PLC数据采集
├── api/                    # API路由
│   ├── auth_routes.py     # 认证相关API
│   ├── group_routes.py    # 分组管理API
│   ├── device_routes.py   # 设备管理API
│   ├── user_routes.py     # 用户管理API
│   ├── data_routes.py     # 数据查询API
│   ├── dashboard_routes.py # 仪表板API
│   └── settings_routes.py  # 系统设置API
├── protocols/              # PLC协议支持
│   ├── modbus_protocol.py # Modbus协议
│   ├── omron_protocol.py  # 欧姆龙协议
│   └── siemens_protocol.py # 西门子协议
├── services/               # 业务服务
│   └── report_service.py  # 报表服务
├── utils/                  # 工具模块
│   ├── logger.py          # 日志工具
│   ├── cache.py           # 缓存工具
│   └── validators.py      # 验证工具
├── frontend/               # 前端应用
│   ├── src/
│   │   ├── app/           # Next.js App Router
│   │   │   ├── dashboard/ # 仪表板页面
│   │   │   ├── devices/   # 设备管理页面
│   │   │   ├── groups/    # 分组管理页面
│   │   │   ├── realtime/  # 实时数据页面
│   │   │   ├── settings/  # 系统设置页面
│   │   │   └── users/     # 用户管理页面
│   │   ├── components/    # React组件
│   │   ├── services/      # API服务
│   │   └── store/         # 状态管理
│   ├── package.json       # Node.js依赖
│   └── next.config.js     # Next.js配置
├── requirements.txt        # Python依赖
├── docker-compose.yml     # Docker编排
└── .env.example           # 环境变量模板
```

## 🛠️ 快速开始

### 方式一：Docker部署（推荐）

#### 1. 克隆项目
```bash
git clone <repository-url>
cd plc_admin
```

#### 2. 配置环境变量
```bash
cp .env.example .env
# 编辑 .env 文件，配置必要的参数
```

#### 3. 启动服务
```bash
docker-compose up -d
```

#### 4. 访问应用
- 前端界面: http://localhost:3000
- 后端API: http://localhost:8000
- API文档: http://localhost:8000/docs

### 方式二：本地开发

#### 1. 环境准备
确保已安装以下软件：
- Python 3.8+
- Node.js 18+
- PostgreSQL 12+

#### 2. 安装后端依赖
```bash
pip install -r requirements.txt
```

#### 3. 安装前端依赖
```bash
cd frontend
npm install
```

#### 4. 配置环境
```bash
cp .env.example .env
# 编辑配置文件
```

#### 5. 启动后端服务
```bash
python app/main.py
```

#### 6. 启动前端服务
```bash
cd frontend
npm run dev
```

## ⚙️ 配置说明

### 环境变量配置

```env
# 应用配置
APP_NAME=PLC采集平台
APP_VERSION=1.0.0
HOST=0.0.0.0
PORT=8000
DEBUG=false

# JWT配置
JWT_SECRET_KEY=your-secret-key-here
JWT_ALGORITHM=HS256
JWT_EXPIRE_HOURS=24

# 数据库配置
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=plc_admin
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your-password

# PLC采集配置
COLLECT_INTERVAL=5
COLLECT_TIMEOUT=3000
MAX_BATCH_SIZE=50

# 日志配置
LOG_LEVEL=INFO
LOG_FILE=logs/app.log

# 超级管理员
SUPER_ADMIN_USERNAME=admin
SUPER_ADMIN_PASSWORD=admin123
```

### 前端配置

在 `frontend/.env.local` 中配置：
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## 🔧 系统功能

### 1. 用户管理
- 多级用户权限（超级管理员、分组管理员、普通用户）
- 用户注册、登录、密码管理
- 基于JWT的安全认证

### 2. 分组管理
- 设备分组组织
- 权限隔离
- 分组级别的用户管理

### 3. 设备管理
- 支持多种PLC设备
- 设备配置和状态监控
- 采集地址配置

### 4. 数据采集
- 实时数据采集
- 历史数据存储
- 数据统计和分析

### 5. 系统设置
- 采集参数配置
- 系统基本设置
- 日志级别配置

## 📊 支持的PLC类型

### Modbus TCP/RTU
- 支持标准Modbus协议
- 地址格式：40001, 30001等

### 欧姆龙 (Omron)
- 协议: FINS TCP
- 支持的地址类型: D, CIO, W, H, A, E
- 示例地址: D100, CIO200, W300

### 西门子 (Siemens)
- 协议: S7 TCP
- 支持的地址类型: DB, M, I, Q, V
- 示例地址: DB1.DBW0, M0.0, VW100

## 🔒 权限说明

### 用户角色

| 角色 | 权限说明 |
|------|----------|
| 超级管理员 | 拥有所有权限，可以管理所有分组、设备和用户 |
| 分组管理员 | 可以管理自己分组内的设备和用户 |
| 普通用户 | 只能查看自己分组内的设备和数据 |

### 权限矩阵

| 功能 | 超级管理员 | 分组管理员 | 普通用户 |
|------|------------|------------|----------|
| 分组管理 | ✅ | ❌ | ❌ |
| 设备管理 | ✅ | ✅(本分组) | ❌ |
| 用户管理 | ✅ | ❌ | ❌ |
| 数据查看 | ✅ | ✅(本分组) | ✅(本分组) |
| 系统设置 | ✅ | ❌ | ❌ |

## 🚀 部署指南

### Docker生产部署

#### 1. 使用Nginx反向代理（推荐）

创建 `nginx.conf`：
```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    location / {
        proxy_pass http://frontend:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    location /api/ {
        proxy_pass http://backend:8000/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

#### 2. 修改docker-compose.yml
```yaml
version: '3.8'
services:
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
    volumes:
      - ./nginx.conf:/etc/nginx/conf.d/default.conf
    depends_on:
      - frontend
      - backend
      
  frontend:
    build: ./frontend
    environment:
      - NEXT_PUBLIC_API_URL=http://your-domain.com
    expose:
      - "3000"
      
  backend:
    build: .
    environment:
      - CORS_ORIGINS=http://your-domain.com
    expose:
      - "8000"
```

### 安全配置

详细的安全部署配置请参考：
- `SECURITY_DEPLOYMENT.md` - 安全部署指南
- `DEPLOYMENT_CONFIG.md` - 部署配置说明

## 🔍 故障排除

### 常见问题

1. **PLC连接失败**
   - 检查IP地址和端口
   - 确认网络连接
   - 验证PLC协议设置

2. **前端无法访问API**
   - 检查CORS配置
   - 验证API_URL设置
   - 确认后端服务状态

3. **数据库连接失败**
   - 检查PostgreSQL服务状态
   - 验证连接配置
   - 确认数据库权限

### 日志查看

```bash
# 查看应用日志
tail -f logs/app.log

# 查看Docker日志
docker-compose logs -f backend
docker-compose logs -f frontend
```

## 📈 性能优化

### 数据库优化
- 定期清理历史数据
- 配置合适的数据保留策略
- 使用数据压缩

### 采集优化
- 合理设置采集间隔
- 批量读取数据
- 优化网络连接

## 🤝 贡献指南

1. Fork 项目
2. 创建功能分支
3. 提交更改
4. 推送到分支
5. 创建 Pull Request

## 📄 许可证

本项目采用 MIT 许可证。详见 LICENSE 文件。

## 📞 技术支持

如有问题或建议，请通过以下方式联系：
- 提交Issue: [项目Issues页面]
- 邮箱: [your-email@example.com]

---

**注意**: 首次启动时，系统会自动创建超级管理员账户（用户名：admin，密码：admin123），请及时修改默认密码。