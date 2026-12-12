# -*- coding: utf-8 -*-
"""Build www/data.js from _data/.

Uses bilingual zh_vNN.json when present, otherwise English-only vNN.json
(produced by extract.py). Run from anywhere; paths are relative to this file.
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "..", "_data")
OUT = os.path.join(HERE, "..", "www", "data.js")

volumes = []
seen_terms = set()

for v in range(1, 11):
    zh_path = os.path.join(DATA, "zh_v%02d.json" % v)
    en_path = os.path.join(DATA, "v%02d.json" % v)
    path = zh_path if os.path.exists(zh_path) else en_path
    if not os.path.exists(path):
        continue
    src = json.load(open(path, encoding="utf-8"))
    bilingual = os.path.exists(zh_path)

    readings = []
    for r in src["readings"]:
        if bilingual:
            questions = [{
                "n": q["n"], "stem": q.get("stem", ""), "options": q.get("options", []),
                "answer": q.get("answer"), "solution": q.get("solution", ""),
                "solution_zh": q.get("solution_zh", ""),
            } for q in r["questions"]]
            title_zh = r.get("title_zh") or r["title"]
        else:
            sols = {s["n"]: s for s in r.get("solutions", [])}
            questions = [{
                "n": q["n"], "stem": q.get("stem", ""), "options": q.get("options", []),
                "answer": sols.get(q["n"], {}).get("answer"),
                "solution": sols.get(q["n"], {}).get("solution", ""),
                "solution_zh": "",
            } for q in r["questions"]]
            title_zh = r["title"]

        for q in questions:
            q["type"] = "mcq" if (q["options"] and q["answer"]) else "open"

        readings.append({
            "code": r["code"], "title": r["title"], "title_zh": title_zh,
            "questions": questions,
        })

    glossary = []
    for g in src.get("glossary", []):
        term = (g.get("term") or "").strip()
        if not term or term.lower() in seen_terms:
            continue
        seen_terms.add(term.lower())
        glossary.append({
            "term": term,
            "term_zh": g.get("term_zh") or term,
            "definition": g.get("definition", ""),
            "definition_zh": g.get("definition_zh", ""),
        })

    volumes.append({
        "n": src["volume"], "subject": src.get("subject", ""),
        "subject_zh": src.get("subject_zh", ""),
        "readings": readings, "glossary": glossary,
    })

out = {"volumes": volumes, "glossary": [g for v in volumes for g in v["glossary"]]}
js = "window.CFA_DATA = " + json.dumps(out, ensure_ascii=False) + ";\n"
# keep </script> from breaking if inlined
js = js.replace("</", "<\\/")
with open(OUT, "w", encoding="utf-8") as f:
    f.write(js)

print("written:", OUT, os.path.getsize(OUT), "bytes")
print("volumes:", len(volumes),
      "| questions:", sum(len(r["questions"]) for v in volumes for r in v["readings"]),
      "| glossary:", len(out["glossary"]))
