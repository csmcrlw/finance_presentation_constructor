"""ISO periods used by imports, templates and report requests."""
import re
from datetime import date, datetime
from functools import lru_cache


@lru_cache(maxsize=4096)
def valid_period(value: str) -> bool:
    if not re.fullmatch(r"[0-9]{4}-[0-9]{2}(?:-[0-9]{2})?", value):
        return False
    try:
        date.fromisoformat(value + "-01" if len(value) == 7 else value)
    except ValueError:
        return False
    return True


def period_text(value):
    if isinstance(value, datetime):
        return value.date().isoformat()
    if isinstance(value, date):
        return value.isoformat()
    value = str(value).strip()
    match = re.fullmatch(r"([0-9]{2})([.-])([0-9]{2})\2([0-9]{4})", value)
    if match:
        day, _, month, year = match.groups()
        return f"{year}-{month}-{day}"
    return value
