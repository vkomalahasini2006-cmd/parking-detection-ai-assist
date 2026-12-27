"""Prometheus metrics for ParkVision AI, scraped from GET /metrics and shown in Grafana."""
import os
import time

import psutil
from fastapi import Request, Response
from prometheus_client import CONTENT_TYPE_LATEST, Counter, Gauge, Histogram, generate_latest

REQUESTS = Counter("parkvision_requests_total", "API requests", ["endpoint", "status"])
LATENCY = Histogram(
    "parkvision_request_seconds", "Response time", ["endpoint"],
    buckets=(0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 30),
)
QUESTIONS = Counter("parkvision_questions_total", "Chat questions submitted")
TOKENS = Counter("parkvision_llm_tokens_total", "Groq tokens used", ["type"])
COST = Counter("parkvision_llm_cost_usd_total", "Estimated Groq cost in USD")
CONFIDENCE = Histogram(
    "parkvision_detection_confidence", "Confidence of each detected space",
    buckets=(0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0),
)
SPACES = Counter("parkvision_spaces_detected_total", "Spaces detected", ["status"])
EMPTY_IMAGES = Counter("parkvision_empty_detections_total", "Images with no space found")

RAG_QUERIES = Counter("parkvision_rag_queries_total", "Document searches", ["result"])
RAG_LATENCY = Histogram("parkvision_rag_retrieval_seconds", "Document search time",
                        buckets=(0.001, 0.005, 0.01, 0.05, 0.1, 0.5))
RAG_SCORE = Histogram("parkvision_rag_top_score", "BM25 score of the best chunk",
                      buckets=(2, 3, 4, 6, 8, 12, 20))
for _result in ("hit", "miss"):
    RAG_QUERIES.labels(_result)

# Own gauges because prometheus_client's process_* metrics do not work on Windows.
_process = psutil.Process()
CPU = Gauge("parkvision_cpu_percent", "Backend CPU, percent of the whole machine")
CPU.set_function(lambda: _process.cpu_percent() / psutil.cpu_count())
MEMORY = Gauge("parkvision_memory_bytes", "Backend resident memory")
MEMORY.set_function(lambda: _process.memory_info().rss)

# Create the series at zero so Grafana shows 0 instead of "No data".
for _type in ("prompt", "completion"):
    TOKENS.labels(_type)
for _endpoint in ("/chat", "/detect"):
    REQUESTS.labels(_endpoint, "200")


def record_usage(usage):
    if usage is None:
        return
    TOKENS.labels("prompt").inc(usage.prompt_tokens)
    TOKENS.labels("completion").inc(usage.completion_tokens)
    # Set these from Groq's pricing page; cost stays 0 until you do.
    COST.inc(
        usage.prompt_tokens / 1e6 * float(os.getenv("GROQ_INPUT_PRICE_PER_M", "0"))
        + usage.completion_tokens / 1e6 * float(os.getenv("GROQ_OUTPUT_PRICE_PER_M", "0"))
    )


def setup(app):
    @app.middleware("http")
    async def track(request: Request, call_next):
        start = time.perf_counter()
        status = 500
        try:
            response = await call_next(request)
            status = response.status_code
            return response
        finally:
            route = request.scope.get("route")
            endpoint = getattr(route, "path", "other")
            if endpoint in ("/chat", "/detect") and request.method == "POST":
                REQUESTS.labels(endpoint, str(status)).inc()
                LATENCY.labels(endpoint).observe(time.perf_counter() - start)

    @app.get("/metrics", include_in_schema=False)
    def metrics():
        return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)
