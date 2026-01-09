-- -*- coding: utf-8 -*-
"""
PostgreSQL数据库迁移脚本
统一PostgreSQL架构，替代SQLite + InfluxDB
"""

-- 创建数据库（如果不存在）
-- CREATE DATABASE IF NOT EXISTS plc_admin;

-- 启用必要的扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";

-- 创建分组表
CREATE TABLE IF NOT EXISTS groups (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 创建用户表
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('super_admin', 'admin', 'user')),
    is_active BOOLEAN DEFAULT TRUE,
    group_id INTEGER REFERENCES groups(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 创建设备表
CREATE TABLE IF NOT EXISTS devices (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    plc_type VARCHAR(50) NOT NULL,
    protocol VARCHAR(20) NOT NULL,
    ip_address VARCHAR(15) NOT NULL,
    port INTEGER NOT NULL,
    addresses JSONB NOT NULL DEFAULT '[]',
    byte_order VARCHAR(10) DEFAULT 'CDAB',
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    is_connected BOOLEAN DEFAULT FALSE,
    status VARCHAR(20) DEFAULT 'offline',
    -- 多站点配置
    is_multi_station BOOLEAN DEFAULT FALSE,
    default_station_id INTEGER DEFAULT 1,
    last_collect_time TIMESTAMP WITH TIME ZONE,
    group_id INTEGER NOT NULL REFERENCES groups(id) ON DELETE RESTRICT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 创建设备数据表（时间序列数据，使用分区表）
CREATE TABLE IF NOT EXISTS device_data (
    id BIGSERIAL,
    device_id INTEGER NOT NULL,
    device_name VARCHAR(100) NOT NULL,
    address VARCHAR(100) NOT NULL,
    station_id INTEGER DEFAULT 1,
    value DECIMAL(15,6),
    raw_value DECIMAL(15,6),
    scaled_value DECIMAL(15,6),
    data_type VARCHAR(20),
    unit VARCHAR(20),
    quality VARCHAR(20) DEFAULT 'good',
    response_time DECIMAL(10,3), -- 响应时间(毫秒)
    register_type VARCHAR(20),
    function_code INTEGER,
    byte_order VARCHAR(10),
    word_swap BOOLEAN DEFAULT FALSE,
    scan_rate INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    -- 分区键：按时间分区
    PARTITION BY RANGE (created_at)
);

-- 创建分区表（按月分区）
CREATE TABLE IF NOT EXISTS device_data_2025_11 PARTITION OF device_data
    FOR VALUES FROM ('2025-11-01') TO ('2025-12-01');

CREATE TABLE IF NOT EXISTS device_data_2025_12 PARTITION OF device_data
    FOR VALUES FROM ('2025-12-01') TO ('2026-01-01');

-- 创建采集日志表
CREATE TABLE IF NOT EXISTS collect_logs (
    id SERIAL PRIMARY KEY,
    device_id INTEGER NOT NULL,
    status VARCHAR(20) NOT NULL,
    message TEXT,
    response_time DECIMAL(10,3),
    collect_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE
);

-- 创建统计缓存表（JSONB格式）
CREATE TABLE IF NOT EXISTS statistics_cache (
    cache_key VARCHAR(100) PRIMARY KEY,
    cache_data JSONB NOT NULL,
    cache_type VARCHAR(50) NOT NULL, -- cache类型: dashboard, statistics, performance等
    device_id INTEGER, -- 可选的设备ID
    group_id INTEGER, -- 可选的分组ID
    time_range VARCHAR(20), -- 时间范围: 10m, 1h, 24h等
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expire_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- 创建异常检测记录表
CREATE TABLE IF NOT EXISTS anomaly_records (
    id BIGSERIAL PRIMARY KEY,
    device_id INTEGER NOT NULL,
    device_name VARCHAR(100) NOT NULL,
    address VARCHAR(100),
    station_id INTEGER DEFAULT 1,
    anomaly_type VARCHAR(50) NOT NULL, -- value_spike, data_interruption, out_of_range, communication_error
    anomaly_description TEXT NOT NULL,
    value DECIMAL(15,6),
    severity VARCHAR(20) DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high')),
    detected_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'ignored')),
    metadata JSONB, -- 额外的异常信息

    FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE
);

-- 创建性能监控表
CREATE TABLE IF NOT EXISTS performance_metrics (
    id BIGSERIAL PRIMARY KEY,
    device_id INTEGER NOT NULL,
    metric_type VARCHAR(50) NOT NULL, -- response_time, uptime, collection_rate等
    metric_value DECIMAL(15,6) NOT NULL,
    metric_unit VARCHAR(20),
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE
);

-- 创建系统配置表
CREATE TABLE IF NOT EXISTS system_configs (
    id SERIAL PRIMARY KEY,
    config_key VARCHAR(100) UNIQUE NOT NULL,
    config_value JSONB NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 创建报告模板表
CREATE TABLE IF NOT EXISTS report_templates (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    template_type VARCHAR(50) NOT NULL, -- daily, weekly, monthly, custom
    template_config JSONB NOT NULL, -- 报告配置
    is_active BOOLEAN DEFAULT TRUE,
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 创建报告记录表
CREATE TABLE IF NOT EXISTS report_records (
    id BIGSERIAL PRIMARY KEY,
    template_id INTEGER REFERENCES report_templates(id),
    report_name VARCHAR(200) NOT NULL,
    report_type VARCHAR(50) NOT NULL,
    file_path VARCHAR(500),
    file_size BIGINT,
    status VARCHAR(20) DEFAULT 'generating' CHECK (status IN ('generating', 'completed', 'failed')),
    error_message TEXT,
    generated_by INTEGER REFERENCES users(id),
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 创建索引以提高查询性能

-- 设备表索引
CREATE INDEX IF NOT EXISTS idx_devices_group_id ON devices(group_id);
CREATE INDEX IF NOT EXISTS idx_devices_status ON devices(status);
CREATE INDEX IF NOT EXISTS idx_devices_is_active ON devices(is_active);
CREATE INDEX IF NOT EXISTS idx_devices_plc_type ON devices(plc_type);

-- 设备数据表索引（分区表索引）
CREATE INDEX IF NOT EXISTS idx_device_data_device_id ON device_data(device_id);
CREATE INDEX IF NOT EXISTS idx_device_data_device_address ON device_data(device_id, address);
CREATE INDEX IF NOT EXISTS idx_device_data_created_at ON device_data(created_at);
CREATE INDEX IF NOT EXISTS idx_device_data_device_time ON device_data(device_id, created_at);
CREATE INDEX IF NOT EXISTS idx_device_data_address_time ON device_data(address, created_at);

-- 采集日志表索引
CREATE INDEX IF NOT EXISTS idx_collect_logs_device_id ON collect_logs(device_id);
CREATE INDEX IF NOT EXISTS idx_collect_logs_collect_time ON collect_logs(collect_time);
CREATE INDEX IF NOT EXISTS idx_collect_logs_status ON collect_logs(status);

-- 异常记录表索引
CREATE INDEX IF NOT EXISTS idx_anomaly_records_device_id ON anomaly_records(device_id);
CREATE INDEX IF NOT EXISTS idx_anomaly_records_detected_at ON anomaly_records(detected_at);
CREATE INDEX IF NOT EXISTS idx_anomaly_records_type ON anomaly_records(anomaly_type);
CREATE INDEX IF NOT EXISTS idx_anomaly_records_status ON anomaly_records(status);

-- 性能指标表索引
CREATE INDEX IF NOT EXISTS idx_performance_metrics_device_id ON performance_metrics(device_id);
CREATE INDEX IF NOT EXISTS idx_performance_metrics_type ON performance_metrics(metric_type);
CREATE INDEX IF NOT EXISTS idx_performance_metrics_calculated_at ON performance_metrics(calculated_at);

-- 用户表索引
CREATE INDEX IF NOT EXISTS idx_users_group_id ON users(group_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);

-- 统计缓存表索引
CREATE INDEX IF NOT EXISTS idx_statistics_cache_expire ON statistics_cache(expire_at);
CREATE INDEX IF NOT EXISTS idx_statistics_cache_type ON statistics_cache(cache_type);
CREATE INDEX IF NOT EXISTS idx_statistics_cache_device ON statistics_cache(device_id);
CREATE INDEX IF NOT EXISTS idx_statistics_cache_group ON statistics_cache(group_id);

-- 报告记录表索引
CREATE INDEX IF NOT EXISTS idx_report_records_status ON report_records(status);
CREATE INDEX IF NOT EXISTS idx_report_records_type ON report_records(report_type);
CREATE INDEX IF NOT EXISTS idx_report_records_date ON report_records(generated_at);

-- 创建更新时间触发器函数
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 为需要的表创建更新时间触发器
CREATE TRIGGER update_groups_updated_at BEFORE UPDATE ON groups
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_devices_updated_at BEFORE UPDATE ON devices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_system_configs_updated_at BEFORE UPDATE ON system_configs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_report_templates_updated_at BEFORE UPDATE ON report_templates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 插入默认系统配置
INSERT INTO system_configs (config_key, config_value, description) VALUES
('plc_collect_interval', '5', 'PLC采集间隔(秒)'),
('plc_connect_timeout', '5000', 'PLC连接超时(毫秒)'),
('plc_receive_timeout', '10000', 'PLC接收超时(毫秒)'),
('cache_expire_dashboard', '300', '仪表板缓存过期时间(秒)'),
('cache_expire_statistics', '600', '统计数据缓存过期时间(秒)'),
('anomaly_detection_enabled', 'true', '是否启用异常检测'),
('data_retention_days', '90', '数据保留天数'),
('performance_monitoring_enabled', 'true', '是否启用性能监控')
ON CONFLICT (config_key) DO NOTHING;

-- 创建默认报告模板
INSERT INTO report_templates (name, description, template_type, template_config) VALUES
('日报模板', '每日数据统计报告', 'daily', '{"include_charts": true, "include_anomalies": true, "format": "pdf"}'),
('周报模板', '每周数据汇总报告', 'weekly', '{"include_trends": true, "include_performance": true, "format": "pdf"}'),
('月报模板', '每月数据分析报告', 'monthly', '{"include_predictions": true, "include_summary": true, "format": "pdf"}')
ON CONFLICT DO NOTHING;

-- 创建清理过期数据的函数
CREATE OR REPLACE FUNCTION cleanup_expired_data()
RETURNS void AS $$
BEGIN
    -- 清理过期的统计缓存
    DELETE FROM statistics_cache WHERE expire_at < CURRENT_TIMESTAMP;

    -- 清理过期的异常记录（保留30天）
    DELETE FROM anomaly_records
    WHERE detected_at < CURRENT_TIMESTAMP - INTERVAL '30 days'
    AND status IN ('resolved', 'ignored');

    -- 清理旧的性能指标（保留90天）
    DELETE FROM performance_metrics
    WHERE calculated_at < CURRENT_TIMESTAMP - INTERVAL '90 days';

    -- 清理旧的采集日志（保留30天）
    DELETE FROM collect_logs
    WHERE collect_time < CURRENT_TIMESTAMP - INTERVAL '30 days';

    RAISE NOTICE '数据清理完成';
END;
$$ LANGUAGE plpgsql;

-- 创建定期清理任务（需要pg_cron扩展）
-- SELECT cron.schedule('cleanup-expired-data', '0 2 * * *', 'SELECT cleanup_expired_data();');

-- 创建分区维护函数
CREATE OR REPLACE FUNCTION create_monthly_partition(table_name text, start_date date)
RETURNS void AS $$
DECLARE
    partition_name text;
    end_date date;
BEGIN
    partition_name := table_name || '_' || to_char(start_date, 'YYYY_MM');
    end_date := start_date + interval '1 month';

    EXECUTE format('CREATE TABLE IF NOT EXISTS %I PARTITION OF %I
                    FOR VALUES FROM (%L) TO (%L)',
                   partition_name, table_name, start_date, end_date);

    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON %I(device_id)',
                   'idx_' || partition_name || '_device_id', partition_name);

    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON %I(created_at)',
                   'idx_' || partition_name || '_created_at', partition_name);

    RAISE NOTICE '创建分区表: %', partition_name;
END;
$$ LANGUAGE plpgsql;

-- 创建视图：设备状态概览
CREATE OR REPLACE VIEW device_status_overview AS
SELECT
    d.id,
    d.name,
    d.plc_type,
    d.protocol,
    d.ip_address,
    d.port,
    d.status,
    d.is_connected,
    d.last_collect_time,
    g.name as group_name,
    -- 最新数据点数量（最近5分钟）
    COALESCE(
        (SELECT COUNT(*)
         FROM device_data dd
         WHERE dd.device_id = d.id
         AND dd.created_at > CURRENT_TIMESTAMP - INTERVAL '5 minutes'), 0
    ) as recent_data_points,
    -- 今日异常数量
    COALESCE(
        (SELECT COUNT(*)
         FROM anomaly_records ar
         WHERE ar.device_id = d.id
         AND ar.detected_at >= CURRENT_DATE), 0
    ) as today_anomalies,
    -- 平均响应时间（最近1小时）
    COALESCE(
        (SELECT AVG(response_time)
         FROM device_data dd
         WHERE dd.device_id = d.id
         AND dd.created_at > CURRENT_TIMESTAMP - INTERVAL '1 hour'), 0
    ) as avg_response_time
FROM devices d
LEFT JOIN groups g ON d.group_id = g.id
WHERE d.is_active = true;

-- 创建视图：统计概览
CREATE OR REPLACE VIEW statistics_overview AS
SELECT
    (SELECT COUNT(*) FROM devices WHERE is_active = true) as total_devices,
    (SELECT COUNT(*) FROM devices WHERE is_active = true AND is_connected = true) as connected_devices,
    (SELECT COUNT(*) FROM devices WHERE is_active = true AND status = 'online') as online_devices,
    (SELECT COUNT(*) FROM device_data WHERE created_at > CURRENT_TIMESTAMP - INTERVAL '1 hour') as data_points_last_hour,
    (SELECT COUNT(*) FROM anomaly_records WHERE detected_at >= CURRENT_DATE) as anomalies_today,
    (SELECT AVG(response_time) FROM device_data WHERE created_at > CURRENT_TIMESTAMP - INTERVAL '1 hour') as avg_response_time;

-- 插入示例数据的注释
-- 在实际迁移时，需要从SQLite迁移现有数据到PostgreSQL