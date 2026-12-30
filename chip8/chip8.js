// chip8-rs 의 src/chip8.rs 를 고치지 않고 WebAssembly 로 빌드해 돌린다. 여기는 화면, 키, 소리만 맡는다
const GAMES = {
  invaders: { name: "인베이더", keys: { ArrowLeft: 4, ArrowRight: 6, Space: 5 }, pad: [["왼쪽", 4], ["쏘기", 5], ["오른쪽", 6]], how: "좌우 화살표로 움직이고 스페이스로 쏩니다" },
  tetris: { name: "테트리스", keys: { ArrowLeft: 5, ArrowRight: 6, ArrowUp: 4, Space: 4, ArrowDown: 7 }, pad: [["왼쪽", 5], ["돌리기", 4], ["내리기", 7], ["오른쪽", 6]], how: "화살표로 움직이고 위쪽 화살표로 돌립니다" },
  brix: { name: "벽돌깨기", keys: { ArrowLeft: 4, ArrowRight: 6 }, pad: [["왼쪽", 4], ["오른쪽", 6]], how: "좌우 화살표로 받침을 움직입니다" },
};
export async function mount(box, { base = "chip8/" } = {}) {
  const { instance: { exports: vm } } = await WebAssembly.instantiateStreaming(fetch(base + "chip8.wasm")).catch(async () => WebAssembly.instantiate(await (await fetch(base + "chip8.wasm")).arrayBuffer()));
  const cv = box.querySelector("canvas"), c = cv.getContext("2d"), title = box.querySelector(".bar"), pad = box.querySelector(".pad"), how = box.querySelector(".how-to"), games = box.querySelector(".games"), rules = box.querySelector(".rules"), mute = box.querySelector(".mute");
  let img = c.createImageData(64, 32), glow = new Float32Array(8192), game = "invaders", rule = 0, w = 64, on = false, raf = 0, last = 0, left = 0, sound = null, gain = null; const roms = {};
  const names = ["vip", "schip"], lit = [213, 247, 120], dark = [18, 18, 34];
  const bar = () => { title.textContent = `roms/${game}.ch8 | 700Hz ${names[rule]} ${w}×${w / 2}`; };
  async function boot() {
    const g = game, rom = roms[g] ??= new Uint8Array(await (await fetch(`${base}${g}.ch8`)).arrayBuffer()); if (g !== game) return;
    new Uint8Array(vm.memory.buffer, vm.rom(), rom.length).set(rom); vm.boot(rom.length, rule, (Math.random() * 2 ** 31) | 0); glow.fill(0); left = 0;
    pad.innerHTML = GAMES[g].pad.map(([n, k]) => `<button type="button" data-key="${k}">${n}</button>`).join(""); how.textContent = GAMES[g].how;
    games.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.rom === g)); rules.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.rule === rule)); bar(); paint();
  }
  function paint() {
    if (img.width !== w) { cv.width = w; cv.height = w / 2; img = c.createImageData(w, w / 2); bar(); }
    const o = new Uint8Array(vm.memory.buffer, vm.out(), w * w / 2), d = img.data;
    for (let i = 0; i < o.length; i++) { const v = glow[i] = o[i] ? 1 : glow[i] * .72, j = i * 4; for (let k = 0; k < 3; k++) d[j + k] = dark[k] + (lit[k] - dark[k]) * v; d[j + 3] = 255; } // 옛 화면처럼 잔상을 남겨 깜빡임을 줄인다
    c.putImageData(img, 0, 0);
  }
  function loop(t) {
    raf = on ? requestAnimationFrame(loop) : 0; left += Math.min(100, t - last); last = t; let beep = false, drew = false;
    while (left >= 1000 / 60) { left -= 1000 / 60; const r = vm.frame(11); w = r & 255; beep = r > 255; drew = true; }
    if (drew) { paint(); if (gain) gain.gain.setTargetAtTime(beep ? .05 : 0, sound.currentTime, .004); }
  }
  const release = () => { for (let k = 0; k < 16; k++) vm.key(k, 0); };
  box.addEventListener("keydown", (e) => { const k = GAMES[game].keys[e.code]; if (k === undefined || e.target.closest("button") && e.code === "Space" || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); vm.key(k, 1); });
  box.addEventListener("keyup", (e) => { const k = GAMES[game].keys[e.code]; if (k !== undefined) setTimeout(() => vm.key(k, 0), 50); }); box.addEventListener("focusout", release);
  pad.addEventListener("pointerdown", (e) => { const b = e.target.closest("button"); if (b) { b.setPointerCapture(e.pointerId); vm.key(+b.dataset.key, 1); } });
  for (const n of ["pointerup", "pointercancel"]) pad.addEventListener(n, (e) => { const b = e.target.closest("button"); if (b) setTimeout(() => vm.key(+b.dataset.key, 0), 70); }); // 톡 쳐도 몇 프레임은 눌린 것으로
  pad.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && !e.detail) { vm.key(+b.dataset.key, 1); setTimeout(() => vm.key(+b.dataset.key, 0), 90); } }); // 키보드로 버튼을 눌렀을 때
  games.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { game = b.dataset.rom; boot(); cv.focus({ preventScroll: true }); } });
  rules.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { rule = +b.dataset.rule; boot(); } });
  mute.addEventListener("click", () => { if (!sound) { sound = new AudioContext(); const o = sound.createOscillator(); gain = sound.createGain(); gain.gain.value = 0; o.type = "square"; o.frequency.value = 440; o.connect(gain).connect(sound.destination); o.start(); } else { sound.close(); sound = gain = null; } mute.textContent = sound ? "소리 끄기" : "소리 켜기"; });
  await boot();
  const run = (v) => { if (v === on) return; on = v; last = performance.now(); if (v) raf = requestAnimationFrame(loop); else { cancelAnimationFrame(raf); release(); if (gain) gain.gain.value = 0; } };
  return { run, destroy() { run(false); sound?.close(); }, key: vm.key, step(n) { for (let i = 0; i < n; i++) w = vm.frame(11) & 255; paint(); } };
}
