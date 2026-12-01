const $ = (s) => document.querySelector(s);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

let current = store.get("lesson", LESSONS[0].id);
let known = store.get("known", {}); // { "关心": true }

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function line(zh, py, en, cls = "") {
  return `<div class="${cls}"><div class="zh">${esc(zh)}</div><div class="py">${esc(py)}</div><div class="en">${esc(en)}</div></div>`;
}

function renderNav() {
  $("#lessonList").innerHTML = LESSONS.map((l) => {
    const done = l.words.filter((w) => known[w.zh]).length;
    return `<button data-id="${l.id}" class="${l.id === current ? "active" : ""}">
      Lesson ${l.id}: ${esc(l.title)}<small>${done}/${l.words.length} words known</small></button>`;
  }).join("");
}

function renderLesson() {
  const l = LESSONS.find((x) => x.id === current) || LESSONS[0];
  $("#lesson").innerHTML = `
    <h2>Lesson ${l.id}: ${esc(l.title)}</h2>
    <p class="source">${esc(l.source)}</p>
    <h3>Sentences</h3>
    ${l.sentences.map((s) => `<div class="card sentence">${line(...s)}</div>`).join("")}
    <h3>Words</h3>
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
        <label class="known"><input type="checkbox" data-word="${esc(w.zh)}" ${known[w.zh] ? "checked" : ""}><span>I know this word</span></label>
      </div>`).join("")}`;
}

function render() { renderNav(); renderLesson(); }

$("#lessonList").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  current = Number(b.dataset.id);
  store.set("lesson", current);
  render();
  window.scrollTo({ top: 0 });
});

$("#lesson").addEventListener("change", (e) => {
  const w = e.target.dataset.word;
  if (!w) return;
  known[w] = e.target.checked;
  store.set("known", known);
  renderNav();
});

function applyToggles() {
  document.body.classList.toggle("hide-pinyin", !$("#togglePinyin").checked);
  document.body.classList.toggle("hide-english", !$("#toggleEnglish").checked);
}
$("#togglePinyin").addEventListener("change", applyToggles);
$("#toggleEnglish").addEventListener("change", applyToggles);

render();
