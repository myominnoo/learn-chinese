const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
let known = store.get("known", {}); // { "关心": true }
const countKnown = (l) => l.words.filter((w) => known[w.zh]).length;

/* Spaced repetition: Leitner boxes. Box n is reviewed after INTERVALS[n] days. */
const INTERVALS = [0, 1, 3, 7, 14, 30];
const DAY = 86400000;
let srs = store.get("srs", {}); // { "关心": { box: 2, due: 1735689600000 } }
const allWords = () => LESSONS.flatMap((l) => l.words.map((w) => ({ ...w, lesson: l.id })));
const isDue = (w) => !srs[w.zh] || srs[w.zh].due <= Date.now();
const dueCount = () => allWords().filter(isDue).length;

function line(zh, py, en) {
  return `<div class="zh">${esc(zh)}</div><div class="py">${esc(py)}</div><div class="en">${esc(en)}</div>`;
}

/* ---------- Home ---------- */
function home() {
  $("#level").textContent = `${PODCAST.level} · ${PODCAST.name}`;
  $("#source").href = PODCAST.blog;
  $("#source").textContent = "Podcast blog ↗";
  $("#footSource").href = PODCAST.blog;
  $("#footSource").textContent = PODCAST.name;

  $("#lessonGrid").innerHTML = LESSONS.map((l) => {
    const done = countKnown(l);
    return `<a class="lesson-card" href="lesson.html?id=${l.id}">
      <span class="num">Lesson ${l.id} · Ep ${esc(l.ep || "")}</span>
      <h3>${esc(l.title)}</h3>
      <div class="chips">${l.words.map((w) => `<span class="chip ${known[w.zh] ? "done" : ""}">${esc(w.zh)}</span>`).join("")}</div>
      <div class="card-foot"><span>${done}/${l.words.length} words known</span><span class="go">Open →</span></div>
    </a>`;
  }).join("");

  const total = LESSONS.reduce((n, l) => n + l.words.length, 0);
  const done = LESSONS.reduce((n, l) => n + countKnown(l), 0);
  $("#overallFill").style.width = `${total ? (done / total) * 100 : 0}%`;
  $("#overallText").textContent = `${done} of ${total} words known`;

  const fc = $("#flashLink");
  if (fc) fc.textContent = `Flashcards · ${dueCount()} due`;

  const next = LESSONS.find((l) => countKnown(l) < l.words.length);
  if (next && (done > 0)) {
    $("#continue").href = `lesson.html?id=${next.id}`;
    $("#continue").textContent = `Continue Lesson ${next.id}`;
  }
}

/* ---------- Lesson ---------- */
function lessonPage() {
  const id = Number(new URLSearchParams(location.search).get("id")) || 1;
  const i = Math.max(0, LESSONS.findIndex((x) => x.id === id));
  const l = LESSONS[i];
  document.title = `Lesson ${l.id}: ${l.title} · 学中文`;

  const prev = LESSONS[i - 1], next = LESSONS[i + 1];
  $("#lesson").innerHTML = `
    <p class="crumb">Lesson ${l.id} of ${LESSONS.length}</p>
    <h2 class="title">${esc(l.title)}</h2>
    <p class="source">From <a href="${esc(l.sourceUrl || PODCAST.url)}" target="_blank" rel="noopener">${esc(l.source)} ↗</a></p>
    ${l.note ? `<p class="note">${esc(l.note)}</p>` : ""}

    <h3 class="sec">Sentences</h3>
    ${l.sentences.map((s) => `<div class="card sentence">${line(...s)}</div>`).join("")}

    <h3 class="sec">Words</h3>
    ${l.words.map((w) => `
      <div class="card">
        <div class="word-head">
          <span class="zh">${esc(w.zh)}</span><span class="py">${esc(w.py)}</span>
          <span class="en meaning">${esc(w.en)}</span>
        </div>
        <details>
          <summary>Memory aids and examples</summary>
          <dl>
            <dt>Tone</dt><dd>${esc(w.tone)}</dd>
            <dt>Radicals</dt><dd>${esc(w.radical)}</dd>
            <dt>Hook</dt><dd>${esc(w.hook)}</dd>
          </dl>
          ${w.ex.map((e) => `<div class="ex">${line(...e)}</div>`).join("")}
        </details>
        <label class="known"><input type="checkbox" data-word="${esc(w.zh)}" ${known[w.zh] ? "checked" : ""}> I know this word</label>
      </div>`).join("")}

    <nav class="pager" aria-label="Lesson navigation">
      ${prev ? `<a class="btn" href="lesson.html?id=${prev.id}">← Lesson ${prev.id}</a>` : `<span></span>`}
      ${next ? `<a class="btn primary" href="lesson.html?id=${next.id}">Lesson ${next.id} →</a>` : `<a class="btn primary" href="./">Back to lessons</a>`}
    </nav>`;

  $("#lesson").addEventListener("change", (e) => {
    const w = e.target.dataset.word;
    if (!w) return;
    known[w] = e.target.checked;
    store.set("known", known);
  });

  const apply = () => {
    document.body.classList.toggle("hide-pinyin", !$("#togglePinyin").checked);
    document.body.classList.toggle("hide-english", !$("#toggleEnglish").checked);
    store.set("show", { py: $("#togglePinyin").checked, en: $("#toggleEnglish").checked });
  };
  const show = store.get("show", { py: true, en: true });
  $("#togglePinyin").checked = show.py;
  $("#toggleEnglish").checked = show.en;
  $("#togglePinyin").addEventListener("change", apply);
  $("#toggleEnglish").addEventListener("change", apply);
  apply();
}

/* ---------- Theme ---------- */
const mq = window.matchMedia("(prefers-color-scheme: dark)");
function effective() {
  const t = document.documentElement.dataset.theme;
  return t === "dark" || t === "light" ? t : (mq.matches ? "dark" : "light");
}
function syncTheme() {
  const e = effective();
  document.documentElement.dataset.eff = e;
  const b = $("#themeBtn");
  if (b) b.setAttribute("aria-label", e === "dark" ? "Switch to light mode" : "Switch to dark mode");
}
$("#themeBtn").addEventListener("click", () => {
  const next = effective() === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem("theme", next); } catch {}
  syncTheme();
});
mq.addEventListener("change", syncTheme);
syncTheme();

const page = document.body.dataset.page;
if (page === "home") home();
else if (page === "lesson") lessonPage();
