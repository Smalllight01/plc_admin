#!/bin/bash

# Docker 镜像加速配置脚本 (Linux/WSL)

echo "正在配置 Docker 镜像加速器..."

# 准备配置文件内容
# 这里收集了目前相对稳定的几个国内镜像源
CONFIG_CONTENT='{
  "registry-mirrors": [
    "https://docker.m.daocloud.io",
    "https://docker.nju.edu.cn",
    "https://mirror.baidubce.com",
    "https://dockerproxy.com"
  ]
}'

# 备份原有配置
if [ -f /etc/docker/daemon.json ]; then
    cp /etc/docker/daemon.json /etc/docker/daemon.json.bak
    echo "已备份原有配置到 /etc/docker/daemon.json.bak"
fi

# 写入新配置
# 需要 sudo 权限
if [ -w /etc/docker/ ]; then
    echo "$CONFIG_CONTENT" > /etc/docker/daemon.json
else
    echo "需要 sudo 权限写入配置..."
    echo "$CONFIG_CONTENT" | sudo tee /etc/docker/daemon.json > /dev/null
fi

echo "配置已更新。"

# 重启 Docker 服务
echo "正在尝试重启 Docker 服务..."
if command -v systemctl >/dev/null 2>&1; then
    sudo systemctl restart docker
    echo "Docker 服务已通过 systemctl 重启。"
elif command -v service >/dev/null 2>&1; then
    sudo service docker restart
    echo "Docker 服务已通过 service 重启。"
else
    echo "无法自动重启 Docker 服务，请手动重启 (例如: sudo service docker restart)"
fi

echo "完成！请重试构建。"
