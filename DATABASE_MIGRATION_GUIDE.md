# PLC Admin 数据库迁移指南

## 概述

本指南将帮助您从 SQLite + InfluxDB 混合架构迁移到统一的 PostgreSQL 架构。新架构提供更好的性能、统一的数据管理和简化的运维。

## 迁移前准备

### 1. 备份现有数据

```bash
# 备份 SQLite 数据库
cp plc_admin.db plc_admin_backup_$(date +%Y%m%d).db

# 备份 InfluxDB 数据（如果使用）
influx backup /path/to/influxdb_backup_$(date +%Y%m%d)
```

### 2. 安装 PostgreSQL

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install postgresql postgresql-contrib

# CentOS/RHEL
sudo yum install postgresql-server postgresql-contrib
sudo postgresql-setup initdb

# macOS (使用 Homebrew)
brew install postgresql
brew services start postgresql

# Windows
# 下载并安装 PostgreSQL 官方安装包
```

### 3. 创建数据库和用户

```sql
-- 连接到 PostgreSQL
sudo -u postgres psql

-- 创建数据库
CREATE DATABASE plc_admin;

-- 创建用户
CREATE USER plc_user WITH PASSWORD 'your_secure_password';

-- 授权
GRANT ALL PRIVILEGES ON DATABASE plc_admin TO plc_user;

-- 退出
\q
```

### 4. 安装 Python 依赖

```bash
pip install psycopg2-binary sqlalchemy
```

## 配置更改

### 1. 更新环境变量

编辑 `.env` 文件：

```bash
# PostgreSQL 配置
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DATABASE=plc_admin
POSTGRES_USER=plc_user
POSTGRES_PASSWORD=your_secure_password

# 设置数据库架构
DATABASE_ARCHITECTURE=postgresql
```

### 2. 创建环境变量文件

```bash
cp .env.example .env
# 编辑 .env 文件，填入正确的 PostgreSQL 配置
```

## 执行迁移

### 方法1：使用迁移脚本（推荐）

```bash
# 运行迁移脚本
python migrate_to_postgresql.py

# 脚本会：
# 1. 创建 PostgreSQL 数据库结构
# 2. 迁移 SQLite 数据（用户、设备、分组）
# 3. 迁移 InfluxDB 时间序列数据
# 4. 验证数据完整性
```

### 方法2：手动迁移

#### 步骤1：创建数据库结构

```bash
# 执行 SQL 脚本
psql -h localhost -U plc_user -d plc_admin -f database_migration_postgresql.sql
```

#### 步骤2：运行迁移工具

```bash
# 运行迁移工具
python migrate_to_postgresql.py
```

## 验证迁移

### 1. 检查数据完整性

```sql
-- 连接到 PostgreSQL
psql -h localhost -U plc_user -d plc_admin

-- 检查表结构
\dt

-- 检查用户数据
SELECT COUNT(*) FROM users;

-- 检查设备数据
SELECT COUNT(*) FROM devices;

-- 检查数据点
SELECT COUNT(*) FROM device_data;

-- 检查异常记录
SELECT COUNT(*) FROM anomaly_records;
```

### 2. 启动应用测试

```bash
# 启动应用
python main.py

# 检查日志
tail -f logs/plc_admin.log
```

### 3. 验证功能

1. **登录系统**：确认用户认证正常
2. **查看设备列表**：确认设备数据迁移正确
3. **查看仪表板**：确认统计数据正常显示
4. **查看历史数据**：确认时间序列数据可查询
5. **测试数据采集**：确认新数据可正常写入

## 性能优化建议

### 1. PostgreSQL 配置优化

编辑 `postgresql.conf`：

```ini
# 内存配置
shared_buffers = 256MB
effective_cache_size = 1GB
work_mem = 4MB

# 连接配置
max_connections = 100

# 日志配置
log_statement = 'all'
log_duration = on
```

### 2. 创建索引（已在迁移脚本中包含）

```sql
-- 检查索引是否创建
SELECT indexname FROM pg_indexes WHERE tablename = 'device_data';
```

### 3. 分区表维护

```sql
-- 创建新月份分区
SELECT create_monthly_partition('device_data', '2026-01-01'::date);
```

## 故障排除

### 常见问题

#### 1. 连接失败

```bash
# 检查 PostgreSQL 服务状态
sudo systemctl status postgresql

# 检查端口
netstat -an | grep 5432

# 检查防火墙
sudo ufw status
```

#### 2. 权限错误

```sql
-- 重新授权
GRANT ALL PRIVILEGES ON DATABASE plc_admin TO plc_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO plc_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO plc_user;
```

#### 3. 数据迁移失败

```bash
# 检查迁移日志
python migrate_to_postgresql.py 2>&1 | tee migration.log

# 部分迁移：只迁移结构
psql -h localhost -U plc_user -d plc_admin -f database_migration_postgresql.sql

# 只迁移 SQLite 数据
python -c "
from migrate_to_postgresql import DatabaseMigrator
migrator = DatabaseMigrator()
migrator.connect_postgresql()
migrator.migrate_users_and_groups()
migrator.migrate_devices()
"
```

#### 4. 性能问题

```sql
-- 检查慢查询
SELECT query, mean_time, calls
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;

-- 检查表大小
SELECT
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

## 回滚计划

如果迁移失败，需要回滚到原架构：

### 1. 停止应用

```bash
# 停止 PLC Admin 服务
sudo systemctl stop plc-admin
# 或使用 Ctrl+C 停止开发服务器
```

### 2. 恢复配置

```bash
# 编辑 .env 文件
DATABASE_ARCHITECTURE=sqlite_influxdb
```

### 3. 恢复数据

```bash
# 恢复 SQLite 数据库
cp plc_admin_backup_20240101.db plc_admin.db

# 恢复 InfluxDB 数据（如果需要）
influx restore /path/to/influxdb_backup_20240101
```

### 4. 重启应用

```bash
python main.py
```

## 迁移后维护

### 1. 定期维护任务

```sql
-- 清理过期数据（已在迁移脚本中创建）
SELECT cleanup_expired_data();

-- 手动创建新分区
SELECT create_monthly_partition('device_data', date_trunc('month', CURRENT_DATE + interval '1 month'));
```

### 2. 监控建议

- 监控数据库连接数
- 监控磁盘空间使用
- 定期备份 PostgreSQL 数据
- 监控查询性能

### 3. 备份策略

```bash
# 自动备份脚本
#!/bin/bash
BACKUP_DIR="/path/to/backups"
DATE=$(date +%Y%m%d_%H%M%S)

# 创建备份目录
mkdir -p $BACKUP_DIR

# 备份数据库
pg_dump -h localhost -U plc_user plc_admin > $BACKUP_DIR/plc_admin_$DATE.sql

# 压缩备份
gzip $BACKUP_DIR/plc_admin_$DATE.sql

# 删除7天前的备份
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete
```

## 联系支持

如果在迁移过程中遇到问题，请：

1. 查看应用日志：`logs/plc_admin.log`
2. 查看 PostgreSQL 日志：`/var/log/postgresql/`
3. 检查本指南的故障排除部分
4. 提交 Issue 到项目仓库

---

**注意**：在生产环境中执行迁移前，请务必在测试环境中完整测试迁移过程。