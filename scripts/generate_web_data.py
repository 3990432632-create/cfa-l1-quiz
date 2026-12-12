# -*- coding: utf-8 -*-
"""Merge zh_v01..zh_v10 into a single embedded JS data bundle for the quiz app."""
import json, glob, os, re

DATA = r"C:\Users\21129\EXpansion\CFA\_data"
APP = r"C:\Users\21129\EXpansion\CFA\app"
os.makedirs(APP, exist_ok=True)

volumes = []
for v in range(1, 11):
    fn = os.path.join(DATA, "zh_v%02d.json" % v)
    src = json.load(open(fn, encoding="utf-8"))
    readings = []
    for r in src["readings"]:
        qs = []
        for q in r["questions"]:
            opts = q.get("options") or []
            ans = q.get("answer")
            qs.append({
                "n": q["n"],
                "type": "mcq" if (opts and ans) else "open",
                "stem": q.get("stem", ""),
                "options": opts,
                "answer": ans,
                "solution": q.get("solution", ""),
                "solution_zh": q.get("solution_zh", ""),
            })
        readings.append({
            "code": r["code"],
            "title": r["title"],
            "title_zh": r.get("title_zh", r["title"]),
            "questions": qs,
        })
    volumes.append({
        "n": src["volume"],
        "subject": src.get("subject", ""),
        "subject_zh": src.get("subject_zh", ""),
        "readings": readings,
    })

glossary = []
seen = set()
for v in range(1, 11):
    src = json.load(open(os.path.join(DATA, "zh_v%02d.json" % v), encoding="utf-8"))
    for g in src.get("glossary", []):
        t = (g.get("term") or "").strip()
        if not t or t.lower() in seen:
            continue
        seen.add(t.lower())
        glossary.append({
            "term": t,
            "term_zh": g.get("term_zh", ""),
            "definition": g.get("definition", ""),
            "definition_zh": g.get("definition_zh", ""),
        })

payload = {"volumes": volumes, "glossary": glossary}
js = "window.CFA_DATA = " + json.dumps(payload, ensure_ascii=False) + ";\n"
# Defuse any literal "</script" inside strings so the bundle can be inlined.
js = js.replace("</", "<\\/")

out = os.path.join(APP, "data.js")
with open(out, "w", encoding="utf-8") as f:
    f.write(js)

n_q = sum(len(r["questions"]) for v in volumes for r in v["readings"])
n_mcq = sum(1 for v in volumes for r in v["readings"] for q in r["questions"] if q["type"] == "mcq")
print("volumes:", len(volumes))
print("questions:", n_q, "| mcq:", n_mcq, "| open:", n_q - n_mcq)
print("glossary:", len(glossary))
print("written:", out, os.path.getsize(out), "bytes")
