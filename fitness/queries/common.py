from datetime import datetime, timedelta

from fitness.db import get_db

AUTO_SYNC_AFTER = timedelta(hours=1)


def get_date_part(timestamp):
    """'2026-10-21 17:26:29' -> '2026-10-21'."""
    return timestamp[:10]


def is_sync_due():
    row = get_db().execute("SELECT last_synced_at FROM sync_status").fetchone()
    if row is None:
        return True
    last_synced = datetime.fromisoformat(row["last_synced_at"])
    return datetime.now() - last_synced > AUTO_SYNC_AFTER
