FROM python:3.11-slim

# RUN apt update && apt install -y nano telnet

WORKDIR /app
COPY . /app

# the default command below maybe slow at sometime
RUN pip install --no-cache-dir -r requirements.txt

# use PyPI mirror if above command is slow
# RUN pip install --no-cache-dir -r requirements.txt -i http://mirrors.aliyun.com/pypi/simple/ --trusted-host mirrors.aliyun.com

# MCP uses stdio; keep stdout/stderr unbuffered so JSON-RPC is not delayed.
ENV PYTHONUNBUFFERED=1

CMD ["python", "main.py"]
