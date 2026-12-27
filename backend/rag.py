"""Retrieval over the documents in knowledge/: one chunk per "## " section, ranked with BM25."""
import math
import os
import re
import time
from collections import Counter
from pathlib import Path

import monitoring

FOLDER = Path(os.getenv("KNOWLEDGE_DIR") or Path(__file__).with_name("knowledge"))
MIN_SCORE = float(os.getenv("RAG_MIN_SCORE", "2.0"))
STOP = set("park parking vehicle a an and are as at be but by can could do does for from how i if in is it its me my of on or "
           "our should the there this to was we what when where which who will with you your am have has "
           "happen happens get please tell about any much many".split())
# Words drivers use -> words the documents use.
SYNONYMS = {"fee": "charge", "cost": "charge", "price": "charge", "rate": "charge", "pay": "charge",
            "timing": "opening", "open": "opening", "close": "opening", "bike": "wheeler",
            "scooter": "wheeler", "motorcycle": "wheeler", "car": "car", "booking": "reserve",
            "book": "reserve", "reservation": "reserve", "license": "number", "licence": "number",
            "plate": "plate", "penalty": "fine", "hit": "damage", "scratch": "damage", "accident": "emergency",
            "disabled": "disability", "handicapped": "disability", "speed": "drive", "fast": "drive",
            "laptop": "valuable", "bag": "valuable", "numbered": "number", "scratched": "damage", "damaged": "damage", "wrong": "wrong", "mistake": "wrong", "accurate": "wrong", "overnight": "overnight",
            "rule": "guideline", "regulation": "guideline", "policy": "policy", "instruction": "guideline", "safety": "emergency"}
BROAD_RULES_RE = re.compile(r"\b(rule|rules|guideline|guidelines|policy|policies|regulation|regulations|instructions?|do'?s?\s+and\s+don'?ts?|follow)\b", re.I)

_cache = {"stamp": None, "chunks": []}


def tokens(text):
    words = []
    for word in re.findall(r"[a-z0-9]+", text.lower()):
        if word in STOP:
            continue
        if len(word) > 3 and word.endswith("s") and not word.endswith("ss"):
            word = word[:-1]
        words.append(SYNONYMS.get(word, word))
    return words


def chunks():
    """Re-read the folder whenever a file changes."""
    files = sorted(p for p in FOLDER.glob("*") if p.suffix.lower() in (".txt", ".md"))
    stamp = [(p.name, p.stat().st_mtime) for p in files]
    if stamp != _cache["stamp"]:
        found = []
        for path in files:
            head, *sections = re.split(r"(?m)^## +", path.read_text(encoding="utf-8-sig"))
            sample = "SAMPLE DATA" in head.upper()
            meta = f"{path.stem.replace('_', ' ')} {head.splitlines()[0] if head.splitlines() else ''}"
            for section in sections:
                title, _, body = section.partition("\n")
                if body.strip():
                    found.append({"source": path.name, "title": title.strip(), "text": body.strip(), "sample": sample,
                                  "tokens": Counter(tokens(f"{title} {title} {title} {meta} {body}"))})
        _cache.update(stamp=stamp, chunks=found)
    return _cache["chunks"]


def search(query, k=5):
    started = time.perf_counter()
    docs = chunks()
    if BROAD_RULES_RE.search(query):
        # Broad "rules/policies/guidelines" questions should see the full set of guidelines & policies,
        # not just whichever single chunk happened to mention "follow".
        wanted = [
            d for d in docs
            if d["source"] in ("parking_guidelines.txt", "parking_policies.txt")
            or d["title"].lower() == "entry and exit"
        ]
        if wanted:
            monitoring.RAG_LATENCY.observe(time.perf_counter() - started)
            monitoring.RAG_QUERIES.labels("hit").inc()
            return [{**{k_: v for k_, v in doc.items() if k_ != "tokens"}, "score": 10.0} for doc in wanted[:15]]
    words = set(tokens(query))
    average = sum(sum(d["tokens"].values()) for d in docs) / max(len(docs), 1)
    scored = []
    for doc in docs:
        length = sum(doc["tokens"].values())
        score = 0.0
        for word in words:
            tf = doc["tokens"][word]
            if tf:
                df = sum(1 for d in docs if word in d["tokens"])
                idf = math.log(1 + (len(docs) - df + 0.5) / (df + 0.5))
                score += idf * tf * 2.5 / (tf + 1.5 * (0.25 + 0.75 * length / average))
        if score >= MIN_SCORE:
            scored.append((score, doc))
    scored.sort(key=lambda item: -item[0])
    monitoring.RAG_LATENCY.observe(time.perf_counter() - started)
    monitoring.RAG_QUERIES.labels("hit" if scored else "miss").inc()
    if scored:
        monitoring.RAG_SCORE.observe(scored[0][0])
    return [{**{k_: v for k_, v in doc.items() if k_ != "tokens"}, "score": round(score, 2)}
            for score, doc in scored[:k]]
