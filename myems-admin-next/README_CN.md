# myems-admin-next

## 简介

MyEMS 系统管理界面，用于配置能源分类、计量表、空间、用户权限、告警规则等系统数据。

界面通过 myems-api 读写数据。使用前请先启动 myems-api，默认地址为 `http://127.0.0.1:8000/`。

## 功能

登录后可使用以下模块：

- **系统管理**：能源分类、能源费率、碳排放因子、成本中心、联系人、网关、协议、数据源、计量表、传感器、设备、组合设备、空间、租户、门店、车间、能流图、SVG、配电系统、菜单、知识库、工作日历
- **用户与权限**：用户设置、权限设置、API 密钥、审计日志
- **高级设置**：指令、控制模式、物联网卡、微电网、虚拟电厂、储能集装箱、储能电站、光伏电站、风电场、邮件服务器、高级报表、能源计划
- **故障检测与诊断**：规则管理、短信报警、邮件报警、网页报警、微信报警

界面支持 20 种语言，可在登录页或登录后切换。

## 依赖

- 已运行的 myems-api
- 本地开发或生产构建：Node.js 22.22.2 或更高版本，npm 10.9.7 或更高版本
- 生产部署：nginx 1.18.0 或更高版本

## 本地运行

确认 myems-api 已在本机 `8000` 端口运行，然后执行：

```bash
cd myems/myems-admin-next
npm install
npm run dev
```

浏览器打开 [http://localhost:8002](http://localhost:8002)。开发服务器会把 `/api` 请求转发到 myems-api。

上传文件通过 `/upload/{uuid}` 下载。开发服务器从 myems-api 的 `UPLOAD_PATH` 目录读取文件，默认是 `/var/www/myems-admin/upload`。如需改用其他目录，设置 `VITE_UPLOAD_DIR` 后重新执行 `npm run dev`。

如需把接口转到其他地址，复制 `.env.development` 为 `.env.development.local`，修改其中的 `VITE_API_PROXY_TARGET`，然后重新执行 `npm run dev`。

本地预览生产构建：

```bash
npm run build
npm run preview
```

## 生产部署

### 方式 1：使用 Docker

容器内的 `127.0.0.1` 是容器自身。镜像启动时默认把 `/api` 转到宿主机的 myems-api（`http://host.docker.internal:8000/`）。请先确认 myems-api 已在宿主机 `8000` 端口运行，然后构建并启动：

```bash
cd myems/myems-admin-next
docker build -t myems/myems-admin-next .
docker run -d -p 8002:8002 --add-host=host.docker.internal:host-gateway -v /myems-upload:/var/www/myems-admin/upload:ro --log-opt max-size=1m --log-opt max-file=2 --restart always --name myems-admin-next myems/myems-admin-next
```

镜像内会执行 `npm run build`。请把 myems-api 写入的上传目录挂到同一路径，这样 `/upload/{uuid}` 才能下载知识库、能源计划等文件。

若 myems-api 不在宿主机 `8000` 端口，启动时设置 `MYEMS_API_UPSTREAM`，末尾保留 `/`：

```bash
# myems-api 在另一台机器
docker run -d -p 8002:8002 -e MYEMS_API_UPSTREAM=http://192.168.1.8:8000/ -v /myems-upload:/var/www/myems-admin/upload:ro --log-opt max-size=1m --log-opt max-file=2 --restart always --name myems-admin-next myems/myems-admin-next

# myems-api 在同一 Docker 网络中的容器 myems-api
docker run -d -p 8002:8002 --network myems -e MYEMS_API_UPSTREAM=http://myems-api:8000/ -v /myems-upload:/var/www/myems-admin/upload:ro --log-opt max-size=1m --log-opt max-file=2 --restart always --name myems-admin-next myems/myems-admin-next
```

### 方式 2：在主机上使用 nginx

#### 1. 构建

```bash
cd myems/myems-admin-next
npm install
npm run build
```

构建结果在 `dist/` 目录，生产环境只需托管这些静态文件。

默认接口地址为 `/api`，由网站服务器把 `/api` 转发给 myems-api。如需在构建前改成跨域直连，编辑 `.env.production` 中的 `VITE_API_BASE_URL`，例如 `http://192.168.1.8:8000/`，然后重新构建，并在 myems-api 中允许跨域。

#### 2. 安装 nginx 并配置站点

将 `dist/` 中的文件复制到网站目录，例如 `/var/www/myems-admin-next`。

新建站点配置，例如 `/etc/nginx/conf.d/myems-admin-next.conf`。若 myems-api 不在本机，把 `proxy_pass` 换成实际地址：

```nginx
server {
    listen 8002;
    server_name myems-admin-next;

    root /var/www/myems-admin-next;
    index index.html;

    client_max_body_size 512M;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:8000/;
        proxy_connect_timeout 75;
        proxy_read_timeout 600;
        send_timeout 600;
    }

    location /upload/ {
        alias /var/www/myems-admin/upload/;
        default_type application/octet-stream;
    }
}
```

`try_files` 用于刷新页面时回到 `index.html`。`proxy_pass` 末尾的 `/` 会去掉请求路径中的 `/api` 前缀。`/upload/` 必须指向与 myems-api `UPLOAD_PATH` 相同的目录。

检查配置并重载 nginx：

```bash
sudo nginx -t
sudo systemctl reload nginx
```

如启用了防火墙，放行 `8002` 端口。

#### 3. 访问

假设服务器地址为 `192.168.1.8`，管理界面地址为 [http://192.168.1.8:8002](http://192.168.1.8:8002)。

## 登录

1. 打开管理界面，进入登录页。
2. 输入用户名、密码和验证码。用户名也可以填写该账号的邮箱或手机号。
3. 选择界面语言后登录。

系统初始账号：

- 用户名：`administrator`
- 密码：`!MyEMS1`

首次登录后请立即修改密码。登录成功后默认进入空间页面。

## 参考资料

[1]. https://myems.cn

[2]. https://hassoft.cn
