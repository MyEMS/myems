class MyEMSConnectionError(Exception):
    """HTTP transport failure contacting myems-api, or DB connection failure for historical_db."""
    pass


class MyEMSAPIError(Exception):
    """myems-api returned a non-2xx response."""
    pass


class MyEMSNotFoundError(Exception):
    """Entity not found (404 from myems-api, or empty DB result)."""
    pass


class MyEMSValidationError(Exception):
    """Input validation failed."""
    pass
