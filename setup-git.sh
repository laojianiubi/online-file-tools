#!/bin/bash

# Git 仓库配置脚本
echo "🔧 配置 Git 远程仓库"

# 检查当前状态
echo "📋 当前 Git 状态："
git status --short

echo ""
echo "🌐 请按照以下步骤操作："
echo ""
echo "1. 访问 https://github.com/new"
echo "2. 创建新仓库：online-file-tools"
echo "3. 不要初始化 README、.gitignore 或 license"
echo "4. 复制仓库地址"
echo ""
echo "然后运行以下命令（替换 YOUR_USERNAME）："
echo "git remote add origin https://github.com/YOUR_USERNAME/online-file-tools.git"
echo "git branch -M main"
echo "git push -u origin main"
echo ""
echo "或者直接运行这个脚本，输入您的 GitHub 用户名："
echo "./setup-git.sh YOUR_USERNAME"
echo ""

# 如果提供了用户名参数
if [ ! -z "$1" ]; then
    USERNAME=$1
    echo "🚀 自动配置远程仓库..."
    
    # 添加远程仓库
    git remote add origin https://github.com/$USERNAME/online-file-tools.git
    
    # 设置主分支
    git branch -M main
    
    # 推送到远程仓库
    echo "📤 推送到 GitHub..."
    git push -u origin main
    
    echo ""
    echo "✅ 配置完成！"
    echo "🌐 访问地址：https://$USERNAME.github.io/online-file-tools/"
    echo ""
    echo "📋 下一步："
    echo "1. 进入 GitHub 仓库设置"
    echo "2. 找到 'Pages' 选项"
    echo "3. Source 选择 'Deploy from a branch'"
    echo "4. Branch 选择 'main'"
    echo "5. 保存后等待几分钟即可访问"
else
    echo "💡 提示：您也可以直接运行 ./setup-git.sh YOUR_USERNAME 来自动配置"
fi
