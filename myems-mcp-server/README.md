# MyEMS MCP Server

MyEMS 能源管理系统的 MCP (Model Context Protocol) 服务器。让 AI 助手（Claude 等）通过自然语言查询和管理 MyEMS 的能源数据，无需手动调用 myems-api。

## 概述

- **186 个工具** 覆盖 myems-web 全部 22 个分析类型
- **按实体组织**：9 个实体（space / equipment / meter / virtual_meter / offline_meter / tenant / store / shopfloor / combined_equipment），每个实体有自己的工具集，与 myems-web 导航一一对应
- **HTTP 转发**：所有业务逻辑（聚合、费率、货币换算、级联删除）集中在 myems-api，MCP 不复刻
- **直连 DB 例外**：3 个历史点位工具直连 `myems_historical_db`（myems-api 没有公开的点位时序查询端点）
- **自动鉴权**：查询工具用 API-KEY，管理工具（创建/更新/删除）用管理员 session 自动登录（懒触发 + 失败重试）

支持所有 MCP 客户端：Claude Desktop、Claude Code CLI、VS Code MCP 扩展、mcp-cli 等。

## 架构

```
┌─────────────────┐         stdio          ┌──────────────────┐    HTTP (API-KEY     ┌────────────┐
│   MCP Client    │ ◄──────────────────► │  myems-mcp-server │ ──── or USER-UUID ─► │ myems-api  │
│  (Claude, etc)  │                        │  (FastMCP, stdio) │    +TOKEN headers)  │ (Falcon)   │
└─────────────────┘                        └──────────────────┘                      └─────┬──────┘
                                                      │                                    │
                                                      │ SQL (仅 3 个历史点位工具)         │ SQL
                                                      ▼                                    ▼
                                             ┌──────────────────┐                ┌────────────────┐
                                             │ myems_historical │                │ MySQL 12 个 DB │
                                             │ _db (直连)       │                └────────────────┘
                                             └──────────────────┘
```



## 功能特性

工具按 9 个实体分组，每个实体有自己的工具集（与 myems-web 导航对应）。此外还有跨实体的主数据查询、管理操作（创建/更新/删除）和历史点位工具。


| 类别                      | 工具数 | 说明                                                   |
| ----------------------- | --- | ---------------------------------------------------- |
| 空间 Space                | 21  | 总览、能耗分类/分项、碳排放、费用、产出/收入/能效、负荷/统计、节约/计划/预测、对比、生产、环境监控 |
| 设备 Equipment            | 20  | 总览、能耗分类/分项、碳排放、费用、产出/收入/能效、负荷/统计、节约/计划/预测、批量、跟踪、对比   |
| 计量表 Meter               | 14  | 总览、能耗分类、碳排放、费用、节约/计划/预测、批量、对比、跟踪、实时、趋势、电能质量、子表平衡     |
| 虚拟表 Virtual Meter       | 8   | 能耗分类、碳排放、费用、节约/计划/预测、批量、对比                           |
| 离线表 Offline Meter       | 7   | 能耗分类、碳排放、费用、节约/计划/预测、批量                              |
| 租户 Tenant               | 17  | 总览、能耗分类/分项、碳排放、费用、负荷/统计、节约/计划/预测、批量、对比、账单            |
| 门店 Store                | 16  | 总览、能耗分类/分项、碳排放、费用、负荷/统计、节约/计划/预测、批量、对比               |
| 车间 Shopfloor            | 16  | 同 Store                                              |
| 组合设备 Combined Equipment | 19  | 总览、能耗分类/分项、碳排放、费用、产出/收入/能效、负荷/统计、节约/计划/预测、批量、对比      |
| 主数据查询                   | 33  | 空间、计量表、设备、租户、能耗分类、费率、排放因子等                            |
| 管理操作（创建/更新/删除）     | 11  | 空间、计量表、设备、租户的增删改                                      |
| 历史点位（直连 DB）             | 3   | 点位历史值和最新值查询                                          |


**总计 186 个工具。**

## 环境要求

- Python 3.10+
- 运行中的 myems-api（默认监听 127.0.0.1:8000，源码在 `D:/2/myems_1/myems-api`）
- MySQL 8.0+（仅 `myems_system_db` 和 `myems_historical_db` 直连，其他由 myems-api 访问）
- myems-admin 中创建的 API 密钥（用于查询工具鉴权，默认 1 年有效期）
- myems-api 管理员账号密码（用于管理工具的自动登录）



## 项目结构

```
myems-mcp-server/
├── .env                       # API + DB 连接配置（自行配置）
├── .env.example               # 配置模板
├── pyproject.toml             # 项目元数据
├── requirements.txt           # Python 依赖
├── ssh_tunnel.py              # SSH 隧道（远程开发用）
│
└── myems_mcp/                 # 源码目录
    ├── main.py                # 入口（注册 26 个模块共 186 个工具）
    ├── config.py              # 配置读取
    ├── db.py                  # MySQL 直连（仅 system_db + historical_db）
    ├── api_client.py          # HTTP 客户端（API-KEY + session + 401 重试 + useruuid 注入）
    ├── exceptions.py          # MyEMS 异常类型
    │
    ├── tools/                 # MCP 工具实现
    │   ├── _analysis_helpers.py     # 通用辅助：6 种响应形状
    │   ├── master_data.py           # 主数据查询（33）
    │   ├── management.py            # 管理操作（11，创建/更新/删除）
    │   ├── historical.py            # 历史点位（3，直连 DB）
    │   ├── energy_category.py       # 能耗分类（15）
    │   ├── energy_item.py           # 能耗分项（12）
    │   ├── carbon.py                # 碳排放（15）
    │   ├── cost.py                  # 费用（15）
    │   ├── dashboard.py            # 总览（7）
    │   ├── output.py                # 产出（3）
    │   ├── income.py                # 收入（3）
    │   ├── efficiency.py           # 能效（3）
    │   ├── load.py                  # 负荷（6）
    │   ├── statistics.py            # 统计（6）
    │   ├── saving.py                # 节约（9）
    │   ├── plan.py                  # 计划（9）
    │   ├── prediction.py            # 预测（9）
    │   ├── batch.py                 # 批量分析（8）
    │   ├── comparison.py            # 对比分析（8）
    │   ├── tracking.py              # 跟踪（2）
    │   ├── realtime_monitor.py      # 实时监控（2）
    │   ├── trend.py                  # 趋势（1）
    │   ├── power_quality.py         # 电能质量（1）
    │   ├── submeters_balance.py     # 子表平衡（1）
    │   ├── bill.py                   # 租户账单（1）
    │   ├── production.py            # 生产（2）
    │   └── environment_monitor.py   # 环境监控（1）
    │
    └── utils/
        ├── time_utils.py      # 时区转换、period_type 校验
        └── serialization.py   # JSON 序列化
```

> 源码模块按 22 个分析类型组织（每个分析类型一个文件），方便维护。下文 "可用工具" 章节则按实体分组展示，方便查阅。



## 快速开始



### 1. 安装依赖

```bash
cd myems-mcp-server
pip install -r requirements.txt
```

> **MCP SDK 版本**：项目固定 `mcp>=1.6.0,<2.0.0`。SDK 2.0 是破坏性重构，移除了本项目使用的 `FastMCP` 编程接口。推荐用 venv 隔离：
>
> ```bash
> python -m venv .venv --system-site-packages
> .venv\Scripts\pip install "mcp>=1.6.0,<2.0.0"
> ```
>
> Claude Code 集成时，将 `~/.claude/settings.json` 里 `mcpServers.myems.command` 指向该 venv 的 python（如 `.venv\Scripts\python.exe`）。



### 2. 创建 API 密钥（一次性）

1. 浏览器登录 `myems-admin`（默认 `http://127.0.0.1:8080`）
2. 进入 **用户管理 → API 密钥**
3. 点击 **创建**，默认有效期 1 年
4. 复制生成的 token，填入 `.env` 的 `MYEMS_API_KEY`

查询工具（master_data 和 22 个分析类型模块）全部通过这个 API-KEY 头部鉴权。少数 dashboard 端点（equipment/tenant/store/shopfloor/combined_equipment）额外需要 `useruuid` 查询参数，MCP 会自动用管理员 session 注入。

### 3. 配置 .env

```bash
cp .env.example .env
```

```ini
# myems-api 连接
MYEMS_API_BASE_URL=http://127.0.0.1:8000
MYEMS_API_KEY=<上面复制的 token>
MYEMS_ADMIN_ACCOUNT=administrator
MYEMS_ADMIN_PASSWORD=<myems-admin 登录密码>
MYEMS_API_TIMEOUT=30.0
MYEMS_SESSION_REFRESH_SECONDS=28800

# 直连 MySQL（仅 3 个历史工具用）
MYEMS_SYSTEM_DB_HOST=127.0.0.1
MYEMS_SYSTEM_DB_PORT=3306
MYEMS_SYSTEM_DB_DATABASE=myems_system_db
MYEMS_SYSTEM_DB_USER=root
MYEMS_SYSTEM_DB_PASSWORD=your_password

MYEMS_HISTORICAL_DB_HOST=127.0.0.1
MYEMS_HISTORICAL_DB_PORT=3306
MYEMS_HISTORICAL_DB_DATABASE=myems_historical_db
MYEMS_HISTORICAL_DB_USER=root
MYEMS_HISTORICAL_DB_PASSWORD=your_password

# 通用
UTC_OFFSET=+08:00
CURRENCY_UNIT=CNY
IS_READ_ONLY=false
```

> **安全提示**：`MYEMS_ADMIN_PASSWORD` 是明文密码（myems-api 端用每个用户的盐做 sha512 哈希，MCP 无法预先哈希）。请严格限制 `.env` 文件 ACL（`chmod 600`），生产环境建议在 myems-api 前加反向代理走 HTTPS。



### 4. 启动 myems-api

```bash
cd D:/2/myems_1/myems-api
python app.py
# 监听 127.0.0.1:8000
```

验证 API 可达：

```bash
# 查询工具鉴权
curl -H "API-KEY: <token>" http://127.0.0.1:8000/spaces
# 管理 session 登录
curl -X PUT http://127.0.0.1:8000/users/login \
  -H "Content-Type: application/json" \
  -d '{"data":{"account":"administrator","password":"<plain>"}}'
```



### 5. 启动 MCP 服务器

```bash
cd myems-mcp-server
python -m myems_mcp.main
```

输出：

```
Starting MyEMS MCP Server...
API base URL: http://127.0.0.1:8000
API key configured: True
Read-only mode: False
Registered 26 tool modules
Server ready. Use stdio transport to communicate.
```

> **懒登录**：首次启动不会立即登录 myems-api。第一个写操作（create/update/delete）才会调用 `PUT /users/login`，之后缓存 session 8 小时；遇 401 会自动重新登录并重试一次。



## 集成到客户端



### Claude Code CLI

编辑 `~/.claude/settings.json`：

```json
{
  "mcpServers": {
    "myems": {
      "command": "/path/to/myems-mcp-server/.venv/Scripts/python.exe",
      "args": ["-m", "myems_mcp.main"],
      "cwd": "/path/to/myems-mcp-server",
      "env": {
        "PYTHONPATH": "/path/to/myems-mcp-server"
      }
    }
  }
}
```



### Claude Desktop

编辑 `claude_desktop_config.json`（macOS: `~/Library/Application Support/Claude/`，Windows: `%APPDATA%\Claude\`）：

```json
{
  "mcpServers": {
    "myems": {
      "command": "python",
      "args": ["-m", "myems_mcp.main"],
      "env": {
        "PYTHONPATH": "/path/to/myems-mcp-server"
      }
    }
  }
}
```



## 使用示例

直接用自然语言描述需求，AI 会自动选择合适的工具。

**空间 Space：**

> "查询总部上个月的用电量，按能耗分类拆分"
> "1号空间 7 月份的统计摘要"
> "总部的碳排放数据"
> "1号空间下所有产品的产量"
> "1号传感器最近 1 小时的环境数据"

**设备 Equipment：**

> "1号设备的总览仪表板"
> "1号设备 7 月份的能效分析"
> "1号空间下所有设备的跟踪记录"
> "对比 1 号和 2 号设备的用电量"

**计量表 Meter：**

> "1号计量表的实时读数"
> "1号计量表最近一周的趋势"
> "1号计量表的电能质量数据"
> "1号计量表与其子表的平衡分析"
> "1号空间下所有计量表的批量分析"

**租户 Tenant：**

> "1号租户 7 月份的电费账单"
> "1号租户的碳排放数据"
> "1号租户的节约分析"

**主数据 / 管理：**

> "列出所有空间"
> "1号空间的详细信息"
> "空间树结构"
> "创建一个名为'研发中心'的新空间"
> "把 1 号空间改名为测试中心"



## 输出形状

### 用户看到的 vs 工具返回的

最终用户在和 AI 对话时看到的是 **自然语言**，不是 JSON。MCP 工具返回的 JSON 是给 AI 看的中间数据，AI 会基于这些数据生成可读的自然语言回答。

链路示意：

```
用户："1号计量表上个月用电多少？"
   ↓
AI 选择工具 meter_energy_category(meter_id=1, period_type=monthly, ...)
   ↓
MCP 工具返回 JSON：
   {
     "meter_id": 1,
     "total": 1234.56,
     "data": [{"start_datetime_utc": "2026-07-01T00:00:00", "actual_value": 78.9}, ...]
   }
   ↓
AI 读 JSON 后用自然语言回复用户：
   "1 号计量表上个月总用电量为 1234.56 度。从数据看，7 月 1 日用电最少（78.9 度），
    7 月 15 日达到峰值（85.3 度），整体波动不大，日均约 39.8 度。"
```

下面的 "工具返回形状" 说明是写给开发者看的（用于排查问题、扩展工具或理解内部结构），最终用户无需关心。

### 工具返回形状（开发者参考）

时序类工具（energy/carbon/cost/saving/plan/prediction 等）默认返回简化形状：

```json
{
  "meter_id": 1,
  "period_type": "daily",
  "start_datetime": "2026-08-01T00:00:00",
  "end_datetime": "2026-08-15T00:00:00",
  "total": 1234.56,
  "data": [
    {"start_datetime_utc": "2026-08-01T00:00:00", "actual_value": 78.9},
    {"start_datetime_utc": "2026-08-02T00:00:00", "actual_value": 82.1}
  ]
}
```

多分类实体返回 `{energy_categories: {<cat_id>: {...}}}` 字典；扁平列表类（tracking/batch）返回 `{meters: [...]}` 或 `{equipments: [...]}`；实时类返回 `{meter_name, data, parameters}`。

调用时传 `return_raw=true` 可拿到 myems-api 原始响应（包含 `base_period`、`reporting_period`、`parameters` 等字段，不含 `excel_bytes_base64` 因为请求带 `quickmode=true`）。主数据工具的输出本身就是 API 原始 JSON，无 `return_raw` 参数。

## 配置项说明


| 配置项                                 | 说明                                | 默认值                     |
| ----------------------------------- | --------------------------------- | ----------------------- |
| `MYEMS_API_BASE_URL`                | myems-api 根 URL                   | `http://127.0.0.1:8000` |
| `MYEMS_API_KEY`                     | API 密钥（GET 鉴权，1 年有效）              | 空                       |
| `MYEMS_ADMIN_ACCOUNT`               | 管理员账号（用于管理工具的 session 登录） | 空                       |
| `MYEMS_ADMIN_PASSWORD`              | 管理员明文密码                           | 空                       |
| `MYEMS_API_TIMEOUT`                 | HTTP 调用超时（秒）                      | `30.0`                  |
| `MYEMS_SESSION_REFRESH_SECONDS`     | session 缓存时长（秒）                   | `28800`                 |
| `MYEMS_SYSTEM_DB_HOST/PORT/...`     | 系统库直连（点位元数据）                      | 本地默认                    |
| `MYEMS_HISTORICAL_DB_HOST/PORT/...` | 历史库直连（点位时序数据）                     | 本地默认                    |
| `UTC_OFFSET`                        | 站点时区偏移                            | `+08:00`                |
| `CURRENCY_UNIT`                     | 费用工具货币单位                          | `CNY`                   |
| `IS_READ_ONLY`                      | 只读模式，`true` 时禁写                   | `false`                 |




## 可用工具

> 工具由 AI 根据自然语言描述自动调用，无需手动指定工具名。下文按 9 个实体分组，每组列出该实体可用的所有工具，与 myems-web 导航结构一致。每个工具的"myems-web 对应"列指明该工具对应 myems-web 哪个导航菜单或功能页面，方便熟悉 myems-web 的用户快速对应。

通用参数说明：

- `{entity}_id` — 实体 ID（如 `space_id`、`meter_id`）
- `start_datetime` **/** `end_datetime` — ISO 格式时间范围（`2026-07-01T00:00:00`，date-only 也可，MCP 自动补全）
- `period_type` — 聚合粒度：`hourly` / `daily` / `weekly` / `monthly` / `yearly`
- `return_raw` — 可选 bool，默认 `false`，传 `true` 返回 API 原始响应

**与 myems-web 的对应关系**：

- **分析类工具**：与 myems-web 各实体的导航菜单**一一对应**。例如 `space_energy_category` 对应 myems-web 的 "空间数据 → 能耗分类数据" 页面。
- **`_by_id` 变体**：myems-web 的"能耗分类数据"页面里可以选具体分类或查看全部。MCP 拆成两个工具（如 `space_energy_category` 查全部、`space_energy_category_by_id` 查指定分类），让 AI 调用更精确。功能完全相同，只是接口粒度更细。
- **主数据查询**：对应 myems-admin 的列表页（"用户管理 → 空间"等），让 AI 能查到实体 ID 后再调分析工具。
- **管理操作**：对应 myems-admin 的增删改表单（"新建空间"、"删除计量表"等）。
- **历史点位**：myems-web/myems-admin 都没有直接的"按点位 ID 查历史值"页面，myems-api 也没有公开端点。这 3 个工具直连 `myems_historical_db`，填补了这个空白。

---





### 空间 Space（21 个工具）

空间是 MyEMS 的核心实体，支持最全面的分析类型。除了常规的能耗/碳排放/费用分析，还独占 **产出、收入、能效、生产、环境监控** 等专项分析。对应 myems-web 的"空间数据（Space Data）"菜单。


| 工具                            | myems-web 对应菜单                    | 参数（除通用外）                                       | 端点                                 |
| ----------------------------- | -------------------------------- | ---------------------------------------------- | ---------------------------------- |
| `space_dashboard`             | 空间数据 → Dashboard（总览）            | —                                              | `/reports/spacedashboard`          |
| `space_energy_category`       | 空间数据 → Energy Category Data（能耗分类） | —                                              | `/reports/spaceenergycategory`     |
| `space_energy_category_by_id` | 同上（按指定分类过滤）                     | `energy_category_id`                           | `/reports/spaceenergycategory`     |
| `space_energy_item`           | 空间数据 → Energy Item Data（能耗分项）   | —                                              | `/reports/spaceenergyitem`         |
| `space_energy_item_by_id`     | 同上（按指定分项过滤）                     | `energy_category_id`                           | `/reports/spaceenergyitem`         |
| `space_carbon`                | 空间数据 → Carbon（碳排放）              | —                                              | `/reports/spacecarbon`             |
| `space_carbon_by_id`          | 同上（按指定分类过滤）                     | `energy_category_id`                           | `/reports/spacecarbon`             |
| `space_cost`                  | 空间数据 → Cost（费用）                 | —                                              | `/reports/spacecost`               |
| `space_cost_by_id`            | 同上（按指定分类过滤）                     | `energy_category_id`                           | `/reports/spacecost`               |
| `space_output`                | 空间数据 → Output（产出）               | —                                              | `/reports/spaceoutput`             |
| `space_income`                | 空间数据 → Income（收入）               | —                                              | `/reports/spaceincome`             |
| `space_efficiency`            | 空间数据 → Efficiency（能效）           | —                                              | `/reports/spaceefficiency`         |
| `space_load`                  | 空间数据 → Load（负荷）                 | —                                              | `/reports/spaceload`               |
| `space_statistics`            | 空间数据 → Statistics（统计）           | —                                              | `/reports/spacestatistics`         |
| `space_saving`                | 空间数据 → Saving（节约）               | —                                              | `/reports/spacesaving`             |
| `space_plan`                  | 空间数据 → Plan（计划）                 | —                                              | `/reports/spaceplan`               |
| `space_prediction`            | 空间数据 → Prediction（预测）           | —                                              | `/reports/spaceprediction`         |
| `space_comparison`            | 空间数据 → Space Comparison（空间对比）    | `space_id_1`、`space_id_2`、`energy_category_id` | `/reports/spacecomparison`         |
| `space_production`            | 空间数据 → Space Production（空间产量分析） | `product_id`、`base_start`、`base_end`（可选）       | `/reports/spaceproduction`         |
| `enter_production`            | 空间数据 → Enter Production（录入日产量查询） | `product_id`（无 period_type）                    | `/reports/enterproduction`         |
| `space_environment_monitor`   | 空间数据 → Environment Monitor（环境监控） | `sensor_id`、`time_range`（'1h' / '24h'）         | `/reports/spaceenvironmentmonitor` |


> 注意：`space_environment_monitor` 接受 **sensor_id**（不是 space_id），需先 `list_sensors` 找到 ID。`enter_production` 只查询已录入的日产量记录（myems-web 的录入页面 POST 写入部分未封装为 MCP 工具）。

---



### 设备 Equipment（20 个工具）

设备是空间下的能耗单元，支持能耗、产出、跟踪等分析。**equipment_tracking** 用于追踪设备在一段时间内的能耗变化。对应 myems-web 的"设备数据（Equipment Data）"菜单。


| 工具                                | myems-web 对应菜单                      | 参数（除通用外）                                               | 端点                                 |
| --------------------------------- | ---------------------------------- | ------------------------------------------------------ | ---------------------------------- |
| `equipment_dashboard`             | 设备数据 → Dashboard（总览）              | 仅时间范围（useruuid 自动注入，返回当前用户所有设备总览）                      | `/reports/equipmentdashboard`      |
| `equipment_energy_category`       | 设备数据 → Energy Category Data（能耗分类） | —                                                      | `/reports/equipmentenergycategory` |
| `equipment_energy_category_by_id` | 同上（按指定分类过滤）                       | `energy_category_id`                                   | `/reports/equipmentenergycategory` |
| `equipment_energy_item`           | 设备数据 → Energy Item Data（能耗分项）     | —                                                      | `/reports/equipmentenergyitem`     |
| `equipment_energy_item_by_id`     | 同上（按指定分项过滤）                       | `energy_category_id`                                   | `/reports/equipmentenergyitem`     |
| `equipment_carbon`                | 设备数据 → Carbon（碳排放）                | —                                                      | `/reports/equipmentcarbon`         |
| `equipment_carbon_by_id`          | 同上（按指定分类过滤）                       | `energy_category_id`                                   | `/reports/equipmentcarbon`         |
| `equipment_cost`                  | 设备数据 → Cost（费用）                   | —                                                      | `/reports/equipmentcost`           |
| `equipment_cost_by_id`            | 同上（按指定分类过滤）                       | `energy_category_id`                                   | `/reports/equipmentcost`           |
| `equipment_output`                | 设备数据 → Output（产出）                 | —                                                      | `/reports/equipmentoutput`         |
| `equipment_income`                | 设备数据 → Income（收入）                 | —                                                      | `/reports/equipmentincome`         |
| `equipment_efficiency`            | 设备数据 → Efficiency（能效）             | —                                                      | `/reports/equipmentefficiency`     |
| `equipment_load`                  | 设备数据 → Load（负荷）                   | —                                                      | `/reports/equipmentload`           |
| `equipment_statistics`            | 设备数据 → Statistics（统计）             | —                                                      | `/reports/equipmentstatistics`     |
| `equipment_saving`                | 设备数据 → Saving（节约）                 | —                                                      | `/reports/equipmentsaving`         |
| `equipment_plan`                  | 设备数据 → Plan（计划）                   | —                                                      | `/reports/equipmentplan`           |
| `equipment_prediction`            | 设备数据 → Prediction（预测）             | —                                                      | `/reports/equipmentprediction`     |
| `equipment_batch`                 | 设备数据 → Batch Analysis（批量分析）       | `space_id`（**不是 equipment_id**）、无 period_type          | `/reports/equipmentbatch`          |
| `equipment_tracking`              | 设备数据 → Equipment Tracking（设备跟踪）   | `space_id`（仅此一个参数，无时间范围）                               | `/reports/equipmenttracking`       |
| `equipment_comparison`            | 设备数据 → Equipment Comparison（设备对比） | `equipment_id_1`、`equipment_id_2`、`energy_category_id` | `/reports/equipmentcomparison`     |


---



### 计量表 Meter（14 个工具）

计量表是物理计量设备，绑定单一能耗分类。独占 **实时监控、趋势分析、电能质量、子表平衡** 4 项专项分析。**meter_dashboard** 虽然在 dashboard 类目下，但实际参数是 `space_id`（按空间聚合所有计量表，类似 tracking）。对应 myems-web 的"计量表数据（Meter Data）"菜单下的 "Meter" 子菜单。


| 工具                        | myems-web 对应菜单                          | 参数（除通用外）                                         | 端点                               |
| ------------------------- | --------------------------------------- | ------------------------------------------------ | -------------------------------- |
| `meter_dashboard`         | 计量表数据 → Meter Dashboard（计量表总览，按空间聚合）     | `space_id`、`energy_category`（'all' 或分类 ID）       | `/reports/meterdashboard`        |
| `meter_energy_category`   | 计量表数据 → Meter Energy（计量表能耗）              | —                                                | `/reports/meterenergy`           |
| `meter_carbon`            | 计量表数据 → Meter Carbon（计量表碳排放）             | —                                                | `/reports/metercarbon`           |
| `meter_cost`              | 计量表数据 → Meter Cost（计量表费用）                | —                                                | `/reports/metercost`             |
| `meter_saving`            | 计量表数据 → Meter Saving（计量表节约）              | —                                                | `/reports/metersaving`           |
| `meter_plan`              | 计量表数据 → Meter Plan（计量表计划）                | —                                                | `/reports/meterplan`             |
| `meter_prediction`        | 计量表数据 → Meter Prediction（计量表预测）          | —                                                | `/reports/meterprediction`       |
| `meter_batch`             | 计量表数据 → Meter Batch Analysis（计量表批量分析）    | `space_id`（**不是 meter_id**）、无 period_type        | `/reports/meterbatch`            |
| `meter_comparison`        | 计量表数据 → Meter Comparison（计量表对比）          | `meter_id_1`、`meter_id_2`（无需 energy_category_id） | `/reports/metercomparison`       |
| `meter_tracking`          | 计量表数据 → Meter Tracking（计量表跟踪）            | `space_id`、`energy_category`（'all' 或分类 ID）       | `/reports/metertracking`         |
| `meter_realtime`          | 计量表数据 → Meter Realtime（计量表实时监控）          | 仅 `meter_id`（无 period_type、无时间范围）                | `/reports/meterrealtime`         |
| `meter_trend`             | 计量表数据 → Meter Trend（计量表趋势）               | 无 period_type                                    | `/reports/metertrend`            |
| `meter_power_quality`     | 计量表数据 → Power Quality（电能质量）             | 无 period_type                                    | `/reports/powerquality`          |
| `meter_submeters_balance` | 计量表数据 → Master Meter Submeters Balance（子表平衡） | —                                                | `/reports/metersubmetersbalance` |


> 注意：`meter_power_quality` 端点路径是 `/reports/powerquality`（无 entity 前缀），是所有 reports 端点中唯一的特例。

---



### 虚拟表 Virtual Meter（8 个工具）

虚拟表是多个物理表的聚合视图。功能比物理表少，**没有实时监控、趋势、电能质量、子表平衡、跟踪**。对应 myems-web 的"表数据（Meter Data）"菜单下的 "Virtual Meter" 子菜单。


| 工具                              | myems-web 对应菜单                              | 参数（除通用外）                                  | 端点                                |
| ------------------------------- | ------------------------------------------- | ----------------------------------------- | --------------------------------- |
| `virtual_meter_energy_category` | 表数据 → Virtual Meter Energy（虚拟表能耗）        | —                                         | `/reports/virtualmeterenergy`     |
| `virtual_meter_carbon`          | 表数据 → Virtual Meter Carbon（虚拟表碳排放）       | —                                         | `/reports/virtualmetercarbon`     |
| `virtual_meter_cost`            | 表数据 → Virtual Meter Cost（虚拟表费用）          | —                                         | `/reports/virtualmetercost`       |
| `virtual_meter_saving`          | 表数据 → Virtual Meter Saving（虚拟表节约）        | —                                         | `/reports/virtualmetersaving`     |
| `virtual_meter_plan`            | 表数据 → Virtual Meter Plan（虚拟表计划）          | —                                         | `/reports/virtualmeterplan`       |
| `virtual_meter_prediction`      | 表数据 → Virtual Meter Prediction（虚拟表预测）    | —                                         | `/reports/virtualmeterprediction` |
| `virtual_meter_batch`           | 表数据 → Virtual Meter Batch Analysis（批量分析） | `space_id`、无 period_type                  | `/reports/virtualmeterbatch`      |
| `virtual_meter_comparison`      | 表数据 → Virtual Meter Comparison（虚拟表对比）   | `virtual_meter_id_1`、`virtual_meter_id_2` | `/reports/virtualmetercomparison` |


---



### 离线表 Offline Meter（7 个工具）

离线表是手动录入的计量设备。功能最少，**没有对比分析**（API 未提供）。对应 myems-web 的"表数据（Meter Data）"菜单下的 "Offline Meter" 子菜单。


| 工具                              | myems-web 对应菜单                              | 参数（除通用外）                 | 端点                                |
| ------------------------------- | ------------------------------------------- | ------------------------ | --------------------------------- |
| `offline_meter_energy_category` | 表数据 → Offline Meter Energy（离线表能耗）        | —                        | `/reports/offlinemeterenergy`     |
| `offline_meter_carbon`          | 表数据 → Offline Meter Carbon（离线表碳排放）       | —                        | `/reports/offlinemetercarbon`     |
| `offline_meter_cost`            | 表数据 → Offline Meter Cost（离线表费用）          | —                        | `/reports/offlinemetercost`       |
| `offline_meter_saving`          | 表数据 → Offline Meter Saving（离线表节约）        | —                        | `/reports/offlinemetersaving`     |
| `offline_meter_plan`            | 表数据 → Offline Meter Plan（离线表计划）          | —                        | `/reports/offlinemeterplan`       |
| `offline_meter_prediction`      | 表数据 → Offline Meter Prediction（离线表预测）    | —                        | `/reports/offlinemeterprediction` |
| `offline_meter_batch`           | 表数据 → Offline Meter Batch Analysis（批量分析） | `space_id`、无 period_type | `/reports/offlinemeterbatch`      |


> 离线表的手动录入对应 myems-web 的 "Offline Meter Input" 页面，是 POST 写入端点，归到管理操作类，未来可能加入。

---



### 租户 Tenant（17 个工具）

租户是空间内的独立计费单位，独占 **账单 bill** 分析。对应 myems-web 的"租户数据（Tenant Data）"菜单。


| 工具                             | myems-web 对应菜单                       | 参数（除通用外）                                         | 端点                              |
| ------------------------------ | ----------------------------------- | ------------------------------------------------ | ------------------------------- |
| `tenant_dashboard`             | 租户数据 → Dashboard（总览）               | 仅时间范围（useruuid 自动注入）                             | `/reports/tenantdashboard`      |
| `tenant_energy_category`       | 租户数据 → Energy Category Data（能耗分类）  | —                                                | `/reports/tenantenergycategory` |
| `tenant_energy_category_by_id` | 同上（按指定分类过滤）                        | `energy_category_id`                             | `/reports/tenantenergycategory` |
| `tenant_energy_item`           | 租户数据 → Energy Item Data（能耗分项）      | —                                                | `/reports/tenantenergyitem`     |
| `tenant_energy_item_by_id`     | 同上（按指定分项过滤）                        | `energy_category_id`                             | `/reports/tenantenergyitem`     |
| `tenant_carbon`                | 租户数据 → Carbon（碳排放）                 | —                                                | `/reports/tenantcarbon`         |
| `tenant_carbon_by_id`          | 同上（按指定分类过滤）                        | `energy_category_id`                             | `/reports/tenantcarbon`         |
| `tenant_cost`                  | 租户数据 → Cost（费用）                    | —                                                | `/reports/tenantcost`           |
| `tenant_cost_by_id`            | 同上（按指定分类过滤）                        | `energy_category_id`                             | `/reports/tenantcost`           |
| `tenant_load`                  | 租户数据 → Load（负荷）                    | —                                                | `/reports/tenantload`           |
| `tenant_statistics`            | 租户数据 → Statistics（统计）              | —                                                | `/reports/tenantstatistics`     |
| `tenant_saving`                | 租户数据 → Saving（节约）                  | —                                                | `/reports/tenantsaving`         |
| `tenant_plan`                  | 租户数据 → Plan（计划）                    | —                                                | `/reports/tenantplan`           |
| `tenant_prediction`            | 租户数据 → Prediction（预测）              | —                                                | `/reports/tenantprediction`     |
| `tenant_batch`                 | 租户数据 → Batch Analysis（批量分析）        | `space_id`、无 period_type                         | `/reports/tenantbatch`          |
| `tenant_comparison`            | 租户数据 → Tenant Comparison（租户对比）     | `tenant_id_1`、`tenant_id_2`、`energy_category_id` | `/reports/tenantcomparison`     |
| `tenant_bill`                  | 租户数据 → Tenant Bill（租户账单）           | `tenant_id`、时间范围（period_type API 内部硬编码为 daily）   | `/reports/tenantbill`           |


---



### 门店 Store（16 个工具）

对应 myems-web 的"门店数据（Store Data）"菜单。


| 工具                            | myems-web 对应菜单                      | 参数（除通用外）                                       | 端点                             |
| ----------------------------- | ---------------------------------- | ---------------------------------------------- | ------------------------------ |
| `store_dashboard`             | 门店数据 → Dashboard（总览）              | 仅时间范围（useruuid 自动注入）                           | `/reports/storedashboard`      |
| `store_energy_category`       | 门店数据 → Energy Category Data（能耗分类） | —                                              | `/reports/storeenergycategory` |
| `store_energy_category_by_id` | 同上（按指定分类过滤）                       | `energy_category_id`                           | `/reports/storeenergycategory` |
| `store_energy_item`           | 门店数据 → Energy Item Data（能耗分项）     | —                                              | `/reports/storeenergyitem`     |
| `store_energy_item_by_id`     | 同上（按指定分项过滤）                       | `energy_category_id`                           | `/reports/storeenergyitem`     |
| `store_carbon`                | 门店数据 → Carbon（碳排放）                | —                                              | `/reports/storecarbon`         |
| `store_carbon_by_id`          | 同上（按指定分类过滤）                       | `energy_category_id`                           | `/reports/storecarbon`         |
| `store_cost`                  | 门店数据 → Cost（费用）                   | —                                              | `/reports/storecost`           |
| `store_cost_by_id`            | 同上（按指定分类过滤）                       | `energy_category_id`                           | `/reports/storecost`           |
| `store_load`                  | 门店数据 → Load（负荷）                   | —                                              | `/reports/storeload`           |
| `store_statistics`            | 门店数据 → Statistics（统计）             | —                                              | `/reports/storestatistics`     |
| `store_saving`                | 门店数据 → Saving（节约）                 | —                                              | `/reports/storesaving`         |
| `store_plan`                  | 门店数据 → Plan（计划）                   | —                                              | `/reports/storeplan`           |
| `store_prediction`            | 门店数据 → Prediction（预测）             | —                                              | `/reports/storeprediction`     |
| `store_batch`                 | 门店数据 → Batch Analysis（批量分析）       | `space_id`、无 period_type                       | `/reports/storebatch`          |
| `store_comparison`            | 门店数据 → Store Comparison（门店对比）     | `store_id_1`、`store_id_2`、`energy_category_id` | `/reports/storecomparison`     |


---



### 车间 Shopfloor（16 个工具）

工具集与门店 Store 完全一致，只是实体类型不同。对应 myems-web 的"车间数据（Shopfloor Data）"菜单。


| 工具                                | myems-web 对应菜单                        | 参数（除通用外）                                               | 端点                                 |
| --------------------------------- | ------------------------------------- | ------------------------------------------------------ | ---------------------------------- |
| `shopfloor_dashboard`             | 车间数据 → Dashboard（总览）                 | 仅时间范围（useruuid 自动注入）                                   | `/reports/shopfloordashboard`      |
| `shopfloor_energy_category`       | 车间数据 → Energy Category Data（能耗分类）    | —                                                      | `/reports/shopfloorenergycategory` |
| `shopfloor_energy_category_by_id` | 同上（按指定分类过滤）                          | `energy_category_id`                                   | `/reports/shopfloorenergycategory` |
| `shopfloor_energy_item`           | 车间数据 → Energy Item Data（能耗分项）        | —                                                      | `/reports/shopfloorenergyitem`     |
| `shopfloor_energy_item_by_id`     | 同上（按指定分项过滤）                          | `energy_category_id`                                   | `/reports/shopfloorenergyitem`     |
| `shopfloor_carbon`                | 车间数据 → Carbon（碳排放）                   | —                                                      | `/reports/shopfloorcarbon`         |
| `shopfloor_carbon_by_id`          | 同上（按指定分类过滤）                          | `energy_category_id`                                   | `/reports/shopfloorcarbon`         |
| `shopfloor_cost`                  | 车间数据 → Cost（费用）                      | —                                                      | `/reports/shopfloorcost`           |
| `shopfloor_cost_by_id`            | 同上（按指定分类过滤）                          | `energy_category_id`                                   | `/reports/shopfloorcost`           |
| `shopfloor_load`                  | 车间数据 → Load（负荷）                      | —                                                      | `/reports/shopfloorload`           |
| `shopfloor_statistics`            | 车间数据 → Statistics（统计）                | —                                                      | `/reports/shopfloorstatistics`     |
| `shopfloor_saving`                | 车间数据 → Saving（节约）                    | —                                                      | `/reports/shopfloorsaving`         |
| `shopfloor_plan`                  | 车间数据 → Plan（计划）                      | —                                                      | `/reports/shopfloorplan`           |
| `shopfloor_prediction`            | 车间数据 → Prediction（预测）                | —                                                      | `/reports/shopfloorprediction`     |
| `shopfloor_batch`                 | 车间数据 → Batch Analysis（批量分析）          | `space_id`、无 period_type                               | `/reports/shopfloorbatch`          |
| `shopfloor_comparison`            | 车间数据 → Shopfloor Comparison（车间对比）    | `shopfloor_id_1`、`shopfloor_id_2`、`energy_category_id` | `/reports/shopfloorcomparison`     |


---



### 组合设备 Combined Equipment（19 个工具）

组合设备是多个设备的聚合视图（如生产线）。比 equipment 多了 output / income / efficiency（与生产相关）。对应 myems-web 的"组合设备数据（Combined Equipment Data）"菜单。


| 工具                                         | myems-web 对应菜单                              | 参数（除通用外）                                                                 | 端点                                         |
| ------------------------------------------ | ------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------ |
| `combined_equipment_dashboard`             | 组合设备数据 → Dashboard（总览）                      | 仅时间范围（useruuid 自动注入）                                                     | `/reports/combinedequipmentdashboard`      |
| `combined_equipment_energy_category`       | 组合设备数据 → Energy Category Data（能耗分类）        | —                                                                        | `/reports/combinedequipmentenergycategory` |
| `combined_equipment_energy_category_by_id` | 同上（按指定分类过滤）                                 | `energy_category_id`                                                     | `/reports/combinedequipmentenergycategory` |
| `combined_equipment_energy_item`           | 组合设备数据 → Energy Item Data（能耗分项）            | —                                                                        | `/reports/combinedequipmentenergyitem`     |
| `combined_equipment_energy_item_by_id`     | 同上（按指定分项过滤）                                 | `energy_category_id`                                                     | `/reports/combinedequipmentenergyitem`     |
| `combined_equipment_carbon`                | 组合设备数据 → Carbon（碳排放）                       | —                                                                        | `/reports/combinedequipmentcarbon`         |
| `combined_equipment_carbon_by_id`          | 同上（按指定分类过滤）                                 | `energy_category_id`                                                     | `/reports/combinedequipmentcarbon`         |
| `combined_equipment_cost`                  | 组合设备数据 → Cost（费用）                          | —                                                                        | `/reports/combinedequipmentcost`           |
| `combined_equipment_cost_by_id`            | 同上（按指定分类过滤）                                 | `energy_category_id`                                                     | `/reports/combinedequipmentcost`           |
| `combined_equipment_output`                | 组合设备数据 → Output（产出）                        | —                                                                        | `/reports/combinedequipmentoutput`         |
| `combined_equipment_income`                | 组合设备数据 → Income（收入）                        | —                                                                        | `/reports/combinedequipmentincome`         |
| `combined_equipment_efficiency`            | 组合设备数据 → Efficiency（能效）                    | —                                                                        | `/reports/combinedequipmentefficiency`     |
| `combined_equipment_load`                  | 组合设备数据 → Load（负荷）                          | —                                                                        | `/reports/combinedequipmentload`           |
| `combined_equipment_statistics`            | 组合设备数据 → Statistics（统计）                    | —                                                                        | `/reports/combinedequipmentstatistics`     |
| `combined_equipment_saving`                | 组合设备数据 → Saving（节约）                        | —                                                                        | `/reports/combinedequipmentsaving`         |
| `combined_equipment_plan`                  | 组合设备数据 → Plan（计划）                          | —                                                                        | `/reports/combinedequipmentplan`           |
| `combined_equipment_prediction`            | 组合设备数据 → Prediction（预测）                    | —                                                                        | `/reports/combinedequipmentprediction`     |
| `combined_equipment_batch`                 | 组合设备数据 → Batch Analysis（批量分析）              | `space_id`、无 period_type                                                 | `/reports/combinedequipmentbatch`          |
| `combined_equipment_comparison`            | 组合设备数据 → Combined Equipment Comparison（对比） | `combined_equipment_id_1`、`combined_equipment_id_2`、`energy_category_id` | `/reports/combinedequipmentcomparison`     |


---



### 跨实体工具

以下工具不属于任何特定实体，是横切的：

#### 实时点位监控（1 个）

对应 myems-web 中没有独立页面——myems-web 的实时监控按表/传感器查，不按点位查。这个工具填补了"查询所有点位最新值"的空白。


| 工具               | 参数                       | 端点                       |
| ---------------- | ------------------------ | ------------------------ |
| `point_realtime` | 可选 `data_source_ids`（列表） | `/reports/pointrealtime` |


返回所有点位（或指定数据源下）的最新值扁平数组。无 period_type、无时间范围。

#### 主数据查询（33 个）

对应 myems-admin 的各列表页。这些工具让 AI 能查到实体 ID，再调分析类工具。


| 工具模式                                                                                              | myems-admin 对应页面                |
| ------------------------------------------------------------------------------------------------- | ------------------------------- |
| `list_spaces` / `get_space_by_id` / `get_space_tree` / `get_space_meters` / `get_space_equipment` | 空间管理（含层级树、关联表/设备）              |
| `list_meters` / `get_meter_by_id`                                                                 | 表管理                            |
| `list_virtual_meters` / `get_virtual_meter_by_id`                                                 | 虚拟表管理                          |
| `list_offline_meters`                                                                             | 离线表管理                          |
| `list_equipment` / `get_equipment_by_id`                                                          | 设备管理                            |
| `list_combined_equipment`                                                                         | 组合设备管理                          |
| `list_tenants` / `get_tenant_by_id`                                                               | 租户管理                            |
| `list_shopfloors` / `list_stores`                                                                 | 车间 / 门店管理                       |
| `list_energy_categories` / `get_energy_category_by_id` / `list_energy_items`                      | 能耗分类与分项管理                       |
| `list_cost_centers` / `get_cost_center_by_id`                                                     | 成本中心管理                          |
| `list_tariffs` / `get_tariff_by_id`                                                               | 费率管理                            |
| `list_emission_factors`                                                                           | 排放因子管理                          |
| `list_data_sources` / `list_points` / `list_sensors` / `list_gateways`                            | 数据源 / 点位 / 传感器 / 网关管理          |
| `list_working_calendars` / `list_timezones` / `list_contacts`                                     | 工作日历 / 时区 / 联系人管理              |
| `list_tenant_types` / `list_store_types`                                                          | 租户类型 / 门店类型枚举                   |




#### 历史数据（直连 DB，3 个）

myems-web 和 myems-admin 都没有"按点位 ID 查历史值"的页面，myems-api 也没有公开端点。这 3 个工具直连 `myems_historical_db`，填补了这个空白。


| 工具                         | 用途        |
| -------------------------- | --------- |
| `query_point_values`       | 查询单个点位历史值 |
| `query_point_latest_value` | 查询点位最新值   |
| `query_point_values_batch` | 批量查询多个点位  |


#### 管理操作（只读模式下禁用，11 个）

对应 myems-admin 的增删改表单页面。


| 工具                                               | myems-admin 对应页面         |
| ------------------------------------------------ | ------------------------ |
| `create_space` / `update_space` / `delete_space` | 空间管理 → 新建/编辑/删除空间       |
| `create_meter` / `update_meter` / `delete_meter` | 表管理 → 新建/编辑/删除表       |
| `create_equipment` / `delete_equipment`          | 设备管理 → 新建/删除设备（暂无更新工具）  |
| `create_tenant` / `delete_tenant`                | 租户管理 → 新建/删除租户（暂无更新工具）  |




## 设计要点



### 鉴权策略

- **查询工具**：API-KEY 头部（来自 `MYEMS_API_KEY`）
- **管理工具**（创建/更新/删除）：USER-UUID + TOKEN 头部（来自管理员 session，懒触发 + 失败自动重试，管理员 session 在第一次调用管理工具时自动登录，缓存 8 小时）
- **混合鉴权**：少数查询端点用 `admin_control` 而非 `api_key_control`（`/spaces/tree`、`/datasources`、`/points`、`/gateways`），MCP 检测到 400 INVALID_USER_UUID 会自动用管理员 session 重试
- **useruuid 注入**：5 个 dashboard 端点（equipment/tenant/store/shopfloor/combined_equipment）需要 `useruuid` 查询参数（不是头部），MCP 自动调用 `get_user_uuid()` 注入



### 时间格式处理

myems-api 严格要求 `%Y-%m-%dT%H:%M:%S` 格式（拒绝 date-only 字符串如 `2026-07-01`）。`api_client._normalize_params` 对所有字符串参数调用 `_format_dt_local`，自动将 ISO 字符串（含 date-only）解析并重新格式化。非日期字符串原样透传。

### Session 失败重试

myems-api 的 `admin_control` 用三种状态码表示 session 失败，MCP 都会自动重新登录并重试一次（管理员 session 失效时的自愈机制）：


| HTTP 状态 | 错误描述                              | 含义                                            |
| ------- | --------------------------------- | --------------------------------------------- |
| 401     | 通用未授权                             | 罕见，理论上的鉴权失败                                   |
| 404     | `ADMINISTRATOR_SESSION_NOT_FOUND` | token 不在 `tbl_sessions`（被撤销 / 缓存损坏 / 服务器重启清表） |
| 400     | `ADMINISTRATOR_SESSION_TIMEOUT`   | session 已过期（超过 8h）                            |


连续触发同一种错误，说明 `MYEMS_ADMIN_ACCOUNT` 或 `MYEMS_ADMIN_PASSWORD` 配错、账号被禁用、或账号不是管理员（`is_admin=0`）。myems-api 把密码以**明文**发送（服务器端用每个用户的盐做 sha512），MCP 无法预先哈希。

### 创建空间时绕开 PUT 校验

myems-api 的 PUT `/spaces/{id}` 强制要求 `parent_space_id > 0`（POST 不校验，允许 None）。若创建时不传 `parent_space_id`，DB 存 None，后续 PUT 必 400。MCP 已绕开：`create_space` 默认 `parent_space_id=1`（根空间，与 myems-admin 一致）；`update_space` 在 fetch+merge+PUT 时若发现 existing parent 是 None 也兜底设为 1。

### 6 种响应形状

`_analysis_helpers.py` 内的 6 类 helper 对应 myems-api 的 6 种响应形状：

1. **单分类时序**（meter/virtual_meter/offline_meter × energy/carbon/cost）— `{reporting_period: {total_in_category, timestamps[], values[]}}`
2. **多分类时序**（space/equipment 等 × energycategory/energyitem/carbon/cost）— `{reporting_period: {names[], energy_category_ids[], units[], subtotals[], timestamps[2D], values[2D]}}`
3. **并行数组**（metertrend, powerquality）— `{reporting_period: {names[], timestamps[2D], values[2D]}}`，无 totals
4. **实时**（meterrealtime）— `{energy_value: {name, timestamps[], values[]}, parameters: {...}}`
5. **扁平列表**（metertracking, equipmenttracking, meterbatch, equipmentbatch, pointrealtime）— `meters[]` / `equipments[]` / 纯数组，无 reporting_period 包装
6. **子表平衡**（metersubmetersbalance）— `{reporting_period: {master_meter_consumption_in_category, submeters_consumption_in_category, difference_in_category, percentage_difference, timestamps[], difference_values[]}}`



## 常见问题

**Q: 启动时提示 myems-api unreachable？**
A: 先确认 `myems-api` 已在 `MYEMS_API_BASE_URL` 上运行（`curl http://127.0.0.1:8000/version`）。然后检查 `.env` 中的 URL 是否正确、防火墙是否放行 8000 端口。如果是远程部署，可能需要 SSH 隧道（参考 `ssh_tunnel.py`）。

**Q: 启动时报** `httpx` **版本冲突？**
A: `requirements.txt` 要求 `httpx>=0.27`。旧版 0.13.x 因 `Client.request()` 不支持 `content=` 参数会报错。运行 `pip install "httpx>=0.27"` 升级即可。`googletrans 4.0.0rc1` 强依赖 `httpx==0.13.3`，若同环境装了 googletrans 会冲突，建议给 MCP 单独建 venv：

```bash
python -m venv .venv --system-site-packages
.venv\Scripts\pip install "httpx>=0.27" "mcp>=1.6.0,<2.0.0"
```

**Q: 如何切换为只读模式？**
A: `.env` 中设 `IS_READ_ONLY=true`。所有管理工具（创建/更新/删除）会在发起 HTTP 请求前直接报错拒绝，不会触发管理员 session 登录（11 个管理工具全部阻断，`_session` 保持 None）。

**Q: 历史工具为何要直连数据库？**
A: myems-api 没有点位 ID + 时间范围查询历史时序的公开 HTTP 端点。`core/utilities.py::query_point_values_batch` 是内部函数，只被实体键报告（如 `/reports/metertrend`）调用。myems-web 的历史趋势面板也全部按 meterid/sensorid 查询。所以这 3 个工具只能直连 `historical_db`，其他 183 个工具全部走 API。

**Q: 修改代码后需要重启吗？**
A: 需要重启 MCP 服务器（或重启客户端以使 MCP 服务器重新加载）。

**Q: 删除根空间（id=1）会被拒绝？**
A: 是的，`delete_space(1)` 直接抛 `MyEMSValidationError`。MCP 侧客户端校验——myems-api 自己也会拒绝（根空间不能删，有子空间的空间也不能删）。

**Q: 工具调用报 404 NOT_FOUND？**
A: 表示 myems-api 数据库中没有该实体 ID。先用对应的 `list_*` 工具查实际存在的 ID，再用真实 ID 调用分析工具。

## 已知限制

- **meter_comparison 需两个不同 ID**：DB 只有 1 个 meter 时传 `(1, 1)` 可工作（计算与自身的差值）
- **space_comparison 500**：当两个 space ID 任一不存在时，myems-api 返回 500（不是 404）。这是上游 API bug，MCP 透传错误信息
- **MCP SDK 版本固定**：必须用 mcp 1.x（`<2.0.0`），SDK 2.0 移除了 `FastMCP` 编程接口
- **create_tenant 需要 unlink 才能 delete**：`create_tenant` 必须传 `space_id`（必填），绑定后 `delete_tenant` 会报 `THERE_IS_RELATION_WITH_SPACES`，需先调 `DELETE /spaces/{space_id}/tenants/{tenant_id}` 解绑



## 许可证

本项目基于 MyEMS（[https://myems.io）开发，遵循](https://myems.io）开发，遵循) MyEMS 的许可协议。