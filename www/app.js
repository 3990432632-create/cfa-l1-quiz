"use strict";

const DATA = window.CFA_DATA;
const LS_KEY = "cfa_progress_v1";

/* ---------- progress ---------- */
function loadProgress() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; }
  catch (e) { return {}; }
}
function saveProgress(p) { localStorage.setItem(LS_KEY, JSON.stringify(p)); }

let progress = loadProgress();
let stack = [];           // navigation stack: {type, payload}
let session = null;       // active quiz session

/* ---------- question index ---------- */
// qid -> { vol, code, q, subject_zh, title_zh }
const QINDEX = {};
for (const v of DATA.volumes) {
  for (const r of v.readings) {
    for (const q of r.questions) {
      const id = qid(v.n, r.code, q.n);
      QINDEX[id] = { vol: v.n, code: r.code, q, subject_zh: v.subject_zh, title_zh: r.title_zh };
    }
  }
}

function qid(vol, code, n) { return "v" + vol + "-" + code + "-" + n; }

function statsOf(ids) {
  let c = 0, w = 0;
  for (const id of ids) { const p = progress[id]; if (p) { c += p.c; w += p.w; } }
  return { c, w, done: c + w, pct: (c + w) ? Math.round(100 * c / (c + w)) : null };
}

function idsOfReading(v, r) { return r.questions.map(q => qid(v, r.code, q.n)); }
function idsOfVolume(v) { return v.readings.flatMap(r => idsOfReading(v.n, r)); }

/* ---------- dom helpers ---------- */
const $ = (sel, root) => (root || document).querySelector(sel);
const content = $("#content");
const backBtn = $("#backBtn");
const titleEl = $("#title");

function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

/* ---------- navigation ---------- */
function push(type, payload, title) {
  stack.push({ type, payload, title: titleEl.textContent });
  render(type, payload);
  if (title) titleEl.textContent = title;
  backBtn.hidden = stack.length <= 1;
}

function pop() {
  stack.pop();
  const top = stack[stack.length - 1];
  if (!top) { showHome(); return; }
  titleEl.textContent = top.title || "CFA L1 刷题";
  render(top.type, top.payload);
  backBtn.hidden = stack.length <= 1;
}

function showHome() {
  stack = [];
  session = null;
  titleEl.textContent = "CFA L1 刷题";
  backBtn.hidden = true;
  render("home", null);
  setActiveTab("home");
}

backBtn.addEventListener("click", pop);

function setActiveTab(name) {
  document.querySelectorAll("#tabbar .tab").forEach(t => t.classList.toggle("active", t.dataset.nav === name));
}
document.querySelectorAll("#tabbar .tab").forEach(t => {
  t.addEventListener("click", () => {
    const name = t.dataset.nav;
    if (name === "home") showHome();
    else { stack = []; session = null; titleEl.textContent = labelOf(name); backBtn.hidden = true; render(name, null); setActiveTab(name); }
  });
});
function labelOf(n) { return { wrong: "错题本", glossary: "术语表", stats: "统计" }[n] || "CFA L1 刷题"; }

/* ---------- render dispatcher ---------- */
function render(type, payload) {
  content.innerHTML = "";
  if (type === "home") renderHome();
  else if (type === "volume") renderVolume(payload);
  else if (type === "reading") renderReading(payload);
  else if (type === "quiz") renderQuiz();
  else if (type === "result") renderResult();
  else if (type === "wrong") renderWrong();
  else if (type === "glossary") renderGlossary();
  else if (type === "stats") renderStats();
  updateWrongBadge();
}

/* ---------- home ---------- */
function renderHome() {
  content.appendChild(el("div", "h1", "题库"));
  const allIds = DATA.volumes.flatMap(v => idsOfVolume(v));
  const s = statsOf(allIds);
  content.appendChild(el("div", "card", `
    <div class="row"><span style="flex:1" class="muted">总进度</span>
      <span class="pct ${s.pct == null ? "" : (s.pct >= 60 ? "ok" : "bad")}">${s.pct == null ? "未开始" : s.pct + "%"}</span></div>
    <div class="progress"><i style="width:${s.pct || 0}%"></i></div>
    <div class="muted">已做 ${s.done} / ${allIds.length} 题</div>
  `));

  for (const v of DATA.volumes) {
    const ids = idsOfVolume(v);
    const st = statsOf(ids);
    const nq = ids.length;
    const item = el("div", "card vol-item");
    item.innerHTML = `
      <div class="main">
        <div class="h2">V${v.n} · ${esc(v.subject_zh)}</div>
        <div class="muted small">${esc(v.subject)} · ${v.readings.length} 篇 · ${nq} 题</div>
        <div class="progress"><i style="width:${st.pct || 0}%"></i></div>
      </div>
      <div class="pct ${st.pct == null ? "" : (st.pct >= 60 ? "ok" : "bad")}">${st.pct == null ? "-" : st.pct + "%"}</div>`;
    item.addEventListener("click", () => push("volume", v.n, "V" + v.n + " " + v.subject_zh));
    content.appendChild(item);
  }
}

/* ---------- volume -> readings ---------- */
function renderVolume(volNo) {
  const v = DATA.volumes.find(x => x.n === volNo);
  content.appendChild(el("div", "h1", "V" + v.n + " · " + esc(v.subject_zh)));
  for (const r of v.readings) {
    const st = statsOf(idsOfReading(v.n, r));
    const item = el("div", "card read-item");
    item.innerHTML = `
      <div class="main">
        <div class="h2">${esc(r.title)}</div>
        <div class="muted small">${esc(r.title_zh)} · ${r.questions.length} 题</div>
        <div class="progress"><i style="width:${st.pct || 0}%"></i></div>
      </div>
      <div class="pct ${st.pct == null ? "" : (st.pct >= 60 ? "ok" : "bad")}">${st.pct == null ? "-" : st.pct + "%"}</div>`;
    item.addEventListener("click", () => startReading(v, r));
    content.appendChild(item);
  }
}

function startReading(v, r) {
  const queue = r.questions.map(q => QINDEX[qid(v.n, r.code, q.n)]);
  session = { queue, idx: 0, correct: 0, done: 0, title: r.title_zh };
  push("quiz", null, r.title_zh);
}

/* ---------- quiz ---------- */
function renderQuiz() {
  if (!session || session.idx >= session.queue.length) { renderResult(); return; }
  const item = session.queue[session.idx];
  const q = item.q;
  const total = session.queue.length;
  const cur = session.idx + 1;

  content.appendChild(el("div", "qmeta",
    `<span>${esc(item.subject_zh)} · ${esc(item.title_zh)}</span><span>${cur} / ${total}</span>`));

  const stem = el("div", "stem en", esc(q.stem));
  content.appendChild(stem);

  if (q.type === "open") {
    content.appendChild(el("div", "muted", "（开放题：先思考，再对照解析）"));
    const wrap = el("div");
    content.appendChild(wrap);
    const btn = el("button", "primary", "查看解析");
    btn.addEventListener("click", () => {
      btn.remove();
      showSolution(q, false, wrap);
      renderNextBtn();
    });
    content.appendChild(btn);
    return;
  }

  const box = el("div");
  const letters = "ABCDEFGH".slice(0, q.options.length);
  q.options.forEach((opt, i) => {
    const b = el("button", "opt", `<span class="k">${letters[i]}</span>${esc(opt)}`);
    b.addEventListener("click", () => answer(b, q, letters[i]));
    box.appendChild(b);
  });
  content.appendChild(box);

  const solWrap = el("div");
  solWrap.id = "solWrap";
  content.appendChild(solWrap);
}

function answer(btn, q, letter) {
  const wrap = $("#solWrap");
  if (!wrap || btn.classList.contains("disabled")) return;
  document.querySelectorAll(".opt").forEach(o => o.classList.add("disabled"));

  const ok = letter === q.answer;
  const correctLetter = q.answer;
  document.querySelectorAll(".opt").forEach(o => {
    const k = o.querySelector(".k").textContent;
    if (k === correctLetter) o.classList.add("correct");
    else if (k === letter) o.classList.add("wrong");
  });

  recordAnswer(ok);
  const verdict = el("div", "verdict " + (ok ? "ok" : "bad"), ok ? "✓ 回答正确" : "✗ 回答错误");
  wrap.appendChild(verdict);
  showSolution(q, false, wrap);
  renderNextBtn();
}

function currQid() {
  const item = session.queue[session.idx];
  return qid(item.vol, item.code, item.q.n);
}

function showSolution(q, isOpen, wrap) {
  const w = wrap || $("#solWrap");
  const ansLine = q.type === "mcq" ? `<div class="muted">答案：<b>${esc(q.answer || "")}</b></div>` : "";
  const sol = el("div", "sol");
  sol.innerHTML = ansLine +
    `<div class="zh">${esc(q.solution_zh || "（暂无中文解析）")}</div>` +
    (q.solution ? `<div class="en">${esc(q.solution)}</div>` : "");
  w.appendChild(sol);
}

function renderNextBtn() {
  const wrap = $("#solWrap");
  const btn = el("button", "primary", session.idx + 1 >= session.queue.length ? "查看结果" : "下一题");
  btn.style.marginTop = "14px";
  btn.addEventListener("click", () => { session.idx++; render("quiz", null); });
  wrap.appendChild(btn);
}

/* record answer result — call before advancing */
function recordAnswer(ok) {
  const id = currQid();
  const p = progress[id] || (progress[id] = { c: 0, w: 0, wrong: false });
  if (ok) { p.c++; p.wrong = false; session.correct++; }
  else { p.w++; p.wrong = true; }
  session.done++;
  saveProgress(progress);
}

/* ---------- result ---------- */
function renderResult() {
  const s = session || { correct: 0, done: 0, queue: [] };
  const pct = s.done ? Math.round(100 * s.correct / s.done) : 0;
  content.appendChild(el("div", "card result-big", `
    <div class="num">${pct}%</div>
    <div class="lbl">答对 ${s.correct} / ${s.done} 题</div>`));
  const again = el("button", "primary", "再来一遍");
  again.addEventListener("click", () => { session.idx = 0; session.correct = 0; session.done = 0; render("quiz", null); });
  content.appendChild(again);
  const back = el("button", "ghosty", "返回列表");
  back.style.marginTop = "10px";
  back.addEventListener("click", () => pop());
  content.appendChild(back);
}

/* ---------- wrong book ---------- */
function renderWrong() {
  content.appendChild(el("div", "h1", "错题本"));
  const wrongIds = Object.keys(progress).filter(id => progress[id].wrong && QINDEX[id]);
  const list = wrongIds.map(id => QINDEX[id]).filter(Boolean);
  if (!list.length) { content.appendChild(el("div", "empty", "暂无错题 🎉")); return; }

  // group by volume
  const byVol = {};
  for (const it of list) { (byVol[it.vol] = byVol[it.vol] || []).push(it); }
  const vols = DATA.volumes.filter(v => byVol[v.n]);
  for (const v of vols) {
    const arr = byVol[v.n];
    content.appendChild(el("div", "h2", "V" + v.n + " · " + esc(v.subject_zh) + "（" + arr.length + "）"));
    for (const it of arr) {
      const item = el("div", "card");
      item.innerHTML = `<div class="muted small">${esc(it.title_zh)} · Q${it.q.n}</div>
        <div class="stem" style="font-size:14px">${esc(it.q.stem.slice(0, 140))}…</div>`;
      item.addEventListener("click", () => startWrongQuiz(v, arr));
      content.appendChild(item);
    }
  }
  const clear = el("button", "ghosty", "清空错题本");
  clear.style.marginTop = "8px";
  clear.addEventListener("click", () => {
    Object.keys(progress).forEach(id => { progress[id].wrong = false; });
    saveProgress(progress); render("wrong", null);
  });
  content.appendChild(clear);
}

function startWrongQuiz(v, arr) {
  session = { queue: arr, idx: 0, correct: 0, done: 0, title: "错题重刷" };
  push("quiz", null, "错题重刷 · V" + v.n);
}

/* ---------- glossary ---------- */
let glossCache = null;
function renderGlossary() {
  content.appendChild(el("div", "h1", "术语表"));
  const search = el("input", "search");
  search.placeholder = "搜索英文术语…（共 " + DATA.glossary.length + " 条）";
  const listBox = el("div");
  listBox.style.marginTop = "12px";
  content.appendChild(search);
  content.appendChild(listBox);

  function draw(kw) {
    listBox.innerHTML = "";
    const kwl = kw.trim().toLowerCase();
    const hit = DATA.glossary.filter(g => !kwl || g.term.toLowerCase().includes(kwl) || (g.term_zh && g.term_zh.includes(kw)));
    const show = hit.slice(0, 120);
    if (!show.length) { listBox.appendChild(el("div", "empty", "无匹配")); return; }
    for (const g of show) {
      const it = el("div", "gloss-item");
      it.innerHTML = `<div class="t">${esc(g.term)}<span class="tz">${esc(g.term_zh)}</span></div>
        ${g.definition_zh ? `<div class="defzh">${esc(g.definition_zh)}</div>` : ""}
        ${g.definition ? `<div class="def">${esc(g.definition)}</div>` : ""}`;
      listBox.appendChild(it);
    }
    if (hit.length > show.length) listBox.appendChild(el("div", "muted small", "… 共 " + hit.length + " 条，继续输入以缩小范围"));
  }
  search.addEventListener("input", () => draw(search.value));
  draw("");
}

/* ---------- stats ---------- */
function renderStats() {
  content.appendChild(el("div", "h1", "统计"));
  const allIds = DATA.volumes.flatMap(v => idsOfVolume(v));
  const s = statsOf(allIds);
  const wrongCount = Object.keys(progress).filter(id => progress[id].wrong).length;
  content.appendChild(el("div", "stat-grid", `
    <div class="stat-cell"><div class="n">${s.done}</div><div class="l">已做题</div></div>
    <div class="stat-cell"><div class="n">${s.pct == null ? "-" : s.pct + "%"}</div><div class="l">正确率</div></div>
    <div class="stat-cell"><div class="n">${wrongCount}</div><div class="l">待复习错题</div></div>`));

  content.appendChild(el("div", "h2", "各卷正确率"));
  for (const v of DATA.volumes) {
    const st = statsOf(idsOfVolume(v));
    const row = el("div", "card row");
    row.innerHTML = `<span style="flex:1">V${v.n} ${esc(v.subject_zh)}</span>
      <span class="muted">${st.done}/${idsOfVolume(v).length}</span>
      <span class="pct ${st.pct == null ? "" : (st.pct >= 60 ? "ok" : "bad")}">${st.pct == null ? "-" : st.pct + "%"}</span>`;
    content.appendChild(row);
  }

  const reset = el("button", "ghosty", "清空全部进度");
  reset.style.marginTop = "12px";
  reset.addEventListener("click", () => {
    if (confirm("确定清空所有做题进度与错题记录？")) { progress = {}; saveProgress(progress); render("stats", null); }
  });
  content.appendChild(reset);
}

/* ---------- wrong badge ---------- */
function updateWrongBadge() {
  const n = Object.keys(progress).filter(id => progress[id].wrong).length;
  const b = $("#wrongBadge");
  b.hidden = n === 0;
  b.textContent = n > 99 ? "99+" : n;
}

/* ---------- boot ---------- */
showHome();
