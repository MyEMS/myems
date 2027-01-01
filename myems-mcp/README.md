# MyEMS MCP Server

Chinese version: [README_CN.md](README_CN.md)

MCP (Model Context Protocol) server for the MyEMS energy management system. AI assistants can query MyEMS energy data in natural language, without calling myems-api by hand.

## Overview

- **173 tools** covering all 22 analysis types in the classic myems-web analysis menus
- **Organized by entity**: 9 entities (space / equipment / meter / virtual_meter / offline_meter / tenant / store / shopfloor / combined_equipment), each with its own tool set that maps one-to-one to myems-web navigation
- **HTTP forwarding**: all business logic (aggregation, tariffs, currency conversion) lives in myems-api; MCP does not reimplement it
- **Direct DB exception**: 3 historical point tools connect directly to `myems_historical_db` (myems-api has no public endpoint for point time-series queries)
- **Read-only analysis**: every tool is a read-only query, authenticated with a shared API-KEY, and performs no write operations

Compatible with any MCP-capable client: Trae, WorkBuddy, Cursor, Cline, Continue, Cherry Studio, and other AI development tools (setup for Chinese-market tools is covered in "Integrating with AI Tools" below).

## Architecture

```
┌─────────────────┐         stdio          ┌──────────────────┐    HTTP (API-KEY)  ┌────────────┐
│   MCP Client    │ ◄──────────────────► │  myems-mcp-server │ ─────────────────► │ myems-api  │
│  (Trae/Cursor)  │                        │  (FastMCP, stdio) │                    │ (Falcon)   │
└─────────────────┘                        └──────────────────┘                    └─────┬──────┘
                                                      │                                    │
                                                      │ SQL (3 historical point tools only)│ SQL
                                                      ▼                                    ▼
                                             ┌──────────────────┐                ┌────────────────┐
                                             │ myems_historical │                │ MySQL 12 DBs   │
                                             │ _db (direct)     │                └────────────────┘
                                             └──────────────────┘
```

## stdio transport

**stdio** stands for standard input / standard output. Every process starts with these three default channels:

| Name | Abbreviation | Role in this service |
| --- | --- | --- |
| Standard input | stdin | The MCP client writes JSON-RPC requests here |
| Standard output | stdout | The MCP server writes JSON-RPC responses here |
| Standard error | stderr | Startup logs and errors go here, so they stay separate from protocol data |

An MCP client (Trae, Cursor, and similar tools) starts `python main.py` or `docker run -i ...` as a local child process, then exchanges messages over that process stdin / stdout. On success you will see:

```
Server ready. Use stdio transport to communicate.
```

This service does not listen on any port, so there is no `-p` port mapping, and the container cannot be left running in the background with `-d`. Container runs must include `-i` so stdin stays connected.

## Where it runs

The MCP client and myems-mcp must run on the same computer. stdio talks over the local process standard input/output, so the client starts the server process on that machine.

myems-api and MySQL can run on other machines, as long as myems-mcp can reach them over the network. For example, Cursor on a laptop can start local myems-mcp, while `.env` sets `MYEMS_API_BASE_URL` to the myems-api address on a server.



## Features

Tools are grouped by 9 entities, each with its own tool set (aligned with myems-web navigation). There are also cross-entity master-data queries and historical point tools.


| Category                    | Tools | Description                                                                                          |
| --------------------------- | ----- | ---------------------------------------------------------------------------------------------------- |
| Space                       | 21    | Dashboard, energy category/item, carbon, cost, output/income/efficiency, load/statistics, saving/plan/prediction, comparison, production, environment monitor |
| Equipment                   | 20    | Dashboard, energy category/item, carbon, cost, output/income/efficiency, load/statistics, saving/plan/prediction, batch, tracking, comparison |
| Meter                       | 14    | Dashboard, energy category, carbon, cost, saving/plan/prediction, batch, comparison, tracking, realtime, trend, power quality, submeters balance |
| Virtual Meter               | 8     | Energy category, carbon, cost, saving/plan/prediction, batch, comparison                             |
| Offline Meter               | 7     | Energy category, carbon, cost, saving/plan/prediction, batch                                         |
| Tenant                      | 17    | Dashboard, energy category/item, carbon, cost, load/statistics, saving/plan/prediction, batch, comparison, bill |
| Store                       | 16    | Dashboard, energy category/item, carbon, cost, load/statistics, saving/plan/prediction, batch, comparison |
| Shopfloor                   | 16    | Same as Store                                                                                        |
| Combined Equipment          | 19    | Dashboard, energy category/item, carbon, cost, output/income/efficiency, load/statistics, saving/plan/prediction, batch, comparison |
| Master data queries         | 31    | Spaces, meters, equipment, tenants, energy categories, tariffs, emission factors, and more           |
| Historical points (direct DB) | 3   | Historical and latest point values                                                                   |
| Realtime point monitor      | 1     | Latest values for all points                                                                         |


**173 tools in total.**

## Requirements

- Python 3.11+ (when using Docker, the host only needs Docker; a separate Python install is not required)
- A running myems-api (listens on 127.0.0.1:8000 by default; source is in the `myems-api` directory of the same repository)
- MySQL 8.0+ (direct connections only to `myems_system_db` and `myems_historical_db`; myems-api accesses the rest)
- An API key created in myems-admin (used by every tool for authentication; default validity is 1 year)



## Project Structure

```
myems-mcp/
├── .env                       # API + DB connection config (create locally)
├── .env.example               # Config template
├── .dockerignore              # Docker build ignore rules
├── Dockerfile                 # Docker image build file
├── pyproject.toml             # Project metadata
├── requirements.txt           # Python dependencies
├── README.md                  # Documentation
│
├── main.py                    # Entry point (registers 25 modules, 173 tools)
├── config.py                  # Config loading
├── db.py                      # Direct MySQL access (system_db + historical_db only)
├── api_client.py              # HTTP client (API-KEY auth + useruuid injection)
├── exceptions.py              # MyEMS exception types
│
├── tools/                     # MCP tool implementations
│   ├── _analysis_helpers.py   # Shared helpers: 6 response shapes
│   ├── master_data.py         # Master data queries (31)
│   ├── historical.py          # Historical points (3, direct DB)
│   ├── energy_category.py     # Energy category (15)
│   ├── energy_item.py         # Energy item (12)
│   ├── carbon.py              # Carbon (15)
│   ├── cost.py                # Cost (15)
│   ├── dashboard.py           # Dashboard (7)
│   ├── output.py              # Output (3)
│   ├── income.py              # Income (3)
│   ├── efficiency.py          # Efficiency (3)
│   ├── load.py                # Load (6)
│   ├── statistics.py          # Statistics (6)
│   ├── saving.py              # Saving (9)
│   ├── plan.py                # Plan (9)
│   ├── prediction.py          # Prediction (9)
│   ├── batch.py               # Batch analysis (8)
│   ├── comparison.py          # Comparison (8)
│   ├── tracking.py            # Tracking (2)
│   ├── realtime_monitor.py    # Realtime monitor (2)
│   ├── trend.py               # Trend (1)
│   ├── power_quality.py       # Power quality (1)
│   ├── submeters_balance.py   # Submeters balance (1)
│   ├── bill.py                # Tenant bill (1)
│   ├── production.py          # Production (2)
│   └── environment_monitor.py # Environment monitor (1)
│
└── utils/
    ├── time_utils.py          # Timezone conversion, period_type validation
    └── serialization.py       # JSON serialization
```

> `myems-mcp` lives at the MyEMS repository root. Run it from that directory; the entry point is `main.py`.

> Source modules are organized by the 22 analysis types (one file per analysis type) for maintainability. The "Available Tools" section below is grouped by entity for easier lookup.



## Quick Start



### 1. Install dependencies

```bash
cd myems-mcp            # this directory
pip install -r requirements.txt
```

> **MCP SDK version**: this project pins `mcp>=1.6.0,<2.0.0`. SDK 2.0 is a breaking rewrite that removed the `FastMCP` programming interface used here. Isolate with a venv:
>
> ```bash
> python -m venv .venv --system-site-packages
> .venv\Scripts\pip install "mcp>=1.6.0,<2.0.0"
> ```
>
> When integrating with an AI tool, point `command` at that venv's Python (for example `/path/to/myems/myems-mcp/.venv/Scripts/python.exe`).



### 2. Create an API key (one-time)

1. Sign in to `myems-admin` in a browser (default `http://127.0.0.1:8080`)
2. Go to **User Management → API Keys**
3. Click **Create**; the default validity is 1 year
4. Copy the generated token into `MYEMS_API_KEY` in `.env`

Every tool (master_data, the 22 analysis-type modules, and the historical point module) authenticates with this API-KEY header. A few dashboard endpoints (equipment/tenant/store/shopfloor/combined_equipment) also need a `useruuid` query parameter, read from `MYEMS_USER_UUID` in `.env`.

### 3. Configure .env

```bash
cp .env.example .env
```

```ini
# myems-api connection
MYEMS_API_BASE_URL=http://127.0.0.1:8000
MYEMS_API_KEY=<token copied above>
MYEMS_USER_UUID=<user UUID; needed only by the 5 useruuid dashboards>
MYEMS_API_TIMEOUT=30.0

# Direct MySQL (used only by the 3 historical tools)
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

# General
UTC_OFFSET=+08:00
CURRENCY_UNIT=CNY
```

> `.env` is always loaded from the `myems-mcp` directory, independent of the working directory the client uses to start the process. You can find `MYEMS_USER_UUID` in myems-admin under **User Management → User List**. If it is left empty, only those 5 dashboard tools are unavailable; the rest keep working.



### 4. Start myems-api

```bash
cd myems-api
python app.py
# listens on 127.0.0.1:8000
```

Verify the API is reachable:

```bash
curl -H "API-KEY: <token>" http://127.0.0.1:8000/spaces
```



### 5. Start the MCP server

```bash
cd myems-mcp
python main.py
```

Output:

```
Starting MyEMS MCP Server...
API base URL: http://127.0.0.1:8000
API key configured: True
User UUID configured: True
Registered 25 tool modules
Server ready. Use stdio transport to communicate.
```



## Install with Docker

This service talks to MCP clients over stdio. The client starts the container on demand. Do not run the container in the background with `-d`.

### 1. Prepare .env

```bash
cd myems-mcp
cp .env.example .env
```

Fill in `MYEMS_API_KEY` and the database passwords. Inside the container, `127.0.0.1` refers to the container itself. If myems-api and MySQL run on the host, point these settings at an address the container can reach:

- Docker Desktop (macOS / Windows): `host.docker.internal`
- Linux: the host LAN IP, or `host.docker.internal` (add `--add-host=host.docker.internal:host-gateway` when you run the container)

```ini
MYEMS_API_BASE_URL=http://host.docker.internal:8000
MYEMS_SYSTEM_DB_HOST=host.docker.internal
MYEMS_HISTORICAL_DB_HOST=host.docker.internal
```

If myems-api also runs in Docker, attach both containers to the same network and set `MYEMS_API_BASE_URL` to `http://myems-api:8000`. If MySQL also runs in Docker, set the database hosts to the matching container or service name.

### 2. Build the image

```bash
cd myems-mcp
docker build -t myems/myems-mcp .
```

To build for another Linux architecture, use buildx and set `--platform` to `linux/amd64` or `linux/arm64`. Add `--load` so the image is available to `docker save` and `docker run` on this machine. `--load` works with one platform at a time.

```bash
docker buildx build --platform=linux/amd64 --load -t myems/myems-mcp .
```

You can also pull a published image from Docker Hub:

```bash
docker pull myems/myems-mcp:latest
```

### 3. Export and import the image (optional)

To migrate the image to another computer:

```bash
docker save --output myems-mcp.tar myems/myems-mcp
```

On Linux:

```bash
docker load --input ./myems-mcp.tar
```

On Windows:

```bash
docker load --input .\myems-mcp.tar
```

### 4. Run the container

On Linux / macOS:

```bash
docker run -i --rm \
  --add-host=host.docker.internal:host-gateway \
  -v /path/to/myems/myems-mcp/.env:/app/.env:ro \
  myems/myems-mcp
```

On Windows:

```bash
docker run -i --rm ^
  -v c:\myems\myems-mcp\.env:/app/.env:ro ^
  myems/myems-mcp
```

- `-i` keeps stdin open for MCP JSON-RPC
- `--rm` removes the container after the client disconnects
- `-v` bind-mounts the host `.env` to `/app/.env` as read-only. The image `WORKDIR` is `/app`, and that container path cannot be changed
- Do not add `-t`; a pseudo-TTY interferes with the stdio protocol
- Do not add `-d`; a detached container cannot talk to the MCP client over stdio

You can also skip the `.env` mount and pass environment variables:

```bash
docker run -i --rm \
  --add-host=host.docker.internal:host-gateway \
  -e MYEMS_API_BASE_URL=http://host.docker.internal:8000 \
  -e MYEMS_API_KEY=your_api_key \
  -e MYEMS_USER_UUID=your_user_uuid \
  -e MYEMS_SYSTEM_DB_HOST=host.docker.internal \
  -e MYEMS_SYSTEM_DB_PASSWORD=your_password \
  -e MYEMS_HISTORICAL_DB_HOST=host.docker.internal \
  -e MYEMS_HISTORICAL_DB_PASSWORD=your_password \
  myems/myems-mcp
```

On success, logs are written to stderr:

```
Starting MyEMS MCP Server...
API base URL: http://host.docker.internal:8000
API key configured: True
User UUID configured: True
Registered 25 tool modules
Server ready. Use stdio transport to communicate.
```

After you change `.env`, reconnect the MCP client to load the new settings.

### 5. Use the Docker image from an AI tool

Point the MCP client at `docker run`. Linux example:

```json
{
  "mcpServers": {
    "myems": {
      "command": "docker",
      "args": [
        "run",
        "-i",
        "--rm",
        "--add-host=host.docker.internal:host-gateway",
        "-v",
        "/path/to/myems/myems-mcp/.env:/app/.env:ro",
        "myems/myems-mcp"
      ]
    }
  }
}
```

Docker Desktop on macOS / Windows already provides `host.docker.internal`, so `--add-host=host.docker.internal:host-gateway` can be omitted. On Windows, write the mount path as `c:/myems/myems-mcp/.env:/app/.env:ro`.



## Integrating with AI Tools

This project is a standard stdio MCP server and works with any MCP-capable client. The generic config format is below (replace the paths with your own):

```json
{
  "mcpServers": {
    "myems": {
      "command": "python",
      "args": ["/path/to/myems/myems-mcp/main.py"],
      "cwd": "/path/to/myems/myems-mcp"
    }
  }
}
```

To use the Docker image, see "Use the Docker image from an AI tool" above.

### Trae

In Trae, open **Settings → MCP → Add Server**, choose manual configuration, and paste the JSON above; or edit `.trae/mcp.json` in the project and write the same `mcpServers` config.

### WorkBuddy

Open **Settings → MCP Servers → Add** (choose stdio), or edit `~/.workbuddy/mcp.json` in the user directory and add:

```json
{
  "mcpServers": {
    "myems": {
      "type": "stdio",
      "command": "python",
      "args": ["/path/to/myems/myems-mcp/main.py"],
      "env": {
        "PYTHONIOENCODING": "utf-8"
      }
    }
  }
}
```

Save, then reload WorkBuddy (or reconnect from the MCP panel). When `type` is `stdio`, WorkBuddy launches `main.py` as a child process. The directory of the entry script is added to the module search path automatically, so `cwd` and `PYTHONPATH` do not need to be set.

### Cursor

Create `.cursor/mcp.json` in the project root (or edit the global `~/.cursor/mcp.json`), write the `mcpServers` config above, then confirm that `myems` is enabled under **Settings → MCP**.

### Cline / Continue (VS Code)

- **Cline**: open the Cline panel → **MCP Servers** → **Configure MCP Servers**, and paste the same `mcpServers` config into `cline_mcp_settings.json`.
- **Continue**: add `myems` under the `mcpServers` node in `config.json`, save, and reload the window.

### Cherry Studio

**Settings → MCP Servers → Add**, set the type to `stdio`, the command to `python`, the arguments to `/path/to/myems/myems-mcp/main.py`, and the working directory to `/path/to/myems/myems-mcp`.

> On Windows, if `python` is not on PATH, set `command` to the absolute path of Python (for example `C:/Python311/python.exe`), or point it at `.venv/Scripts/python.exe`.



## Usage Examples

Describe the request in natural language; the AI selects the right tools automatically.

**Space:**

> "Query last month's electricity consumption for headquarters, broken down by energy category"
> "July statistics summary for Space 1"
> "Carbon emission data for headquarters"
> "Production output of all products under Space 1"
> "Environment data from Sensor 1 for the last hour"

**Equipment:**

> "Dashboard overview for Equipment 1"
> "Efficiency analysis for Equipment 1 in July"
> "Tracking records for all equipment under Space 1"
> "Compare electricity consumption of Equipment 1 and Equipment 2"

**Meter:**

> "Realtime reading of Meter 1"
> "Trend of Meter 1 over the last week"
> "Power quality data for Meter 1"
> "Balance analysis between Meter 1 and its submeters"
> "Batch analysis of all meters under Space 1"

**Tenant:**

> "Electricity bill for Tenant 1 in July"
> "Carbon emission data for Tenant 1"
> "Saving analysis for Tenant 1"

**Master data:**

> "List all spaces"
> "Details of Space 1"
> "Space tree structure"



## Output Shape

### What the user sees vs. what the tool returns

The end user chatting with the AI sees **natural language**, not JSON. The JSON returned by MCP tools is intermediate data for the AI, which then produces a readable natural-language answer from it.

Flow:

```
User: "How much electricity did Meter 1 use last month?"
   ↓
AI selects tool meter_energy_category(meter_id=1, period_type=monthly, ...)
   ↓
MCP tool returns JSON:
   {
     "meter_id": 1,
     "total": 1234.56,
     "data": [{"start_datetime_utc": "2026-07-01T00:00:00", "actual_value": 78.9}, ...]
   }
   ↓
AI reads the JSON and replies in natural language:
   "Meter 1 used 1234.56 kWh in total last month. Consumption was lowest on
    July 1 (78.9 kWh) and peaked on July 15 (85.3 kWh). Overall variation was
    modest, with a daily average of about 39.8 kWh."
```

The "tool return shape" notes below are for developers (troubleshooting, extending tools, or understanding internal structure). End users do not need them.

### Tool return shape (developer reference)

Time-series tools (energy/carbon/cost/saving/plan/prediction, and similar) return a simplified shape by default:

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

Multi-category entities return a `{energy_categories: {<cat_id>: {...}}}` dictionary; energy items return a `{energy_items: {<item_id>: {...}}}` dictionary; flat-list tools (tracking/batch) return `{meters: [...]}` or `{equipments: [...]}`; realtime tools return `{meter_name, data, parameters}`.

Pass `return_raw=true` to get the original myems-api response (including fields such as `base_period`, `reporting_period`, and `parameters`; `excel_bytes_base64` is omitted because the request sends `quickmode=true`). Master-data tools already return the original API JSON and have no `return_raw` parameter.

## Configuration


| Setting                             | Description                                                                                          | Default                 |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------- |
| `MYEMS_API_BASE_URL`                | myems-api base URL. Do not use `127.0.0.1` when the container must reach a service on the host         | `http://127.0.0.1:8000` |
| `MYEMS_API_KEY`                     | API key (authenticates all tools; valid for 1 year)                                                  | empty                   |
| `MYEMS_USER_UUID`                   | User UUID, used by the 5 useruuid dashboards                                                         | empty                   |
| `MYEMS_API_TIMEOUT`                 | HTTP call timeout (seconds)                                                                          | `30.0`                  |
| `MYEMS_SYSTEM_DB_HOST/PORT/...`     | Direct system DB connection (point metadata)                                                         | local defaults          |
| `MYEMS_HISTORICAL_DB_HOST/PORT/...` | Direct historical DB connection (point time-series)                                                  | local defaults          |
| `UTC_OFFSET`                        | Site timezone offset                                                                                 | `+08:00`                |
| `CURRENCY_UNIT`                     | Field naming/description for cost results (amounts and currency come from myems-api; keep them aligned) | `CNY`                   |




## Available Tools

> The AI calls tools automatically from natural-language requests; you do not need to name a tool. The sections below are grouped by the 9 entities. Each group lists every tool for that entity, matching the myems-web navigation structure. The "myems-web equivalent" column names the myems-web menu or page that the tool corresponds to, so users familiar with myems-web can map quickly.

Common parameters:

- `{entity}_id` — entity ID (for example `space_id`, `meter_id`)
- `start_datetime` **/** `end_datetime` — ISO time range (`2026-07-01T00:00:00`; date-only values also work and are completed by MCP)
- `period_type` — aggregation granularity: `hourly` / `daily` / `weekly` / `monthly` / `yearly`
- `return_raw` — optional bool, default `false`; pass `true` to return the original API response

**Mapping to myems-web**:

- **Analysis tools**: map **one-to-one** to each entity's navigation menu in myems-web. For example, `space_energy_category` corresponds to the myems-web "Space Data → Energy Category Data" page.
- **`_by_id` variants**: the myems-web "Energy Category Data" page can select a specific category or show all. MCP splits this into two tools (for example `space_energy_category` for all categories, `space_energy_category_by_id` for a specified category) so the AI can call more precisely. The functionality is the same; only the interface granularity is finer.
- **Master data queries**: correspond to myems-admin list pages ("User Management → Spaces", and so on), so the AI can look up entity IDs before calling analysis tools.
- **Historical points**: neither myems-web nor myems-admin has a page that queries historical values by point ID, and myems-api has no public endpoint. These 3 tools connect directly to `myems_historical_db` to fill that gap.

---





### Space (21 tools)

Space is the core MyEMS entity and supports the most complete set of analysis types. In addition to the usual energy/carbon/cost analysis, it uniquely includes **output, income, efficiency, production, and environment monitor**. Corresponds to the myems-web "Space Data" menu.


| Tool                          | myems-web equivalent                    | Extra parameters (beyond the common set)           | Endpoint                           |
| ----------------------------- | --------------------------------------- | -------------------------------------------------- | ---------------------------------- |
| `space_dashboard`             | Space Data → Dashboard                  | —                                                  | `/reports/spacedashboard`          |
| `space_energy_category`       | Space Data → Energy Category Data       | —                                                  | `/reports/spaceenergycategory`     |
| `space_energy_category_by_id` | Same (filter by a specified category)   | `energy_category_id`                               | `/reports/spaceenergycategory`     |
| `space_energy_item`           | Space Data → Energy Item Data           | —                                                  | `/reports/spaceenergyitem`         |
| `space_energy_item_by_id`     | Same (filter by a specified item)       | `energy_category_id`                               | `/reports/spaceenergyitem`         |
| `space_carbon`                | Space Data → Carbon                     | —                                                  | `/reports/spacecarbon`             |
| `space_carbon_by_id`          | Same (filter by a specified category)   | `energy_category_id`                               | `/reports/spacecarbon`             |
| `space_cost`                  | Space Data → Cost                       | —                                                  | `/reports/spacecost`               |
| `space_cost_by_id`            | Same (filter by a specified category)   | `energy_category_id`                               | `/reports/spacecost`               |
| `space_output`                | Space Data → Output                     | —                                                  | `/reports/spaceoutput`             |
| `space_income`                | Space Data → Income                     | —                                                  | `/reports/spaceincome`             |
| `space_efficiency`            | Space Data → Efficiency                 | —                                                  | `/reports/spaceefficiency`         |
| `space_load`                  | Space Data → Load                       | —                                                  | `/reports/spaceload`               |
| `space_statistics`            | Space Data → Statistics                 | —                                                  | `/reports/spacestatistics`         |
| `space_saving`                | Space Data → Saving                     | —                                                  | `/reports/spacesaving`             |
| `space_plan`                  | Space Data → Plan                       | —                                                  | `/reports/spaceplan`               |
| `space_prediction`            | Space Data → Prediction                 | —                                                  | `/reports/spaceprediction`         |
| `space_comparison`            | Space Data → Space Comparison           | `space_id_1`, `space_id_2`, `energy_category_id`   | `/reports/spacecomparison`         |
| `space_production`            | Space Data → Space Production           | `product_id`, `base_start`, `base_end` (optional)  | `/reports/spaceproduction`         |
| `enter_production`            | Space Data → Enter Production (query)   | `product_id` (no period_type)                      | `/reports/enterproduction`         |
| `space_environment_monitor`   | Space Data → Environment Monitor        | `sensor_id`, `time_range` ('1h' / '24h')           | `/reports/spaceenvironmentmonitor` |


> Note: `space_environment_monitor` takes **sensor_id** (not space_id); call `list_sensors` first to find the ID. `enter_production` only queries daily production records that have already been entered (the POST write path on the myems-web entry page is not wrapped as an MCP tool).

---



### Equipment (20 tools)

Equipment is an energy-consuming unit under a space, and supports energy, output, tracking, and related analysis. **equipment_tracking** tracks how equipment energy use changes over a period. Corresponds to the myems-web "Equipment Data" menu.


| Tool                              | myems-web equivalent                      | Extra parameters (beyond the common set)                                     | Endpoint                           |
| --------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------- |
| `equipment_dashboard`             | Equipment Data → Dashboard                | Time range only (useruuid comes from MYEMS_USER_UUID; returns the dashboard for all equipment of that user) | `/reports/equipmentdashboard`      |
| `equipment_energy_category`       | Equipment Data → Energy Category Data     | —                                                                            | `/reports/equipmentenergycategory` |
| `equipment_energy_category_by_id` | Same (filter by a specified category)     | `energy_category_id`                                                         | `/reports/equipmentenergycategory` |
| `equipment_energy_item`           | Equipment Data → Energy Item Data         | —                                                                            | `/reports/equipmentenergyitem`     |
| `equipment_energy_item_by_id`     | Same (filter by a specified item)         | `energy_category_id`                                                         | `/reports/equipmentenergyitem`     |
| `equipment_carbon`                | Equipment Data → Carbon                   | —                                                                            | `/reports/equipmentcarbon`         |
| `equipment_carbon_by_id`          | Same (filter by a specified category)     | `energy_category_id`                                                         | `/reports/equipmentcarbon`         |
| `equipment_cost`                  | Equipment Data → Cost                     | —                                                                            | `/reports/equipmentcost`           |
| `equipment_cost_by_id`            | Same (filter by a specified category)     | `energy_category_id`                                                         | `/reports/equipmentcost`           |
| `equipment_output`                | Equipment Data → Output                   | —                                                                            | `/reports/equipmentoutput`         |
| `equipment_income`                | Equipment Data → Income                   | —                                                                            | `/reports/equipmentincome`         |
| `equipment_efficiency`            | Equipment Data → Efficiency               | —                                                                            | `/reports/equipmentefficiency`     |
| `equipment_load`                  | Equipment Data → Load                     | —                                                                            | `/reports/equipmentload`           |
| `equipment_statistics`            | Equipment Data → Statistics               | —                                                                            | `/reports/equipmentstatistics`     |
| `equipment_saving`                | Equipment Data → Saving                   | —                                                                            | `/reports/equipmentsaving`         |
| `equipment_plan`                  | Equipment Data → Plan                     | —                                                                            | `/reports/equipmentplan`           |
| `equipment_prediction`            | Equipment Data → Prediction               | —                                                                            | `/reports/equipmentprediction`     |
| `equipment_batch`                 | Equipment Data → Batch Analysis           | `space_id` (**not equipment_id**), no period_type                            | `/reports/equipmentbatch`          |
| `equipment_tracking`              | Equipment Data → Equipment Tracking       | `space_id` (this parameter only; no time range)                              | `/reports/equipmenttracking`       |
| `equipment_comparison`            | Equipment Data → Equipment Comparison     | `equipment_id_1`, `equipment_id_2`, `energy_category_id`                     | `/reports/equipmentcomparison`     |


---



### Meter (14 tools)

A meter is a physical metering device bound to a single energy category. It uniquely includes **realtime monitor, trend analysis, power quality, and submeters balance**. **meter_dashboard** sits in the dashboard category, but its actual parameter is `space_id` (it aggregates all meters in a space, similar to tracking). Corresponds to the "Meter" submenu under the myems-web "Meter Data" menu.


| Tool                      | myems-web equivalent                              | Extra parameters (beyond the common set)                    | Endpoint                         |
| ------------------------- | ------------------------------------------------- | ----------------------------------------------------------- | -------------------------------- |
| `meter_dashboard`         | Meter Data → Meter Dashboard (aggregated by space)| `space_id`, `energy_category` ('all' or a category ID)      | `/reports/meterdashboard`        |
| `meter_energy_category`   | Meter Data → Meter Energy                         | —                                                           | `/reports/meterenergy`           |
| `meter_carbon`            | Meter Data → Meter Carbon                         | —                                                           | `/reports/metercarbon`           |
| `meter_cost`              | Meter Data → Meter Cost                           | —                                                           | `/reports/metercost`             |
| `meter_saving`            | Meter Data → Meter Saving                         | —                                                           | `/reports/metersaving`           |
| `meter_plan`              | Meter Data → Meter Plan                           | —                                                           | `/reports/meterplan`             |
| `meter_prediction`        | Meter Data → Meter Prediction                     | —                                                           | `/reports/meterprediction`       |
| `meter_batch`             | Meter Data → Meter Batch Analysis                 | `space_id` (**not meter_id**), no period_type               | `/reports/meterbatch`            |
| `meter_comparison`        | Meter Data → Meter Comparison                     | `meter_id_1`, `meter_id_2` (no energy_category_id needed)   | `/reports/metercomparison`       |
| `meter_tracking`          | Meter Data → Meter Tracking                       | `space_id`, `energy_category` ('all' or a category ID)      | `/reports/metertracking`         |
| `meter_realtime`          | Meter Data → Meter Realtime                       | `meter_id` only (no period_type, no time range)             | `/reports/meterrealtime`         |
| `meter_trend`             | Meter Data → Meter Trend                          | no period_type                                              | `/reports/metertrend`            |
| `meter_power_quality`     | Meter Data → Power Quality                        | no period_type                                              | `/reports/powerquality`          |
| `meter_submeters_balance` | Meter Data → Master Meter Submeters Balance       | —                                                           | `/reports/metersubmetersbalance` |


> Note: the `meter_power_quality` endpoint path is `/reports/powerquality` (no entity prefix), the only exception among all reports endpoints.

---



### Virtual Meter (8 tools)

A virtual meter is an aggregated view of multiple physical meters. It has fewer features than a physical meter: **no realtime monitor, trend, power quality, submeters balance, or tracking**. Corresponds to the "Virtual Meter" submenu under the myems-web "Meter Data" menu.


| Tool                            | myems-web equivalent                          | Extra parameters (beyond the common set)  | Endpoint                          |
| ------------------------------- | --------------------------------------------- | ----------------------------------------- | --------------------------------- |
| `virtual_meter_energy_category` | Meter Data → Virtual Meter Energy             | —                                         | `/reports/virtualmeterenergy`     |
| `virtual_meter_carbon`          | Meter Data → Virtual Meter Carbon             | —                                         | `/reports/virtualmetercarbon`     |
| `virtual_meter_cost`            | Meter Data → Virtual Meter Cost               | —                                         | `/reports/virtualmetercost`       |
| `virtual_meter_saving`          | Meter Data → Virtual Meter Saving             | —                                         | `/reports/virtualmetersaving`     |
| `virtual_meter_plan`            | Meter Data → Virtual Meter Plan               | —                                         | `/reports/virtualmeterplan`       |
| `virtual_meter_prediction`      | Meter Data → Virtual Meter Prediction         | —                                         | `/reports/virtualmeterprediction` |
| `virtual_meter_batch`           | Meter Data → Virtual Meter Batch Analysis     | `space_id`, no period_type                | `/reports/virtualmeterbatch`      |
| `virtual_meter_comparison`      | Meter Data → Virtual Meter Comparison         | `virtual_meter_id_1`, `virtual_meter_id_2`| `/reports/virtualmetercomparison` |


---



### Offline Meter (7 tools)

An offline meter is a manually entered metering device. It has the fewest features: **no comparison analysis** (the API does not provide it). Corresponds to the "Offline Meter" submenu under the myems-web "Meter Data" menu.


| Tool                            | myems-web equivalent                          | Extra parameters (beyond the common set) | Endpoint                          |
| ------------------------------- | --------------------------------------------- | ---------------------------------------- | --------------------------------- |
| `offline_meter_energy_category` | Meter Data → Offline Meter Energy             | —                                        | `/reports/offlinemeterenergy`     |
| `offline_meter_carbon`          | Meter Data → Offline Meter Carbon             | —                                        | `/reports/offlinemetercarbon`     |
| `offline_meter_cost`            | Meter Data → Offline Meter Cost               | —                                        | `/reports/offlinemetercost`       |
| `offline_meter_saving`          | Meter Data → Offline Meter Saving             | —                                        | `/reports/offlinemetersaving`     |
| `offline_meter_plan`            | Meter Data → Offline Meter Plan               | —                                        | `/reports/offlinemeterplan`       |
| `offline_meter_prediction`      | Meter Data → Offline Meter Prediction         | —                                        | `/reports/offlinemeterprediction` |
| `offline_meter_batch`           | Meter Data → Offline Meter Batch Analysis     | `space_id`, no period_type               | `/reports/offlinemeterbatch`      |


> Manual entry for offline meters corresponds to the myems-web "Offline Meter Input" page, which is a POST write endpoint. This MCP server is read-only analysis and does not wrap that feature.

---



### Tenant (17 tools)

A tenant is an independent billing unit inside a space, and uniquely includes **bill** analysis. Corresponds to the myems-web "Tenant Data" menu.


| Tool                           | myems-web equivalent                    | Extra parameters (beyond the common set)                           | Endpoint                        |
| ------------------------------ | --------------------------------------- | ------------------------------------------------------------------ | ------------------------------- |
| `tenant_dashboard`             | Tenant Data → Dashboard                 | Time range only (useruuid comes from MYEMS_USER_UUID)              | `/reports/tenantdashboard`      |
| `tenant_energy_category`       | Tenant Data → Energy Category Data      | —                                                                  | `/reports/tenantenergycategory` |
| `tenant_energy_category_by_id` | Same (filter by a specified category)   | `energy_category_id`                                               | `/reports/tenantenergycategory` |
| `tenant_energy_item`           | Tenant Data → Energy Item Data          | —                                                                  | `/reports/tenantenergyitem`     |
| `tenant_energy_item_by_id`     | Same (filter by a specified item)       | `energy_category_id`                                               | `/reports/tenantenergyitem`     |
| `tenant_carbon`                | Tenant Data → Carbon                    | —                                                                  | `/reports/tenantcarbon`         |
| `tenant_carbon_by_id`          | Same (filter by a specified category)   | `energy_category_id`                                               | `/reports/tenantcarbon`         |
| `tenant_cost`                  | Tenant Data → Cost                      | —                                                                  | `/reports/tenantcost`           |
| `tenant_cost_by_id`            | Same (filter by a specified category)   | `energy_category_id`                                               | `/reports/tenantcost`           |
| `tenant_load`                  | Tenant Data → Load                      | —                                                                  | `/reports/tenantload`           |
| `tenant_statistics`            | Tenant Data → Statistics                | —                                                                  | `/reports/tenantstatistics`     |
| `tenant_saving`                | Tenant Data → Saving                    | —                                                                  | `/reports/tenantsaving`         |
| `tenant_plan`                  | Tenant Data → Plan                      | —                                                                  | `/reports/tenantplan`           |
| `tenant_prediction`            | Tenant Data → Prediction                | —                                                                  | `/reports/tenantprediction`     |
| `tenant_batch`                 | Tenant Data → Batch Analysis            | `space_id`, no period_type                                         | `/reports/tenantbatch`          |
| `tenant_comparison`            | Tenant Data → Tenant Comparison         | `tenant_id_1`, `tenant_id_2`, `energy_category_id`                 | `/reports/tenantcomparison`     |
| `tenant_bill`                  | Tenant Data → Tenant Bill               | `tenant_id`, time range (period_type is hardcoded to daily in the API) | `/reports/tenantbill`           |


---



### Store (16 tools)

Corresponds to the myems-web "Store Data" menu.


| Tool                          | myems-web equivalent                    | Extra parameters (beyond the common set)         | Endpoint                       |
| ----------------------------- | --------------------------------------- | ------------------------------------------------ | ------------------------------ |
| `store_dashboard`             | Store Data → Dashboard                  | Time range only (useruuid comes from MYEMS_USER_UUID) | `/reports/storedashboard`      |
| `store_energy_category`       | Store Data → Energy Category Data       | —                                                | `/reports/storeenergycategory` |
| `store_energy_category_by_id` | Same (filter by a specified category)   | `energy_category_id`                             | `/reports/storeenergycategory` |
| `store_energy_item`           | Store Data → Energy Item Data           | —                                                | `/reports/storeenergyitem`     |
| `store_energy_item_by_id`     | Same (filter by a specified item)       | `energy_category_id`                             | `/reports/storeenergyitem`     |
| `store_carbon`                | Store Data → Carbon                     | —                                                | `/reports/storecarbon`         |
| `store_carbon_by_id`          | Same (filter by a specified category)   | `energy_category_id`                             | `/reports/storecarbon`         |
| `store_cost`                  | Store Data → Cost                       | —                                                | `/reports/storecost`           |
| `store_cost_by_id`            | Same (filter by a specified category)   | `energy_category_id`                             | `/reports/storecost`           |
| `store_load`                  | Store Data → Load                       | —                                                | `/reports/storeload`           |
| `store_statistics`            | Store Data → Statistics                 | —                                                | `/reports/storestatistics`     |
| `store_saving`                | Store Data → Saving                     | —                                                | `/reports/storesaving`         |
| `store_plan`                  | Store Data → Plan                       | —                                                | `/reports/storeplan`           |
| `store_prediction`            | Store Data → Prediction                 | —                                                | `/reports/storeprediction`     |
| `store_batch`                 | Store Data → Batch Analysis             | `space_id`, no period_type                       | `/reports/storebatch`          |
| `store_comparison`            | Store Data → Store Comparison           | `store_id_1`, `store_id_2`, `energy_category_id` | `/reports/storecomparison`     |


---



### Shopfloor (16 tools)

The tool set is identical to Store; only the entity type differs. Corresponds to the myems-web "Shopfloor Data" menu.


| Tool                              | myems-web equivalent                      | Extra parameters (beyond the common set)                 | Endpoint                           |
| --------------------------------- | ----------------------------------------- | -------------------------------------------------------- | ---------------------------------- |
| `shopfloor_dashboard`             | Shopfloor Data → Dashboard                | Time range only (useruuid comes from MYEMS_USER_UUID)    | `/reports/shopfloordashboard`      |
| `shopfloor_energy_category`       | Shopfloor Data → Energy Category Data     | —                                                        | `/reports/shopfloorenergycategory` |
| `shopfloor_energy_category_by_id` | Same (filter by a specified category)     | `energy_category_id`                                     | `/reports/shopfloorenergycategory` |
| `shopfloor_energy_item`           | Shopfloor Data → Energy Item Data         | —                                                        | `/reports/shopfloorenergyitem`     |
| `shopfloor_energy_item_by_id`     | Same (filter by a specified item)         | `energy_category_id`                                     | `/reports/shopfloorenergyitem`     |
| `shopfloor_carbon`                | Shopfloor Data → Carbon                   | —                                                        | `/reports/shopfloorcarbon`         |
| `shopfloor_carbon_by_id`          | Same (filter by a specified category)     | `energy_category_id`                                     | `/reports/shopfloorcarbon`         |
| `shopfloor_cost`                  | Shopfloor Data → Cost                     | —                                                        | `/reports/shopfloorcost`           |
| `shopfloor_cost_by_id`            | Same (filter by a specified category)     | `energy_category_id`                                     | `/reports/shopfloorcost`           |
| `shopfloor_load`                  | Shopfloor Data → Load                     | —                                                        | `/reports/shopfloorload`           |
| `shopfloor_statistics`            | Shopfloor Data → Statistics               | —                                                        | `/reports/shopfloorstatistics`     |
| `shopfloor_saving`                | Shopfloor Data → Saving                   | —                                                        | `/reports/shopfloorsaving`         |
| `shopfloor_plan`                  | Shopfloor Data → Plan                     | —                                                        | `/reports/shopfloorplan`           |
| `shopfloor_prediction`            | Shopfloor Data → Prediction               | —                                                        | `/reports/shopfloorprediction`     |
| `shopfloor_batch`                 | Shopfloor Data → Batch Analysis           | `space_id`, no period_type                               | `/reports/shopfloorbatch`          |
| `shopfloor_comparison`            | Shopfloor Data → Shopfloor Comparison     | `shopfloor_id_1`, `shopfloor_id_2`, `energy_category_id` | `/reports/shopfloorcomparison`     |


---



### Combined Equipment (19 tools)

Combined equipment is an aggregated view of multiple pieces of equipment (for example a production line). Compared with equipment, it also has output / income / efficiency (production-related). Corresponds to the myems-web "Combined Equipment Data" menu.


| Tool                                       | myems-web equivalent                          | Extra parameters (beyond the common set)                                   | Endpoint                                   |
| ------------------------------------------ | --------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------ |
| `combined_equipment_dashboard`             | Combined Equipment Data → Dashboard           | Time range only (useruuid comes from MYEMS_USER_UUID)                      | `/reports/combinedequipmentdashboard`      |
| `combined_equipment_energy_category`       | Combined Equipment Data → Energy Category Data| —                                                                          | `/reports/combinedequipmentenergycategory` |
| `combined_equipment_energy_category_by_id` | Same (filter by a specified category)         | `energy_category_id`                                                       | `/reports/combinedequipmentenergycategory` |
| `combined_equipment_energy_item`           | Combined Equipment Data → Energy Item Data    | —                                                                          | `/reports/combinedequipmentenergyitem`     |
| `combined_equipment_energy_item_by_id`     | Same (filter by a specified item)             | `energy_category_id`                                                       | `/reports/combinedequipmentenergyitem`     |
| `combined_equipment_carbon`                | Combined Equipment Data → Carbon              | —                                                                          | `/reports/combinedequipmentcarbon`         |
| `combined_equipment_carbon_by_id`          | Same (filter by a specified category)         | `energy_category_id`                                                       | `/reports/combinedequipmentcarbon`         |
| `combined_equipment_cost`                  | Combined Equipment Data → Cost                | —                                                                          | `/reports/combinedequipmentcost`           |
| `combined_equipment_cost_by_id`            | Same (filter by a specified category)         | `energy_category_id`                                                       | `/reports/combinedequipmentcost`           |
| `combined_equipment_output`                | Combined Equipment Data → Output              | —                                                                          | `/reports/combinedequipmentoutput`         |
| `combined_equipment_income`                | Combined Equipment Data → Income              | —                                                                          | `/reports/combinedequipmentincome`         |
| `combined_equipment_efficiency`            | Combined Equipment Data → Efficiency          | —                                                                          | `/reports/combinedequipmentefficiency`     |
| `combined_equipment_load`                  | Combined Equipment Data → Load                | —                                                                          | `/reports/combinedequipmentload`           |
| `combined_equipment_statistics`            | Combined Equipment Data → Statistics          | —                                                                          | `/reports/combinedequipmentstatistics`     |
| `combined_equipment_saving`                | Combined Equipment Data → Saving              | —                                                                          | `/reports/combinedequipmentsaving`         |
| `combined_equipment_plan`                  | Combined Equipment Data → Plan                | —                                                                          | `/reports/combinedequipmentplan`           |
| `combined_equipment_prediction`            | Combined Equipment Data → Prediction          | —                                                                          | `/reports/combinedequipmentprediction`     |
| `combined_equipment_batch`                 | Combined Equipment Data → Batch Analysis      | `space_id`, no period_type                                                 | `/reports/combinedequipmentbatch`          |
| `combined_equipment_comparison`            | Combined Equipment Data → Combined Equipment Comparison | `combined_equipment_id_1`, `combined_equipment_id_2`, `energy_category_id` | `/reports/combinedequipmentcomparison`     |


---



### Cross-entity tools

The following tools are not tied to a specific entity; they cut across entities:

#### Realtime point monitor (1)

myems-web has no dedicated page for this — realtime monitoring in myems-web queries by meter/sensor, not by point. This tool fills the gap of "query the latest value of all points".


| Tool             | Parameters                         | Endpoint                 |
| ---------------- | ---------------------------------- | ------------------------ |
| `point_realtime` | Optional `data_source_ids` (list)  | `/reports/pointrealtime` |


Returns a flat array of the latest values for all points (or for specified data sources). No period_type and no time range.

#### Master data queries (31)

Correspond to the list pages in myems-admin. These tools let the AI look up entity IDs, then call analysis tools.


| Tool pattern                                                                                      | myems-admin equivalent page                         |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `list_spaces` / `get_space_by_id` / `get_space_tree` / `get_space_meters` / `get_space_equipment` | Space management (including hierarchy tree, related meters/equipment) |
| `list_meters` / `get_meter_by_id`                                                                 | Meter management                                    |
| `list_virtual_meters` / `get_virtual_meter_by_id`                                                 | Virtual meter management                            |
| `list_offline_meters`                                                                             | Offline meter management                            |
| `list_equipment` / `get_equipment_by_id`                                                          | Equipment management                                |
| `list_combined_equipment`                                                                         | Combined equipment management                       |
| `list_tenants` / `get_tenant_by_id`                                                               | Tenant management                                   |
| `list_shopfloors` / `list_stores`                                                                 | Shopfloor / store management                        |
| `list_energy_categories` / `get_energy_category_by_id` / `list_energy_items`                      | Energy category and item management                 |
| `list_cost_centers` / `get_cost_center_by_id`                                                     | Cost center management                              |
| `list_tariffs` / `get_tariff_by_id`                                                               | Tariff management                                   |
| `list_emission_factors`                                                                           | Emission factor management                          |
| `list_sensors`                                                                                    | Sensor management                                   |
| `list_working_calendars` / `list_timezones` / `list_contacts`                                     | Working calendar / timezone / contact management    |
| `list_tenant_types` / `list_store_types`                                                          | Tenant type / store type enumerations               |


> `get_space_tree` is assembled on the MCP side from the `/spaces` list by nested `parent_space.id`, and no longer depends on the login-only `/spaces/tree` endpoint. Obtain point IDs from the myems-admin **Data Sources → Points** page, for use with historical point tools such as `query_point_values`.



#### Historical data (direct DB, 3)

Neither myems-web nor myems-admin has a page that queries historical values by point ID, and myems-api has no public endpoint. These 3 tools connect directly to `myems_historical_db` to fill that gap.


| Tool                       | Purpose                              |
| -------------------------- | ------------------------------------ |
| `query_point_values`       | Query historical values of one point |
| `query_point_latest_value` | Query the latest value of a point    |
| `query_point_values_batch` | Batch-query multiple points          |


## Design Notes



### Authentication strategy

- **Unified authentication**: every tool uses the API-KEY header (from `MYEMS_API_KEY`). There is no login/session, and MCP performs no write operations
- **useruuid injection**: 5 dashboard endpoints (equipment/tenant/store/shopfloor/combined_equipment) need a `useruuid` query parameter (not a header). MCP reads `MYEMS_USER_UUID` and injects it; if it is not configured, only these 5 tools report a missing-config error
- **Endpoints no longer supported**: `/spaces/tree`, `/datasources`, `/points`, and `/gateways` in myems-api accept only a login session (`admin_control`). A pure API-KEY cannot access them, so the corresponding `list_data_sources`, `list_points`, and `list_gateways` tools have been removed



### Time format handling

myems-api strictly requires the `%Y-%m-%dT%H:%M:%S` format (it rejects date-only strings such as `2026-07-01`). `api_client._normalize_params` calls `_format_dt_local` on every string parameter, automatically parsing ISO strings (including date-only) and reformatting them. Non-date strings are passed through unchanged.

### 6 response shapes

The 6 helper categories in `_analysis_helpers.py` correspond to the 6 response shapes of myems-api:

1. **Single-category time series** (meter/virtual_meter/offline_meter × energy/carbon/cost) — `{reporting_period: {total_in_category, timestamps[], values[]}}`
2. **Multi-category time series** (space/equipment and similar × energycategory/energyitem/carbon/cost) — `{reporting_period: {names[], energy_category_ids[], units[], subtotals[], timestamps[2D], values[2D]}}`
3. **Parallel arrays** (metertrend, powerquality) — `{reporting_period: {names[], timestamps[2D], values[2D]}}`, with no totals
4. **Realtime** (meterrealtime) — `{energy_value: {name, timestamps[], values[]}, parameters: {...}}`
5. **Flat list** (metertracking, equipmenttracking, meterbatch, equipmentbatch, pointrealtime) — `meters[]` / `equipments[]` / a plain array, with no reporting_period wrapper
6. **Submeters balance** (metersubmetersbalance) — `{reporting_period: {master_meter_consumption_in_category, submeters_consumption_in_category, difference_in_category, percentage_difference, timestamps[], difference_values[]}}`



## FAQ

**Q: Startup reports that myems-api is unreachable?**
A: First confirm that `myems-api` is running at `MYEMS_API_BASE_URL` (`curl http://127.0.0.1:8000/version`). Then check that the URL in `.env` is correct and that the firewall allows port 8000. For a remote deployment, this machine must be able to reach myems-api over the network. If MCP runs in Docker, `127.0.0.1` inside the container is not the host; use `host.docker.internal` or the host's real IP.

**Q: Startup reports an** `httpx` **version conflict?**
A: `requirements.txt` requires `httpx>=0.27`. Older 0.13.x fails because `Client.request()` does not support the `content=` argument. Run `pip install "httpx>=0.27"` to upgrade. `googletrans 4.0.0rc1` strictly depends on `httpx==0.13.3`; if googletrans is installed in the same environment they will conflict. Give MCP its own venv:

```bash
python -m venv .venv --system-site-packages
.venv\Scripts\pip install "httpx>=0.27" "mcp>=1.6.0,<2.0.0"
```

**Q: Why do the historical tools connect to the database directly?**
A: myems-api has no public HTTP endpoint that queries historical time series by point ID + time range. `core/utilities.py::query_point_values_batch` is an internal function, called only by entity-key reports (such as `/reports/metertrend`). Historical trend panels in myems-web also query by meterid/sensorid. So these 3 tools must connect directly to `historical_db`; the other 170 tools all go through the API.

**Q: Do I need to restart after changing code?**
A: Yes. Restart the MCP server (or restart the client so it reloads the MCP server).

**Q: A tool call returns 404 NOT_FOUND?**
A: The entity ID does not exist in the myems-api database. First use the matching `list_*` tool to look up IDs that actually exist, then call the analysis tool with a real ID.

## Known Limitations

- **stdio requires the same computer**: the MCP client and myems-mcp must run on the same computer. This service does not listen on a port; the client talks to it over the local process standard input/output. myems-api and MySQL can run on other machines
- **meter_comparison needs two different IDs**: if the DB has only 1 meter, passing `(1, 1)` still works (it computes the difference against itself)
- **space_comparison 500**: when either of the two space IDs does not exist, myems-api returns 500 (not 404). This is an upstream API bug; MCP passes the error through
- **MCP SDK version is pinned**: you must use mcp 1.x (`<2.0.0`); SDK 2.0 removed the `FastMCP` programming interface
- **useruuid dashboards**: `MYEMS_USER_UUID` must be configured, otherwise these 5 tools report missing configuration
- **Historical point tools are not bound by API permissions**: these 3 tools connect directly to `myems_system_db` / `myems_historical_db`, so the user permissions of the API-KEY do not apply. Give MCP a read-only database account, and restrict the access source with network policy
