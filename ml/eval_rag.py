"""Retrieval quality on labelled questions. Run from the project folder: python ml/eval_rag.py"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
import rag

# (question, expected section title, or None when the documents do not answer it)
CASES = [
    ("What are the opening hours?", "Opening hours"),
    ("What are the parking timings?", "Opening hours"),
    ("How much does it cost to park a car?", "Parking charges"),
    ("What is the fee for a bike?", "Parking charges"),
    ("Can I leave my car overnight?", "Maximum stay"),
    ("I lost my ticket", "Lost parking ticket"),
    ("Is there a fine for using two slots?", "Violations"),
    ("Who can use accessible parking?", "Reserved parking"),
    ("What is the speed limit inside?", "Driving inside the parking area"),
    ("Someone scratched my vehicle", "If your vehicle is blocked or damaged"),
    ("There is a fire, whom do I call?", "Emergencies"),
    ("Can I keep my laptop in the car?", "Valuables"),
    ("Does it read number plates?", "Does the system read number plates?"),
    ("Can I book a slot online?", "Can I reserve a slot?"),
    ("How fast does the slot status change?", "How quickly does a status change?"),
    ("Can the system make mistakes?", "Can the system be wrong?"),
    ("How are slots numbered?", "Main zone"),
    ("Do you have EV charging?", None),
    ("Is there a car wash?", None),
]
# Plate questions are also answered by the privacy section.
ALSO = {"Does it read number plates?": {"Camera and privacy"}}

first = top3 = answerable = rejected = 0
for question, expected in CASES:
    found = [c["title"] for c in rag.search(question)]
    if expected is None:
        rejected += not found
        if found:
            print(f"SHOULD MISS  {question!r} -> {found[0]}")
        continue
    answerable += 1
    good = {expected} | ALSO.get(question, set())
    first += bool(found) and found[0] in good
    top3 += bool(good & set(found))
    if not found or found[0] not in good:
        print(f"NOT FIRST    {question!r} -> {found}")
print(f"sections indexed: {len(rag.chunks())}")
print(f"right section first: {first}/{answerable}   in top 3: {top3}/{answerable}")
print(f"unanswerable correctly returned nothing: {rejected}/{len(CASES) - answerable}")
