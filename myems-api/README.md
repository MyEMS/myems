# MyEMS API Service

Chinese version: [README_CN.md](README_CN.md)

## Introduction

RESTful API service for [MyEMS](https://github.com/MyEMS/myems) components and third party applications.

## Quick Run for Development

Quick run on Linux (NOT for production use):
```bash
cd myems/myems-api
pip install -r requirements.txt
cp example.env .env
sudo chmod +x run.sh
./run.sh
```

How to run on Windows:

Install python

Find python path in Command Prompt:
```bash
where python
```
Assume the result is 'C:\Users\johnson\AppData\Local\Programs\Python\Python311\python.exe'

Install and run with waitress:
```bash
pip install waitress
cd myems\myems-api
waitress-serve --listen=0.0.0.0:8000 app:api
```


## AI Chat Storage Directory

AI assistant chat history is stored as JSON files per user. The directory is configured by `AI_CHAT_STORE_DIR` in `.env`, defaulting to `/myems-api/ai/chat` (see `example.env`).

The API automatically creates the directory and its `.lock` files on the first read or write, so no manual `mkdir` is required. However, the user running the API must have write permission on the parent path.

For local development without access to `/myems-api`, set a writable absolute path in `.env`, for example:

```ini
AI_CHAT_STORE_DIR=/path/to/myems/myems-api/ai/chat
```

Restart the API service after changing it.


## Installation

### Installation Option 1: Install myems-api on Docker

Refer to [myems.cn](https://myems.cn/docs/installation/docker-linux#step-2-myems-api)

### Option 2: Online install myems-api on Ubuntu Server with internet access

Refer to [myems.cn](https://myems.cn/docs/installation/debian-ubuntu#step-2-myems-api)


## API List

Please refer to [API List](https://myems.cn/docs/tutorial/api)

## References

[1]. http://myems.cn

[2]. https://falconframework.org/

[3]. https://github.com/yohanboniface/falcon-multipart

[4]. http://gunicorn.org

[5]. https://github.com/henriquebastos/python-decouple/

[6]. https://foss.heptapod.net/openpyxl/openpyxl

[7]. https://foss.heptapod.net/openpyxl/et_xmlfile/

[8]. https://docs.pylonsproject.org/projects/waitress/en/latest/
