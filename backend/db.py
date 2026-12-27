"""MongoDB access. Without MONGODB_URI an in-memory database is used (lost on restart)."""
import os

from dotenv import load_dotenv

load_dotenv()

PERSISTENT = bool(os.getenv("MONGODB_URI"))
if PERSISTENT:
    from pymongo import MongoClient

    client = MongoClient(os.environ["MONGODB_URI"], tz_aware=True, serverSelectionTimeoutMS=5000)
else:
    import mongomock

    client = mongomock.MongoClient(tz_aware=True)

db = client[os.getenv("MONGODB_DB", "parkvision")]
db.users.create_index("email", unique=True)
db.password_resets.create_index("token_hash", unique=True)
db.password_resets.create_index("expires_at", expireAfterSeconds=0)
db.events.create_index("ts")
db.samples.create_index("ts")
db.detections.create_index("ts")
db.qr.create_index("code", unique=True)


def clean(doc):
    """Mongo document -> JSON-safe dict with a string id."""
    if doc is None:
        return None
    out = {k: (v.isoformat() if hasattr(v, "isoformat") else v) for k, v in doc.items() if k != "password"}
    if "_id" in out:
        out["id"] = str(out.pop("_id"))
    return out
