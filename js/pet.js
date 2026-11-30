// Bonbon: a round, candy-shaped pixel pet (with wrapper twists on each side)
// that only eats code. Every project upload fills it up; it loses health
// steadily and faints if nobody uploads for PET_LIFESPAN_HOURS.
import { PET_LIFESPAN_HOURS } from "./config.js?v=6";

// Devices Bonbon can live in: pictures from the pet sticker sheet.
// screen = where the LCD sits, as % of the picture [left, top, width, height].
// buttons = centres of the three real buttons [[x, y], ...] in %.
// "orb" is the original round candy device, drawn in CSS.
export const DEVICES = {
  "pet-04": { label: "Pink hearts", w: 308, h: 380, screen: [27.5, 34, 45.5, 38], buttons: [[35.5, 87], [49.5, 89.5], [64, 87]] },
  "pet-05": { label: "Sprinkles", w: 282, h: 380, screen: [26.5, 40, 46.5, 35], buttons: [[35, 89], [50, 91], [64.5, 89]] },
  "pet-02": { label: "Blue gingham", w: 293, h: 380, screen: [27.5, 37.5, 45, 37], buttons: [[35, 88], [50, 90], [64.5, 88]] },
  "pet-07": { label: "Galaxy", w: 301, h: 380, screen: [26.5, 33.5, 46.5, 39], buttons: [[34, 86], [49, 88], [64, 86]] },
  "pet-03": { label: "Angel", w: 313, h: 380, screen: [33.5, 33, 42, 39.5], buttons: [[34, 87.5], [50, 89.5], [67.5, 87.5]] },
  orb: { label: "Original candy orb" },
};

// 16×16 sprites. # = dark pixel, + = mid-tone pixel, . = empty.
const BODY_TOP = [
  "................",
  "................",
  ".....######.....",
  "...##......##...",
  "..#..........#..",
];
const BODY_BOTTOM = [
  "..#..........#..",
  "...##......##...",
  ".....######.....",
  "................",
  "................",
];
const S = {
  happyA: [...BODY_TOP,
    "#.#..##..##..#.#",
    "###..##..##..###",
    "###+........+###",
    "#.#...#..#...#.#",
    "..#....##....#..",
    ...BODY_BOTTOM.slice(0, 4)],
  happyB: [...BODY_TOP.slice(1),
    "#.#..##..##..#.#",
    "###..##..##..###",
    "###+........+###",
    "#.#...#..#...#.#",
    "..#....##....#..",
    ...BODY_BOTTOM],
  hungry: [...BODY_TOP,
    "#.#..........#.#",
    "###..##..##..###",
    "###..........###",
    "#.#....##....#.#",
    "..#...#..#...#..",
    ...BODY_BOTTOM.slice(0, 4)],
  sick: [...BODY_TOP,
    "#.#.#.#..#.#.#.#",
    "###..#....#..###",
    "###.#.#..#.#.###",
    "#.#..........#.#",
    "..#..#.##.#..#..",
    ...BODY_BOTTOM.slice(0, 4)],
  dead: [
    "...+........+...",
    "................",
    ".....######.....",
    "...##......##...",
    "..#..........#..",
    "..#.#.#..#.#.#..",
    "..#..#....#..#..",
    "..#.#.#..#.#.#..",
    "..#..........#..",
    "..#...####...#..",
    "..#..........#..",
    "..#.#..##..#.#..",
    "...#.##..##.#...",
    "................",
    "....+..+..+..+..",
    "................",
  ],
};

export function petHealth(lastFedMs, now = Date.now()) {
  const life = PET_LIFESPAN_HOURS * 3600e3;
  return Math.max(0, Math.min(100, Math.round(100 * (1 - (now - lastFedMs) / life))));
}

export function petState(health) {
  if (health <= 0) return { key: "dead", label: "fainted" };
  if (health < 15) return { key: "sick", label: "very sick" };
  if (health < 40) return { key: "hungry", label: "hungry" };
  if (health < 70) return { key: "ok", label: "okay" };
  return { key: "happy", label: "thriving" };
}

const MESSAGES = {
  happy: ["Full of code. Life is sweet!", "That project was delicious.", "I'm thriving, bestie."],
  ok: ["I could go for a snack... a code snack.", "Doing okay! Feed me a project soon?"],
  hungry: ["My tummy is making 404 noises.", "Please upload some code. I'm starving!"],
  sick: ["I don't feel so good... I need code NOW.", "Help! Upload a project to save me!"],
  dead: ["I ran out of code and fainted. Upload a project to bring me back!"],
};

function draw(canvas, sprite, ink = "#2e3a22", mid = "#6b7a55") {
  const g = canvas.getContext("2d");
  g.clearRect(0, 0, 16, 16);
  sprite.forEach((row, y) => [...row.padEnd(16, ".")].forEach((ch, x) => {
    if (ch === "#") { g.fillStyle = ink; g.fillRect(x, y, 1, 1); }
    if (ch === "+") { g.fillStyle = mid; g.fillRect(x, y, 1, 1); }
  }));
}

let timer = null;

// Render the round device into `mount`.
// opts: { name, device, shell, glitter, lastFedMs, projectCount, onFeed }
export function renderPet(mount, opts) {
  clearInterval(timer);
  const name = opts.name || "Bonbon";
  const health = petHealth(opts.lastFedMs);
  const st = petState(health);
  const hearts = Math.ceil(health / 25);
  const lcdHTML = `
        <div class="lcd ${st.key === "happy" ? "bounce" : ""}">
          <div class="icons"><span>♥${health}</span><span>${st.key === "dead" ? "x_x" : ""}</span></div>
          <canvas width="16" height="16" aria-label="${name} is ${st.label}"></canvas>
        </div>`;
  const btnLabels = [["feed", "A", "Feed (upload code)"], ["play", "B", "Play"], ["info", "C", "Status"]];
  const dev = DEVICES[opts.device] || DEVICES["pet-04"];
  const device = dev.w
    ? `<div class="tama" style="aspect-ratio:${dev.w} / ${dev.h}">
        <img src="assets/stickers/${opts.device in DEVICES ? opts.device : "pet-04"}.webp" alt="" draggable="false">
        <div class="tama-screen" style="left:${dev.screen[0]}%;top:${dev.screen[1]}%;width:${dev.screen[2]}%;height:${dev.screen[3]}%">${lcdHTML}</div>
        <div class="orb-buttons">${btnLabels.map(([act, l, t], i) =>
          `<button class="tama-btn" data-act="${act}" title="${t}" aria-label="${l}: ${t}" style="left:${dev.buttons[i][0]}%;top:${dev.buttons[i][1]}%"></button>`).join("")}</div>
      </div>
      <span class="tama-name"></span>`
    : `<div class="orb ${opts.glitter ? "glitter" : ""}" style="--shell:${opts.shell || "#ff9ccf"}">
      <span class="orb-label"></span>
      <div class="lcd-frame">${lcdHTML}</div>
      <div class="orb-buttons">${btnLabels.map(([act, l, t]) => `<button data-act="${act}" title="${t}">${l}</button>`).join("")}</div>
    </div>`;
  mount.innerHTML = `
    ${device}
    <div class="pet-hearts" aria-label="${hearts} of 4 hearts">${"♥".repeat(hearts)}${"♡".repeat(4 - hearts)}</div>
    <div class="pet-bar" aria-hidden="true"><span style="width:${health}%"></span></div>
    <p class="pet-msg" aria-live="polite"></p>`;
  mount.querySelector(".orb-label, .tama-name").textContent = name;
  const msg = mount.querySelector(".pet-msg");
  const msgs = MESSAGES[st.key];
  msg.textContent = opts.projectCount === 0 && st.key !== "dead"
    ? `Hi, I'm ${name}! I only eat code: upload a project to feed me.`
    : msgs[Math.floor(Math.random() * msgs.length)];
  const canvas = mount.querySelector("canvas");
  const lcd = mount.querySelector(".lcd");

  const spriteFor = (frame) =>
    st.key === "dead" ? S.dead : st.key === "sick" ? S.sick : st.key === "hungry" ? S.hungry : frame ? S.happyB : S.happyA;
  let frame = 0;
  draw(canvas, spriteFor(0));
  timer = setInterval(() => { frame ^= 1; draw(canvas, spriteFor(frame)); }, 700);

  mount.querySelector(".orb-buttons").addEventListener("click", (e) => {
    const act = e.target.dataset.act;
    if (act) { e.target.classList.remove("pressed"); void e.target.offsetWidth; e.target.classList.add("pressed"); }
    if (act === "feed") opts.onFeed?.();
    if (act === "play") {
      lcd.classList.remove("wiggle"); void lcd.offsetWidth; lcd.classList.add("wiggle");
      msg.textContent = st.key === "dead" ? "...(only code can wake me up)"
        : ["Wheee!", "Tag, you're it!", "*rolls around like a sweet*", "Play is nice, but code is food."][Math.floor(Math.random() * 4)];
    }
    if (act === "info") {
      const hrs = Math.max(0, Math.round((PET_LIFESPAN_HOURS * health) / 100));
      msg.textContent = st.key === "dead"
        ? `${name} has fainted. Upload a project to revive it!`
        : `${name} is ${st.label}. About ${hrs} hours of food left. Projects eaten: ${opts.projectCount}.`;
    }
  });
  return { health, state: st };
}
