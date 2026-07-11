"""Small date helpers (no third-party dependency)."""

import calendar
from datetime import date


def add_month(value: date) -> date:
    """Return ``value`` shifted forward by one calendar month.

    The day is clamped to the last day of the target month, so 31.01 → 28/29.02
    and 31.03 → 30.04 rather than overflowing into the next month.
    """
    month = value.month % 12 + 1
    year = value.year + (1 if value.month == 12 else 0)
    day = min(value.day, calendar.monthrange(year, month)[1])
    return date(year, month, day)
