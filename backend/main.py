"""ParkVision AI API. Run: uvicorn main:app --port 8000"""
import asyncio
import io
import secrets
from datetime import datetime, timedelta
from pathlib import Path
from typing import Literal

from dotenv import load_dotenv

load_dotenv()

import cv2
import qrcode
from fastapi import Depends, FastAPI, File, HTTPException, Query, Response, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, field_validator

import assistant
import auth
import cameras
import detection
import monitoring
import occupancy
import reports
from db import PERSISTENT, clean, db

app = FastAPI(title="ParkVision AI")
app.add_middleware(CORSMiddleware, allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",
                   allow_methods=["*"], allow_headers=["*"])
app.include_router(auth.router)
signed_in = [Depends(auth.current_user)]
admin_only = [Depends(auth.admin)]
app.include_router(detection.router, dependencies=signed_in)
monitoring.setup(app)


@app.get("/health")
def health():
    return {"status": "ok", "database": "mongodb" if PERSISTENT else "in-memory (not saved)"}


# ---------- cameras and layouts ----------
class CameraIn(BaseModel):
    name: str = Field(..., min_length=1, max_length=60)
    zone: str = Field(..., min_length=1, max_length=40)
    source: str = Field("", max_length=500)


class SlotIn(BaseModel):
    id: str = Field("", max_length=20)
    name: str = Field(..., min_length=1, max_length=20)
    reserved: bool = False
    polygon: list[tuple[float, float]] = Field(..., min_length=3, max_length=8)

    @field_validator("polygon")
    @classmethod
    def inside(cls, points):
        if any(not 0 <= v <= 1 for p in points for v in p):
            raise ValueError("points must be between 0 and 1")
        return points


def get_camera(camera_id):
    camera = db.cameras.find_one({"id": camera_id}, {"_id": 0})
    if not camera:
        raise HTTPException(404, "Camera not found.")
    return camera


@app.get("/api/status", dependencies=signed_in)
def status():
    return reports.status()


@app.get("/api/cameras/{camera_id}", dependencies=admin_only)
def camera_detail(camera_id: str):
    return get_camera(camera_id)


@app.post("/api/cameras", dependencies=admin_only)
def add_camera(body: CameraIn):
    camera = {"id": "CAM-" + secrets.token_hex(3).upper(), "slots": [], **body.model_dump()}
    db.cameras.insert_one(dict(camera))
    return camera


@app.put("/api/cameras/{camera_id}", dependencies=admin_only)
def edit_camera(camera_id: str, body: CameraIn):
    get_camera(camera_id)
    cameras.stop(camera_id)
    changes = body.model_dump()
    if not changes["source"]:
        del changes["source"]
    db.cameras.update_one({"id": camera_id}, {"$set": changes})
    return get_camera(camera_id)


@app.delete("/api/cameras/{camera_id}", dependencies=admin_only)
def delete_camera(camera_id: str):
    cameras.stop(camera_id)
    db.cameras.delete_one({"id": camera_id})
    return {"ok": True}


@app.post("/api/cameras/{camera_id}/upload", dependencies=admin_only)
def upload_source(camera_id: str, file: UploadFile = File(...)):
    get_camera(camera_id)
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in cameras.IMAGE_TYPES | {".mp4", ".avi", ".mov", ".mkv"}:
        raise HTTPException(400, "Upload an image or video file.")
    data = file.file.read(200 * 1024 * 1024 + 1)
    if len(data) > 200 * 1024 * 1024:
        raise HTTPException(413, "File is larger than 200 MB.")
    cameras.stop(camera_id)
    cameras.UPLOADS.mkdir(exist_ok=True)
    path = cameras.UPLOADS / f"{camera_id}{suffix}"
    path.write_bytes(data)
    db.cameras.update_one({"id": camera_id}, {"$set": {"source": str(path)}})
    return {"ok": True}


@app.put("/api/cameras/{camera_id}/slots", dependencies=admin_only)
def save_slots(camera_id: str, slots: list[SlotIn]):
    get_camera(camera_id)
    names = [s.name for s in slots]
    if len(set(names)) != len(names):
        raise HTTPException(400, "Slot names must be unique.")
    saved = [{**s.model_dump(), "id": s.id or secrets.token_hex(4)} for s in slots]
    db.cameras.update_one({"id": camera_id}, {"$set": {"slots": saved}})
    occupancy.forget(camera_id)
    return saved


@app.post("/api/cameras/{camera_id}/{action}", dependencies=admin_only)
def control(camera_id: str, action: Literal["start", "stop"]):
    camera = get_camera(camera_id)
    if action == "start":
        if not camera["source"]:
            raise HTTPException(400, "Set a camera source first.")
        cameras.start(camera_id)
    else:
        cameras.stop(camera_id)
    return {"running": cameras.running(camera_id)}


def frame_of(camera):
    frame = cameras.grab_frame(camera) if camera["source"] else None
    if frame is None:
        raise HTTPException(400, "Cannot read a frame. Check the camera source.")
    return frame


@app.get("/api/cameras/{camera_id}/frame", dependencies=admin_only)
def frame(camera_id: str):
    return Response(cv2.imencode(".jpg", frame_of(get_camera(camera_id)))[1].tobytes(), media_type="image/jpeg")


@app.get("/api/cameras/{camera_id}/suggest", dependencies=admin_only)
def suggest(camera_id: str):
    spaces = cameras.vision.detect_spaces(frame_of(get_camera(camera_id)))
    spaces.sort(key=lambda s: (round(s["box"][1], 1), s["box"][0]))
    return [{"name": f"S{i:02d}", "reserved": False,
             "polygon": [[a, b], [c, b], [c, d], [a, d]]}
            for i, (a, b, c, d) in enumerate(([min(max(v, 0), 1) for v in s["box"]] for s in spaces), 1)]


@app.get("/api/cameras/{camera_id}/stream", dependencies=signed_in)
async def stream(camera_id: str):
    if not cameras.running(camera_id):
        raise HTTPException(409, "Camera is not running.")

    async def frames():
        last = None
        while cameras.running(camera_id):
            jpeg = cameras.feeds[camera_id].jpeg
            if jpeg and jpeg is not last:
                last = jpeg
                yield b"--frame\r\nContent-Type: image/jpeg\r\n\r\n" + jpeg + b"\r\n"
            await asyncio.sleep(0.3)

    return StreamingResponse(frames(), media_type="multipart/x-mixed-replace; boundary=frame")


@app.websocket("/ws")
async def live(socket: WebSocket):
    await socket.accept()
    try:
        # Token is the first message so it does not end up in access logs.
        token = await asyncio.wait_for(socket.receive_text(), 10)
        if not auth.user_from_token(token):
            return await socket.close(code=4401)
        while auth.user_from_token(token):
            await socket.send_json(await asyncio.to_thread(reports.status))
            await asyncio.sleep(2)
        await socket.close(code=4401)
    except (WebSocketDisconnect, asyncio.TimeoutError):
        pass


# ---------- history and reports ----------
Days = Query(7, ge=1, le=366)


@app.get("/api/analytics", dependencies=signed_in)
def analytics(days: int = Days):
    return reports.analytics(days)


@app.get("/api/events", dependencies=signed_in)
def events(days: int = Days):
    return reports.events(days)


@app.get("/api/forecast", dependencies=signed_in)
def forecast(date: str | None = Query(None, pattern=r"^\d{4}-\d{2}-\d{2}$")):
    try:
        return reports.forecast(date)
    except ValueError:
        raise HTTPException(400, "That date does not exist.")


@app.get("/api/report.csv", dependencies=signed_in)
def report_csv(days: int = Days):
    return Response(reports.csv_report(days), media_type="text/csv",
                    headers={"Content-Disposition": "attachment; filename=parkvision-report.csv"})


@app.get("/api/report/summary", dependencies=signed_in)
def summary(period: Literal["daily", "monthly"] = "daily", language: Literal["English", "Telugu", "Hindi"] = "English"):
    days = "last 24 hours" if period == "daily" else "last 30 days"
    lang_code = {"English": "en-IN", "Telugu": "te-IN", "Hindi": "hi-IN"}[language]
    return assistant.ask(f"Write a {period} parking utilisation report for the {days} in {language}: "
                         "usage, peak times, occupancy patterns and why they matter, and up to three recommendations.",
                         use_documents=False, language=lang_code)


class Chat(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000)
    history: list[dict] = Field(default_factory=list, max_length=100)
    language: str = Field("en-IN", max_length=20)


@app.post("/chat", dependencies=signed_in)
def chat(body: Chat):
    monitoring.QUESTIONS.inc()
    history = [h for h in body.history if h.get("role") in ("user", "assistant") and isinstance(h.get("content"), str)]
    return assistant.ask(body.message.strip(), history, language=body.language)


# ---------- reservations ----------
class ReservationIn(BaseModel):
    camera_id: str
    slot_id: str
    start: datetime
    minutes: int = Field(..., ge=15, le=1440)


@app.get("/api/reservations")
def reservations(user=Depends(auth.current_user)):
    query = {"status": "active", "end": {"$gt": occupancy.now()}}
    if user["role"] != "admin":
        query["email"] = user["email"]
    return [clean(r) for r in db.reservations.find(query).sort("start", 1)]


@app.post("/api/reservations")
def reserve(body: ReservationIn, user=Depends(auth.current_user)):
    camera = get_camera(body.camera_id)
    slot = next((s for s in camera["slots"] if s["id"] == body.slot_id), None)
    if not slot:
        raise HTTPException(404, "Slot not found.")
    if slot.get("reserved") and user["role"] != "admin":
        raise HTTPException(403, "That slot is permanently reserved.")
    start = body.start if body.start.tzinfo else body.start.replace(tzinfo=reports.TZ)
    end = start + timedelta(minutes=body.minutes)
    if end <= occupancy.now():
        raise HTTPException(400, "Choose a time that has not passed.")
    with occupancy.lock:  # no two bookings for the same time
        if db.reservations.find_one({"camera_id": body.camera_id, "slot_id": body.slot_id, "status": "active",
                                     "start": {"$lt": end}, "end": {"$gt": start}}):
            raise HTTPException(409, "That slot is already booked for this time.")
        db.reservations.insert_one({"camera_id": body.camera_id, "slot_id": body.slot_id, "slot": slot["name"],
                                    "zone": camera["zone"], "email": user["email"], "start": start, "end": end,
                                    "status": "active"})
    return {"ok": True}


@app.delete("/api/reservations/{reservation_id}")
def cancel(reservation_id: str, user=Depends(auth.current_user)):
    for r in db.reservations.find({"status": "active"}):
        if str(r["_id"]) == reservation_id and (user["role"] == "admin" or r["email"] == user["email"]):
            db.reservations.update_one({"_id": r["_id"]}, {"$set": {"status": "cancelled"}})
            return {"ok": True}
    raise HTTPException(404, "Reservation not found.")


# ---------- QR entry records ----------
@app.post("/api/qr", dependencies=signed_in)
def qr_create():
    code = secrets.token_urlsafe(8)
    db.qr.insert_one({"code": code, "entry": occupancy.now(), "exit": None})
    return {"code": code}


@app.get("/api/qr", dependencies=signed_in)
def qr_list():
    return [clean(r) for r in db.qr.find().sort("entry", -1).limit(50)]


@app.get("/api/qr/{code}.png", dependencies=signed_in)
def qr_image(code: str):
    if not db.qr.find_one({"code": code}):
        raise HTTPException(404, "Entry record not found.")
    buffer = io.BytesIO()
    qrcode.make(code).save(buffer, "PNG")
    return Response(buffer.getvalue(), media_type="image/png")


@app.post("/api/qr/{code}/exit", dependencies=signed_in)
def qr_exit(code: str):
    record = db.qr.find_one({"code": code})
    if not record or record["exit"]:
        raise HTTPException(404, "No open entry for that code.")
    left = occupancy.now()
    db.qr.update_one({"code": code}, {"$set": {"exit": left}})
    return {"minutes": round((left - record["entry"]).total_seconds() / 60, 1)}
