# ParkVision AI

`backend/` FastAPI, MongoDB, YOLO, Groq · `frontend/` React · `monitoring/` Prometheus + Grafana · `ml/` retraining

## Run (Windows PowerShell)

Backend:

    cd backend
    py -3.12 -m venv .venv
    .venv\Scripts\Activate.ps1
    pip install -r requirements.txt
    copy .env.example .env      # set GROQ_API_KEY and MONGODB_URI
    uvicorn main:app --port 8000

No MongoDB installed? Delete the MONGODB_URI line; data is then lost on restart.
`yolo11n.pt` (vehicles) and `best.pt` (spaces) must stay in `backend/`.

Frontend, in a second terminal:

    cd frontend
    npm install
    npm run dev

Open http://localhost:3000. **The first account you create is the administrator.**

## Set up a parking area
1. Layout: add a camera (name, floor). Source is `0` for a webcam or an RTSP URL, or upload a video/photo.
2. Click four corners per space (or "Suggest with AI" and correct the result), mark reserved ones, save.
3. Live Monitoring: Start feed. Status, events and history fill in from then on.

Feeds stop when the backend restarts; start them again. Run one backend process only.

## Documents (RAG)
Put `.txt` or `.md` files in `backend/knowledge/`, with one `## Heading` per topic. Changes are picked up automatically.
Retrieval is keyword based (BM25). Check it with `python ml/eval_rag.py`.

## Limits
- Not included: licence plate recognition.
- Forecasts need at least two past weeks of the same weekday.
- "Vehicles outside slots" also counts cars driving through the view.
- Double parking means one vehicle box covering two slots; check it by eye, angled cameras cause false alarms.
- Stay duration is unknown for cars already parked when the feed started.
- QR entries are separate records; they are not matched to a slot.
- Voice input needs Chrome or Edge. Telugu/Hindi speech depends on the voices on your computer.
- Meant for local demos. Put it behind HTTPS before exposing it to a network.

## Monitoring
See `monitoring/README.md`.

# Parking_Detection-Ai_Assist-
