# PLC数据采集平台部署指南

本文档提供了PLC数据采集平台的完整部署指南，包括开发环境、测试环境和生产环境的部署方案。

## 📋 部署前准备

### 系统要求

#### 最低配置
- CPU: 2核心
- 内存: 4GB RAM
- 存储: 20GB 可用空间
- 操作系统: Linux/Windows/macOS

#### 推荐配置
- CPU: 4核心或更多
- 内存: 8GB RAM或更多
- 存储: 50GB SSD
- 操作系统: Ubuntu 20.04 LTS 或 CentOS 8

### 软件依赖

#### 必需软件
- Docker 20.10+
- Docker Compose 2.0+
- Git

#### 可选软件（本地开发）
- Python 3.8+
- Node.js 18+
- InfluxDB 2.0+

## 🚀 快速部署（Docker）

### 1. 获取项目代码

```bash
# 克隆项目
git clone <repository-url>
cd plc_admin

# 或者下载并解压源码包
```

### 2. 环境配置

```bash
# 复制环境变量模板
cp .env.example .env

# 编辑环境变量（重要！）
nano .env
```

**必须配置的环境变量：**

```env
# 应用基本配置
APP_NAME=PLC采集平台
HOST=0.0.0.0
PORT=8000

# JWT安全配置（必须修改！）
JWT_SECRET_KEY=your-very-secure-secret-key-here-change-this
JWT_ALGORITHM=HS256
JWT_EXPIRE_HOURS=24

# 数据库配置
SQLITE_DATABASE=plc_admin.db
INFLUXDB_URL=http://influxdb:8086
INFLUXDB_TOKEN=your-influxdb-token
INFLUXDB_ORG=plc-org
INFLUXDB_BUCKET=plc_data

# 超级管理员账户（首次启动后请修改密码）
SUPER_ADMIN_USERNAME=admin
SUPER_ADMIN_PASSWORD=admin123

# PLC采集配置
COLLECT_INTERVAL=10
COLLECT_TIMEOUT=5000
MAX_BATCH_SIZE=50

# 前端API地址
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### 3. 启动服务

```bash
# 启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f
```

### 4. 验证部署

访问以下地址验证部署：

- **前端界面**: http://localhost:3000
- **后端API**: http://localhost:8000
- **API文档**: http://localhost:8000/docs
- **InfluxDB界面**: http://localhost:8086

**默认登录信息**：
- 用户名: admin
- 密码: admin123

## 🏭 生产环境部署

### 方案一：Nginx反向代理（推荐）

#### 1. 创建生产环境配置

创建 `docker-compose.prod.yml`：

```yaml
version: '3.8'

services:
  nginx:
    image: nginx:alpine
    container_name: plc_nginx
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf
      - ./nginx/ssl:/etc/nginx/ssl
    depends_on:
      - frontend
      - backend
    restart: unless-stopped

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.prod
    container_name: plc_frontend
    environment:
      - NEXT_PUBLIC_API_URL=https://your-domain.com
    expose:
      - "3000"
    restart: unless-stopped

  backend:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: plc_backend
    environment:
      - HOST=0.0.0.0
      - PORT=8000
      - DEBUG=false
      - CORS_ORIGINS=https://your-domain.com
      - JWT_SECRET_KEY=${JWT_SECRET_KEY}
      - INFLUXDB_URL=http://influxdb:8086
      - INFLUXDB_TOKEN=${INFLUXDB_TOKEN}
    volumes:
      - ./data:/app/data
      - ./logs:/app/logs
    expose:
      - "8000"
    depends_on:
      - influxdb
    restart: unless-stopped

  influxdb:
    image: influxdb:2.7-alpine
    container_name: plc_influxdb
    environment:
      - DOCKER_INFLUXDB_INIT_MODE=setup
      - DOCKER_INFLUXDB_INIT_USERNAME=admin
      - DOCKER_INFLUXDB_INIT_PASSWORD=${INFLUXDB_ADMIN_PASSWORD}
      - DOCKER_INFLUXDB_INIT_ORG=plc-org
      - DOCKER_INFLUXDB_INIT_BUCKET=plc_data
      - DOCKER_INFLUXDB_INIT_ADMIN_TOKEN=${INFLUXDB_TOKEN}
    volumes:
      - influxdb_data:/var/lib/influxdb2
    expose:
      - "8086"
    restart: unless-stopped

volumes:
  influxdb_data:

networks:
  default:
    name: plc_network
```

#### 2. 创建Nginx配置

创建 `nginx/nginx.conf`：

```nginx
events {
    worker_connections 1024;
}

http {
    upstream frontend {
        server frontend:3000;
    }
    
    upstream backend {
        server backend:8000;
    }
    
    # HTTP重定向到HTTPS
    server {
        listen 80;
        server_name your-domain.com;
        return 301 https://$server_name$request_uri;
    }
    
    # HTTPS配置
    server {
        listen 443 ssl http2;
        server_name your-domain.com;
        
        # SSL证书配置
        ssl_certificate /etc/nginx/ssl/cert.pem;
        ssl_certificate_key /etc/nginx/ssl/key.pem;
        
        # SSL安全配置
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512;
        ssl_prefer_server_ciphers off;
        
        # 安全头
        add_header X-Frame-Options DENY;
        add_header X-Content-Type-Options nosniff;
        add_header X-XSS-Protection "1; mode=block";
        add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload";
        
        # 前端路由
        location / {
            proxy_pass http://frontend;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
        
        # 后端API路由
        location /api/ {
            proxy_pass http://backend/api/;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            
            # WebSocket支持
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection "upgrade";
        }
        
        # 静态文件缓存
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
            proxy_pass http://frontend;
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }
}
```

#### 3. 生产环境启动

```bash
# 使用生产配置启动
docker-compose -f docker-compose.prod.yml up -d

# 查看服务状态
docker-compose -f docker-compose.prod.yml ps
```

### 方案二：云服务部署

#### AWS部署示例

1. **创建EC2实例**
   - 选择Ubuntu 20.04 LTS
   - 配置安全组（开放80、443端口）
   - 配置弹性IP

2. **安装Docker**
```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# 安装Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

3. **部署应用**
```bash
# 上传项目文件
scp -r plc_admin ubuntu@your-server-ip:~/

# 连接服务器
ssh ubuntu@your-server-ip

# 进入项目目录
cd plc_admin

# 配置环境变量
cp .env.example .env
nano .env

# 启动服务
docker-compose -f docker-compose.prod.yml up -d
```

## 🔧 本地开发环境

### 1. 安装依赖

```bash
# 安装Python依赖
pip install -r requirements.txt

# 安装前端依赖
cd frontend
npm install
cd ..
```

### 2. 配置环境

```bash
# 复制环境变量
cp .env.example .env

# 配置本地开发环境
nano .env
```

本地开发环境变量：
```env
# 本地开发配置
DEBUG=true
HOST=127.0.0.1
PORT=8000

# 本地数据库
SQLITE_DATABASE=plc_admin_dev.db
INFLUXDB_URL=http://localhost:8086

# 前端API地址
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### 3. 启动服务

```bash
# 启动InfluxDB（如果本地安装）
influxd

# 启动后端服务
python app/main.py

# 启动前端服务（新终端）
cd frontend
npm run dev
```

## 🔒 安全配置

### 1. 环境变量安全

**生产环境必须修改的配置：**

```env
# 使用强密码
JWT_SECRET_KEY=your-very-long-and-secure-secret-key-at-least-32-characters
SUPER_ADMIN_PASSWORD=your-secure-admin-password

# 使用安全的数据库密码
INFLUXDB_ADMIN_PASSWORD=your-secure-influxdb-password
INFLUXDB_TOKEN=your-secure-influxdb-token
```

### 2. 网络安全

```yaml
# 生产环境不要暴露内部端口
services:
  backend:
    expose:
      - "8000"  # 使用expose而不是ports
    # ports:
    #   - "8000:8000"  # 不要在生产环境使用
```

### 3. 防火墙配置

```bash
# Ubuntu/Debian
sudo ufw allow 22    # SSH
sudo ufw allow 80    # HTTP
sudo ufw allow 443   # HTTPS
sudo ufw enable

# CentOS/RHEL
sudo firewall-cmd --permanent --add-service=ssh
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload
```

## 📊 监控和维护

### 1. 健康检查

```bash
# 检查服务状态
curl http://localhost:8000/health

# 检查容器状态
docker-compose ps

# 查看资源使用
docker stats
```

### 2. 日志管理

```bash
# 查看应用日志
docker-compose logs -f backend

# 查看系统日志
tail -f logs/app.log

# 日志轮转配置
logrotate /etc/logrotate.d/plc_admin
```

### 3. 数据备份

```bash
# 备份SQLite数据库
cp data/plc_admin.db backup/plc_admin_$(date +%Y%m%d).db

# 备份InfluxDB数据
docker exec plc_influxdb influx backup /backup

# 定期备份脚本
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
docker exec plc_influxdb influx backup /backup/influxdb_$DATE
cp data/plc_admin.db backup/sqlite_$DATE.db
```

## 🚨 故障排除

### 常见问题

#### 1. 容器启动失败

```bash
# 查看详细错误信息
docker-compose logs backend

# 检查端口占用
netstat -tulpn | grep :8000

# 重新构建镜像
docker-compose build --no-cache backend
```

#### 2. 前端无法访问API

**检查清单：**
- [ ] 后端服务是否正常运行
- [ ] CORS配置是否正确
- [ ] 网络连接是否正常
- [ ] 防火墙是否阻止连接

```bash
# 测试API连接
curl -v http://localhost:8000/health

# 检查CORS配置
curl -H "Origin: http://localhost:3000" \
     -H "Access-Control-Request-Method: GET" \
     -H "Access-Control-Request-Headers: X-Requested-With" \
     -X OPTIONS \
     http://localhost:8000/api/groups
```

#### 3. PLC连接失败

**检查清单：**
- [ ] PLC设备IP地址是否正确
- [ ] 网络连接是否正常
- [ ] PLC协议配置是否正确
- [ ] 防火墙是否阻止连接

```bash
# 测试网络连接
ping plc-device-ip
telnet plc-device-ip 502  # Modbus端口

# 查看PLC连接日志
docker-compose logs backend | grep -i plc
```

### 性能优化

#### 1. 数据库优化

```sql
-- InfluxDB数据保留策略
CREATE RETENTION POLICY "30_days" ON "plc_data" DURATION 30d REPLICATION 1 DEFAULT;

-- 数据压缩
ALTER RETENTION POLICY "30_days" ON "plc_data" DURATION 30d REPLICATION 1 SHARD DURATION 1d;
```

#### 2. 应用优化

```env
# 调整采集参数
COLLECT_INTERVAL=10        # 采集间隔（秒）
COLLECT_TIMEOUT=5000       # 超时时间（毫秒）
MAX_BATCH_SIZE=100         # 批量大小

# 调整日志级别
LOG_LEVEL=WARNING          # 生产环境使用WARNING或ERROR
```

## 📋 部署检查清单

### 部署前检查

- [ ] 服务器资源充足（CPU、内存、存储）
- [ ] 网络连接正常
- [ ] 域名解析配置正确
- [ ] SSL证书准备就绪
- [ ] 环境变量配置完成
- [ ] 备份策略制定

### 部署后验证

- [ ] 所有服务正常启动
- [ ] 前端界面可以访问
- [ ] API接口响应正常
- [ ] 用户登录功能正常
- [ ] PLC设备连接正常
- [ ] 数据采集功能正常
- [ ] 日志记录正常
- [ ] 监控告警配置

### 安全检查

- [ ] 默认密码已修改
- [ ] 不必要的端口已关闭
- [ ] SSL/TLS配置正确
- [ ] 防火墙规则配置
- [ ] 访问日志启用
- [ ] 定期备份配置

## 📞 技术支持

如果在部署过程中遇到问题，请：

1. 查看相关日志文件
2. 检查网络连接
3. 验证配置文件
4. 参考故障排除章节
5. 提交Issue或联系技术支持

---

**注意事项：**
- 生产环境部署前请务必修改所有默认密码
- 定期更新系统和依赖包
- 建立完善的备份和监控机制
- 遵循安全最佳实践