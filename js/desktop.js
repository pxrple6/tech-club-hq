// Desktop behaviour: drag windows by their title bar, the _ □ × buttons,
// closed windows parked on the taskbar, a sparkle cursor and an easter egg.
// Window spots are remembered in this browser (localStorage).

const KEY = "techclub.windows";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = (s) => localStorage.setItem(KEY, JSON.stringify(s));
let saved = load();
let topZ = 10;

const titleOf = (win) => win.querySelector(".win-title > span")?.textContent.replace(/\s+/g, " ").trim() || "window";

function applySaved(win) {
  const s = saved[win.dataset.win] || {};
  win.style.translate = s.x || s.y ? `${s.x}px ${s.y}px` : "";
  win.classList.toggle("min", !!s.min);
  win.classList.toggle("closed", !!s.closed);
}
function update(win, patch) {
  const id = win.dataset.win;
  saved[id] = { ...(saved[id] || {}), ...patch };
  save(saved);
  applySaved(win);
  renderDock();
}
export function focusWin(id) {
  const win = document.querySelector(`[data-win="${id}"]`);
  if (!win) return;
  if (win.classList.contains("closed") || win.classList.contains("min")) update(win, { closed: false, min: false });
  win.style.zIndex = ++topZ;
  win.classList.remove("flash"); void win.offsetWidth; win.classList.add("flash");
  win.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

// closed windows show up as buttons on the taskbar
function renderDock() {
  const dock = document.getElementById("dock");
  if (!dock) return;
  dock.innerHTML = [...document.querySelectorAll(".win[data-win].closed")]
    .map((w) => `<button type="button" class="dock-btn" data-restore="${w.dataset.win}">${titleOf(w)}</button>`).join("");
}

export function initDesktop() {
  const wins = [...document.querySelectorAll(".win[data-win]")];
  wins.forEach(applySaved);
  renderDock();

  // title-bar buttons: _ minimise, □ maximise, × close
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".win-btns i");
    if (btn) {
      const win = btn.closest(".win[data-win]");
      if (!win) return;
      const kind = [...btn.parentNode.children].indexOf(btn);
      if (kind === 0) update(win, { min: !win.classList.contains("min") });
      if (kind === 1) { win.classList.toggle("max"); win.style.zIndex = ++topZ; }
      if (kind === 2) { win.classList.remove("max"); update(win, { closed: true }); }
      return;
    }
    const r = e.target.closest("[data-restore]");
    if (r) focusWin(r.dataset.restore);
    const f = e.target.closest("[data-focus]");
    if (f) focusWin(f.dataset.focus);
  });
  // double-click a title bar to put the window back where it started
  document.addEventListener("dblclick", (e) => {
    const bar = e.target.closest(".win[data-win] .win-title");
    if (bar && !e.target.closest(".win-btns")) update(bar.parentNode, { x: 0, y: 0 });
  });

  // drag by the title bar (not on phones, where windows are stacked)
  document.addEventListener("pointerdown", (e) => {
    const bar = e.target.closest(".win[data-win] .win-title");
    if (!bar || e.target.closest(".win-btns") || window.innerWidth < 760 || e.button !== 0) return;
    const win = bar.parentNode;
    if (win.classList.contains("max")) return;
    win.style.zIndex = ++topZ;
    const s = saved[win.dataset.win] || {};
    const sx = e.clientX - (s.x || 0), sy = e.clientY - (s.y || 0);
    let x = s.x || 0, y = s.y || 0;
    win.classList.add("dragging");
    bar.setPointerCapture(e.pointerId);
    const move = (ev) => { x = ev.clientX - sx; y = ev.clientY - sy; win.style.translate = `${x}px ${y}px`; };
    const up = () => {
      bar.removeEventListener("pointermove", move); bar.removeEventListener("pointerup", up);
      win.classList.remove("dragging"); update(win, { x: Math.round(x), y: Math.round(y) });
    };
    bar.addEventListener("pointermove", move); bar.addEventListener("pointerup", up);
  });
  document.addEventListener("pointerdown", (e) => {
    const win = e.target.closest(".win[data-win]");
    if (win) win.style.zIndex = ++topZ;
  }, true);

  // sparkle cursor trail
  let last = 0, alive = 0;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  document.addEventListener("pointermove", (e) => {
    if (!document.body.classList.contains("sparkles") || reduce.matches || e.pointerType !== "mouse") return;
    const now = performance.now();
    if (now - last < 40 || alive > 24) return;
    last = now; alive++;
    const s = document.createElement("span");
    s.className = "spark"; s.textContent = "✦✧★·"[Math.floor(Math.random() * 4)];
    s.style.left = e.clientX + "px"; s.style.top = e.clientY + "px";
    s.style.setProperty("--dx", `${Math.random() * 30 - 15}px`);
    s.style.color = Math.random() < 0.5 ? "var(--accent)" : "var(--accent2)";
    document.body.appendChild(s);
    setTimeout(() => { s.remove(); alive--; }, 800);
  });

  // easter egg: type the Konami code (↑↑↓↓←→←→BA) for a party
  const code = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let pos = 0;
  document.addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea, select")) return;
    pos = e.key === code[pos] ? pos + 1 : e.key === code[0] ? 1 : 0;
    if (pos === code.length) { pos = 0; party(); }
  });
}

export function party() {
  document.body.classList.add("party");
  for (let i = 0; i < 60; i++) {
    const c = document.createElement("span");
    c.className = "confetti"; c.textContent = "♥✦★✿"[i % 4];
    c.style.left = Math.random() * 100 + "vw";
    c.style.animationDelay = Math.random() * 1.2 + "s";
    c.style.color = ["var(--accent)", "var(--accent2)", "#7dff9a", "#ffe27a"][i % 4];
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 4200);
  }
  setTimeout(() => document.body.classList.remove("party"), 4200);
}
