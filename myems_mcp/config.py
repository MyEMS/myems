from decouple import config

# myems-api endpoint (HTTP)
myems_api_base_url = config('MYEMS_API_BASE_URL', default='http://127.0.0.1:8000')
myems_api_key = config('MYEMS_API_KEY', default='')
myems_admin_account = config('MYEMS_ADMIN_ACCOUNT', default='')
myems_admin_password = config('MYEMS_ADMIN_PASSWORD', default='')
myems_api_timeout = config('MYEMS_API_TIMEOUT', default=30.0, cast=float)
session_refresh_seconds = config('MYEMS_SESSION_REFRESH_SECONDS', default=28800, cast=int)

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
is_read_only = config('IS_READ_ONLY', default=False, cast=bool)
