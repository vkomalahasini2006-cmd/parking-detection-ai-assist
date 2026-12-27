# ParkVision AI monitoring

1. Set up the project as in the main README.
2. In `backend` (venv active): `pip install -r requirements.txt`, then
   `uvicorn main:app --port 8000`
3. With Docker Desktop running: `cd monitoring` then `docker compose up -d`
4. Open http://localhost:3001 (first login admin / admin), Dashboards > ParkVision AI Monitoring.
5. Ask EDITH a few questions and run a few detections so the graphs have data.

Check http://localhost:9090/targets shows the backend as UP. Counters reset when the backend restarts.
For the cost panel, set GROQ_INPUT_PRICE_PER_M and GROQ_OUTPUT_PRICE_PER_M in backend/.env.
