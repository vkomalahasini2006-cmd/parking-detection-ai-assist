"""Parking space detection with the trained YOLO model (best.pt)."""
import io
import os
from datetime import datetime, timezone
from pathlib import Path
from threading import Lock

from fastapi import APIRouter, File, HTTPException, UploadFile
from PIL import Image, ImageOps
os.environ.setdefault("YOLO_AUTOINSTALL", "false")  # never pip-install at runtime
from ultralytics import YOLO

import monitoring
from db import clean, db

MODEL_PATH = Path(os.getenv("YOLO_MODEL_PATH") or Path(__file__).with_name("best.pt"))
CONFIDENCE = float(os.getenv("YOLO_CONFIDENCE", "0.25"))
MAX_BYTES = 10 * 1024 * 1024

router = APIRouter()
_lock = Lock()
_model = None


def get_model():
    global _model
    if _model is None:
        if not MODEL_PATH.is_file():
            raise HTTPException(status_code=503, detail="Detection model file best.pt is missing.")
        _model = YOLO(str(MODEL_PATH))
    return _model


@router.post("/detect")
def detect(image: UploadFile = File(...)):
    data = image.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="Image is larger than 10 MB.")
    try:
        # Apply phone rotation data so boxes line up with what the browser shows.
        picture = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("RGB")
    except Exception:
        raise HTTPException(status_code=400, detail="That file is not a readable image.")

    with _lock:
        model = get_model()
        result = model.predict(picture, conf=CONFIDENCE, imgsz=640, max_det=500, verbose=False)[0]

    width, height = picture.size
    # Number the spaces roughly top to bottom, then left to right.
    boxes = sorted(result.boxes, key=lambda b: (round(float(b.xyxy[0][1]) / height, 1), float(b.xyxy[0][0])))
    slots = []
    for number, box in enumerate(boxes, start=1):
        x1, y1, x2, y2 = box.xyxy[0].tolist()
        occupied = result.names[int(box.cls)] == "space-occupied"
        monitoring.CONFIDENCE.observe(float(box.conf))
        monitoring.SPACES.labels("occupied" if occupied else "vacant").inc()
        slots.append({
            "id": f"S{number:03d}",
            "status": "Occupied" if occupied else "Vacant",
            "confidence": round(float(box.conf) * 100, 1),
            "box": {
                "left": f"{x1 / width * 100:.3f}%",
                "top": f"{y1 / height * 100:.3f}%",
                "width": f"{(x2 - x1) / width * 100:.3f}%",
                "height": f"{(y2 - y1) / height * 100:.3f}%",
            },
        })

    if not slots:
        monitoring.EMPTY_IMAGES.inc()
    taken = sum(slot["status"] == "Occupied" for slot in slots)
    note = (
        f"YOLO found {len(slots)} parking spaces in this image. Some spaces may be missed."
        if slots
        else "No parking spaces found. The model works best on overhead photos of parking lots."
    )
    avg_conf = round(sum(s["confidence"] for s in slots) / len(slots), 1) if slots else None
    summary = {
        "source": "model",
        "fileName": image.filename,
        "vehiclesDetected": taken,
        "vacantSlots": len(slots) - taken,
        "totalSlots": len(slots),
        "averageConfidence": avg_conf,
        "slots": slots,
        "note": note,
    }
    db.detections.insert_one({
        "ts": datetime.now(timezone.utc),
        "source": "model",
        "fileName": image.filename,
        "vehiclesDetected": taken,
        "vacantSlots": len(slots) - taken,
        "totalSlots": len(slots),
        "averageConfidence": avg_conf,
        "note": note,
        "slotSummary": [
            {"id": s["id"], "status": s["status"], "confidence": s["confidence"]}
            for s in slots[:50]
        ],
    })
    return summary


@router.get("/api/detections")
def list_detections(limit: int = 10):
    limit = max(1, min(limit, 50))
    return [clean(d) for d in db.detections.find().sort("ts", -1).limit(limit)]
