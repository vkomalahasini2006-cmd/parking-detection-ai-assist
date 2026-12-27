"""Turns per-frame slot states into stable status, events, durations, alerts and samples."""
import os
from datetime import datetime, timezone
from threading import RLock

from db import db

DEBOUNCE = int(os.getenv("DEBOUNCE_FRAMES", "3"))
SAMPLE_SECONDS = int(os.getenv("SAMPLE_SECONDS", "60"))

lock = RLock()
slots_now = {}    # (camera_id, slot_id) -> {occupied, vehicle, since, streak}
violations = {}   # camera_id -> {"outside": n, "double": [[a, b]]}
_streaks = {}     # (camera_id, kind) -> frames seen in a row
_last_sample = {}
_full = set()


def now():
    return datetime.now(timezone.utc)


def event(kind, camera, **extra):
    db.events.insert_one({"ts": now(), "type": kind, "camera_id": camera["id"], "camera": camera["name"],
                          "zone": camera["zone"], **extra})


def _confirm(key, present):
    """True once `present` has held for DEBOUNCE frames; reports only the first time."""
    _streaks[key] = _streaks.get(key, 0) + 1 if present else 0
    return _streaks[key] == DEBOUNCE


def update(camera, state, outside, straddling):
    cid = camera["id"]
    with lock:
        for slot in camera["slots"]:
            seen = state[slot["id"]]
            current = slots_now.setdefault((cid, slot["id"]), {"occupied": None, "vehicle": None, "since": None, "streak": 0})
            if seen["occupied"] == current["occupied"]:
                current["streak"] = 0
                if seen["vehicle"] not in (None, "unknown"):
                    current["vehicle"] = seen["vehicle"]
                continue
            current["streak"] += 1
            if current["streak"] < DEBOUNCE:
                continue
            first = current["occupied"] is None
            if not first and seen["occupied"]:
                event("entry", camera, slot=slot["name"], vehicle=seen["vehicle"], confidence=seen["confidence"])
            elif not first:
                since = current["since"]
                event("exit", camera, slot=slot["name"], vehicle=current["vehicle"],
                      duration_s=int((now() - since).total_seconds()) if since else None)
            # A car already there at start-up has no known arrival time.
            current.update(occupied=seen["occupied"], vehicle=seen["vehicle"], streak=0,
                           since=now() if seen["occupied"] and not first else None)

        for name, items in (("outside", outside), ("double", straddling)):
            if _confirm((cid, name), bool(items)):
                event("alert", camera, message=("Vehicle outside marked spaces" if name == "outside"
                                                else "Possible double parking"))
        violations[cid] = {"outside": len(outside), "double": [v["slots"] for v in straddling]}

        total = len(camera["slots"])
        known = [slots_now[(cid, s["id"])]["occupied"] for s in camera["slots"]]
        if total and None not in known:
            taken = sum(known)
            if taken == total and cid not in _full:
                _full.add(cid)
                event("alert", camera, message=f"Parking is full ({camera['name']})")
            elif taken < total:
                _full.discard(cid)
            last = _last_sample.get(cid)
            if not last or (now() - last).total_seconds() >= SAMPLE_SECONDS:
                _last_sample[cid] = now()
                db.samples.insert_one({"ts": now(), "camera_id": cid, "zone": camera["zone"],
                                       "occupied": taken, "total": total})


def forget(camera_id):
    with lock:
        for store in (slots_now, _streaks):
            for key in [k for k in store if k[0] == camera_id]:
                del store[key]
        violations.pop(camera_id, None)
        _last_sample.pop(camera_id, None)
        _full.discard(camera_id)
