// 물건을 만드는 공구함. 색, 거칠기, 금속성을 꼭짓점에 실어서 한 자리의 물건 전체를 드로우콜 하나로 그린다
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const E = new T.Euler(), Q = new T.Quaternion(), M4 = new T.Matrix4(), ONE = new T.Vector3(1, 1, 1), C = new T.Color();
export const solid = new T.MeshStandardMaterial({ vertexColors: true });
solid.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 arm;varying vec3 vArm;varying vec3 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvArm=arm;vP=position;");
  s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vArm;varying vec3 vP;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
    .replace("#include <roughnessmap_fragment>", "float roughnessFactor=clamp(vArm.x*(.86+.28*vn(vP*3.1)),.04,1.);")
    .replace("#include <metalnessmap_fragment>", "float metalnessFactor=vArm.y;")
    .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=diffuseColor.rgb*vArm.z;")
    // 사출한 플라스틱의 아주 잔 결
    .replace("#include <normal_fragment_maps>", "{float g=smoothstep(.25,.6,vArm.x)*(1.-vArm.y)*.05*smoothstep(26.,9.,length(vViewPosition));if(g>0.){vec3 q=vP*46.;normal=normalize(normal+g*(vec3(vn(q),vn(q+17.),vn(q+31.))-.5));}}");
};

export class Kit {
  list = [];
  /** o: c 색, r 거칠기, m 금속성, e 스스로 내는 빛, at 자리, rot 도 단위 회전 */
  add(g, { c = "#ffffff", r = .5, m = 0, e = 0, at = [0, 0, 0], rot = [0, 0, 0], scale } = {}) {
    if (g.index) g = g.toNonIndexed(); else g = g.clone();
    for (const k in g.attributes) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
    g.clearGroups?.(); g.applyMatrix4(M4.compose(new T.Vector3(...at), Q.setFromEuler(E.set(...rot.map((d) => d * Math.PI / 180))), scale ? new T.Vector3(...scale) : ONE));
    const n = g.attributes.position.count, col = new Float32Array(n * 3), arm = new Float32Array(n * 3); C.set(c);
    for (let i = 0; i < n; i++) { col[i * 3] = C.r; col[i * 3 + 1] = C.g; col[i * 3 + 2] = C.b; arm[i * 3] = r; arm[i * 3 + 1] = m; arm[i * 3 + 2] = e; }
    g.setAttribute("color", new T.BufferAttribute(col, 3)); g.setAttribute("arm", new T.BufferAttribute(arm, 3)); this.list.push(g); return this;
  }
  /** at 은 바닥 가운데 */
  box(w, h, d, o = {}) { const rad = Math.min(o.rad ?? .05, w / 2, h / 2, d / 2), at = o.at ?? [0, 0, 0]; return this.add(rad > .004 ? new RoundedBoxGeometry(w, h, d, o.seg ?? 2, rad) : new T.BoxGeometry(w, h, d), { ...o, at: o.mid ? at : [at[0], at[1] + h / 2, at[2]] }); }
  cyl(r0, r1, h, o = {}) { const at = o.at ?? [0, 0, 0]; return this.add(new T.CylinderGeometry(r0, r1, h, o.seg ?? 40, 1), { ...o, at: o.mid ? at : [at[0], at[1] + h / 2, at[2]] }); }
  lathe(pts, o = {}) { return this.add(new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), o.seg ?? 56), o); }
  tube(pts, rad, o = {}) { return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), false, "centripetal"), o.n ?? 48, rad, o.seg ?? 10), o); }
  /** 앞뒤로 두께를 준 판. 모서리는 살짝 깎는다 */
  slab(shape, depth, o = {}) { const b = o.bevel ?? .03; return this.add(new T.ExtrudeGeometry(shape, { depth: depth - b * 2, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 20 }), o); }
  mesh() { const g = mergeGeometries(this.list); this.list.forEach((x) => x.dispose()); this.list = []; const m = new T.Mesh(g, solid); m.castShadow = m.receiveShadow = true; return m; }
}
export function round(w, h, r) { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; }

/** 코드로 그린 그림 */
export function paint(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
const loader = new T.TextureLoader();
export function picture(url, ready) { const t = loader.load(url, ready); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
export const blank = paint(2, 2, (c) => { c.fillStyle = "#0b0d10"; c.fillRect(0, 0, 2, 2); });

/** 켜진 화면: 스스로 빛나고, 유리처럼 방을 조금 비춘다 */
export function screen(w, h, map, { rad = 0, glow = 1, glass = .16 } = {}) {
  let g = rad ? new T.ShapeGeometry(round(w, h, rad), 8) : new T.PlaneGeometry(w, h);
  if (rad) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); }
  const m = new T.MeshStandardMaterial({ color: "#050608", roughness: glass, metalness: 0, emissive: "#ffffff", emissiveMap: map ?? blank, emissiveIntensity: glow, envMapIntensity: .09 });
  m.defines.SCREEN = 1; const o = new T.Mesh(g, m); o.receiveShadow = false; return o;
}
/** 인쇄된 면: 빛을 받는 그림 */
export function print(w, h, map, { rough = .6, clear = false } = {}) { const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, roughness: rough, transparent: clear, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); o.receiveShadow = true; return o; }
