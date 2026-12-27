"""Accounts with PBKDF2 password hashes and signed, expiring tokens. First account is admin."""
import base64
import hashlib
import hmac
import html
import json
import os
import secrets
import smtplib
import time
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from db import db

router = APIRouter(prefix="/api/auth")


def _secret():
    if os.getenv("SECRET_KEY"):
        return os.environ["SECRET_KEY"].encode()
    path = Path(__file__).with_name(".secret_key")
    if not path.exists():
        path.write_text(secrets.token_hex(32))
    return path.read_text().encode()


SECRET = _secret()


def hash_password(password, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 300_000).hex()
    return f"{salt}${digest}"


def _sign(body):
    return hmac.new(SECRET, body.encode(), hashlib.sha256).hexdigest()


def make_token(email):
    body = base64.urlsafe_b64encode(json.dumps({"sub": email, "exp": time.time() + 12 * 3600}).encode()).decode()
    return f"{body}.{_sign(body)}"


def user_from_token(token):
    try:
        body, sig = token.split(".")
        if not hmac.compare_digest(sig, _sign(body)):
            return None
        data = json.loads(base64.urlsafe_b64decode(body))
        return db.users.find_one({"email": data["sub"]}) if data["exp"] > time.time() else None
    except Exception:
        return None


def current_user(request: Request):
    # ?token= is for <img> streams and downloads, which cannot send headers.
    header = request.headers.get("authorization", "")
    token = header[7:] if header.startswith("Bearer ") else request.query_params.get("token", "")
    user = user_from_token(token)
    if not user:
        raise HTTPException(401, "Please sign in.")
    return user


def admin(user=Depends(current_user)):
    if user["role"] != "admin":
        raise HTTPException(403, "Administrator access is required.")
    return user


class Register(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=80)
    email: str = Field(..., pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    password: str = Field(..., min_length=8, max_length=128)


class Login(BaseModel):
    email: str
    password: str = Field(..., max_length=128)


def public(user):
    return {"name": user["name"], "email": user["email"], "role": user["role"]}


@router.post("/register")
def register(body: Register):
    email = body.email.strip().lower()
    if db.users.find_one({"email": email}):
        raise HTTPException(409, "An account with that email already exists.")
    user = {"email": email, "name": body.full_name.strip(), "password": hash_password(body.password),
            "role": "admin" if db.users.count_documents({}) == 0 else "operator"}
    db.users.insert_one(user)
    return {"user": public(user), "message": "Account created. You can sign in now."}


@router.post("/login")
def login(body: Login):
    user = db.users.find_one({"email": body.email.strip().lower()})
    if not user or not hmac.compare_digest(
        hash_password(body.password, user["password"].split("$")[0]), user["password"]
    ):
        raise HTTPException(401, "Wrong email or password.")
    return {"user": public(user), "access_token": make_token(user["email"])}


class ForgotPassword(BaseModel):
    email: str = Field(..., pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


class ResetPassword(BaseModel):
    token: str = Field(..., min_length=16, max_length=256)
    password: str = Field(..., min_length=8, max_length=128)


RESET_TTL_MINUTES = 30


def _token_hash(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode()).hexdigest()


def _send_reset_email(to_email: str, name: str, reset_url: str):
    host = os.getenv("SMTP_HOST", "smtp.gmail.com").strip()
    port = int(os.getenv("SMTP_PORT", "587"))
    user = os.getenv("SMTP_USER", "").strip()
    password = os.getenv("SMTP_PASSWORD", "").strip().replace(" ", "")
    sender = os.getenv("SMTP_FROM", user).strip()
    if not user or not password:
        raise HTTPException(
            503,
            "Email sending is not configured yet. Set SMTP_USER and a Gmail App Password in SMTP_PASSWORD inside backend/.env.",
        )

    msg = EmailMessage()
    msg["Subject"] = "Reset your ParkVision AI password"
    msg["From"] = f"ParkVision AI <{sender}>"
    msg["To"] = to_email
    msg.set_content(
        f"Hi {name},\n\n"
        f"We received a request to reset your ParkVision AI password.\n"
        f"Open the link below within {RESET_TTL_MINUTES} minutes to choose a new password:\n\n"
        f"{reset_url}\n\n"
        f"If you did not request this, you can safely ignore this email.\n"
    )
    safe_name = html.escape(name)
    safe_url = html.escape(reset_url, quote=True)
    msg.add_alternative(
        f"""\
<html>
  <body style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.6;">
    <h2 style="color: #4f46e5;">Reset your ParkVision AI password</h2>
    <p>Hi {safe_name},</p>
    <p>We received a request to reset your ParkVision AI password. Click the button below within <strong>{RESET_TTL_MINUTES} minutes</strong> to choose a new password:</p>
    <p style="margin: 24px 0;">
      <a href="{safe_url}" style="background: #7c3aed; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600;">Reset Password</a>
    </p>
    <p style="font-size: 13px; color: #6b7280;">Or copy and paste this link into your browser:<br />{safe_url}</p>
    <p style="font-size: 13px; color: #6b7280;">If you did not request this, you can safely ignore this email.</p>
  </body>
</html>
""",
        subtype="html",
    )

    try:
        if port == 465:
            with smtplib.SMTP_SSL(host, port, timeout=15) as smtp:
                smtp.login(user, password)
                smtp.send_message(msg)
        else:
            with smtplib.SMTP(host, port, timeout=15) as smtp:
                smtp.ehlo()
                smtp.starttls()
                smtp.ehlo()
                smtp.login(user, password)
                smtp.send_message(msg)
    except smtplib.SMTPAuthenticationError:
        raise HTTPException(
            502,
            "Gmail rejected the SMTP login. Make sure 2-Step Verification is enabled and SMTP_PASSWORD is a valid 16-character Gmail App Password.",
        )
    except Exception as error:
        print(f"Password reset email failed: {error}")
        raise HTTPException(502, "Could not send password reset email. Check your SMTP settings and try again.")


@router.post("/forgot-password")
def forgot(body: ForgotPassword):
    if not os.getenv("SMTP_USER", "").strip() or not os.getenv("SMTP_PASSWORD", "").strip():
        raise HTTPException(
            503,
            "Email sending is not configured yet. Set SMTP_USER=parkvision777@gmail.com and a Gmail App Password in SMTP_PASSWORD inside backend/.env.",
        )
    email = body.email.strip().lower()
    user = db.users.find_one({"email": email})
    if user:
        raw_token = secrets.token_urlsafe(32)
        now = datetime.now(timezone.utc)
        db.password_resets.delete_many({"email": email})
        db.password_resets.insert_one({
            "email": email,
            "token_hash": _token_hash(raw_token),
            "created_at": now,
            "expires_at": now + timedelta(minutes=RESET_TTL_MINUTES),
            "used": False,
        })
        frontend = os.getenv("FRONTEND_URL", "http://localhost:3000").rstrip("/")
        reset_url = f"{frontend}/reset-password?token={raw_token}"
        _send_reset_email(email, user.get("name", "there"), reset_url)
    return {"message": f"If an account exists for {email}, a password reset link has been sent from {os.getenv('SMTP_FROM') or os.getenv('SMTP_USER')}."}


@router.post("/reset-password")
def reset_password(body: ResetPassword):
    record = db.password_resets.find_one({"token_hash": _token_hash(body.token), "used": False})
    now = datetime.now(timezone.utc)
    expires_at = record.get("expires_at") if record else None
    if expires_at is not None and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if not record or not expires_at or expires_at <= now:
        raise HTTPException(400, "This reset link is invalid or has expired.")
    result = db.users.update_one({"email": record["email"]}, {"$set": {"password": hash_password(body.password)}})
    if result.matched_count == 0:
        raise HTTPException(400, "This reset link is invalid or has expired.")
    db.password_resets.delete_many({"email": record["email"]})
    return {"message": "Password updated. You can sign in now."}
