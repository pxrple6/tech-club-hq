import { createBackend, pointsFor } from "./backend.js?v=8";
import { PROJECT_TYPES, REFLECTION_BONUS, CLUB_NAME, PET_LIFESPAN_HOURS, MODERATORS } from "./config.js?v=8";
import { CLUB_RULES, checkText } from "./rules.js?v=8";
import { STICKER_PACKS } from "./stickers.js?v=8";
import { renderPet, petHealth, petState, DEVICES } from "./pet.js?v=8";
import { mountRadio } from "./radio.js?v=8";
import { initDesktop, party } from "./desktop.js?v=8";

// ------------------------------------------------------------
// helpers
// ------------------------------------------------------------
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
// add a listener only if the element exists (an old cached page must not crash the app)
const on = (s, ev, fn) => $(s)?.addEventListener(ev, fn);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeImg = (src) => (typeof src === "string" && src.startsWith("data:image/")) || /^assets\//.test(src) ? src : "";
const fmtDate = (ms) => new Date(ms).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
const ago = (ms) => {
  const h = (Date.now() - ms) / 3600e3;
  if (h < 1) return "just now";
  if (h < 24) return `${Math.round(h)}h ago`;
  return `${Math.round(h / 24)}d ago`;
};
function hash(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967295; }
let toastTimer;
function toast(text) {
  const t = $("#toast"); t.textContent = text; t.classList.remove("hidden");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add("hidden"), 3500);
}
function show(id) { ["#loginView", "#onboardView", "#appView"].forEach((v) => $(v).classList.toggle("hidden", v !== id)); }

// ------------------------------------------------------------
// theme
// ------------------------------------------------------------
const ALL_PACKS = Object.keys(STICKER_PACKS);
// The default look is "LED night": black, neon pink and purple, glowing like the club's LED sign.
const DEFAULT_THEME = {
  font: "VT323", titleFont: "Cyberwave 2000", text: "#ffe3f3", bg: "#0b0a10", pattern: "grid", patternColor: "#1c1726",
  accent: "#ff4fa3", accent2: "#a98bff", title1: "#3a0020", title2: "#a4006a", win: "#16121d",
  led: "#ff5cb4", ledText: "Welcome to IBDP Tech Club ✦ ship something every week ✦ keep Bonbon fed ✦",
  shell: "#ff5cb4", glitter: false, sparkles: true, device: "pet-04",
  packs: Object.fromEntries(ALL_PACKS.map((p) => [p, true])),
  stickerCount: 14, stickersFront: false, stickerPos: {}, custom: [],
};
// Light presets list every colour so switching back from the dark default is complete.
const LIGHT = { text: "#2b1d3a", font: "Pixelify Sans", titleFont: "Hooey" };
const PRESETS = {
  "LED night (default)": {},
  "Bubblegum": { ...LIGHT, bg: "#ffd6ea", pattern: "dots", patternColor: "#ffffff", accent: "#ff4fa3", accent2: "#6aa8ff", title1: "#ff8ccf", title2: "#a98bff", win: "#fff8fd", shell: "#ff9ccf" },
  "Dollhouse blue": { ...LIGHT, bg: "#cfe6ff", pattern: "stars", patternColor: "#ffffff", accent: "#ff5fb0", accent2: "#4c7dff", title1: "#7fb6ff", title2: "#c8a2ff", win: "#f7fbff", shell: "#9cc8ff" },
  "Guest check mint": { ...LIGHT, bg: "#e3f0e1", pattern: "lines", patternColor: "#9fc0dc", text: "#1d2b6b", accent: "#e8336f", accent2: "#1d3c9a", title1: "#5f9e7a", title2: "#1d3c9a", win: "#f6fbf5", font: "Courier Prime", shell: "#8fd1a6" },
  "Sky & clouds": { ...LIGHT, bg: "#9fd8ff", pattern: "sky", patternColor: "#ffffff", accent: "#ff6fb5", accent2: "#3d8bff", title1: "#ffa6d8", title2: "#7cc4ff", win: "#ffffff", shell: "#ffe27a" },
};
// Dark backgrounds switch the whole page into neon mode (see body.dark in y2k.css).
function isDark(hex) {
  const n = parseInt(String(hex).replace("#", "").padEnd(6, "0").slice(0, 6), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b < 110;
}
const Y2K_FONTS = ["Hooey", "Cyberwave 2000", "Astroz", "Superglue", "Speedy"];
const FONTS = [...Y2K_FONTS, "Pixelify Sans", "VT323", "Press Start 2P", "Silkscreen", "Comic Neue", "Comic Sans MS", "Caveat", "Permanent Marker", "Nunito", "Courier Prime", "Times New Roman", "Arial"];
const PATTERNS = { dots: "Polka dots", hearts: "Hearts", stars: "Stars", checker: "Checkerboard", grid: "Grid", stripes: "Stripes", lines: "Lined paper", sky: "Sky gradient", plain: "Plain" };

function svgTile(path, color, size) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 24 24'><path d='${path}' fill='${color}'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
function patternCSS(t) {
  const c = t.patternColor;
  switch (t.pattern) {
    case "dots": return { image: `radial-gradient(circle, ${c} 7px, transparent 8px)`, size: "44px 44px" };
    case "hearts": return { image: svgTile("M12 21s-7-4.5-9.3-9.1C1 8.3 3.2 4.5 6.9 4.5c2.1 0 3.6 1.2 5.1 3 1.5-1.8 3-3 5.1-3 3.7 0 5.9 3.8 4.2 7.4C19 16.5 12 21 12 21z", c, 30), size: "54px 54px" };
    case "stars": return { image: svgTile("M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z", c, 26), size: "60px 60px" };
    case "checker": return { image: `conic-gradient(${c} 25%, transparent 0 50%, ${c} 0 75%, transparent 0)`, size: "48px 48px" };
    case "grid": return { image: `linear-gradient(${c} 2px, transparent 2px), linear-gradient(90deg, ${c} 2px, transparent 2px)`, size: "32px 32px" };
    case "stripes": return { image: `repeating-linear-gradient(45deg, ${c} 0 14px, transparent 14px 28px)`, size: "auto" };
    case "lines": return { image: `repeating-linear-gradient(transparent 0 27px, ${c} 27px 28px)`, size: "auto" };
    case "sky": return { image: `radial-gradient(ellipse at 20% 20%, #fff 0 6%, transparent 14%), radial-gradient(ellipse at 75% 35%, #fff 0 5%, transparent 12%), linear-gradient(180deg, ${t.bg}, #ffe1f2)`, size: "auto" };
    default: return { image: "none", size: "auto" };
  }
}
function applyTheme(t) {
  const r = document.documentElement.style;
  const fontStack = /Comic Sans|Times|Arial/.test(t.font) ? `"${t.font}"` : `"${t.font}", monospace`;
  r.setProperty("--font", fontStack);
  r.setProperty("--title-font", `"${t.titleFont || "Hooey"}", "Nunito", sans-serif`);
  for (const k of ["text", "bg", "pattern", "accent", "accent2", "title1", "title2", "win", "led"]) {
    if (k === "pattern") continue;
    r.setProperty(`--${k}`, t[k]);
  }
  const p = patternCSS(t);
  document.body.style.backgroundImage = p.image;
  document.body.style.backgroundSize = p.size;
  document.body.classList.toggle("stickers-front", !!t.stickersFront);
  document.body.classList.toggle("dark", isDark(t.bg));
  document.body.classList.toggle("sparkles", t.sparkles !== false);
  $("#ledText").textContent = t.ledText || " ";
  renderStickers();
}

// ------------------------------------------------------------
// stickers scattered on the page (draggable, positions saved)
// ------------------------------------------------------------
function availableStickers() {
  const t = state.theme;
  const list = [];
  for (const p of ALL_PACKS) if (t.packs?.[p]) STICKER_PACKS[p].forEach((f) => list.push({ key: f, src: `assets/stickers/${f}` }));
  (t.custom || []).forEach((src, i) => list.push({ key: `custom-${i}`, src }));
  return list;
}
// Random layout, made once per page load (and again on "Shuffle").
// Stickers you've dragged keep their saved spots.
let layout = null;
function shuffleArr(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function makeLayout() {
  const t = state.theme;
  const avail = availableStickers();
  const custom = avail.filter((s) => s.key.startsWith("custom-"));
  const rest = shuffleArr(avail.filter((s) => !s.key.startsWith("custom-")));
  const chosen = [...custom, ...rest].slice(0, Math.max(t.stickerCount, custom.length));
  const H = Math.max(document.body.scrollHeight, window.innerHeight) - 160;
  // jittered grid: split the page into cells and drop one sticker somewhere random in each
  const cols = window.innerWidth < 760 ? 2 : 5;
  const rows = Math.max(1, Math.ceil(chosen.length / cols));
  const cells = shuffleArr([...Array(cols * rows).keys()]);
  layout = chosen.map((s, i) => {
    const cell = cells[i % cells.length];
    const cx = cell % cols, cy = Math.floor(cell / cols);
    return {
      ...s,
      x: ((cx + Math.random() * 0.8) / cols) * 92,
      y: 70 + ((cy + Math.random() * 0.85) / rows) * H,
      rot: (Math.random() * 50 - 25).toFixed(1),
      w: Math.round((s.key.startsWith("check") || s.key.startsWith("video") ? 130 : 80) + Math.random() * 90),
      flip: Math.random() < 0.15 && !/quote|check|video|retro-0[1-4]/.test(s.key),
    };
  });
}
function renderStickers() {
  const layer = $("#stickerLayer");
  layer.innerHTML = "";
  if (!state.theme || $("#appView").classList.contains("hidden")) return;
  layer.style.height = Math.max(document.body.scrollHeight, window.innerHeight) + "px";
  if (!layout) makeLayout();
  const pos = state.theme.stickerPos || {};
  layout.forEach((s, i) => {
    const p = pos[s.key] || s;
    const img = document.createElement("img");
    img.src = safeImg(s.src); img.alt = ""; img.className = "sticker"; img.draggable = false;
    img.style.setProperty("--r", s.rot + "deg");
    img.style.transform = `rotate(${s.rot}deg)${s.flip ? " scaleX(-1)" : ""}`;
    img.style.width = s.w + "px";
    img.style.left = p.x + "%"; img.style.top = p.y + "px";
    img.style.zIndex = i;
    img.dataset.key = s.key;
    makeDraggable(img);
    layer.appendChild(img);
  });
}
function makeDraggable(el) {
  el.addEventListener("pointerdown", (e) => {
    e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add("dragging");
    const layer = $("#stickerLayer").getBoundingClientRect();
    const start = { x: e.clientX, y: e.clientY, left: el.offsetLeft, top: el.offsetTop };
    const move = (ev) => {
      el.style.left = ((start.left + ev.clientX - start.x) / layer.width * 100) + "%";
      el.style.top = (start.top + ev.clientY - start.y) + "px";
    };
    const up = () => {
      el.classList.remove("dragging"); el.removeEventListener("pointermove", move);
      state.theme.stickerPos = { ...state.theme.stickerPos, [el.dataset.key]: { x: parseFloat(el.style.left), y: parseFloat(el.style.top) } };
      saveThemeSoon();
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up, { once: true });
  });
}

// ------------------------------------------------------------
// state & data
// ------------------------------------------------------------
const state = { backend: null, user: null, profile: null, theme: null, projects: [], users: [], view: "home" };
let saveTimer;
function saveThemeSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => state.backend.saveProfile(state.user.uid, { theme: state.theme }).catch((e) => toast("Couldn't save theme: " + e.message)), 700);
}
async function loadData() {
  [state.projects, state.users] = await Promise.all([state.backend.listProjects(), state.backend.listUsers()]);
}
const myProjects = () => state.projects.filter((p) => p.uid === state.user.uid);
const isMod = () => MODERATORS.includes(state.user?.uid);
const canDelete = (uid) => uid === state.user?.uid || isMod();
// re-draw whatever page is open (after deleting something)
function refresh() { ({ home: renderHome, upload: renderUpload, timeline: renderTimeline, leaderboard: renderBoard, gallery: renderGallery, customize: renderCustomize }[state.view] || renderHome)(); }
async function removeProject(id) {
  const p = state.projects.find((x) => x.id === id);
  if (!p || !canDelete(p.uid)) return;
  const whose = p.uid === state.user.uid ? "your project" : `${p.name}'s project (as a moderator)`;
  if (!confirm(`Delete ${whose} “${p.title}”? Its points go too. This can't be undone.`)) return;
  try { await state.backend.deleteProject(id); await loadData(); closeModal(); refresh(); toast("Deleted"); }
  catch (err) { toast("Couldn't delete: " + err.message); }
}
async function deleteAllMine() {
  const mine = myProjects();
  let notes = [];
  try { notes = await state.backend.listMyGuestbook(state.user.uid); } catch {}
  if (!mine.length && !notes.length) { toast("You haven't posted anything yet"); return; }
  if (!confirm(`Delete ALL your posts: ${mine.length} project${mine.length === 1 ? "" : "s"} and ${notes.length} guestbook message${notes.length === 1 ? "" : "s"}? Your points go back to 0. This can't be undone.`)) return;
  try {
    for (const p of mine) await state.backend.deleteProject(p.id);
    for (const n of notes) await state.backend.deleteGuestbook(n.id);
    await loadData(); refresh(); toast("All your posts are deleted");
  } catch (err) { toast("Couldn't delete everything: " + err.message); }
}
function showRules() {
  openModal("📜 rules.txt", `
    <div class="rules">
      <p>${esc(CLUB_NAME)} is a school club, so everything here should be something you'd happily show a teacher.</p>
      <ol>${CLUB_RULES.map(([h, d]) => `<li><b>${esc(h)}.</b> ${esc(d)}</li>`).join("")}</ol>
      <p class="hint">Posts are checked for swearing and personal info before they're saved. If something slips through, tell a club leader.</p>
      <button class="btn btn-pink" data-close>Got it ✦</button>
    </div>`);
}
function lastFedFor(uid) {
  const mine = state.projects.filter((p) => p.uid === uid);
  const u = state.users.find((x) => x.uid === uid);
  return mine.length ? Math.max(...mine.map((p) => p.createdAt)) : (u?.createdAt || Date.now());
}
function leaderboard() {
  const rows = new Map();
  state.users.forEach((u) => rows.set(u.uid, { uid: u.uid, name: u.name || "Mystery coder", points: 0, count: 0 }));
  state.projects.forEach((p) => {
    if (!rows.has(p.uid)) rows.set(p.uid, { uid: p.uid, name: p.name, points: 0, count: 0 });
    const r = rows.get(p.uid); r.points += p.points || 0; r.count++;
  });
  return [...rows.values()].sort((a, b) => b.points - a.points || b.count - a.count || a.name.localeCompare(b.name));
}

// ------------------------------------------------------------
// views
// ------------------------------------------------------------
function setView(v) {
  state.view = v;
  $$(".view").forEach((s) => s.classList.toggle("hidden", s.id !== `view-${v}`));
  $$(".tab").forEach((b) => b.classList.toggle("active", b.dataset.view === v));
  $("#startMenu").classList.add("hidden");
  ({ home: renderHome, upload: renderUpload, timeline: renderTimeline, leaderboard: renderBoard, gallery: renderGallery, customize: renderCustomize }[v])();
  window.scrollTo({ top: 0 });
  requestAnimationFrame(renderStickers);
}

function renderHome() {
  const t = state.theme;
  $("#petTitle").textContent = (state.profile.petName || "Bonbon").toLowerCase();
  renderPet($("#petMount"), {
    name: state.profile.petName || "Bonbon", device: t.device, shell: t.shell, glitter: t.glitter,
    lastFedMs: lastFedFor(state.user.uid), projectCount: myProjects().length, onFeed: () => setView("upload"),
  });
  const board = leaderboard();
  const rank = board.findIndex((r) => r.uid === state.user.uid) + 1;
  const me = board[rank - 1] || { points: 0, count: 0 };
  const done = new Set(myProjects().map((p) => p.type));
  const next = Object.entries(PROJECT_TYPES).find(([k]) => k !== "side_quest" && !done.has(k));
  $("#statsMount").innerHTML = `
    <div class="stats">
      <div class="stat"><b>${me.points}</b>points</div>
      <div class="stat"><b>#${rank || "-"}</b>of ${board.length}</div>
      <div class="stat"><b>${me.count}</b>projects</div>
    </div>
    <p class="next-up">${next ? `<b>Next mission:</b> ${esc(next[1].label)} (+${next[1].points} pts)` : "<b>All four missions done!</b> Side quests still earn points."}</p>
    <button class="btn btn-pink" data-go="upload">Upload a project</button>
    <button class="btn" data-go="leaderboard">See leaderboard</button>`;

  // updates.log: newest uploads, the leader and hungry pets, like a Neocities update box
  const dm = (ms) => new Date(ms).toLocaleDateString(undefined, { day: "2-digit", month: "2-digit" });
  const hungry = board.filter((r) => r.uid !== state.user.uid && petHealth(lastFedFor(r.uid)) < 40).slice(0, 2);
  const leader = board[0];
  const entries = [
    ...state.projects.slice(0, 6).map((p) => `<li><time>${dm(p.createdAt)}</time><div>
      <b>${esc(p.name)}</b> shipped <button type="button" class="linkish" data-open="${esc(p.id)}">“${esc(p.title)}”</button> <span class="log-pts">+${p.points}</span>
      ${p.reflection ? `<small>${esc(p.reflection.slice(0, 110))}${p.reflection.length > 110 ? "…" : ""}</small>` : ""}</div></li>`),
    ...hungry.map((r) => `<li class="warn"><time>!!</time><div><b>${esc(r.name)}</b>’s pet is hungry. Upload something, quick!</div></li>`),
  ].join("");
  $("#updatesMount").innerHTML = entries
    ? `<ol class="log">${entries}</ol>`
    : `<p class="log-empty">&gt; 404: no updates found_<br>Nobody has shipped anything yet. Be the first!</p>`;

  // status box: hit-counter style club total + 88×31 buttons
  const total = board.reduce((s, r) => s + r.points, 0);
  const digits = String(total).padStart(6, "0").split("").map((d) => `<span>${d}</span>`).join("");
  $("#statusMount").innerHTML = `
    <p class="status-label">club points so far</p>
    <div class="counter" aria-label="${total} club points">${digits}</div>
    <dl class="status-list">
      <div><dt>members</dt><dd>${board.length}</dd></div>
      <div><dt>projects</dt><dd>${state.projects.length}</dd></div>
      <div><dt>top coder</dt><dd>${leader ? esc(leader.name) : "nobody yet"}</dd></div>
      <div><dt>mood</dt><dd>${petHealth(lastFedFor(state.user.uid)) > 50 ? "✦ coding ✦" : "needs snacks"}</dd></div>
    </dl>
    <div class="badges" aria-hidden="true">
      <span class="b88 b-pink">BONBON<br>APPROVED</span><span class="b88 b-blue">MADE WITH<br>NOTEPAD</span>
      <span class="b88 b-gold">BEST VIEWED<br>1024×768</span><span class="b88 b-green">HTML<br>4 EVER</span>
    </div>`;
}

// "my spotify": paste a Spotify link, it's shown with Spotify's own player
function spotifyEmbed(url) {
  const m = /open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?(playlist|album|track|artist|episode|show)\/([A-Za-z0-9]{22})/.exec(String(url || ""));
  return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : null;
}
function renderSpotify() {
  const embed = spotifyEmbed(state.profile.spotify);
  const tall = embed && !/\/(track|episode)\//.test(embed);
  $("#spotifyMount").innerHTML = embed
    ? `<iframe class="spotify-frame" src="${embed}?utm_source=generator&theme=0" height="${tall ? 352 : 152}" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" title="My Spotify"></iframe>
       <div class="row between"><p class="hint">Log in to Spotify in this browser to hear full songs (otherwise 30-second previews).</p>
       <button type="button" class="btn" id="spUnlink">unlink</button></div>`
    : `<form id="spForm" class="stack">
         <label>Paste a Spotify link <input id="spUrl" placeholder="https://open.spotify.com/playlist/..." autocomplete="off"></label>
         <p class="hint">In Spotify: open a playlist, album, song or podcast → <b>Share</b> → <b>Copy link</b>. Only you see it here.</p>
         <button class="btn btn-pink">link my spotify</button>
         <p id="spError" class="error" role="alert"></p>
       </form>`;
}
async function saveSpotify(value) {
  await state.backend.saveProfile(state.user.uid, { spotify: value });
  state.profile.spotify = value; renderSpotify();
}

// guestbook window on the home page
const okColor = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : "#ff5cb4");
async function renderGuestbook() {
  let notes = [];
  try { notes = await state.backend.listGuestbook(); } catch (err) { $("#gbError").textContent = "Couldn't load the guestbook: " + err.message; return; }
  $("#gbMount").innerHTML = notes.length
    ? notes.map((n) => `<li style="--ink:${okColor(n.color)}"><div class="gb-head"><b>${esc(n.name)}</b><time>${esc(ago(n.createdAt))}</time>
        ${canDelete(n.uid) ? `<button type="button" class="gb-del" data-gbdel="${esc(n.id)}" aria-label="Delete this message" title="Delete">×</button>` : ""}</div>
        <p>${esc(n.text)}</p></li>`).join("")
    : `<li class="gb-empty">No messages yet. Be the first to sign! ✦</li>`;
}

function renderUpload() {
  $("#upDate").textContent = new Date().toLocaleDateString(undefined, { day: "numeric", month: "numeric" });
  $("#upServer").textContent = state.profile.name;
  const sel = $("#upType");
  if (!sel.options.length) {
    sel.innerHTML = Object.entries(PROJECT_TYPES).map(([k, v]) => `<option value="${k}">${esc(v.label)} (+${v.points})</option>`).join("");
  }
  updatePointsPreview();
}
function updatePointsPreview() {
  const r = $("#upReflection").value;
  $("#charCount").textContent = `${r.length} chars${r.length < REFLECTION_BONUS.minChars ? ` (${REFLECTION_BONUS.minChars - r.length} more for +${REFLECTION_BONUS.points} bonus)` : " ✓ bonus!"}`;
  $("#pointsPreview").textContent = `+${pointsFor($("#upType").value, r)}`;
}

async function compressImage(file, max = 1280, limit = 700000) {
  const bmp = await createImageBitmap(file);
  let q = 0.8, out = "";
  for (let i = 0; i < 8; i++) {
    const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    out = c.toDataURL("image/jpeg", q);
    if (out.length < limit) return out;
    q = Math.max(0.45, q - 0.1); max = Math.round(max * 0.85);
  }
  return out;
}
async function shrinkSticker(file) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 256 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  let url = c.toDataURL("image/png");
  if (url.length > 120000) url = c.toDataURL("image/webp", 0.8);
  return url;
}

const PAPERS = ["mint", "pink", "cream"];
function guestCheck(p, paper) {
  return `
    <div class="guest-check ${paper}">
      <span class="gc-box gc-date">${esc(new Date(p.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "numeric" }))}</span>
      <span class="gc-box gc-server">${esc(p.name)}</span>
      <div class="gc-writing"><span class="gc-title">${esc(p.title)}</span>
${esc(p.reflection || "(no reflection yet: add one for your CAS evidence!)")}</div>
      <span class="gc-amount">${p.points}</span>
      <span class="gc-total">${p.points}</span>
    </div>`;
}
function projectCard(p, i, { owner }) {
  return `
    <div class="tl-entry">
      <div>
        <div class="tl-meta">
          <b>${esc(p.title)}</b>
          <span class="chip">${esc(PROJECT_TYPES[p.type]?.label || p.type)}</span>
          <span class="chip pts">+${p.points} pts</span>
          <span class="chip">${esc(fmtDate(p.createdAt))}</span>
        </div>
        <img class="shot" src="${safeImg(p.thumb)}" alt="Screenshot of ${esc(p.title)}" data-zoom="${esc(p.id)}">
        ${owner ? `<div class="tl-actions"><button class="btn" data-edit="${esc(p.id)}">edit</button><button class="btn" data-del="${esc(p.id)}">delete</button></div>` : ""}
      </div>
      ${guestCheck(p, PAPERS[i % 3])}
    </div>`;
}

function renderTimeline() {
  const mine = myProjects().slice().sort((a, b) => a.createdAt - b.createdAt);
  let total = 0;
  $("#timelineSummary").innerHTML = mine.length
    ? `<b>${mine.length}</b> projects · <b>${mine.reduce((s, p) => s + p.points, 0)}</b> points · every entry is saved here for your CAS reflections.`
    : "Nothing here yet. Upload your first project to start your timeline!";
  $("#timelineMount").innerHTML = mine.map((p, i) => {
    total += p.points;
    return `<li><small>Running total: ${total} pts</small>${projectCard(p, i, { owner: true })}</li>`;
  }).join("");
}

function renderBoard() {
  const board = leaderboard();
  const medal = ["1st", "2nd", "3rd"];
  $("#boardMount").innerHTML = board.map((r, i) => {
    const st = petState(petHealth(lastFedFor(r.uid)));
    return `<li class="${r.uid === state.user.uid ? "me" : ""}">
      <span class="rank ${i < 3 ? "top top" + (i + 1) : ""}">${medal[i] || String(i + 1).padStart(2, "0")}</span>
      <span class="who">${esc(r.name)}<small>${r.count} project${r.count === 1 ? "" : "s"}</small></span>
      <span class="mini-pet pet-${st.key}" title="Pet is ${st.label}">pet ${st.label}</span>
      <span class="pts">${r.points}</span>
    </li>`;
  }).join("") || "<li>No one has joined yet. Share the link with the club!</li>";
}

function renderGallery() {
  const ps = $("#galPerson"), ts = $("#galType");
  const keepP = ps.value, keepT = ts.value;
  const names = [...new Map(state.projects.map((p) => [p.uid, p.name])).entries()];
  ps.innerHTML = `<option value="">Everyone</option>` + names.map(([u, n]) => `<option value="${esc(u)}">${esc(n)}</option>`).join("");
  ts.innerHTML = `<option value="">All types</option>` + Object.entries(PROJECT_TYPES).map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`).join("");
  ps.value = keepP; ts.value = keepT;
  const list = state.projects.filter((p) => (!ps.value || p.uid === ps.value) && (!ts.value || p.type === ts.value));
  $("#galleryMount").innerHTML = list.map((p) => `
    <button class="polaroid" style="--r:${(hash(p.id) * 8 - 4).toFixed(1)}deg" data-open="${esc(p.id)}">
      <img src="${safeImg(p.thumb)}" alt="">
      <b>${esc(p.title)}</b><small>by ${esc(p.name)} · +${p.points} pts · ${ago(p.createdAt)}</small>
    </button>`).join("") || "<p>No projects match.</p>";
}

function openProject(id) {
  const p = state.projects.find((x) => x.id === id);
  if (!p) return;
  openModal(`${esc(p.title)} by ${esc(p.name)}`, `
    <img class="modal-img" id="modalImg" src="${safeImg(p.thumb)}" alt="Screenshot of ${esc(p.title)}">
    <div style="margin-top:16px;display:grid">${guestCheck(p, "mint")}</div>
    ${canDelete(p.uid) ? `<div class="tl-actions" style="justify-content:flex-end">${p.uid === state.user.uid ? `<button class="btn" data-edit="${esc(p.id)}">edit</button>` : ""}<button class="btn" data-del="${esc(p.id)}">delete${p.uid === state.user.uid ? "" : " (mod)"}</button></div>` : ""}`);
  state.backend.getImage(id).then((full) => { const im = $("#modalImg"); if (full && im) im.src = safeImg(full); }).catch(() => {});
}
function openModal(title, html) {
  const m = $("#modal");
  m.innerHTML = `<div class="win"><div class="win-title"><span>${title}</span><span class="win-btns"><i>_</i><i>□</i><i data-close tabindex="0" role="button" aria-label="Close" style="cursor:pointer">×</i></span></div><div class="win-body">${html}</div></div>`;
  m.classList.remove("hidden");
}
function closeModal() { $("#modal").classList.add("hidden"); $("#modal").innerHTML = ""; }

function editProject(id) {
  const p = state.projects.find((x) => x.id === id);
  openModal("✎ edit_reflection.exe", `
    <form id="editForm" class="stack">
      <label>Title <input id="edTitle" maxlength="60" required value="${esc(p.title)}"></label>
      <div class="guest-check pink"><label class="sr-only" for="edRef">Reflection</label><textarea id="edRef" class="gc-writing" maxlength="2000">${esc(p.reflection)}</textarea></div>
      <p class="hint">Points update if your reflection passes ${REFLECTION_BONUS.minChars} characters.</p>
      <button class="btn btn-pink">Save</button>
    </form>`);
  on("#editForm", "submit", async (e) => {
    e.preventDefault();
    const bad = checkText($("#edTitle").value) || checkText($("#edRef").value);
    if (bad) { toast(bad); return; }
    try {
      await state.backend.updateProject(id, p.type, { title: $("#edTitle").value.trim(), reflection: $("#edRef").value.trim() });
      await loadData(); closeModal(); renderTimeline(); toast("Saved");
    } catch (err) { toast("Couldn't save: " + err.message); }
  });
}

// ------------------------------------------------------------
// customise panel
// ------------------------------------------------------------
function renderCustomize() {
  const t = state.theme;
  const color = (k, label) => `<label>${label} <input type="color" data-k="${k}" value="${t[k]}"></label>`;
  $("#customMount").innerHTML = `
    <div class="panel">
      <h3>Presets</h3>
      <div class="stack">${Object.keys(PRESETS).map((n) => `<button class="btn wide" data-preset="${esc(n)}">${esc(n)}</button>`).join("")}</div>
    </div>
    <div class="panel stack">
      <h3>Font &amp; background</h3>
      <label>Title font <select data-k="titleFont">${Y2K_FONTS.map((f) => `<option ${f === (t.titleFont || "Hooey") ? "selected" : ""}>${f}</option>`).join("")}</select></label>
      <label>Text font <select data-k="font">${FONTS.map((f) => `<option ${f === t.font ? "selected" : ""} style="font-family:'${f}'">${f}</option>`).join("")}</select></label>
      <label>Pattern <select data-k="pattern">${Object.entries(PATTERNS).map(([k, v]) => `<option value="${k}" ${k === t.pattern ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      ${color("bg", "Background")}${color("patternColor", "Pattern colour")}${color("text", "Text colour")}
    </div>
    <div class="panel stack">
      <h3>Windows &amp; buttons</h3>
      ${color("title1", "Title bar (left)")}${color("title2", "Title bar (right)")}${color("win", "Window background")}
      ${color("accent", "Main buttons")}${color("accent2", "Second buttons")}
    </div>
    <div class="panel stack">
      <h3>LED sign</h3>
      <label>Scrolling message <input data-k="ledText" maxlength="120" value="${esc(t.ledText)}"></label>
      ${color("led", "LED colour")}
      <h3 style="margin-top:16px">Pet</h3>
      <label>Pet name <input id="petNameInput" maxlength="20" value="${esc(state.profile.petName || "Bonbon")}"></label>
      <label>Device <select data-k="device">${Object.entries(DEVICES).map(([k, d]) => `<option value="${k}" ${k === (t.device || "pet-04") ? "selected" : ""}>${d.label}</option>`).join("")}</select></label>
      ${(t.device || "pet-04") === "orb" ? `${color("shell", "Shell colour")}
      <label class="check-row"><input type="checkbox" data-k="glitter" ${t.glitter ? "checked" : ""}> Glitter shell</label>` : ""}
      <label class="check-row"><input type="checkbox" data-k="sparkles" ${t.sparkles !== false ? "checked" : ""}> Sparkle cursor trail</label>
    </div>
    <div class="panel">
      <h3>Stickers</h3>
      <div class="pack-list">${ALL_PACKS.map((p) => `<label><input type="checkbox" data-pack="${p}" ${t.packs?.[p] ? "checked" : ""}> ${p} (${STICKER_PACKS[p].length})</label>`).join("")}</div>
      <label>How many on screen: <span id="countOut">${t.stickerCount}</span><input type="range" min="0" max="30" data-k="stickerCount" value="${t.stickerCount}"></label>
      <label class="check-row"><input type="checkbox" data-k="stickersFront" ${t.stickersFront ? "checked" : ""}> Stickers on top of windows</label>
      <p class="hint">Drag stickers anywhere on the page: their spots are saved.</p>
      <div class="row" style="margin-top:8px"><button class="btn" id="shuffleBtn">Shuffle</button><button class="btn" id="resetPosBtn">Reset spots</button></div>
    </div>
    <div class="panel">
      <h3>My own stickers</h3>
      <p class="hint">Upload up to 8 of your own images (PNGs with see-through backgrounds look best).</p>
      <input type="file" id="myStickerFile" accept="image/*" multiple>
      <div class="my-stickers">${(t.custom || []).map((src, i) => `<figure><img src="${safeImg(src)}" alt="My sticker ${i + 1}"><button data-rmsticker="${i}" aria-label="Remove">×</button></figure>`).join("")}</div>
    </div>
    <div class="panel">
      <h3>My posts</h3>
      <p class="hint">Delete any project here, in your <b>CAS folder</b>, or by opening it in the <b>gallery</b>. Delete guestbook messages with their ×.</p>
      <ul class="my-posts">${myProjects().map((p) => `<li><span>${esc(p.title)}</span><button class="btn" data-del="${esc(p.id)}">delete</button></li>`).join("") || "<li>No projects yet.</li>"}</ul>
      <button class="btn" id="deleteAllBtn">Delete all my posts</button>
      <p class="hint" style="margin-top:8px">${isMod() ? "✦ You're a moderator: you can delete anyone's posts." : `<button type="button" class="linkish" data-rules>club rules</button>`}</p>
    </div>`;
}
function onCustomInput(e) {
  const el = e.target; const t = state.theme;
  if (el.dataset.k) {
    const k = el.dataset.k;
    t[k] = el.type === "checkbox" ? el.checked : el.type === "range" ? Number(el.value) : el.value;
    if (k === "stickerCount") { $("#countOut").textContent = el.value; layout = null; }
    if (k === "device") { applyTheme(t); saveThemeSoon(); renderCustomize(); return; }
  } else if (el.dataset.pack) {
    t.packs = { ...t.packs, [el.dataset.pack]: el.checked }; layout = null;
  } else if (el.id === "petNameInput") {
    if (checkText(el.value)) { el.setCustomValidity("Keep it clean ✦"); el.reportValidity(); return; }
    el.setCustomValidity("");
    state.profile.petName = el.value.trim() || "Bonbon";
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => state.backend.saveProfile(state.user.uid, { petName: state.profile.petName, theme: t }), 700);
    return;
  } else return;
  applyTheme(t); saveThemeSoon();
}

// ------------------------------------------------------------
// startup
// ------------------------------------------------------------
async function enterApp() {
  state.theme = { ...DEFAULT_THEME, ...(state.profile.theme || {}) };
  $("#taskUser").textContent = state.profile.name;
  $("#clubTitle").textContent = CLUB_NAME;
  if ($("#deskUser")) $("#deskUser").textContent = state.profile.name.toLowerCase().replace(/[^a-z0-9_]+/g, "_") || "me";
  show("#appView");
  if (!state.radio && $("#radioMount")) { state.radio = mountRadio($("#radioMount")); initDesktop(); }
  if ($("#gbMount")) renderGuestbook();
  if ($("#spotifyMount")) renderSpotify();
  await loadData();
  applyTheme(state.theme);
  setView("home");
}

async function main() {
  applyTheme({ ...DEFAULT_THEME, stickerCount: 0 });
  const b = (state.backend = await createBackend());
  if (!b) { $("#setupView").classList.remove("hidden"); return; }
  show("#loginView");

  b.onAuth(async (u) => {
    state.user = u;
    if (!u) { show("#loginView"); $("#stickerLayer").innerHTML = ""; return; }
    state.profile = await b.getProfile(u.uid);
    if (!state.profile?.name) {
      $("#obName").value = u.displayName || "";
      show("#onboardView");
    } else enterApp();
  });

  on("#googleBtn", "click", () => b.signInGoogle().catch((e) => ($("#loginError").textContent = e.message)));
  let mode = "in";
  $$("#emailForm button").forEach((btn) => btn.addEventListener("click", () => (mode = btn.dataset.mode)));
  on("#emailForm", "submit", (e) => {
    e.preventDefault(); $("#loginError").textContent = "";
    const fn = mode === "up" ? b.signUpEmail : b.signInEmail;
    fn.call(b, $("#email").value.trim(), $("#password").value).catch((err) => ($("#loginError").textContent = err.message));
  });
  on("#onboardForm", "submit", async (e) => {
    e.preventDefault();
    const bad = checkText($("#obName").value) || checkText($("#obPet").value);
    if (bad) { $("#obError").textContent = bad; return; }
    const data = { name: $("#obName").value.trim(), petName: $("#obPet").value.trim() || "Bonbon", createdAt: Date.now(), theme: DEFAULT_THEME, agreedToRules: Date.now() };
    await b.saveProfile(state.user.uid, data);
    state.profile = { uid: state.user.uid, ...data };
    toast(`${data.petName} hatched! Feed it by uploading code.`);
    enterApp();
  });

  // navigation
  document.addEventListener("click", (e) => {
    const go = e.target.closest("[data-view], [data-go]");
    if (go) { setView(go.dataset.view || go.dataset.go); return; }
    if (e.target.closest("[data-close]") || e.target.id === "modal") closeModal();
    const z = e.target.closest("[data-zoom]"); if (z) openProject(z.dataset.zoom);
    const o = e.target.closest("[data-open]"); if (o) openProject(o.dataset.open);
    const ed = e.target.closest("[data-edit]"); if (ed) editProject(ed.dataset.edit);
    const del = e.target.closest("[data-del]"); if (del) removeProject(del.dataset.del);
    if (e.target.closest("[data-rules]")) showRules();
    if (e.target.id === "deleteAllBtn") deleteAllMine();
    const pr = e.target.closest("[data-preset]");
    if (pr) {
      const keep = { device: state.theme.device, packs: state.theme.packs, stickerCount: state.theme.stickerCount, stickerPos: state.theme.stickerPos, custom: state.theme.custom, ledText: state.theme.ledText };
      state.theme = { ...DEFAULT_THEME, ...PRESETS[pr.dataset.preset], ...keep };
      applyTheme(state.theme); saveThemeSoon(); renderCustomize();
    }
    const rm = e.target.closest("[data-rmsticker]");
    if (rm) { state.theme.custom.splice(Number(rm.dataset.rmsticker), 1); layout = null; applyTheme(state.theme); saveThemeSoon(); renderCustomize(); }
    if (e.target.id === "shuffleBtn") { layout = null; state.theme.stickerPos = {}; applyTheme(state.theme); saveThemeSoon(); }
    if (e.target.id === "resetPosBtn") { state.theme.stickerPos = {}; applyTheme(state.theme); saveThemeSoon(); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });
  on("#customMount", "input", onCustomInput);
  on("#customMount", "change", async (e) => {
    if (e.target.id !== "myStickerFile") return;
    const files = [...e.target.files].slice(0, 8 - (state.theme.custom || []).length);
    for (const f of files) state.theme.custom = [...(state.theme.custom || []), await shrinkSticker(f)];
    layout = null; applyTheme(state.theme); saveThemeSoon(); renderCustomize();
  });
  on("#galPerson", "change", renderGallery);
  on("#galType", "change", renderGallery);
  on("#startBtn", "click", () => $("#startMenu").classList.toggle("hidden"));
  on("#signOutBtn", "click", () => { state.radio?.stop(); b.signOut(); });
  on("#binIcon", "click", () => toast(["Recycle bin is empty. Unlike your CAS folder, hopefully ✦", "Nothing in here but old semicolons;", "You can't delete Bonbon. Nice try."][Math.floor(Math.random() * 3)]));
  on("#partyBtn", "click", () => { $("#startMenu").classList.add("hidden"); party(); });

  // radio tabs + my spotify
  document.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-rtab]");
    if (tab) {
      const sp = tab.dataset.rtab === "spotify";
      $$("[data-rtab]").forEach((b) => { b.classList.toggle("on", b === tab); b.setAttribute("aria-selected", b === tab); });
      $("#radioMount").classList.toggle("hidden", sp); $("#spotifyMount").classList.toggle("hidden", !sp);
      if (sp) state.radio?.stop();
    }
    if (e.target.id === "spUnlink" && confirm("Unlink your Spotify?")) saveSpotify("").catch((err) => toast(err.message));
  });
  document.addEventListener("submit", async (e) => {
    if (e.target.id !== "spForm") return;
    e.preventDefault();
    const embed = spotifyEmbed($("#spUrl").value);
    if (!embed) { $("#spError").textContent = "That isn't a Spotify link. Use Share → Copy link in Spotify."; return; }
    try { await saveSpotify(embed); toast("Spotify linked ♪"); } catch (err) { $("#spError").textContent = "Couldn't save: " + err.message; }
  });

  // guestbook
  on("#gbForm", "submit", async (e) => {
    e.preventDefault();
    const text = $("#gbText").value.trim();
    if (!text) return;
    const bad = checkText(text);
    if (bad) { $("#gbError").textContent = bad; return; }
    const btn = $("#gbBtn"); btn.disabled = true; $("#gbError").textContent = "";
    try {
      await b.signGuestbook({ uid: state.user.uid, name: state.profile.name }, { text, color: okColor($("[name=gbColor]:checked").value) });
      $("#gbText").value = ""; toast("Signed the guestbook ✦"); renderGuestbook();
    } catch (err) { $("#gbError").textContent = "Couldn't sign: " + err.message; }
    finally { btn.disabled = false; }
  });
  on("#gbMount", "click", async (e) => {
    const d = e.target.closest("[data-gbdel]");
    if (d && confirm("Delete your message?")) { await b.deleteGuestbook(d.dataset.gbdel); renderGuestbook(); }
  });
  on("#exportBtn", "click", () => window.print());

  // upload form
  const drop = $("#drop"), file = $("#upFile");
  let imageData = null, thumbData = null;
  const takeFile = async (f) => {
    if (!f || !f.type.startsWith("image/")) { $("#upError").textContent = "That isn't an image. Use a PNG or JPG screenshot."; return; }
    $("#upError").textContent = ""; imageData = await compressImage(f); thumbData = await compressImage(f, 480, 90000);
    $("#upPreview").src = imageData; $("#upPreview").classList.remove("hidden"); $("#dropText").classList.add("hidden");
  };
  drop.addEventListener("click", () => file.click());
  drop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") file.click(); });
  file.addEventListener("change", () => takeFile(file.files[0]));
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); takeFile(e.dataTransfer.files[0]); });
  document.addEventListener("paste", (e) => { if (state.view === "upload") { const f = [...e.clipboardData.files][0]; if (f) takeFile(f); } });
  on("#upReflection", "input", updatePointsPreview);
  on("#upType", "change", updatePointsPreview);
  on("#uploadForm", "submit", async (e) => {
    e.preventDefault();
    if (!imageData) { $("#upError").textContent = "Add a screenshot of your code first."; return; }
    const bad = checkText($("#upTitle").value) || checkText($("#upReflection").value);
    if (bad) { $("#upError").textContent = bad; return; }
    const btn = $("#upBtn"); btn.disabled = true; btn.textContent = "Uploading...";
    try {
      const data = { title: $("#upTitle").value.trim(), type: $("#upType").value, reflection: $("#upReflection").value.trim(), image: imageData, thumb: thumbData };
      await b.addProject({ uid: state.user.uid, name: state.profile.name }, data);
      const pts = pointsFor(data.type, data.reflection);
      e.target.reset(); imageData = null; thumbData = null;
      $("#upPreview").classList.add("hidden"); $("#dropText").classList.remove("hidden");
      await loadData();
      toast(`+${pts} pts! ${state.profile.petName || "Bonbon"} ate your code. Nom nom.`);
      setView("home");
    } catch (err) {
      $("#upError").textContent = "Upload failed: " + err.message;
    } finally { btn.disabled = false; btn.textContent = "Upload + feed pet"; }
  });

  // clock + refresh pet now and then
  const tick = () => ($("#clock").textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
  tick(); setInterval(tick, 15000);
  setInterval(() => { if (state.view === "home" && state.user && state.profile?.name) renderHome(); }, 60000);
  window.addEventListener("resize", () => { clearTimeout(window.__rs); window.__rs = setTimeout(renderStickers, 200); });
}

main().catch((e) => { console.error(e); document.body.insertAdjacentHTML("afterbegin", `<p class="error" style="padding:16px;background:#fff">Something went wrong starting the app: ${esc(e.message)}</p>`); });
