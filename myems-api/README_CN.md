# MyEMS API 服务

## 简介

为 [MyEMS](https://github.com/MyEMS/myems) 组件及第三方应用提供的 RESTful API 服务。

## 开发环境快速运行

在 Linux 上快速运行（不适用于生产环境）：
```bash
cd myems/myems-api
pip install -r requirements.txt
cp example.env .env
sudo chmod +x run.sh
./run.sh
```

在 Windows 上运行：

安装 Python

在命令提示符中查找 Python 路径：
```bash
where python
```
假设结果为 'C:\Users\johnson\AppData\Local\Programs\Python\Python311\python.exe'

使用 waitress 安装并运行：
```bash
pip install waitress
cd myems\myems-api
waitress-serve --listen=0.0.0.0:8000 app:api
```


## AI 会话存储目录

AI 助手的会话记录按用户保存为 JSON 文件，目录由 `.env` 中的 `AI_CHAT_STORE_DIR` 指定，默认值为 `/myems-api/ai/chat`（见 `example.env`）。

API 在首次读写会话时会自动创建该目录及其中的 `.lock` 文件，无需手动创建；但运行 API 的用户必须对目标路径的父目录有写入权限。

本地开发如果没有 `/myems-api` 目录权限，请在 `.env` 中改成当前用户可写的绝对路径，例如：

```ini
AI_CHAT_STORE_DIR=/path/to/myems/myems-api/ai/chat
```

修改后重启 API 服务即可。


## 安装

### 安装方式 1：使用 Docker 安装 myems-api

详见 [myems.cn](https://myems.cn/docs/installation/docker-linux#step-2-myems-api)

### 方式 2：在有网络的 Ubuntu Server 上在线安装 myems-api

详见 [myems.cn](https://myems.cn/docs/installation/debian-ubuntu#step-2-myems-api)


## API 列表

请参阅 [API List](https://myems.cn/docs/tutorial/api)

## 参考资料

[1]. http://myems.cn

[2]. https://falconframework.org/

[3]. https://github.com/yohanboniface/falcon-multipart

[4]. http://gunicorn.org

[5]. https://github.com/henriquebastos/python-decouple/

[6]. https://foss.heptapod.net/openpyxl/openpyxl

[7]. https://foss.heptapod.net/openpyxl/et_xmlfile/

[8]. https://docs.pylonsproject.org/projects/waitress/en/latest/
