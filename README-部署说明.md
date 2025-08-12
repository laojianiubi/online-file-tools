# 在线文件与图片工具 - 部署说明

## 概述
当前工具是纯前端静态网站，所有图片处理都在浏览器端完成，保护用户隐私。要让其他终端也能使用，需要将网站部署到服务器上。

## 部署方案

### 方案一：GitHub Pages（推荐，免费）

1. **创建 GitHub 仓库**
   ```bash
   # 在 GitHub 上创建新仓库
   # 仓库名：online-file-tools
   ```

2. **上传代码**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/你的用户名/online-file-tools.git
   git push -u origin main
   ```

3. **启用 GitHub Pages**
   - 进入仓库设置 → Pages
   - Source 选择 "Deploy from a branch"
   - Branch 选择 "main"
   - 保存后等待几分钟即可访问

4. **访问地址**
   ```
   https://你的用户名.github.io/online-file-tools/
   ```

### 方案二：Vercel（免费、自动部署）

1. **注册 Vercel 账号**
   - 访问 https://vercel.com
   - 使用 GitHub 账号登录

2. **导入项目**
   - 点击 "New Project"
   - 选择你的 GitHub 仓库
   - 自动部署完成

3. **自定义域名（可选）**
   - 在项目设置中添加自定义域名

### 方案三：Netlify（免费、拖拽部署）

1. **注册 Netlify 账号**
   - 访问 https://netlify.com

2. **部署方式**
   - 方式1：拖拽整个项目文件夹到 Netlify 部署区域
   - 方式2：连接 GitHub 仓库自动部署

### 方案四：自建服务器

1. **购买云服务器**
   - 阿里云、腾讯云、AWS 等

2. **安装 Web 服务器**
   ```bash
   # Ubuntu/Debian
   sudo apt update
   sudo apt install nginx

   # CentOS
   sudo yum install nginx
   ```

3. **配置 Nginx**
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;
       root /var/www/online-tools;
       index index.html;

       location / {
           try_files $uri $uri/ =404;
       }
   }
   ```

4. **上传文件**
   ```bash
   # 将项目文件上传到服务器
   scp -r ./* user@your-server:/var/www/online-tools/
   ```

## 文件结构说明

```
online-file-tools/
├── index.html              # 首页
├── convert.html            # 文件转换
├── image-compress.html     # 图片压缩
├── image-crop.html         # 图片裁剪
├── image-format.html       # 图片格式转换
├── image-watermark.html    # 图片水印
├── backend/                # 后端服务（仅文件转换需要）
│   ├── server.js
│   └── package.json
└── README-部署说明.md
```

## 注意事项

### 1. 后端服务部署（文件转换功能）
文件转换功能需要后端服务，部署时需要：

```bash
# 在服务器上安装 Node.js
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt-get install -y nodejs

# 安装依赖
cd backend
npm install

# 启动服务
npm start
```

### 2. 域名配置
- 购买域名（如：filetools.com）
- 配置 DNS 解析到服务器 IP
- 配置 SSL 证书（HTTPS）

### 3. 性能优化
- 启用 Gzip 压缩
- 配置浏览器缓存
- 使用 CDN 加速

## 快速部署脚本

### GitHub Pages 自动部署
```bash
#!/bin/bash
# deploy.sh

echo "开始部署到 GitHub Pages..."

# 提交代码
git add .
git commit -m "Update: $(date)"
git push origin main

echo "部署完成！"
echo "访问地址: https://你的用户名.github.io/online-file-tools/"
```

### 服务器部署脚本
```bash
#!/bin/bash
# server-deploy.sh

echo "开始部署到服务器..."

# 上传文件
rsync -avz --delete ./ user@your-server:/var/www/online-tools/

# 重启 Nginx
ssh user@your-server "sudo systemctl reload nginx"

echo "部署完成！"
echo "访问地址: http://your-domain.com"
```

## 测试部署

部署完成后，测试以下功能：

1. **首页访问**：确认所有功能卡片正常显示
2. **文件转换**：上传文件测试转换功能
3. **图片处理**：测试压缩、裁剪、格式转换、水印
4. **移动端**：确认响应式设计正常
5. **下载功能**：确认文件下载正常

## 维护更新

### 代码更新
```bash
# 本地修改后
git add .
git commit -m "Update: 功能描述"
git push origin main

# GitHub Pages 会自动重新部署
# 其他平台需要手动触发部署
```

### 监控维护
- 定期检查服务器状态
- 监控访问日志
- 备份重要数据
- 更新依赖包

## 技术支持

如遇到部署问题，可以：
1. 查看部署平台日志
2. 检查浏览器控制台错误
3. 确认文件路径正确
4. 验证服务器配置

---

**推荐使用 GitHub Pages 方案**，简单免费，适合个人和小型项目使用。
