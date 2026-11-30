"""JSON serialization helper for MCP tool output."""
from typing import Any

import simplejson as json


def format_results(data: Any) -> str:
    """Format results as a JSON string for MCP tool output."""
    return json.dumps(data, default=str, ensure_ascii=False, indent=2)
