// club_radio.exe: a tiny chiptune player.
// No audio files: every song is written below as notes and played with the
// Web Audio API, so there's nothing to download and no copyright worries.
// Each step is an eighth note. "-" means rest.

const TRACKS = [
  {
    name: "bonbon_theme.mid", bpm: 128, lead: "square", drums: true,
    melody: "E5 - G5 E5 C6 - B5 G5 A5 - C6 A5 G5 - E5 - F5 - A5 F5 D6 - C6 A5 G5 - B5 D6 C6 - - -",
    bass: "C3 - C3 - C3 - C3 - A2 - A2 - A2 - A2 - F2 - F2 - F2 - F2 - G2 - G2 - G2 - B2 -",
  },
  {
    name: "dial_up_dreams.wav", bpm: 96, lead: "triangle", drums: false,
    melody: "A4 C5 E5 A5 G5 E5 C5 E5 F4 A4 C5 F5 E5 C5 A4 C5 C5 E5 G5 C6 B5 G5 E5 G5 G4 B4 D5 G5 F5 D5 B4 D5",
    bass: "A2 - - - A2 - - - F2 - - - F2 - - - C3 - - - C3 - - - G2 - - - G2 - - -",
  },
  {
    name: "midnight_compile.exe", bpm: 148, lead: "sawtooth", drums: true,
    melody: "D5 - D5 F5 - A5 - G5 F5 - E5 - D5 - C5 - D5 - D5 F5 - A5 - C6 A5 - G5 - F5 - E5 -",
    bass: "D2 D3 D2 D3 D2 D3 D2 D3 A#1 A#2 A#1 A#2 C2 C3 C2 C3 D2 D3 D2 D3 D2 D3 D2 D3 A#1 A#2 C2 C3 A1 A2 A1 A2",
  },
  {
    name: "cas_reflection_lofi.ogg", bpm: 76, lead: "sine", drums: true,
    melody: "E5 - - D5 C5 - G4 - A4 - C5 - - - - - F5 - - E5 D5 - A4 - B4 - D5 - C5 - - -",
    bass: "C3 - - - - - - - A2 - - - - - - - F2 - - - - - - - G2 - - - - - - -",
  },
];

const freq = (n) => {
  const m = /^([A-G])(#?)(\d)$/.exec(n);
  if (!m) return 0;
  const semi = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0);
  return 440 * 2 ** ((semi + (Number(m[3]) + 1) * 12 - 69) / 12);
};
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function mountRadio(mount) {
  let ctx, master, analyser, noise, timer = null, raf = 0;
  let track = 0, step = 0, nextTime = 0, startedAt = 0, playing = false, volume = 0.5;

  mount.innerHTML = `
    <div class="radio">
      <div class="radio-screen">
        <div class="radio-marquee"><span id="radioTitle"></span></div>
        <div class="radio-row"><span id="radioTime">0:00</span><span id="radioBpm"></span><span class="radio-state" id="radioState">stopped</span></div>
        <canvas id="radioViz" width="240" height="56" aria-hidden="true"></canvas>
      </div>
      <div class="radio-controls">
        <button type="button" data-r="prev" aria-label="Previous track">|◀</button>
        <button type="button" data-r="play" aria-label="Play or pause" class="radio-play">▶</button>
        <button type="button" data-r="stop" aria-label="Stop">■</button>
        <button type="button" data-r="next" aria-label="Next track">▶|</button>
        <label class="radio-vol">vol <input type="range" min="0" max="100" value="50" id="radioVol"></label>
      </div>
      <ol class="radio-list">${TRACKS.map((t, i) => `<li><button type="button" data-track="${i}">${i + 1}. ${t.name}</button></li>`).join("")}</ol>
    </div>`;
  const $ = (s) => mount.querySelector(s);
  const viz = $("#radioViz"), g2 = viz.getContext("2d");

  function setup() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = volume * 0.35;
    analyser = ctx.createAnalyser(); analyser.fftSize = 64;
    master.connect(analyser); analyser.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function tone(f, t, dur, type, vol) {
    if (!f) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function kick(t) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.16);
  }
  function hat(t) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = "highpass"; f.frequency.value = 7000;
    g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 0.06);
  }
  function schedule() {
    const t = TRACKS[track];
    const mel = t.melody.split(" "), bass = t.bass.split(" ");
    const len = Math.max(mel.length, bass.length), stepDur = 60 / t.bpm / 2;
    while (nextTime < ctx.currentTime + 0.12) {
      const i = step % len;
      tone(freq(mel[i % mel.length]), nextTime, stepDur * 0.9, t.lead, t.lead === "sawtooth" ? 0.12 : 0.2);
      tone(freq(bass[i % bass.length]), nextTime, stepDur * 1.6, "triangle", 0.35);
      if (t.drums) { if (i % 4 === 0) kick(nextTime); if (i % 2 === 1) hat(nextTime); }
      nextTime += stepDur; step++;
    }
  }
  function draw() {
    const w = viz.width, h = viz.height;
    g2.clearRect(0, 0, w, h);
    const bars = 24, data = new Uint8Array(analyser ? analyser.frequencyBinCount : bars);
    if (analyser && playing) analyser.getByteFrequencyData(data);
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--led").trim() || "#ff5cb4";
    for (let i = 0; i < bars; i++) {
      const v = playing ? data[i] / 255 : 0.04;
      const bh = Math.max(2, Math.round(v * h / 4) * 4);
      for (let y = 0; y < bh; y += 4) {
        g2.fillStyle = y > h * 0.7 ? "#fff" : accent;
        g2.fillRect(i * (w / bars) + 1, h - y - 3, w / bars - 2, 3);
      }
    }
    if (playing) $("#radioTime").textContent = fmt(ctx.currentTime - startedAt);
    raf = requestAnimationFrame(draw);
  }
  function label() {
    const t = TRACKS[track];
    $("#radioTitle").textContent = `${track + 1}. ${t.name} ✦ ${t.name} ✦ `;
    $("#radioBpm").textContent = `${t.bpm} bpm`;
    $("#radioState").textContent = playing ? "playing" : "stopped";
    $(".radio-play").textContent = playing ? "❚❚" : "▶";
    mount.querySelectorAll("[data-track]").forEach((b, i) => b.classList.toggle("on", i === track));
    mount.querySelector(".radio").classList.toggle("is-playing", playing);
  }
  function play() {
    setup(); ctx.resume();
    if (playing) return;
    playing = true; step = 0; nextTime = ctx.currentTime + 0.05; startedAt = ctx.currentTime;
    timer = setInterval(schedule, 25); label();
  }
  function stop() {
    playing = false; clearInterval(timer); timer = null;
    $("#radioTime").textContent = "0:00"; label();
  }
  function go(i) { const was = playing; stop(); track = (i + TRACKS.length) % TRACKS.length; label(); if (was) play(); }

  mount.addEventListener("click", (e) => {
    const r = e.target.closest("[data-r]")?.dataset.r;
    if (r === "play") playing ? stop() : play();
    if (r === "stop") stop();
    if (r === "next") go(track + 1);
    if (r === "prev") go(track - 1);
    const tr = e.target.closest("[data-track]");
    if (tr) { track = Number(tr.dataset.track); stop(); play(); }
  });
  $("#radioVol").addEventListener("input", (e) => {
    volume = e.target.value / 100;
    if (master) master.gain.value = volume * 0.35;
  });
  label(); draw();
  return { stop };
}
