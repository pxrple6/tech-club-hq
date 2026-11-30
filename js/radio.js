// club_radio.exe: a little music player.
// The songs are real chiptune tracks made by people and released as CC0
// (public domain) on OpenGameArt.org. Credits are shown in the player.
// Files live in assets/music/.

const TRACKS = [
  { name: "bonbon_theme.mid", src: "assets/music/talking_cute.m4a", title: "Talking Cute", artist: "Pro Sensory", url: "https://opengameart.org/content/talking-cute-chiptune" },
  { name: "dial_up_dreams.wav", src: "assets/music/moon_chime.m4a", title: "moon chime", artist: "obscure music", url: "https://opengameart.org/content/moon-chime" },
  { name: "midnight_compile.exe", src: "assets/music/summer_sunday.m4a", title: "Summer Sunday", artist: "celestialghost8", url: "https://opengameart.org/content/summer-sunday" },
  { name: "cas_reflection_lofi.ogg", src: "assets/music/apple_cider.m4a", title: "Apple Cider", artist: "Zane Little Music", url: "https://opengameart.org/content/apple-cider" },
];

const fmt = (s) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function mountRadio(mount) {
  let ctx, analyser, raf = 0, track = 0;
  const audio = new Audio();
  audio.preload = "none";
  audio.volume = 0.5;

  mount.innerHTML = `
    <div class="radio">
      <div class="radio-screen">
        <div class="radio-marquee"><span id="radioTitle"></span></div>
        <div class="radio-row"><span id="radioTime">0:00</span><span class="radio-state" id="radioState">stopped</span></div>
        <canvas id="radioViz" width="240" height="56" aria-hidden="true"></canvas>
        <input type="range" id="radioSeek" min="0" max="1000" value="0" aria-label="Song position">
      </div>
      <div class="radio-controls">
        <button type="button" data-r="prev" aria-label="Previous track">|◀</button>
        <button type="button" data-r="play" aria-label="Play or pause" class="radio-play">▶</button>
        <button type="button" data-r="stop" aria-label="Stop">■</button>
        <button type="button" data-r="next" aria-label="Next track">▶|</button>
        <label class="radio-vol">vol <input type="range" min="0" max="100" value="50" id="radioVol"></label>
      </div>
      <ol class="radio-list">${TRACKS.map((t, i) => `<li><button type="button" data-track="${i}">${i + 1}. ${esc(t.name)}</button></li>`).join("")}</ol>
      <p class="radio-credit" id="radioCredit"></p>
    </div>`;
  const $ = (s) => mount.querySelector(s);
  const viz = $("#radioViz"), g2 = viz.getContext("2d"), seek = $("#radioSeek");

  // the equaliser needs Web Audio; set it up on the first press of play
  function setupViz() {
    if (ctx) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      analyser = ctx.createAnalyser(); analyser.fftSize = 64;
      ctx.createMediaElementSource(audio).connect(analyser);
      analyser.connect(ctx.destination);
    } catch { analyser = null; }
  }
  function draw() {
    const w = viz.width, h = viz.height, bars = 24;
    g2.clearRect(0, 0, w, h);
    const data = new Uint8Array(analyser ? analyser.frequencyBinCount : bars);
    if (analyser && !audio.paused) analyser.getByteFrequencyData(data);
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--led").trim() || "#ff5cb4";
    for (let i = 0; i < bars; i++) {
      const v = !audio.paused ? data[i] / 255 : 0.04;
      const bh = Math.max(2, Math.round((v * h) / 4) * 4);
      for (let y = 0; y < bh; y += 4) {
        g2.fillStyle = y > h * 0.7 ? "#fff" : accent;
        g2.fillRect(i * (w / bars) + 1, h - y - 3, w / bars - 2, 3);
      }
    }
    $("#radioTime").textContent = `${fmt(audio.currentTime)} / ${fmt(audio.duration)}`;
    if (audio.duration && document.activeElement !== seek) seek.value = Math.round((audio.currentTime / audio.duration) * 1000);
    raf = requestAnimationFrame(draw);
  }
  function label() {
    const t = TRACKS[track], playing = !audio.paused;
    $("#radioTitle").textContent = `${track + 1}. ${t.name} ✦ ${t.title} by ${t.artist} ✦ `;
    $("#radioState").textContent = playing ? "playing" : audio.currentTime > 0 ? "paused" : "stopped";
    $(".radio-play").textContent = playing ? "❚❚" : "▶";
    $("#radioCredit").innerHTML = `now loaded: <a href="${t.url}" target="_blank" rel="noopener">“${esc(t.title)}” by ${esc(t.artist)}</a> · CC0`;
    mount.querySelectorAll("[data-track]").forEach((b, i) => b.classList.toggle("on", i === track));
    mount.querySelector(".radio").classList.toggle("is-playing", playing);
  }
  function load(i) {
    track = (i + TRACKS.length) % TRACKS.length;
    audio.src = TRACKS[track].src;
    seek.value = 0;
    label();
  }
  async function play() {
    if (!audio.src) load(track);
    setupViz(); ctx?.resume();
    try { await audio.play(); } catch (err) { $("#radioState").textContent = "can't play"; console.warn(err); }
  }
  function stop() { audio.pause(); audio.currentTime = 0; label(); }

  audio.addEventListener("play", label);
  audio.addEventListener("pause", label);
  audio.addEventListener("ended", () => { load(track + 1); play(); });

  mount.addEventListener("click", (e) => {
    const r = e.target.closest("[data-r]")?.dataset.r;
    if (r === "play") audio.paused ? play() : audio.pause();
    if (r === "stop") stop();
    if (r === "next" || r === "prev") { const was = !audio.paused; load(track + (r === "next" ? 1 : -1)); if (was) play(); }
    const tr = e.target.closest("[data-track]");
    if (tr) { load(Number(tr.dataset.track)); play(); }
  });
  $("#radioVol").addEventListener("input", (e) => { audio.volume = e.target.value / 100; });
  seek.addEventListener("input", () => { if (audio.duration) audio.currentTime = (seek.value / 1000) * audio.duration; });

  load(0); draw();
  return { stop };
}
