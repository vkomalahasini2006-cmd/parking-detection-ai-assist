"""Live status, history, utilisation, forecast and CSV, all computed from stored records."""
import csv
import io
import os
from collections import defaultdict
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import cameras
import occupancy
from db import clean, db

TZ = ZoneInfo(os.getenv("TIMEZONE", "Asia/Kolkata"))


def status():
    out, zones = [], defaultdict(lambda: {"total": 0, "occupied": 0, "available": 0, "unknown": 0, "reserved": 0})
    held = {(r["camera_id"], r["slot_id"]) for r in db.reservations.find(
        {"status": "active", "start": {"$lte": occupancy.now()}, "end": {"$gt": occupancy.now()}})}
    for cam in db.cameras.find({}, {"_id": 0}):
        online = cameras.running(cam["id"]) and not cameras.feeds[cam["id"]].error
        slots = []
        for slot in cam.get("slots", []):
            live = occupancy.slots_now.get((cam["id"], slot["id"]), {})
            occupied = live.get("occupied") if online else None
            reserved = slot.get("reserved", False) or (cam["id"], slot["id"]) in held
            state = "Unknown" if occupied is None else "Occupied" if occupied else "Reserved" if reserved else "Vacant"
            zone = zones[cam["zone"]]
            zone["total"] += 1
            zone[{"Unknown": "unknown", "Occupied": "occupied", "Reserved": "reserved", "Vacant": "available"}[state]] += 1
            slots.append({**slot, "status": state, "vehicle": live.get("vehicle") if occupied else None,
                          "since": live["since"].isoformat() if live.get("since") and occupied else None})
        out.append({"id": cam["id"], "name": cam["name"], "zone": cam["zone"], "online": online,
                    "running": cameras.running(cam["id"]), "slots": slots,
                    "error": cameras.feeds[cam["id"]].error if cam["id"] in cameras.feeds else None,
                    "violations": occupancy.violations.get(cam["id"], {"outside": 0, "double": []})})
    totals = {k: sum(z[k] for z in zones.values()) for k in ("total", "occupied", "available", "unknown", "reserved")}
    known = totals["total"] - totals["unknown"]
    totals["occupancy_rate"] = round(100 * totals["occupied"] / known) if known else None
    return {"asOf": occupancy.now().isoformat(), "totals": totals,
            "zones": [{"name": n, **z} for n, z in sorted(zones.items())], "cameras": out}


def _rate(rows):
    total = sum(r["total"] for r in rows)
    return round(100 * sum(r["occupied"] for r in rows) / total, 1) if total else None


def _group(rows, key):
    groups = defaultdict(list)
    for row in rows:
        groups[key(row["ts"].astimezone(TZ))].append(row)
    return {k: _rate(v) for k, v in sorted(groups.items())}


def events(days=7, limit=500):
    since = occupancy.now() - timedelta(days=days)
    return [clean(e) for e in db.events.find({"ts": {"$gte": since}}).sort("ts", -1).limit(limit)]


def analytics(days=7):
    since = occupancy.now() - timedelta(days=days)
    rows = list(db.samples.find({"ts": {"$gte": since}}))
    year = list(db.samples.find({"ts": {"$gte": occupancy.now() - timedelta(days=365)}}))
    moves = list(db.events.find({"ts": {"$gte": since}, "type": {"$in": ["entry", "exit"]}}))
    stays = [e["duration_s"] for e in moves if e.get("duration_s") is not None]
    zones = defaultdict(list)
    for r in rows:
        zones[r["zone"]].append(r)
    hourly = _group(rows, lambda t: t.hour)
    return {
        "days": days,
        "samples": len(rows),
        "average": _rate(rows),
        "daily": [{"date": k, "occupancy": v} for k, v in _group(rows, lambda t: t.strftime("%Y-%m-%d")).items()],
        "monthly": [{"month": k, "occupancy": v} for k, v in _group(year, lambda t: t.strftime("%Y-%m")).items()],
        "hourly": [{"hour": k, "occupancy": v} for k, v in hourly.items()],
        "peakHour": max(hourly, key=hourly.get) if hourly else None,
        "zones": [{"zone": k, "occupancy": _rate(v)} for k, v in sorted(zones.items())],
        "entries": sum(e["type"] == "entry" for e in moves),
        "exits": sum(e["type"] == "exit" for e in moves),
        "averageStayMinutes": round(sum(stays) / len(stays) / 60, 1) if stays else None,
    }


def forecast(date=None):
    """Average of past samples for the same weekday and hour (needs 2+ different days)."""
    target = datetime.strptime(date, "%Y-%m-%d") if date else datetime.now(TZ) + timedelta(days=1)
    buckets = defaultdict(list)
    for row in db.samples.find({"ts": {"$gte": occupancy.now() - timedelta(days=90)}}):
        local = row["ts"].astimezone(TZ)
        if local.weekday() == target.weekday():
            buckets[local.hour].append((local.date(), row))
    hours = [{"hour": h, "occupancy": _rate([r for _, r in v]), "daysOfData": len({d for d, _ in v})}
             for h, v in sorted(buckets.items()) if len({d for d, _ in v}) >= 2]
    return {"date": target.strftime("%Y-%m-%d"), "hours": hours,
            "peak": max(hours, key=lambda h: h["occupancy"]) if hours else None,
            "note": "Average of the same weekday in past weeks." if hours else
                    "Not enough history yet: at least two past weeks of the same weekday are needed."}


def csv_report(days=30):
    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow(["time", "type", "zone", "camera", "slot", "vehicle", "duration_minutes", "message"])
    for e in events(days, limit=100_000):
        stay = e.get("duration_s")
        row = [datetime.fromisoformat(e["ts"]).astimezone(TZ).strftime("%Y-%m-%d %H:%M:%S"), e["type"], e["zone"],
               e["camera"], e.get("slot", ""), e.get("vehicle") or "",
               round(stay / 60, 1) if stay is not None else "", e.get("message", "")]
        # Stop spreadsheet apps treating user-entered names as formulas.
        writer.writerow([f"'{v}" if isinstance(v, str) and v[:1] in "=+-@" else v for v in row])
    return out.getvalue()
