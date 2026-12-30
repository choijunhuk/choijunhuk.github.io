// 소개의 네 장면을 한 가닥으로 잇는 선. 내려가면 끝이 따라 내려가 다음 물건에 꽂힌다.
const NS = "http://www.w3.org/2000/svg", el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
/** 지나갈 점들을 촘촘히 나눈 뒤 이웃끼리 고르게 해서, 손으로 늘어뜨린 선처럼 만든다 */
function curve(p, soft) {
  let q = []; for (let i = 0; i < p.length - 1; i++) { const [x, y] = p[i], [u, v] = p[i + 1], n = Math.max(1, Math.round(Math.hypot(u - x, v - y) / 10)); for (let k = 0; k < n; k++) q.push([x + (u - x) * k / n, y + (v - y) * k / n]); } q.push(p.at(-1));
  const R = Math.round(soft / 10); for (let pass = 0; pass < 3; pass++) q = q.map((_, i) => { const r = Math.min(R, i, q.length - 1 - i); let x = 0, y = 0; for (let k = i - r; k <= i + r; k++) { x += q[k][0]; y += q[k][1]; } return [x / (2 * r + 1), y / (2 * r + 1)]; });
  return "M" + q.map(([x, y]) => x.toFixed(1) + " " + y.toFixed(1)).join("L");
}
export function cable(host, legs) {
  const svg = el("svg", { class: "cable", "aria-hidden": "true" }), front = el("svg", { class: "cable", "aria-hidden": "true" }); host.prepend(svg); host.append(front); // front 는 사진 위에 얹는다
  const runs = legs.map((leg) => {
    const g = el("g", { class: leg.name }, leg.clip ? front : svg), shade = el("path", { class: "shade" }, g), under = el("path", { class: "under" }, g), body = el("path", { class: "body" }, g), light = el("path", { class: "light" }, g), plug = el("g", { class: "plug" }, g);
    plug.innerHTML = leg.plug; let hide; if (leg.clip) { hide = el("polygon", {}, el("clipPath", { id: "cable-" + leg.name }, front)); g.setAttribute("clip-path", `url(#cable-${leg.name})`); }
    return { leg, g, hide, all: [shade, under, body, light], body, plug, L: 0, keys: [], at: -1, on: false };
  });
  function lay() {
    const box = host.getBoundingClientRect(), W = box.width; if (!W) return; for (const e of [svg, front]) { e.setAttribute("width", W); e.setAttribute("height", box.height); e.setAttribute("viewBox", `0 0 ${W} ${box.height}`); }
    const k = Math.min(1.25, Math.max(.62, W / 1440)); svg.style.setProperty("--k", k); front.style.setProperty("--k", k);
    const spot = (img, u, v) => { // 그림 속 자리(0~1)가 화면에서는 어디인지. contain 과 cover 를 모두 따른다
      const r = img.getBoundingClientRect(), nw = img.naturalWidth || +img.getAttribute("width"), nh = img.naturalHeight || +img.getAttribute("height"), c = getComputedStyle(img), s = Math[c.objectFit === "contain" ? "min" : "max"](r.width / nw, r.height / nh), [px, py] = c.objectPosition.split(" ").map((q) => parseFloat(q) / 100);
      return [r.left - box.left + (r.width - nw * s) * px + u * nw * s, r.top - box.top + (r.height - nh * s) * py + v * nh * s];
    };
    for (const q of runs) {
      const at = { W, H: innerHeight, k, spot, top: (e) => e.getBoundingClientRect().top - box.top, bottom: (e) => e.getBoundingClientRect().bottom - box.top }, d = curve(q.leg.path(at), 62 * k), by = q.leg.by?.(at) ?? 1e9; q.all.forEach((e) => e.setAttribute("d", d)); q.L = q.body.getTotalLength(); q.hide?.setAttribute("points", q.leg.clip(at).map((v) => v.map((n) => n.toFixed(1)).join()).join(" "));
      const n = 160, y0 = q.body.getPointAtLength(0).y, y1 = q.body.getPointAtLength(q.L).y; let top = -1e9; q.keys = Array.from({ length: n + 1 }, (_, i) => { const y = q.body.getPointAtLength(q.L * i / n).y; top = Math.max(top, y); return top * .55 + (y0 + (y1 - y0) * i / n) * .45; }); const f = q.keys[0], z = q.keys[n]; if (z > by) q.keys = q.keys.map((y) => f + (y - f) * (by - f) / (z - f)); q.at = -1;
    }
    want();
  }
  let raf = 0, last = 0;
  const goal = (q) => { const y = -host.getBoundingClientRect().top + innerHeight * .7, a = q.keys, n = a.length - 1; if (y <= a[0]) return 0; if (y >= a[n]) return 1; let i = 0; while (a[i + 1] < y) i++; return (i + (y - a[i]) / (a[i + 1] - a[i] || 1)) / n; };
  function step(t) {
    raf = 0; const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; let more = false;
    for (const q of runs) {
      if (!q.L) continue; const to = goal(q), was = q.at; if (q.at < 0) q.at = to; q.at += (to - q.at) * (1 - Math.exp(-dt * 11)); if (Math.abs(to - q.at) < .0004) q.at = to; else more = true;
      if (q.at !== was) { const s = q.at * q.L; q.g.style.display = q.at > .001 ? "" : "none"; q.all.forEach((e) => { e.style.strokeDasharray = `${s} ${q.L + 60}`; }); const a = q.body.getPointAtLength(Math.max(0, s - 7)), b = q.body.getPointAtLength(s); q.plug.setAttribute("transform", `translate(${b.x} ${b.y}) rotate(${Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI})`); }
      const on = q.at > .985; if (on !== q.on || q.told === undefined) { q.told = q.on = on; q.leg.plugged?.(on); }
    }
    if (more) want();
  }
  const want = () => { raf ||= requestAnimationFrame(step); };
  addEventListener("scroll", want, { passive: true }); new ResizeObserver(lay).observe(host); addEventListener("resize", lay); host.addEventListener("load", (e) => { if (e.target.tagName === "IMG") lay(); }, true); lay(); return { lay };
}
