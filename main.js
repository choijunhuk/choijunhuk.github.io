(() => {
const $ = (id) => document.getElementById(id);

/* ---------- 화면 전환: #about, #portfolio, #작업이름, #play ---------- */
const views = { about: $("view-about"), portfolio: $("view-portfolio"), play: $("view-play") };
const titles = { about: "최준혁", portfolio: "작업, 최준혁", play: "게임, 최준혁" };
const projects = [...document.querySelectorAll(".project")];
let current = "", page = "";

function route(first) {
  const id = location.hash.slice(1);
  if (id === "content" && current) return;
  const project = projects.find((p) => p.id === id);
  const name = project || id === "portfolio" || id === "archive" ? "portfolio" : id === "play" ? "play" : "about";
  current = name;
  for (const k in views) views[k].hidden = k !== name;
  $("work-list").hidden = !!project;
  for (const p of projects) p.hidden = p !== project;
  document.querySelectorAll("[data-view]").forEach((a) => {
    if (a.dataset.view === name) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  document.title = project ? `${project.querySelector("h1").textContent}, 최준혁` : titles[name];
  document.querySelectorAll(".clip video").forEach((v) => { if (!project || !project.contains(v)) v.pause(); });
  if (id === "archive") { $("all").open = true; $("all").scrollIntoView(); }
  else if (!first || page) scrollTo(0, 0);
  if (!first && page !== id) (project ?? $("content")).focus({ preventScroll: true });
  page = id;
}

// 뒤로 갔을 때는 읽던 자리로, 새로 들어갔을 때는 맨 위로
const seenAt = new Map(); let here = history.state?.k ?? 0, newest = here;
if (history.state?.k === undefined) history.replaceState({ k: here }, "");
addEventListener("hashchange", () => {
  const back = history.state?.k;
  if (back === undefined) { here = ++newest; history.replaceState({ k: here }, ""); } else { here = back; newest = Math.max(newest, back); }
  const y = back === undefined ? 0 : seenAt.get(back);
  route(false);
  if (y) scrollTo(0, y);
});
addEventListener("load", () => { history.scrollRestoration = "manual"; }); addEventListener("pagehide", () => { history.scrollRestoration = "auto"; }); // 새로 고침은 브라우저에게 맡긴다
addEventListener("scroll", () => { seenAt.set(here, scrollY); document.body.classList.toggle("scrolled", scrollY > 4); }, { passive: true });
projects.forEach((p) => { p.tabIndex = -1; });
document.querySelector(".skip").addEventListener("click", (e) => { e.preventDefault(); $("content").focus(); });
document.addEventListener("click", (e) => { // 이미 그 주소인 링크를 다시 눌렀을 때
  const a = e.target.closest('a[href^="#"]');
  if (a && a.hash === location.hash) scrollTo(0, 0);
});

/* ---------- 저장소 목록 ---------- */
const kinds = {
  web: "웹",
  game: "게임",
  app: "모바일 앱",
  tool: "개발·시스템 도구",
};
// [월, 저장소, 종류]
const repos = [
  [12, "yesterday-me", "game"], [12, "all-liars", "game"], [12, "lighthouse-keeper", "game"], [12, "one-beat", "game"],
  [12, "Kitweft", "tool"], [12, "zombie-survival", "game"], [12, "last-login-play", "game"], [12, "last-curtain-call", "game"],
  [11, "subscription_app", "app"], [11, "dalkak", "app"], [11, "last-login-demo", "game"], [11, "c-codingtest-practice", "web"], [11, "jujeom-booth", "web"], [11, "pocket-console", "app"], [11, "phone-pc-control", "app"], [11, "galaxy-camera-control", "app"], [11, "packet-trail", "game"],
  [10, "history-heroes", "game"], [10, "magic-survival-lab", "game"], [10, "memory-forge-rpg", "game"], [10, "coms-companion", "app"],
  [9, "MassCOM", "web"], [9, "coms-pc-guard", "tool"], [9, "arcade-kart-racer", "game"],
  [8, "phonemote", "game"], [8, "sigilweaver", "game"], [8, "chrona", "app"],
  [7, "naengpago", "app"], [7, "barmate", "web"], [7, "chip8-rs", "tool"], [7, "kwtop", "tool"], [7, "netlab", "web"], [7, "Project-ASCENT", "game"], [7, "invest", "web"], [7, "prdoctor-mini", "tool"],
  [6, "mincraft_server_website", "web"], [6, "debug-till-dawn", "game"], [6, "campus-romance", "game"], [6, "indie-studio-idle", "game"], [6, "kw-algorithm-lab", "web"], [6, "PRDoctor", "tool"], [6, "coms-shared-contract", "tool"], [6, "coms-worldcup", "web"], [6, "coms-tier", "web"], [6, "LogDoctor", "tool"], [6, "BugSnap", "tool"], [6, "coms-member-app", "app"], [6, "coms-gameclub", "web"], [6, "team-role-randomizer", "web"], [6, "saturday-food-club", "web"], [6, "kw-mate", "web"], [6, "rusty-alarm", "app"],
  [4, "dailycoding-final", "web"],
  [3, "gps", "web"],
];
const filter = document.querySelector(".filter");
filter.innerHTML = [["all", "전체"], ...Object.entries(kinds).map(([k, v]) => [k, v])]
  .map(([k, label]) => `<button type="button" data-kind="${k}">${label} ${k === "all" ? repos.length : repos.filter((r) => r[2] === k).length}</button>`).join("");
function showRepos(kind) {
  filter.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.kind === kind));
  const list = repos.filter((r) => kind === "all" || r[2] === kind);
  $("months").innerHTML = [...new Set(list.map((r) => r[0]))].map((m) => `<li><h2>${m}월</h2><ul>${
    list.filter((r) => r[0] === m).map(([, n]) => `<li><a href="https://github.com/choijunhuk/${n}">${n}</a></li>`).join("")
  }</ul></li>`).join("");
}
filter.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) showRepos(b.dataset.kind); });
showRepos("all");

/* ---------- 플레이 영상: 보일 때만 재생하고, 움직임이나 데이터를 아끼는 사람에게는 먼저 묻는다 ---------- */
const still = matchMedia("(prefers-reduced-motion: reduce)");
for (const box of document.querySelectorAll(".clip")) {
  const v = box.querySelector("video"), b = box.querySelector("button");
  let want = !still.matches && !navigator.connection?.saveData, seen = false;
  const sync = () => {
    if (want && seen && current === "portfolio" && !document.hidden) v.play().catch((e) => { if (e.name === "NotAllowedError") want = false; });
    else v.pause();
  };
  const label = () => {
    b.textContent = v.paused ? "영상 재생" : "영상 멈추기";
    b.setAttribute("aria-label", `${b.dataset.name} ${b.textContent}`);
  };
  label();
  b.hidden = false;
  v.addEventListener("play", label);
  v.addEventListener("pause", label);
  v.addEventListener("error", () => { b.hidden = true; }); // 못 트는 브라우저에서는 정지 화면만 남긴다
  b.addEventListener("click", () => {
    want = v.paused;
    if (want) { seen = true; v.scrollIntoView({ block: "nearest" }); }
    sync();
  });
  still.addEventListener?.("change", () => { if (still.matches) { want = false; sync(); } });
  document.addEventListener("visibilitychange", sync);
  new IntersectionObserver((es) => { seen = es[es.length - 1].intersectionRatio >= 0.25; sync(); }, { threshold: [0, 0.25] }).observe(v);
}

/* ---------- 이메일 복사 ---------- */
$("copy").addEventListener("click", async () => {
  const b = $("copy");
  try { await navigator.clipboard.writeText("choijunhuk2007@gmail.com"); b.textContent = "복사했습니다"; $("copied").textContent = "이메일 주소를 복사했습니다"; }
  catch { b.textContent = "길게 눌러 복사해 주세요"; }
  setTimeout(() => { b.textContent = "복사"; $("copied").textContent = ""; }, 2000);
});

route(true);

/* ---------- 이름 벽돌깨기 ---------- */
if (!window.NAME_ROM || typeof Chip8 === "undefined") { // 파일을 못 받아도 나머지 화면은 볼 수 있게
  document.documentElement.classList.remove("gl", "gl-wait");
  $("smash").hidden = true; $("screen").hidden = true; document.querySelector(".deck").hidden = true;
  return;
}
const play = window.play = {
  gl: false,
  dead: false, // 3D 무대를 포기했는지. 늦게 도착한 stage.js 는 이 값을 보고 그만둔다
  get vm() { return vm; },
  get view() { return current; },
  get page() { return page; },
  get paused() { return paused; },
  get playing() { return !idle; },
  flat() { play.gl = false; play.dead = true; play.stop?.(); document.documentElement.classList.remove("gl", "gl-wait", "gl-on", "past", "lifted"); $("stage").hidden = true; fit(); },
};
const rom = Uint8Array.from(atob(window.NAME_ROM), (c) => c.charCodeAt(0));
const PER_FRAME = 300; // 한 프레임(1/60초)에 실행할 명령 수
const PAD = 2, BLOCKS = 7, DEMO = 8; // ROM이 쓰는 레지스터 번호
const cv = $("lcd"), g = cv.getContext("2d");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let shown = -1;
let vm, spent = 0, paused = false, idle = true, aim = null, won = false, visible = true;
const held = { 4: new Set(), 6: new Set() };
const down = new Set(); // 지금 정말 눌려 있는 것 (held 는 뗀 뒤에도 잠깐 남는다)
let holding = 0, way = 0; // 한 번 누른 채로 같은 쪽으로 몇 프레임째 가고 있는지
const glow = new Float32Array(64 * 32);

const STOPPED = "멈췄습니다.";
const STEPPING = "멈췄습니다. 명령을 하나씩 실행해 보세요.";
const say = (t) => { if ($("status").textContent !== t) $("status").textContent = t; };
const touch = matchMedia("(hover: none)").matches;
const PLAYING = "직접 조종하고 있습니다.";
const HOW = touch ? "버튼을 누르거나 화면을 끌면 직접 할 수 있습니다." : "← → 키를 누르거나 화면을 끌면 직접 할 수 있습니다.";

function boot() {
  vm = new Chip8(rom);
  spent = 0; glow.fill(0);
  aim = null; won = false;
  say(paused ? STOPPED : idle ? "" : HOW);
  if (idle || paused) { frame(); frame(); draw(true); hud(); }
  if (paused) debug();
  $("pause").textContent = paused || idle ? "계속하기" : "멈추기";
}

function frame() {
  const p = vm.v[PAD];
  vm.keys[4] = held[4].size > 0 || (aim !== null && p > aim + 1);
  vm.keys[6] = held[6].size > 0 || (aim !== null && p + 1 < aim);
  // 톡 누르면 조금씩, 계속 누르거나 마우스·손가락이 멀리 있으면 두 배로 움직인다
  const to = Math.sign(held[6].size) - Math.sign(held[4].size);
  holding = to && to === way && down.size ? holding + 1 : 0; way = to;
  vm.keys[5] = holding > 9 || (aim !== null && Math.abs(p - aim) > 3);
  vm.tick();
  for (let k = 0; k < PER_FRAME; k++) vm.step();
}

function draw(still) {
  if (play.gl) return;
  const s = cv.width / 64, gap = Math.max(1, Math.round(s / 14));
  g.fillStyle = "#e2e1e6";
  g.fillRect(0, 0, cv.width, cv.height);
  for (let k = 0; k < 2048; k++) {
    glow[k] = vm.px[k] ? 1 : still ? 0 : glow[k] * 0.62; // 옛 브라운관처럼 잔상을 남긴다
    if (glow[k] < 0.06) { glow[k] = 0; continue; }
    const x = k & 63, y = k >> 6;
    g.globalAlpha = glow[k];
    g.fillStyle = y > 27 ? "#161314" : "#e0245e";
    g.fillRect(x * s, y * s, s - gap, s - gap);
  }
  g.globalAlpha = 1;
}

function hud() {
  const n = vm.v[BLOCKS];
  if (n !== shown) { shown = n; $("left-count").textContent = n; }
  if (n === 0 && !won) { won = true; if (!vm.v[DEMO]) say("성공했습니다. 안녕하세요!"); aim = null; }
  else if (won && n > 0) { won = false; say(HOW); }
  else if (!won && !vm.v[DEMO] && n > 0 && !paused) say(PLAYING);
}

const FRAME = 1000 / 60;
let last = 0, owed = 0;
function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(t - last, 100);
  last = t;
  const live = !paused && !idle && visible && current === "about" && !document.hidden && !(play.gl && play.board === false);
  voice(live); if (!live) { beep(false); return; }
  owed += dt;
  let ran = false;
  while (owed >= FRAME - 1) { frame(); owed = Math.max(0, owed - FRAME); ran = true; }
  if (ran) { draw(false); hud(); beep(vm.st > 0); }
}

// 격자가 고르게 보이도록 CHIP-8 픽셀 하나가 항상 화면 픽셀의 정수배가 되게 맞춘다
function fit() {
  const dpr = devicePixelRatio || 1;
  cv.style.width = "";
  const s = Math.max(2, Math.floor(cv.clientWidth * dpr / 64));
  if (play.gl || !cv.clientWidth) return;
  cv.style.width = s * 64 / dpr + "px";
  if (cv.width !== s * 64) { cv.width = s * 64; cv.height = s * 32; }
  draw(true);
}

/* 조작 */
function wake() { if (idle) { idle = false; $("pause").textContent = "멈추기"; say(HOW); } document.documentElement.classList.add("playing"); }
$("smash").addEventListener("click", () => { if (paused) setPaused(false); wake(); $("pause").focus({ preventScroll: true }); });
const releasing = new Map();
function hold(key, who, on) {
  if (paused) on = false;
  const id = key + who;
  clearTimeout(releasing.get(id));
  if (on) { wake(); aim = null; held[key].add(who); if (!down.has(id)) { down.add(id); holding = 0; } }
  else down.delete(id), releasing.set(id, setTimeout(() => held[key].delete(who), 60)); // 톡 누른 것도 게임이 한 번은 읽게
}
const keyOf = { ArrowLeft: 4, a: 4, A: 4, ArrowRight: 6, d: 6, D: 6 };
addEventListener("keydown", (e) => {
  const k = keyOf[e.key];
  if (!k || idle || e.ctrlKey || e.metaKey || e.altKey || current !== "about" || !visible || paused) return;
  hold(k, e.code, true);
});
addEventListener("keyup", (e) => { const k = keyOf[e.key]; if (k) hold(k, e.code, false); });
addEventListener("blur", () => { held[4].clear(); held[6].clear(); down.clear(); });
for (const [id, k] of [["left", 4], ["right", 6]]) {
  const b = $(id);
  b.addEventListener("pointerdown", (e) => { b.setPointerCapture(e.pointerId); hold(k, id + e.pointerId, true); });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(ev, (e) => hold(k, id + e.pointerId, false));
  b.addEventListener("contextmenu", (e) => e.preventDefault());
  b.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); hold(k, id, true); } });
  b.addEventListener("keyup", () => hold(k, id, false));
  b.addEventListener("blur", () => hold(k, id, false));
  // 스크린리더처럼 click 만 보내는 입력
  b.addEventListener("click", (e) => { if (e.detail === 0 && !held[k].size) { hold(k, id, true); setTimeout(() => hold(k, id, false), 60); } });
}
const pad = $("screen"); // 3D 무대가 켜지면 캔버스 대신 이 빈칸이 손가락을 받는다
const steer = (e) => {
  const r = cv.getBoundingClientRect();
  const x = play.gl && play.toChip ? play.toChip(e) : (e.clientX - r.left) / r.width * 64;
  aim = Math.max(0, Math.min(56, Math.round(x - 4)));
};
// 마우스는 한 번 누르면 계속 따라가고, 손가락은 옆으로 끄는 동안만 따라간다 (세로는 페이지 스크롤)
let touchAt = null;
pad.addEventListener("pointerdown", (e) => {
  if (paused) return;
  if (e.pointerType === "mouse") { wake(); steer(e); }
  else if (!touchAt) { touchAt = { id: e.pointerId, x: e.clientX, y: e.clientY }; aim = null; } // 먼저 닿은 손가락만 따라간다
});
pad.addEventListener("pointermove", (e) => {
  if (e.pointerType === "mouse") { if (aim !== null) steer(e); return; }
  if (touchAt?.id !== e.pointerId || paused) return;
  const dx = Math.abs(e.clientX - touchAt.x), dy = Math.abs(e.clientY - touchAt.y);
  if (aim === null && (dx < 6 || dx < dy)) return;
  if (aim === null) { wake(); pad.setPointerCapture(e.pointerId); }
  steer(e);
});
for (const ev of ["pointerup", "pointercancel"]) pad.addEventListener(ev, (e) => {
  if (touchAt?.id !== e.pointerId) return;
  if (ev === "pointerup" && idle) wake(); // 톡 누르면 시작
  touchAt = null;
  setTimeout(() => { if (!touchAt) aim = null; }, 60); // 빠르게 튕긴 것도 한 번은 읽게
});
$("reset").addEventListener("click", () => { boot(); wake(); });
$("quit").addEventListener("click", () => { // 이름을 다시 세우고 첫 화면으로
  setPaused(false); showPanel(false); idle = true; boot(); document.documentElement.classList.remove("playing"); $("smash").focus({ preventScroll: true });
});

/* 소리: 켜 두어도 게임이 멈춰 있거나 보이지 않으면 장치를 쉬게 한다 */
let audio, gain, wantSound = false, sounding = false;
$("sound").addEventListener("click", () => {
  if (!audio) {
    try {
      audio = new AudioContext();
      gain = audio.createGain(); gain.gain.value = 0; gain.connect(audio.destination);
      const o = audio.createOscillator(); o.type = "square"; o.frequency.value = 440; o.connect(gain); o.start(); sounding = true;
    } catch { audio = null; say("이 브라우저에서는 소리를 낼 수 없습니다."); return; }
  }
  wantSound = !wantSound;
  if (wantSound) audio.resume().catch(() => {});
  $("sound").classList.toggle("on", wantSound);
  $("sound").textContent = wantSound ? "소리 끄기" : "소리 켜기";
});
function voice(live) {
  const on = live && wantSound; if (!audio || on === sounding) return;
  sounding = on;
  if (on) audio.resume().catch(() => {});
  else { gain.gain.cancelScheduledValues(audio.currentTime); gain.gain.value = 0; beeping = false; audio.suspend(); }
}
document.addEventListener("visibilitychange", () => { if (document.hidden) voice(false); });
addEventListener("pagehide", () => beep(false));
let beeping = false;
function beep(on) { if (gain && (on = on && wantSound) !== beeping) { beeping = on; gain.gain.setTargetAtTime(on ? 0.04 : 0, audio.currentTime, 0.004); } }

/* 명령어 보기: 게임을 멈추고 한 명령씩 */
const hex = (n, w) => n.toString(16).toUpperCase().padStart(w, "0");
function debug() {
  $("ops").innerHTML = Array.from({ length: 7 }, (_, k) => {
    const at = vm.pc + k * 2, op = vm.opAt(at);
    return `<li><span>0x${hex(at, 3)}</span><span>${hex(op, 4)}</span><span>${Chip8.explain(op)}</span></li>`;
  }).join("");
  $("regs").innerHTML = [["막대", vm.v[2]], ["공 가로", vm.v[3]], ["공 세로", vm.v[4]], ["남은 블록", vm.v[7]]]
    .map(([k, n]) => `<div><dt>${k}</dt><dd>${n}</dd></div>`).join("");
}
$("inspect").addEventListener("click", () => {
  const open = $("debug").hidden;
  showPanel(open);
  if (!open) say(STOPPED);
  if (open) { setPaused(true); say(STEPPING); $("debug").scrollIntoView({ block: "end", behavior: calm.matches ? "auto" : "smooth" }); }
});
function showPanel(open) {
  $("debug").hidden = !open;
  $("inspect").setAttribute("aria-expanded", open);
  $("inspect").textContent = open ? "명령어 닫기" : "명령어 보기";
}
function setPaused(on) {
  paused = on;
  $("pause").textContent = on || idle ? "계속하기" : "멈추기";
  if (on) { held[4].clear(); held[6].clear(); down.clear(); vm.keys.fill(false); aim = null; say(STOPPED); debug(); }
  else { showPanel(false); say(vm.v[DEMO] ? HOW : PLAYING); }
}
$("pause").addEventListener("click", () => {
  if (idle) { idle = false; setPaused(false); } else setPaused(!paused);
});
calm.addEventListener?.("change", () => { if (!calm.matches) return; play.flat(); if (!idle) setPaused(true); });

// spent: 이번 프레임에 실행한 명령 수. 타이머는 실제 실행과 똑같이 프레임마다 한 번 준다
function steps(n) {
  if (!paused) { idle = false; setPaused(true); }
  for (let k = 0; k < n; k++) { if (spent === 0) vm.tick(); vm.step(); spent = (spent + 1) % PER_FRAME; }
  draw(true); hud(); debug();
}
$("step").addEventListener("click", () => steps(1));
$("stepf").addEventListener("click", () => steps(PER_FRAME - spent));

new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; }).observe($("hero"));
boot();
new ResizeObserver(() => requestAnimationFrame(fit)).observe(cv.parentElement);
addEventListener("resize", fit);
requestAnimationFrame((t) => { last = t; loop(t); });

/* 3D 무대: 준비되지 않거나 실패하면 평평한 화면으로 돌아간다 */
if (document.documentElement.classList.contains("gl")) {
  const start = () => {
    setTimeout(() => { if (!play.gl) document.documentElement.classList.remove("gl"); }, 2500); // 늦어지면 평평한 화면을 먼저 보여 준다
    const late = setTimeout(() => { if (!play.gl) play.flat(); }, 20000);
    import("./stage.js").then(() => clearTimeout(late), () => play.flat());
  };
  if (document.hidden) document.addEventListener("visibilitychange", start, { once: true }); else start(); // 뒤에 열린 탭은 볼 때 시작한다
}
})();
