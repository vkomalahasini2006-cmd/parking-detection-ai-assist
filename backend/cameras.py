"""Camera registry and one reader thread per running feed (webcam index, video, image or RTSP)."""
import os
import threading
import time
from pathlib import Path

import cv2

import occupancy
import vision
from db import db

INTERVAL = float(os.getenv("FRAME_INTERVAL", "1.0"))
UPLOADS = Path(__file__).with_name("uploads")
IMAGE_TYPES = {".jpg", ".jpeg", ".png", ".webp"}


class Feed(threading.Thread):
    def __init__(self, camera_id):
        super().__init__(daemon=True)
        self.camera_id = camera_id
        self.stopping = threading.Event()
        self.frame = None
        self.jpeg = None
        self.error = None

    def run(self):
        camera = db.cameras.find_one({"id": self.camera_id}, {"_id": 0})
        source = camera["source"]
        is_image = Path(source).suffix.lower() in IMAGE_TYPES
        is_file = Path(source).is_file()
        capture = None if is_image else cv2.VideoCapture(int(source) if source.isdigit() else source)
        try:
            while not self.stopping.is_set():
                started = time.time()
                if is_image:
                    ok, frame = True, cv2.imread(source)
                    ok = frame is not None
                else:
                    if is_file:  # play files at real speed by skipping ahead
                        for _ in range(int((capture.get(cv2.CAP_PROP_FPS) or 25) * INTERVAL) - 1):
                            capture.grab()
                    ok, frame = capture.read()
                    if not ok and is_file:
                        capture.set(cv2.CAP_PROP_POS_FRAMES, 0)
                        ok, frame = capture.read()
                if not ok:
                    self.error, self.frame, self.jpeg = "Cannot read this camera source.", None, None
                    self.stopping.wait(3)
                    if capture is not None and not is_file:
                        capture.open(int(source) if source.isdigit() else source)
                    continue
                camera = db.cameras.find_one({"id": self.camera_id}, {"_id": 0})  # layout may have changed
                if not camera:
                    break
                self.process(camera, frame)
                self.stopping.wait(max(0.0, INTERVAL - (time.time() - started)))
        except Exception as error:
            self.error = "Processing failed. See the server log."
            print(f"Feed {self.camera_id} failed: {error}")
        finally:
            if capture is not None:
                capture.release()

    def process(self, camera, frame):
        slots = camera.get("slots", [])
        view = frame.copy()
        h, w = view.shape[:2]
        if slots:
            state, outside, straddling = vision.analyse(slots, vision.detect_vehicles(frame), vision.detect_spaces(frame))
            occupancy.update(camera, state, outside, straddling)
            for slot in slots:
                pts = (vision.np.array(slot["polygon"]) * (w, h)).astype(int)
                colour = (246, 124, 139) if state[slot["id"]]["occupied"] else (153, 211, 52)
                cv2.polylines(view, [pts], True, colour, 2)
                cv2.putText(view, slot["name"], tuple(pts[0]), cv2.FONT_HERSHEY_SIMPLEX, 0.5, colour, 1)
            for v in outside:
                x1, y1, x2, y2 = (vision.np.array(v["box"]) * (w, h, w, h)).astype(int)
                cv2.rectangle(view, (x1, y1), (x2, y2), (0, 80, 255), 2)
        self.frame = frame
        self.jpeg = cv2.imencode(".jpg", view)[1].tobytes()
        self.error = None


feeds = {}


def running(camera_id):
    feed = feeds.get(camera_id)
    return bool(feed and feed.is_alive())


def start(camera_id):
    if not running(camera_id):
        feeds[camera_id] = Feed(camera_id)
        feeds[camera_id].start()


def stop(camera_id):
    feed = feeds.pop(camera_id, None)
    if feed:
        feed.stopping.set()
        feed.join(timeout=10)
    occupancy.forget(camera_id)


def grab_frame(camera):
    """Current frame for the layout editor, reading the source once if the feed is stopped."""
    feed = feeds.get(camera["id"])
    if feed and feed.frame is not None:
        return feed.frame
    source = camera["source"]
    if Path(source).suffix.lower() in IMAGE_TYPES:
        return cv2.imread(source)
    capture = cv2.VideoCapture(int(source) if source.isdigit() else source)
    ok, frame = capture.read()
    capture.release()
    return frame if ok else None
