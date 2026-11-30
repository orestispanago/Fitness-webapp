from fitness.db import open_connection
from fitness.garmin_client import get_client
from fitness.sync import fitness, running, strength
from fitness.sync.common import fetch_all_activities, store_sync_time


def main():
    client = get_client()
    conn = open_connection()
    try:
        fitness.sync_all(conn, client)
        # One read of the whole activity list, shared by runs and strength
        activities = fetch_all_activities(client)
        running.sync_all(conn, client, activities)
        strength.sync_all(conn, client, activities)
        store_sync_time(conn)
        conn.commit()
    finally:
        conn.close()
