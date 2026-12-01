/* Flashcards over every word in LESSONS. Relies on helpers from app.js. */
const stage = $("#stage");
let queue = [], current = null, shown = false, done = 0, total = 0, missed = 0;

// Theme button (app.js wires it); fill the lesson picker.
$("#lessonSel").innerHTML += LESSONS.map((l) => `<option value="${l.id}">Lesson ${l.id}: ${esc(l.title)}</option>`).join("");
const prefs = store.get("fcPrefs", { deck: "due", lesson: "0", dir: "zh" });
$("#deck").value = prefs.deck; $("#lessonSel").value = prefs.lesson; $("#dir").value = prefs.dir;

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function stats() {
  const w = allWords();
  const learned = w.filter((x) => srs[x.zh] && srs[x.zh].box >= 3).length;
  $("#stats").textContent = `${w.length} words in total · ${dueCount()} due now · ${learned} well learned`;
}

function build() {
  const p = { deck: $("#deck").value, lesson: $("#lessonSel").value, dir: $("#dir").value };
  store.set("fcPrefs", p);
  let w = allWords();
  if (p.lesson !== "0") w = w.filter((x) => String(x.lesson) === p.lesson);
  if (p.deck === "due") w = w.filter(isDue);
  queue = shuffle(w);
  total = queue.length; done = 0; missed = 0;
  stats();
  next();
}

function next() {
  current = queue.shift() || null;
  shown = false;
  render();
}

function front(w, dir) {
  if (dir === "zh") return `<div class="fc-big zh">${esc(w.zh)}</div>`;
  if (dir === "py") return `<div class="fc-big py">${esc(w.py)}</div>`;
  return `<div class="fc-meaning">${esc(w.en)}</div>`;
}

function render() {
  if (!current) {
    stage.innerHTML = total === 0
      ? `<div class="card fc-empty"><h3>Nothing due right now</h3><p class="en">Switch the deck to “All words” to practise anyway, or come back later.</p></div>`
      : `<div class="card fc-empty"><h3>Session complete</h3><p class="en">${total - missed} of ${total} recalled on the first try.</p><button class="btn primary" id="again" type="button">Go again</button></div>`;
    const b = $("#again"); if (b) b.addEventListener("click", build);
    return;
  }
  const w = current, dir = $("#dir").value, box = srs[w.zh]?.box ?? 0;
  const ex = w.ex[0];
  stage.innerHTML = `
    <div class="fc-progress"><div class="bar-track"><div class="bar-fill" style="width:${total ? (done / total) * 100 : 0}%"></div></div>
      <span>${done}/${total} · Lesson ${w.lesson} · Box ${box + 1}</span></div>
    <div class="card fc-card" id="card" tabindex="0">
      ${front(w, dir)}
      ${shown ? `<div class="fc-back">
        <div class="fc-line"><span class="zh fc-hz">${esc(w.zh)}</span> <span class="py">${esc(w.py)}</span></div>
        <div class="en fc-en">${esc(w.en)}</div>
        <div class="fc-hook">${esc(w.hook)}</div>
        <div class="ex">${line(...ex)}</div>
      </div>` : `<div class="en fc-hint">Tap to reveal</div>`}
    </div>
    ${shown ? `<div class="fc-grades">
      <button class="btn" data-g="0" type="button">Again <kbd>1</kbd></button>
      <button class="btn" data-g="1" type="button">Good <kbd>2</kbd></button>
      <button class="btn primary" data-g="2" type="button">Easy <kbd>3</kbd></button>
    </div>` : `<div class="fc-grades"><button class="btn primary" id="reveal" type="button">Show answer <kbd>Space</kbd></button></div>`}`;
  $("#card").addEventListener("click", () => { if (!shown) { shown = true; render(); } });
  const r = $("#reveal"); if (r) r.addEventListener("click", () => { shown = true; render(); });
  stage.querySelectorAll("[data-g]").forEach((b) => b.addEventListener("click", () => grade(Number(b.dataset.g))));
}

function grade(g) {
  const w = current, cur = srs[w.zh]?.box ?? 0;
  const box = g === 0 ? 0 : Math.min(INTERVALS.length - 1, cur + (g === 2 ? 2 : 1));
  srs[w.zh] = { box, due: Date.now() + INTERVALS[box] * DAY };
  store.set("srs", srs);
  if (g === 0) { missed++; queue.splice(Math.min(3, queue.length), 0, w); } else done++;
  stats();
  next();
}

document.addEventListener("keydown", (e) => {
  if (!current || e.target.closest("select")) return;
  if (!shown && (e.key === " " || e.key === "Enter")) { e.preventDefault(); shown = true; render(); }
  else if (shown && ["1", "2", "3"].includes(e.key)) grade(Number(e.key) - 1);
});
["#deck", "#lessonSel", "#dir"].forEach((s) => $(s).addEventListener("change", build));
build();
