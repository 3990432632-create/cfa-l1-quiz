import zipfile, re, json, os, copy
from lxml import html as LH

EPUB_DIR = r"F:\CFA\epub"
OUT_DIR = r"C:\Users\21129\EXpansion\CFA\_data"
os.makedirs(OUT_DIR, exist_ok=True)

SUBJECT_ZH = {
    "Quantitative Methods": "数量方法",
    "Economics": "经济学",
    "Corporate Issuers": "公司发行人",
    "Financial Statement Analysis": "财务报表分析",
    "Equity Investments": "权益投资",
    "Fixed Income": "固定收益",
    "Derivatives": "衍生品",
    "Alternative Investments": "另类投资",
    "Portfolio Management": "投资组合管理",
    "Ethical and Professional Standards": "道德与职业准则",
}
VOLUME_ZH = {1:"数量方法",2:"经济学",3:"公司发行人",4:"财务报表分析",5:"权益投资",
             6:"固定收益",7:"衍生品",8:"另类投资",9:"投资组合管理",10:"道德与职业准则"}

def clean(s):
    return re.sub(r"\s+", " ", (s or "")).strip()

def extract_volume(path, vol_no):
    z = zipfile.ZipFile(path)
    names = set(z.namelist())
    def txt(n): return z.read(n).decode("utf-8", errors="replace")
    def parse(n): return LH.fromstring(txt(n).encode("utf-8"))

    nav = parse("OEBPS/nav.xhtml")
    subject_en = None
    readings = []
    for a in nav.iter("a"):
        href = a.get("href") or ""
        t = clean(a.text_content())
        if not t:
            continue
        if subject_en is None and re.search(r"-T\d+\.xhtml$", href):
            subject_en = t
        m = re.search(r"-L_CFA(\d+)-L-s01\.xhtml$", href)
        if m:
            code = "CFA" + m.group(1)
            if not any(r[0] == code for r in readings):
                readings.append((code, t))

    out = []
    for code, title in readings:
        los_file = next((n for n in names if re.search(r"-L_%s-L-s01\.xhtml$" % code, n)), None)
        body_file = next((n for n in names if re.search(r"-R_%s\.xhtml$" % code, n)), None)
        q_file = "OEBPS/%s-eorq-q.xhtml" % code
        a_file = "OEBPS/%s-eorq-a.xhtml" % code
        if q_file not in names: q_file = None
        if a_file not in names: a_file = None

        los = []
        if los_file:
            d = parse(los_file)
            for li in d.xpath('.//ul[@class="simple"]/li'):
                t = clean(li.text_content())
                t = re.sub(r"^☐\s*", "", t)
                if t: los.append(t)

        sections = []
        if body_file:
            d = parse(body_file)
            for h in d.xpath(".//h1 | .//h2 | .//h3"):
                if h.get("class") == "los":
                    continue
                t = clean(h.text_content())
                if t:
                    sections.append({"level": int(h.tag[1]), "heading": t, "id": h.get("id")})

        questions = []
        solutions = []
        if q_file and a_file:
            dq = parse(q_file); da = parse(a_file)
            qlis = dq.xpath('.//ol[@class="order"]/li')
            alis = da.xpath('.//ol[@class="order"]/li')
            for i, qli in enumerate(qlis):
                qc = copy.deepcopy(qli)
                for ol in qc.xpath('./ol[@class="upper-alpha"]'):
                    ol.getparent().remove(ol)
                stem = clean(qc.text_content())
                options = [clean(li.text_content()) for li in qli.xpath('./ol[@class="upper-alpha"]/li')]
                sol = clean(alis[i].text_content()) if i < len(alis) else ""
                m = re.match(r"^([A-C])\s+is correct", sol)
                questions.append({"n": i+1, "stem": stem, "options": options})
                solutions.append({"n": i+1, "answer": m.group(1) if m else None, "solution": sol})

        out.append({"code": code, "title": title, "los": los, "sections": sections,
                    "questions": questions, "solutions": solutions})

    glossary = []
    g = parse("OEBPS/glossary.xhtml")
    for dt in g.xpath(".//dt"):
        term = clean(dt.text_content())
        dd = dt.getnext()
        definition = ""
        if dd is not None and dd.tag == "dd":
            definition = clean(dd.text_content())
        if term:
            glossary.append({"term": term, "definition": definition})

    zh = SUBJECT_ZH.get(subject_en, "") or VOLUME_ZH.get(vol_no, "")
    return {"volume": vol_no, "subject": subject_en, "subject_zh": zh,
            "readings": out, "glossary": glossary}

files = []
for f in os.listdir(EPUB_DIR):
    m = re.match(r"cfa-program2025L1V(\d+)\.epub$", f, re.I)
    if m:
        files.append((int(m.group(1)), os.path.join(EPUB_DIR, f)))
files.sort()

index = []
for vol_no, path in files:
    data = extract_volume(path, vol_no)
    fn = os.path.join(OUT_DIR, "v%02d.json" % vol_no)
    with open(fn, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1)
    nq = sum(len(r["questions"]) for r in data["readings"])
    nlos = sum(len(r["los"]) for r in data["readings"])
    index.append({"volume": vol_no, "subject": data["subject"], "subject_zh": data["subject_zh"],
                  "readings": len(data["readings"]), "los": nlos, "questions": nq,
                  "glossary": len(data["glossary"]), "file": os.path.basename(fn)})
    print("V%02d %-36s %-8s readings=%-3d los=%-4d q=%-4d glossary=%d" % (
        vol_no, (data["subject"] or "")[:36], data["subject_zh"], len(data["readings"]), nlos, nq, len(data["glossary"])))

with open(os.path.join(OUT_DIR, "index.json"), "w", encoding="utf-8") as fh:
    json.dump(index, fh, ensure_ascii=False, indent=1)
print("DONE ->", OUT_DIR)
