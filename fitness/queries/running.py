from datetime import date, timedelta

from fitness.db import get_db
from fitness.queries.common import get_date_part


def load_run_pace():
    """One point per base-HR run: date and pace in seconds per km."""
    rows = get_db().execute(
        "SELECT start_time_local, distance_m, duration_s FROM runs"
        " WHERE run_type = 'Base-HR' ORDER BY start_time_local"
    ).fetchall()
    points = []
    for row in rows:
        pace = round(row["duration_s"] / (row["distance_m"] / 1000))
        points.append({"x": get_date_part(row["start_time_local"]), "y": pace})
    return points


def load_metres_per_beat():
    """One point per run with HR: date, metres per heartbeat, run details."""
    rows = get_db().execute(
        "SELECT start_time_local, distance_m, duration_s, avg_hr,"
        " location, run_type, activity_name,"
        " temp_c, apparent_temp_c, relative_humidity FROM runs"
        " WHERE avg_hr IS NOT NULL AND distance_m > 0"
        " ORDER BY start_time_local"
    ).fetchall()
    points = []
    for row in rows:
        metres_per_minute = row["distance_m"] / (row["duration_s"] / 60)
        points.append({
            "x": get_date_part(row["start_time_local"]),
            "start": row["start_time_local"],
            "y": round(metres_per_minute / row["avg_hr"], 3),
            "name": row["activity_name"],
            "location": row["location"],
            "type": row["run_type"],
            "pace": round(row["duration_s"] / (row["distance_m"] / 1000)),
            "hr": row["avg_hr"],
            "temp": row["temp_c"],
            "feels": row["apparent_temp_c"],
            "humidity": row["relative_humidity"],
        })
    return points


def get_week_start(day):
    """The Monday of day's week."""
    return day - timedelta(days=day.weekday())


def calc_run_totals_by_week(rows):
    """{Monday: {"metres", "runs"}} for the weeks that have runs."""
    totals = {}
    for row in rows:
        week = get_week_start(date.fromisoformat(get_date_part(row["start_time_local"])))
        if week not in totals:
            totals[week] = {"metres": 0, "runs": 0}
        totals[week]["metres"] += row["distance_m"]
        totals[week]["runs"] += 1
    return totals


def load_weekly_distance():
    """One point per week (Monday), from the first run's week to this one,
    empty weeks included: km and the number of runs."""
    rows = get_db().execute(
        "SELECT start_time_local, distance_m FROM runs ORDER BY start_time_local"
    ).fetchall()
    totals = calc_run_totals_by_week(rows)
    weeks = []
    if not totals:
        return weeks
    week = min(totals)
    last_week = get_week_start(date.today())
    while week <= last_week:
        total = totals.get(week, {"metres": 0, "runs": 0})
        weeks.append({
            "x": week.isoformat(),
            "y": round(total["metres"] / 1000, 1),
            "runs": total["runs"],
        })
        week += timedelta(weeks=1)
    return weeks


def calc_4week_rolling_mean(weeks):
    """Mean of each week and the 3 before it; the first weeks use those so far."""
    points = []
    for i in range(len(weeks)):
        window = weeks[max(0, i - 3):i + 1]
        total = 0
        for week in window:
            total += week["y"]
        points.append({"x": weeks[i]["x"], "y": round(total / len(window), 1)})
    return points
