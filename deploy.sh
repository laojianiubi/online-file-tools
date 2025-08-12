#!/bin/bash

# 在线文件与图片工具 - 部署脚本
# 用于快速部署到 GitHub Pages

echo "🚀 开始部署在线文件与图片工具..."

# 检查是否在 Git 仓库中
if [ ! -d ".git" ]; then
    echo "❌ 错误：当前目录不是 Git 仓库"
    echo "请先执行以下命令初始化 Git 仓库："
    echo "git init"
    echo "git add ."
    echo "git commit -m 'Initial commit'"
    exit 1
fi

# 检查是否有远程仓库
if ! git remote get-url origin > /dev/null 2>&1; then
    echo "❌ 错误：未配置远程仓库"
    echo "请先添加远程仓库："
    echo "git remote add origin https://github.com/你的用户名/online-file-tools.git"
    exit 1
fi

# 添加所有文件
echo "📁 添加文件到 Git..."
git add .

# 提交更改
echo "💾 提交更改..."
git commit -m "Update: $(date '+%Y-%m-%d %H:%M:%S')"

# 推送到远程仓库
echo "📤 推送到 GitHub..."
git push origin main

echo "✅ 部署完成！"
echo ""
echo "📋 下一步操作："
echo "1. 进入 GitHub 仓库设置"
echo "2. 找到 'Pages' 选项"
echo "3. Source 选择 'Deploy from a branch'"
echo "4. Branch 选择 'main'"
echo "5. 保存后等待几分钟"
echo ""
echo "🌐 访问地址："
echo "https://你的用户名.github.io/online-file-tools/"
echo ""
echo "📱 现在其他终端可以通过这个地址访问工具了！"
