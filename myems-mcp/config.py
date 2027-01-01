import os

from decouple import Config, RepositoryEmpty, RepositoryEnv

# Always load .env from this directory, so it works no matter which working
# directory the MCP client spawns the server from.
# If .env is absent (for example in Docker), fall back to process environment
# variables and the defaults below.
_ENV_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env')
if os.path.isfile(_ENV_FILE):
    config = Config(RepositoryEnv(_ENV_FILE))
else:
    config = Config(RepositoryEmpty())

# myems-api endpoint (HTTP)
myems_api_base_url = config('MYEMS_API_BASE_URL', default='http://127.0.0.1:8000')
myems_api_key = config('MYEMS_API_KEY', default='')
# User UUID of the API key owner. Used as the `useruuid` query parameter by the
# user-scoped dashboards (equipment/tenant/store/shopfloor/combined_equipment),
# which do not accept an entity ID. Copy it from myems-admin's user list.
myems_user_uuid = config('MYEMS_USER_UUID', default='')
myems_api_timeout = config('MYEMS_API_TIMEOUT', default=30.0, cast=float)

# MyEMS System Database (still used by historical.py for point metadata)
myems_system_db = {
    'host': config('MYEMS_SYSTEM_DB_HOST', default='127.0.0.1'),
    'port': config('MYEMS_SYSTEM_DB_PORT', default=3306, cast=int),
    'database': config('MYEMS_SYSTEM_DB_DATABASE', default='myems_system_db'),
    'user': config('MYEMS_SYSTEM_DB_USER', default='root'),
    'password': config('MYEMS_SYSTEM_DB_PASSWORD', default=''),
}

# MyEMS Historical Database (still used by historical.py for point time-series)
myems_historical_db = {
    'host': config('MYEMS_HISTORICAL_DB_HOST', default='127.0.0.1'),
    'port': config('MYEMS_HISTORICAL_DB_PORT', default=3306, cast=int),
    'database': config('MYEMS_HISTORICAL_DB_DATABASE', default='myems_historical_db'),
    'user': config('MYEMS_HISTORICAL_DB_USER', default='root'),
    'password': config('MYEMS_HISTORICAL_DB_PASSWORD', default=''),
}

# General Settings
utc_offset = config('UTC_OFFSET', default='+08:00')
currency_unit = config('CURRENCY_UNIT', default='CNY')
