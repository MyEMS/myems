from datetime import datetime, timedelta, timezone
from typing import List, Optional, Tuple


def local_to_utc(local_dt_str: str, utc_offset: str = '+08:00') -> datetime:
    """Convert local datetime string (ISO format) to UTC datetime."""
    local_dt = datetime.fromisoformat(local_dt_str)
    offset_hours = int(utc_offset[1:3])
    offset_minutes = int(utc_offset[4:6])
    if utc_offset[0] == '-':
        offset_hours = -offset_hours
    return local_dt - timedelta(hours=offset_hours, minutes=offset_minutes)


def utc_to_local(utc_dt: datetime, utc_offset: str = '+08:00') -> datetime:
    """Convert UTC datetime to local datetime."""
    offset_hours = int(utc_offset[1:3])
    offset_minutes = int(utc_offset[4:6])
    if utc_offset[0] == '-':
        offset_hours = -offset_hours
    return utc_dt + timedelta(hours=offset_hours, minutes=offset_minutes)


def get_timezone_offset_minutes(utc_offset: str = '+08:00') -> int:
    """Get timezone offset in minutes from UTC offset string."""
    offset = int(utc_offset[1:3]) * 60 + int(utc_offset[4:6])
    if utc_offset[0] == '-':
        offset = -offset
    return offset


def validate_period_type(period_type: str) -> bool:
    """Validate that period_type is one of the supported values."""
    return period_type in ('hourly', 'daily', 'weekly', 'monthly', 'yearly')