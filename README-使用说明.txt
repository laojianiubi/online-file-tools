使用说明

一、文件转换后端（仅示例：ZIP 打包）
1. 安装依赖（需 Node.js 18+）：
   - 进入 backend 目录：
     - Windows PowerShell：
       npm install
   - 启动服务：
       npm start
   - 默认监听：http://localhost:3001

二、前端页面
1. 首页：打开 index.html
2. 文件转换：打开 convert.html
   - 上传一个文件，选择目标格式为 ZIP，点击“开始转换”，等待完成后在右侧“结果下载”里下载。

三、说明
- 本示例仅实现 ZIP 打包转换，其它目标格式会提示“暂不支持”。
- 上传文件与转换结果会在服务器临时保存 30 分钟，后台会定期清理。
- 如需接入到生产站点，可将 convert.html 挂载至你的前端框架路由或静态服务器。
