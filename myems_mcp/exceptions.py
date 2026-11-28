class MyEMSConnectionError(Exception):
    """HTTP transport failure contacting myems-api, or DB connection failure for historical_db."""
    pass


class MyEMSAPIError(Exception):
    """myems-api returned a non-2xx response (other than 401, which is retried)."""
    pass


class MyEMSNotFoundError(Exception):
    """Entity not found (404 from myems-api, or empty DB result)."""
    pass


class MyEMSValidationError(Exception):
    """Input validation failed."""
    pass


class MyEMSReadOnlyError(Exception):
    """Write operation attempted in read-only mode."""
    pass
