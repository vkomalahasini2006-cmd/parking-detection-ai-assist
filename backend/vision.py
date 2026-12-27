"""Vehicle detection (COCO YOLO) + space detection (best.pt) + slot geometry."""
import os
from pathlib import Path
from threading import Lock

os.environ.setdefault("YOLO_AUTOINSTALL", "false")
import cv2
import numpy as np
from ultralytics import YOLO

HERE = Path(__file__).parent
SPACE_MODEL = os.getenv("YOLO_MODEL_PATH") or str(HERE / "best.pt")
VEHICLE_MODEL = os.getenv("VEHICLE_MODEL_PATH") or str(HERE / "yolo11n.pt")
CONFIDENCE = float(os.getenv("YOLO_CONFIDENCE", "0.25"))
VEHICLES = {2: "car", 3: "motorcycle", 5: "bus", 7: "truck"}  # COCO class ids

_models = {}
_lock = Lock()


def _predict(path, image, **kwargs):
    with _lock:
        if path not in _models:
            _models[path] = YOLO(path)
        return _models[path].predict(image, conf=CONFIDENCE, verbose=False, max_det=500, **kwargs)[0]


def detect_vehicles(frame):
    h, w = frame.shape[:2]
    result = _predict(VEHICLE_MODEL, frame, classes=list(VEHICLES))
    return [{"type": VEHICLES[int(b.cls)], "confidence": float(b.conf),
             "box": [float(v) / s for v, s in zip(b.xyxy[0].tolist(), (w, h, w, h))]} for b in result.boxes]


def detect_spaces(frame):
    h, w = frame.shape[:2]
    result = _predict(SPACE_MODEL, frame)
    return [{"occupied": result.names[int(b.cls)] == "space-occupied", "confidence": float(b.conf),
             "box": [float(v) / s for v, s in zip(b.xyxy[0].tolist(), (w, h, w, h))]} for b in result.boxes]


def _rect(box):
    x1, y1, x2, y2 = box
    return np.array([[x1, y1], [x2, y1], [x2, y2], [x1, y2]], np.float32) * 1000


def _poly(points):
    return cv2.convexHull(np.array(points, np.float32) * 1000)


def _overlap(a, b):
    return cv2.intersectConvexConvex(a, b)[0]


def analyse(slots, vehicles, spaces):
    """Return (per-slot state, vehicles outside slots, vehicles straddling two slots).

    A slot is occupied if the lower part of a vehicle box covers enough of it, or if
    best.pt reports an occupied space centred inside it. Coordinates are 0..1.
    """
    polys = {s["id"]: _poly(s["polygon"]) for s in slots}
    state = {sid: {"occupied": False, "vehicle": None, "confidence": 0.0} for sid in polys}
    outside, straddling = [], []
    for v in vehicles:
        x1, y1, x2, y2 = v["box"]
        foot = _rect([x1, y1 + (y2 - y1) * 0.35, x2, y2])
        area = max(cv2.contourArea(foot), 1e-6)
        shares = sorted(((_overlap(foot, p) / area, sid) for sid, p in polys.items()), reverse=True)
        if not shares or shares[0][0] < 0.15:
            outside.append(v)
            continue
        if len(shares) > 1 and shares[1][0] >= 0.3:
            straddling.append({**v, "slots": [shares[0][1], shares[1][1]]})
        for share, sid in shares:
            covered = share * area / max(cv2.contourArea(polys[sid]), 1e-6)
            if share >= 0.3 and covered >= 0.2:
                state[sid] = {"occupied": True, "vehicle": v["type"], "confidence": v["confidence"]}
    for space in spaces:
        x1, y1, x2, y2 = space["box"]
        centre = ((x1 + x2) * 500, (y1 + y2) * 500)
        for sid, p in polys.items():
            if space["occupied"] and not state[sid]["occupied"] and cv2.pointPolygonTest(p, centre, False) >= 0:
                state[sid] = {"occupied": True, "vehicle": "unknown", "confidence": space["confidence"]}
    return state, outside, straddling
