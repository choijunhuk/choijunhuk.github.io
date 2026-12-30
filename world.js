// 공간 하나, 렌더러 하나. 화면이 바뀌는 대신 카메라가 접힌 긴 책상을 따라 옮겨 다닌다
import * as T from "three";
import { patchLight, place, hour, X0, X1, X2, R, S2, S4 } from "./light.js";
import { Kit, solid } from "./kit.js";
import { build } from "./things.js";
import { GLYPHS as G1 } from "./acts.js";
import { WORDS } from "./tales.js";
export const GLYPHS = G1 + WORDS;

patchLight();
const D = Math.PI / 180, TOP = 4.95, lerp = (a, b, k) => a + (b - a) * k, smooth = (k) => k * k * (3 - 2 * k), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* 자리: [책상을 따라간 거리, 글이 앉는 쪽] 과 카메라 구도. o 는 바라보는 점, w h 는 화면에 담을 크기 */
const row1 = (x) => x - X0, row2 = (x) => S2 + X1 - x, row3 = (x) => S4 + x - X0;
export const ORDER = ["about", "phonemote", "coms", "netlab", "chip8", "ai-review", "turbo", "barmate", "kitweft", "packet", "last-login", "play", "contact"];
// f 는 화각, r 은 물건이 차지할 네모 [가운데 x, y, 너비, 높이]. 자리마다 높이와 렌즈가 다르다
const STOP = {
  about: { s: 3, side: "L" }, works: { s: 126, side: "L" },
  phonemote: { s: row1(-21.5), side: "L", path: { o: [-.35, 2.35, .3], yaw: 22, pitch: 7, w: 10.6, h: 5.4, f: 32, ap: 3, fa: 3, fb: 10, r: [.68, .53, .6, .78] }, detail: [
    { o: [.7, 2.6, -.4], yaw: -7, pitch: 6, w: 10.6, h: 5.8, ap: 9 }, { o: [.4, 2.7, 0], yaw: -8, pitch: 5, w: 10.4, h: 5.8, ap: 8 }, { o: [.6, 2.7, 0], yaw: 6, pitch: 7, w: 10.8, h: 5.8, ap: 8 }, { o: [.4, 2.7, 0], yaw: -13, pitch: 9, w: 10.6, h: 6, ap: 8 }, { o: [1.9, 2.3, -.2], yaw: 4, pitch: 9, w: 12.8, h: 6, ap: 8 }] },
  coms: { s: row1(1.5), side: "R", path: { o: [1.1, .4, .7], yaw: 8, pitch: 62, w: 15.8, h: 10.2, f: 20, ap: 8, r: [.36, .54, .65, .86] }, detail: [
    { o: [1.7, 1.7, -.6], yaw: 10, pitch: 24, w: 11.4, h: 7, ap: 8 }, { o: [3.4, 1.9, -1.2], yaw: 9, pitch: 21, w: 11, h: 6.6, ap: 8 }, { o: [3.3, 1.9, -1.3], yaw: 17, pitch: 19, w: 10.4, h: 6.4, ap: 9 }, { o: [3.6, 1.9, -1.2], yaw: 3, pitch: 23, w: 11, h: 6.6, ap: 9 }, { o: [2.7, 1.7, 1.2], yaw: 6, pitch: 17, w: 9.4, h: 5.6, ap: 10 }, { o: [3.1, 1.3, 2], yaw: -10, pitch: 25, w: 8.6, h: 4.8, ap: 11 }, { o: [2.7, 1.7, 1.4], yaw: 16, pitch: 14, w: 9.4, h: 5.4, ap: 10 }, { o: [3.0, 1.3, 1.9], yaw: 2, pitch: 33, w: 8.8, h: 5, ap: 10 }, { o: [1.0, .9, 1.6], yaw: 10, pitch: 36, w: 13, h: 7, ap: 9 }, { o: [2.9, 1.9, -1.2], yaw: -4, pitch: 20, w: 11.6, h: 6.8, ap: 8 }] },
  netlab: { s: row1(28), side: "L", path: { o: [2.2, 1.2, .3], yaw: 36, pitch: 15, w: 17.4, h: 6.8, f: 34, ap: 10, r: [.66, .54, .66, .8] }, detail: [
    { o: [1.5, 1.2, .2], yaw: -4, pitch: 27, w: 17, h: 6.4, ap: 8, r: [.725, .52, .545, .8] }, { o: [.6, 1.0, 1.4], yaw: 8, pitch: 36, w: 17, h: 7, ap: 7, r: [.725, .52, .545, .8] }, { o: [2.0, 1.3, .4], yaw: -13, pitch: 22, w: 17, h: 6.6, ap: 8, r: [.725, .52, .545, .8] }, { o: [1.6, 1.3, .2], yaw: 6, pitch: 18, w: 17, h: 6.4, ap: 8, r: [.725, .52, .545, .8] }] },
  chip8: { s: row2(26), side: "L", path: { o: [1.1, 2.3, .6], yaw: 0, pitch: 11, w: 9.6, h: 5.6, f: 30, ap: 11, r: [.665, .5, .65, .88] }, detail: [
    { o: [1.1, 2.3, .6], yaw: 5, pitch: 24, w: 9.6, h: 6.2, ap: 7 }, { o: [.1, 1.8, 1.2], yaw: -12, pitch: 30, w: 7, h: 4.8, ap: 11 }, { o: [.1, 1.7, 1.4], yaw: 14, pitch: 38, w: 6.9, h: 4.6, ap: 11 }, { o: [-.6, 3.0, .6], yaw: -16, pitch: 12, w: 10.8, h: 6.8, ap: 10 }] },
  "ai-review": { s: row2(6), side: "R", path: { o: [0, .9, -.1], yaw: 0, pitch: 70, w: 13.4, h: 7.2, f: 18, ap: 5, r: [.355, .52, .66, .84] }, detail: [
    { o: [0, .9, 0], yaw: 0, pitch: 62, w: 13.1, h: 7.2, ap: 5 }, { o: [-.4, 1.3, -.9], yaw: -9, pitch: 42, w: 12.4, h: 5, ap: 8 }, { o: [-.4, .9, .3], yaw: 10, pitch: 50, w: 12, h: 5.4, ap: 8 }, { o: [0, .9, .3], yaw: -4, pitch: 56, w: 12.8, h: 5.4, ap: 7 }] },
  turbo: { s: row2(-14), side: "R", path: { o: [-1.0, .8, 3.0], yaw: 66, pitch: 13, w: 5.6, h: 3.1, f: 38, ap: 14, r: [.35, .57, .66, .78] }, detail: [
    { o: [-.5, 1.2, .2], yaw: 10, pitch: 30, w: 15.4, h: 7, ap: 7, r: [.29, .53, .56, .84] }, { o: [-.3, 1.2, .1], yaw: -16, pitch: 32, w: 15.4, h: 7, ap: 7, r: [.29, .53, .56, .84] }, { o: [-.2, 1.1, .6], yaw: 18, pitch: 24, w: 15, h: 6.4, ap: 7, r: [.29, .53, .56, .84] }, { o: [-.2, 1.3, .2], yaw: -8, pitch: 25, w: 15, h: 6.6, ap: 7, r: [.29, .53, .56, .84] }, { o: [-.2, 1.2, .3], yaw: 6, pitch: 34, w: 15, h: 7, ap: 7, r: [.29, .53, .56, .84] }] },
  barmate: { s: row2(-34), side: "L", path: { o: [1.5, 2.7, 0], yaw: 0, pitch: 2, w: 10, h: 6, f: 17, ap: 9, r: [.67, .5, .6, .82] }, detail: [
    { o: [1.5, 2.6, 0], yaw: 6, pitch: 7, w: 10.4, h: 6, ap: 8 }, { o: [-.2, 2.7, .3], yaw: 10, pitch: 8, w: 7, h: 5.6, ap: 10 }, { o: [-.2, 2.7, .3], yaw: 2, pitch: 6, w: 7, h: 5.6, ap: 10 }, { o: [-.1, 2.7, .3], yaw: 18, pitch: 11, w: 7, h: 5.6, ap: 10 }] },
  kitweft: { s: row3(-34), side: "L", path: { o: [0, 1.6, .3], yaw: -38, pitch: 40, w: 10.8, h: 8.8, f: 26, ap: 11, r: [.68, .53, .6, .86] }, detail: [
    { o: [0, 3, -2.9], yaw: 0, pitch: 11, w: 8.4, h: 6, ap: 10 }, { o: [0, 2.9, -2.8], yaw: -11, pitch: 12, w: 8.6, h: 6, ap: 9 }, { o: [0, 2.9, -2.8], yaw: 10, pitch: 14, w: 8.6, h: 6, ap: 9 }, { o: [0, 2.6, -2.2], yaw: -5, pitch: 20, w: 8.8, h: 6.6, ap: 9 }] },
  packet: { s: row3(-15), side: "L", path: { o: [0, 3.0, .5], yaw: 0, pitch: 1, w: 6.4, h: 4.7, f: 40, ap: 8, r: [.69, .5, .58, .92] }, detail: [
    { o: [0, 3.1, .5], yaw: 0, pitch: 4, w: 6.8, h: 4.8, ap: 10 }, { o: [0, 3.1, .5], yaw: -13, pitch: 6, w: 6.8, h: 4.6, ap: 10 }, { o: [0, 3.1, .5], yaw: 9, pitch: 4, w: 6.6, h: 4.6, ap: 10 }, { o: [0, 2.8, .8], yaw: -6, pitch: 13, w: 7.2, h: 5.2, ap: 10 }] },
  "last-login": { s: row3(5), side: "L", path: { o: [.2, 2.3, -.4], yaw: 24, pitch: 7, w: 16, h: 9, f: 30, ap: 7, r: [.66, .56, .66, .8] }, detail: [
    { o: [0, 3.35, -1.7], yaw: 0, pitch: 4, w: 7.6, h: 5.4, ap: 10 }, { o: [0, 3.2, -1.6], yaw: -10, pitch: 7, w: 8, h: 5.6, ap: 10 }, { o: [0, 3.2, -1.6], yaw: 11, pitch: 6, w: 8, h: 5.6, ap: 10 }, { o: [.6, 2.9, -1.2], yaw: 5, pitch: 12, w: 8.8, h: 6, ap: 10 }] },
  play: { s: row3(28), side: "L", path: { o: [0, 3.3, 0], yaw: 0, pitch: 7, w: 14.6, h: 7.4, ap: 7, r: [.68, .52, .6, .84] } },
  contact: { s: row3(48.5), side: "L", path: { o: [1.5, .3, .5], yaw: -24, pitch: 62, w: 9.4, h: 5.6, f: 28, ap: 7, fa: 14, fb: 90, r: [.6, .54, .74, .8] } },
};
STOP.me = { ...STOP.contact, host: "contact", detail: [{ o: [2.4, 1, -3], yaw: -44, pitch: 17, w: 14, h: 10, ap: 9, fa: 14, fb: 90 }] };
STOP.archive = { ...STOP.works, detail: [{ o: [2, 0, 0], yaw: 26, pitch: 46, w: 92, h: 70, ap: 0, fa: 200, fb: 400 }] };
for (const id in STOP) { const [x, z] = place(STOP[id].s); STOP[id].at = [x, z]; }
export const sideOf = (id) => STOP[id].side;
const LAMP = { kitweft: ["#9fc0ff", 16, [0, 3, 2.4]], packet: ["#9dffcf", 15, [0, 3.2, 3.4]], "last-login": ["#cfe0ff", 34, [0, 3.2, 1.7]], play: ["#ffd9a8", 230, [0, 7.6, 5.4]] };

/* ---------- 후처리: 틈의 그늘, 얕은 심도, 톤 매핑 ---------- */
const VS = "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}";
const pass = (fs, uniforms, defines) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, defines: defines ?? {}, depthTest: false, depthWrite: false });
const LIN = "uniform float zn,zf;float lin(float d){return zn*zf/(zf-d*(zf-zn));}";
const AO = `varying vec2 u;uniform sampler2D dep;uniform vec2 inv,ray,sh;uniform float rad;${LIN}
uniform vec2 full;vec3 pos(vec2 q){q=(floor(q*full)+.5)/full;float z=lin(texture2D(dep,q).x);return vec3((q*2.-1.-sh)*ray*z,-z);}
void main(){vec3 p=pos(u);if(-p.z>250.){gl_FragColor=vec4(1.);return;}
vec3 a=pos(u+vec2(inv.x,0.))-p,b=p-pos(u-vec2(inv.x,0.)),c=pos(u+vec2(0.,inv.y))-p,d=p-pos(u-vec2(0.,inv.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
vec2 b4=mod(floor(gl_FragCoord.xy),4.);float t=fract((b4.x*4.+b4.y)*.4375+.03)*6.2831,s=0.,sr=rad/(-p.z)/ray.y*.5;sr=min(sr,.16);
for(int i=0;i<12;i++){float f=(float(i)+.5)/12.,g=t+float(i)*2.4;vec2 o=vec2(cos(g)*inv.x/inv.y,sin(g))*sr*f;vec3 v=pos(u+o)-p;float l=dot(v,v);s+=max(0.,dot(v,n)-.012*-p.z*.12)/(l+.03)*step(l,rad*rad*2.);}
gl_FragColor=vec4(pow(max(0.,1.-s*.17*rad),1.25));}`;
const AOB = `varying vec2 u;uniform sampler2D t,dep;uniform vec2 inv;${LIN}
void main(){float z=lin(texture2D(dep,u).x),s=0.,w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 q=u+vec2(float(x),float(y))*inv;float k=1./(.02+abs(lin(texture2D(dep,q).x)-z)/z*14.);s+=texture2D(t,q).r*k;w+=k;}gl_FragColor=vec4(s/w);}`;
const FINAL = `varying vec2 u;uniform sampler2D col,dep,occ;uniform vec2 px,opx;uniform float focus,ap,time,expo;uniform vec2 fogd;uniform float mist;uniform vec3 mistc,airc;uniform vec4 txt;uniform vec3 pane;float wn(vec2 p){p=vec2(p.x+p.y*.42,p.y-p.x*.13)+pane.xy;vec2 c=vec2(mod(p.x,.86)-.43,mod(p.y,.74)-.37);float e=.05;return smoothstep(.33+e,.33-e,abs(c.x))*smoothstep(.28+e,.28-e,abs(c.y))*smoothstep(0.,.045,abs(c.x))*smoothstep(0.,.045,abs(c.y+.06));}${LIN}
float coc(float z){return min(ap*abs(z-focus)/z,MAXR);}
vec3 neutral(vec3 c){const float s=.8-.04,d=.15;float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float e=1.-s,n=1.-e*e/(p+e-s);c*=n/p;float g=1.-1./(d*(p-n)+1.);return mix(c,vec3(n),g);}
void main(){float z=lin(texture2D(dep,u).x),cc=coc(z);vec4 c=min(texture2D(col,u),vec4(12.));
#ifdef BLUR
vec4 acc=c;float tot=1.,r=.9,a=0.;
for(int i=0;i<TAPS;i++){vec2 q=u+vec2(cos(a),sin(a))*px*r;vec4 s=min(texture2D(col,q),vec4(12.));float zz=lin(texture2D(dep,q).x),k=coc(zz);if(zz>z)k=min(k,cc*2.);float m=smoothstep(r-1.6,r+1.6,k);acc+=mix(acc/tot,s,m);tot+=1.;a+=2.39996;r+=STEP/r;if(r>MAXR)break;}
c=mix(c,acc/tot,smoothstep(1.1,2.8,cc));
#endif
#ifdef SHADE
float g=texture2D(occ,u).r;c.rgb*=mix(1.,g,.85*(1.-smoothstep(1.,6.,cc))*c.a*(1.-smoothstep(fogd.x,mix(fogd.x,fogd.y,.7),z)));
#endif
float sx=txt.z>0.?1.-u.x:u.x,hz=txt.w*(1.-smoothstep(min(txt.x+pane.z*smoothstep(.52,.12,u.y),txt.y-.05),txt.y+.16*smoothstep(.24,.04,u.y),sx)),wall=max(hz,txt.w*smoothstep(mix(fogd.x,fogd.y,.5),fogd.y,z));c=mix(c,vec4(airc,1.),hz);float mf=smoothstep(0.,1.,mist*2.-1.+z/(z+focus*.6));c=mix(c,vec4(mistc,1.),mf);vec3 o=mix(min(c.rgb,1.),neutral(c.rgb*expo),clamp(c.a,0.,1.));vec2 v=u-.5;o*=1.-dot(v,v)*.22*(1.-mf);o*=1.-.17*smoothstep(.35,1.25,u.x*.62+u.y*.62)*smoothstep(fogd.x,fogd.y,z)*(1.-mf);if(wall>0.){float q=wn(vec2(u.x*px.y/px.x,u.y))-.5;o=o*(1.+.075*wall*q)+wall*q*vec3(.010,.009,.012);}
o=mix(o*12.92,1.055*pow(max(o,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,o));
vec3 h=fract(vec3(gl_FragCoord.xyx)*.1031+time*.017);h+=dot(h,h.yzx+33.33);o+=(fract((h.x+h.y)*h.z)-.5)/220.;gl_FragColor=vec4(o,1.);}`;

export async function open(canvas, { calm = false, chip = null, low = false } = {}) {
  const gl = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance", stencil: false, depth: false });
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.shadowMap.autoUpdate = false; gl.toneMapping = T.NoToneMapping; gl.outputColorSpace = T.LinearSRGBColorSpace; gl.info.autoReset = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 1, 900), props = new T.Group(); scene.add(props);
  scene.background = new T.Color(); scene.fog = new T.Fog("#000", 60, 210);
  const w = { calm, chip, pick: [], toys: null, touch() { dirty = 3; }, chipLive: false };
  let dirty = 3;

  // 스튜디오 조명: 큰 부드러운 상자 셋과 어두운 틈. 빛깔은 자리의 시각이 정한다
  { const e = new T.Scene(), m = (v) => new T.MeshBasicMaterial({ color: new T.Color(v, v, v), side: T.DoubleSide }), wall = new T.Mesh(new T.BoxGeometry(40, 22, 40), m(.52)); e.add(wall);
    const p = (x, y, z, a, b, v) => { const o = new T.Mesh(new T.PlaneGeometry(a, b), m(v)); o.position.set(x, y, z); o.lookAt(0, 0, 0); e.add(o); };
    p(-15, 7, 3, 9, 9, 5); p(-15, 7, -8, 7, 9, 4); p(2, 10.6, -4, 22, 5, 3.4); p(17, 6, 6, 3, 13, 2.6); p(0, -10.6, 0, 40, 40, .3); p(6, 2, -19, 10, 7, .12); p(0, 4, 19, 12, 9, .9);
    const g = new T.PMREMGenerator(gl); scene.environment = g.fromScene(e, .03).texture; g.dispose(); }

  /* 책상: 세 번 접힌 한 장. 윗면은 리놀륨, 옆은 자작나무 합판 */
  const shape = new T.Shape(), H = TOP, r0 = R - H, r1 = R + H, q = .5; // 모양의 y 는 -z
  shape.moveTo(X0 - 12 + q, -H); shape.lineTo(X1, -H); shape.absarc(X1, R, r1, -Math.PI / 2, Math.PI / 2, false); shape.lineTo(X0, 2 * R + H); shape.absarc(X0, 3 * R, r0, -Math.PI / 2, Math.PI / 2, true);
  shape.lineTo(X2 - q, 4 * R - H); shape.quadraticCurveTo(X2, 4 * R - H, X2, 4 * R - H + q); shape.lineTo(X2, 4 * R + H - q); shape.quadraticCurveTo(X2, 4 * R + H, X2 - q, 4 * R + H); shape.lineTo(X0, 4 * R + H); shape.absarc(X0, 3 * R, r1, Math.PI / 2, Math.PI * 1.5, false); shape.lineTo(X1, 2 * R - H); shape.absarc(X1, R, r0, Math.PI / 2, -Math.PI / 2, true); shape.lineTo(X0 - 12 + q, H); shape.quadraticCurveTo(X0 - 12, H, X0 - 12, H - q); shape.lineTo(X0 - 12, -H + q); shape.quadraticCurveTo(X0 - 12, -H, X0 - 12 + q, -H);
  const ao = { tight: { value: null }, wide: { value: null }, vp: { value: new T.Matrix4() } };
  const deskMat = Object.assign(new T.MeshStandardMaterial({ roughness: .5 }));
  deskMat.defines.DESK = 1;
  deskMat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { aoT: ao.tight, aoW: ao.wide, aoM: ao.vp });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 wP;varying vec3 wN;").replace("#include <begin_vertex>", "#include <begin_vertex>\nwP=position;wN=normal;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 wP;varying vec3 wN;uniform sampler2D aoT,aoW;uniform mat4 aoM;float deskAO=1.;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float edgeAt(vec2 p){float d=1e3,e=1e3;if(p.x<32.)d=min(d,abs(p.y));else d=min(d,abs(length(p-vec2(32.,-9.5))-9.5));if(p.x>-40.&&p.x<32.)d=min(d,abs(p.y+19.));if(p.x>-40.)d=min(d,abs(p.y+38.));else d=min(d,abs(length(p-vec2(-40.,-28.5))-9.5));
e=4.95-d;if(abs(p.y)<6.)e=min(e,p.x+52.);if(abs(p.y+38.)<6.)e=min(e,54.-p.x);return e;}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}`)
      .replace("#include <color_fragment>", `float side=1.-smoothstep(.55,.8,wN.y);vec2 g=wP.xz;float far=smoothstep(60.,14.,length(vViewPosition));
vec3 lino=vec3(.43,.462,.445)*(1.+far*(.07*(n2(g*vec2(5.,9.))-.5)+.06*(n2(g*31.)-.5))+.04*(n2(g*.35)-.5));
float ply=smoothstep(.35,.65,abs(fract((wP.y+.02)*8.2)*2.-1.)),fib=n2(vec2(dot(wP.xz,vec2(.7,.7))*3.,wP.y*60.));
vec3 wood=mix(vec3(.62,.42,.23),vec3(.36,.215,.10),ply)*(.86+.28*fib);wood=mix(wood,vec3(.13,.15,.16),0.);
float ed=edgeAt(g),px=max(fwidth(ed),.012),band=1.-smoothstep(.40-px,.40+px,ed);vec3 oak=vec3(.50,.315,.155)*(.84+.32*n2(vec2(g.x*1.1+g.y*.3,g.y*9.)));
float seam=0.;if(g.x>-40.&&g.x<32.){float q=abs(mod(g.x+16.,24.)-12.);seam=1.-smoothstep(.03,.03+px*1.5,q);}
lino*=1.-.45*seam;lino*=1.-.35*(smoothstep(.40,.42,ed)-smoothstep(.46,.52,ed));
diffuseColor.rgb=mix(mix(lino,oak,band),wood,side);{vec4 q=aoM*vec4(wP.x,0.,wP.z,1.);vec2 k=q.xy*.5+.5;float t=texture2D(aoT,k).r,v=texture2D(aoW,k).r;deskAO=mix((1.-.62*t)*(1.-.62*v),1.,side);}`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(.42+.10*n2(wP.xz*1.7)+.05*n2(wP.xz*23.),.75,side);");
  };
  const deskGeo = new T.ExtrudeGeometry(shape, { depth: .66, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2, curveSegments: 56 }); deskGeo.rotateX(-Math.PI / 2); deskGeo.translate(0, -.71, 0);
  const desk = new T.Mesh(deskGeo, deskMat); desk.castShadow = desk.receiveShadow = true; scene.add(desk);
  const floorMat = new T.MeshStandardMaterial({ color: "#3c454c", roughness: .66 }), floorDay = new T.Color("#7d8586"), floorDim = new T.Color("#3c454c"), floor = new T.Mesh(new T.PlaneGeometry(700, 700), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.y = -7.4; floor.receiveShadow = true; scene.add(floor);
  { const k = new Kit(), c = "#b5874f", o = { c, r: .62, rad: .05, seg: 1 }; // 톱질 다리 위에 상판을 얹었다
    const horse = (x, z) => { k.box(.42, .5, 8.2, { ...o, at: [x, -1.22, z] }); for (const e of [-1, 1]) { k.box(.2, .3, 7.4, { ...o, at: [x + e * .98, -4.7, z] }); for (const u of [-1, 1]) k.box(.42, 6.5, .3, { ...o, at: [x + e * .88, -4.25, z + u * 3.45], rot: [0, 0, e * 11.4], mid: true }); } };
    for (const [z, l] of [[0, [-48, -30, -10, 10, 30]], [-2 * R, [-38, -21, -2, 16, 34]], [-4 * R, [-42, -24, -5, 15, 38, 51]]]) for (const x of l) horse(x, z); scene.add(k.mesh()); }

  /* 물건들 */
  const things = {}; for (const id in build) { const t = build[id](w); t.g.position.set(STOP[id].at[0], 0, STOP[id].at[1]); t.g.userData.id = id; things[id] = t; props.add(t.g); }
  let loader = null; w.toy = async (names) => { const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import("three/addons/loaders/GLTFLoader.js"), import("three/addons/libs/meshopt_decoder.module.js")]); loader ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    return Promise.all(names.map((n) => loader.loadAsync(`toys/${n}.glb`).then(({ scene: s }) => { const b = new T.Box3().setFromObject(s), k = 1.75 / (b.max.y - b.min.y), o = new T.Group(); s.scale.setScalar(k); s.position.y = -b.min.y * k; s.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } }); o.add(s); return o; }))); };

  const sky = new T.Mesh(new T.PlaneGeometry(3600, 300), new T.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, uniforms: { k: { value: 0 }, y: { value: 0 }, bg: { value: new T.Color() }, up: { value: new T.Color("#4b3a78") } }, vertexShader: "varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec2 q;uniform float k,y;uniform vec3 bg,up;void main(){float h=max(q.y,0.)/110.;vec3 c=mix(bg,up*.5+bg*.12,smoothstep(0.,1.,h));float d=length(q-vec2(0.,y)),v=1.-smoothstep(-2.,3.,-q.y-1.);c+=vec3(1.,.42,.12)*exp(-d/46.)*.75+vec3(1.,.55,.22)*exp(-d/17.)*.9;c=mix(c,vec3(4.2,1.75,.5),smoothstep(15.4,14.6,d)*smoothstep(-1.,1.4,q.y));gl_FragColor=vec4(c*k,k);}" })); sky.rotation.y = -Math.PI / 2; sky.position.set(330, -7.4, -2 * R + 6); sky.renderOrder = -1; scene.add(sky);
  const sun = new T.DirectionalLight("#fff", 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(low ? 1024 : 2048); sun.shadow.radius = 3.2; sun.shadow.normalBias = .035; sun.shadow.bias = -.0006; scene.add(sun, sun.target);
  const dusk = new T.AmbientLight("#fff", 0); scene.add(dusk); // 빛이 아니라 앞줄을 재우는 신호다 (light.js)
  const lamp = new T.PointLight("#fff", 0, 26, 2); scene.add(lamp);

  /* 닿은 자리의 그늘: 책상 밑에서 올려다본 거리를 한 번 구워 흐린다 */
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), qs = new T.Scene(); quad.frustumCulled = false; qs.add(quad);
  const draw = (mat, to) => { quad.material = mat; gl.setRenderTarget(to); gl.render(qs, flat); };
  const AW = low ? 2048 : 4096, AH = AW / 2, aoRT = [0, 1, 2].map(() => new T.WebGLRenderTarget(AW, AH, { depthBuffer: false, format: T.RedFormat, type: T.UnsignedByteType })), aoDepth = new T.WebGLRenderTarget(AW, AH, { depthBuffer: true, format: T.RedFormat, type: T.UnsignedByteType });
  const under = new T.OrthographicCamera(-54, 54, 27, -27, 0, 1.7); under.position.set(2, .001, -2 * R); under.up.set(0, 0, 1); under.lookAt(2, 10, -2 * R); under.updateMatrixWorld(); ao.vp.value.multiplyMatrices(under.projectionMatrix, under.matrixWorldInverse);
  const gap = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: "void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p;}", fragmentShader: "void main(){float d=1.-gl_FragCoord.z;gl_FragColor=vec4(d*d,0.,0.,1.);}" });
  const soft = pass("varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){float s=0.,w=0.;for(int i=-8;i<=8;i++){float g=exp(-float(i*i)/26.);s+=texture2D(t,u+d*float(i)).r*g;w+=g;}gl_FragColor=vec4(s/w);}", { t: { value: null }, d: { value: new T.Vector2() } });
  function bake() {
    const env = scene.environment, bg = scene.background, fg = scene.fog; scene.background = null; scene.fog = null; const hide = [desk, floor]; hide.forEach((o) => { o.visible = false; }); scene.overrideMaterial = gap; gl.setClearColor(0, 0);
    gl.setRenderTarget(aoDepth); gl.clear(); gl.render(scene, under); scene.overrideMaterial = null; hide.forEach((o) => { o.visible = true; }); scene.background = bg; scene.fog = fg; scene.environment = env;
    const blur = (from, to, x, y) => { soft.uniforms.t.value = from.texture; soft.uniforms.d.value.set(x / 108, y / 54); draw(soft, to); };
    blur(aoDepth, aoRT[1], .022, 0); blur(aoRT[1], aoRT[0], 0, .022); blur(aoRT[0], aoRT[1], .13, 0); blur(aoRT[1], aoRT[2], 0, .13); ao.tight.value = aoRT[0].texture; ao.wide.value = aoRT[2].texture; gl.setRenderTarget(null); w.touch();
  }

  /* 화면 크기와 후처리 버퍼 */
  let W = 1, Hh = 1, dpr = 1, scale = 1, rt = null, occ = null, occ0 = null; const U = { zn: { value: cam.near }, zf: { value: cam.far } };
  const aoPass = pass(AO, { ...U, dep: { value: null }, inv: { value: new T.Vector2() }, ray: { value: new T.Vector2() }, sh: { value: new T.Vector2() }, rad: { value: 1 }, full: { value: new T.Vector2() } });
  const aoBlur = pass(AOB, { ...U, t: { value: null }, dep: { value: null }, inv: { value: new T.Vector2() } });
  const fin = pass(FINAL, { ...U, col: { value: null }, dep: { value: null }, occ: { value: null }, px: { value: new T.Vector2() }, opx: { value: new T.Vector2() }, focus: { value: 10 }, ap: { value: 0 }, time: { value: 0 }, expo: { value: 1.08 }, fogd: { value: new T.Vector2() }, mist: { value: 1 }, mistc: { value: new T.Color() }, airc: { value: new T.Color() }, txt: { value: new T.Vector4() }, pane: { value: new T.Vector3() } }, { BLUR: 1, SHADE: 1, MAXR: "18.", TAPS: 110, STEP: "2.1" });
  function size() {
    W = canvas.clientWidth || innerWidth; Hh = canvas.clientHeight || innerHeight; dpr = Math.min(devicePixelRatio || 1, low ? 1.5 : 2) * scale; gl.setPixelRatio(dpr); gl.setSize(W, Hh, false); const x = Math.round(W * dpr), y = Math.round(Hh * dpr); rt?.dispose(); rt?.depthTexture.dispose(); occ?.dispose(); occ0?.dispose();
    rt = new T.WebGLRenderTarget(x, y, { type: T.HalfFloatType, samples: low ? 2 : 4, depthTexture: new T.DepthTexture(x, y, T.UnsignedIntType) }); const ox = x >> 1, oy = y >> 1; [occ, occ0] = [0, 1].map(() => new T.WebGLRenderTarget(ox, oy, { depthBuffer: false, format: T.RedFormat, type: T.UnsignedByteType })); aoBlur.uniforms.t.value = occ0.texture; aoBlur.uniforms.dep.value = rt.depthTexture; aoBlur.uniforms.inv.value.set(1 / ox, 1 / oy);
    const u = fin.uniforms; u.col.value = rt.texture; u.dep.value = aoPass.uniforms.dep.value = rt.depthTexture; u.occ.value = occ.texture; u.px.value.set(1 / x, 1 / y); u.opx.value.set(1 / ox, 1 / oy); aoPass.uniforms.inv.value.set(1 / ox, 1 / oy); aoPass.uniforms.full.value.set(x, y);
    const m = Math.max(7, Math.min(26, y / 52)); fin.defines.MAXR = m.toFixed(1); fin.defines.STEP = (m * m / 205).toFixed(2); fin.needsUpdate = true; cam.aspect = W / Hh; w.touch();
  }

  /* 구도: 물건은 정해진 네모 안에, 글은 그 옆 빈자리에. 그래서 어느 크기의 화면에서도 겹치지 않는다 */
  const tall = () => W / Hh < 1, flatPhone = () => !tall() && Hh < 520;
  const textEdge = () => (Math.max(W * .05, 20) + Math.min(W * .33, 480)) / W; // 글이 차지하는 너비
  function rect(id, deep, own) {
    if (tall()) { if (deep) { const h = lerp(.62, .24, fold); return { x: .5, y: h * .5 + lerp(.035, .025, fold), w: .94, h: h * .8 }; } return id === "play" ? { x: .5, y: .27, w: .94, h: .34 } : id === "contact" ? { x: .5, y: .3, w: 1.08, h: .4 } : { x: .5, y: .33, w: .97, h: .5 }; }
    const R0 = STOP[id].side === "R", wide = flatPhone(); if (deep) { const L = textEdge() + .055, x = (L + 1) / 2; return { x: R0 ? 1 - x : x, y: wide ? .55 : .52, w: (1 - L) * .95, h: .78 }; } if (own && !wide) return { x: own[0], y: own[1], w: own[2], h: own[3] }; const x = deep ? .735 : wide ? .72 : .67; return { x: R0 ? 1 - x : x, y: wide ? .55 : .52, w: deep ? .52 : wide ? .54 : .62, h: deep ? .78 : .76 };
  }
  function frame(id, c, deep) { // 구도 → 카메라 값
    const r = rect(id, deep, deep ? null : c.r), f = c.f ?? 24, t = Math.tan(f * D / 2) * 2, a = W / Hh, [x, z] = STOP[id].at;
    return { x: x + c.o[0], y: c.o[1], z: z + c.o[2], yaw: c.yaw, pitch: c.pitch, dist: Math.max(c.w / (r.w * t * a), c.h / (r.h * t)), fov: f, sx: r.x, sy: r.y, ap: c.ap, s: STOP[id].s, fa: c.fa ?? (deep ? 5 : 3), fb: c.fb ?? (deep ? 16 : 27) };
  }
  const special = {
    about: () => tall() ? { x: -20.6, y: 2.3, z: .6, yaw: 13, pitch: 10, dist: 10.6 / (.94 * 2 * Math.tan(12 * D) * W / Hh), fov: 24, sx: .5, sy: .62, ap: 2.5, s: 3, fa: 3, fb: 9 } : flatPhone() ? { x: -18.6, y: 2.1, z: .6, yaw: 13, pitch: 9, dist: 23, fov: 32, sx: .76, sy: .56, ap: 4, s: 3, fa: 3, fb: 9 } : { x: -18.4, y: 2.2, z: .6, yaw: 13, pitch: 8, dist: Math.max(15.4, 24.6 / (W / Hh)) * (1 + clamp((800 - Hh) / 200) * .16), fov: 36, sx: Math.min(.76, .7 + Math.max(0, 1.75 - W / Hh) * .27 + clamp((800 - Hh) / 200) * .06), sy: .575 + clamp((800 - Hh) / 200) * .035, ap: 2.5, s: 3, fa: 3, fb: 9 },
    works: () => { const a = W / Hh, base = { x: 3, y: 0, z: -2 * R, ap: 0, s: 126, fa: 400, fb: 800 }; return tall() ? { ...base, yaw: 0, pitch: 50, dist: 116 / (2 * Math.tan(12 * D) * a), fov: 24, sx: .5, sy: .36 } : flatPhone() ? { ...base, yaw: 0, pitch: 52, dist: 118 / (2 * Math.tan(12 * D) * a * .56), fov: 24, sx: .71, sy: .54 } : { ...base, x: 5.5, yaw: 0, pitch: 55, dist: Math.max(131 / (2 * Math.tan(12 * D) * a), 69 / (2 * Math.tan(12 * D))), fov: 24, sx: .5, sy: .56 }; },
  };
  const still = (id) => special[id] ? special[id]() : frame(id, STOP[id].path, false);
  const mix = (a, b, k) => { const o = {}; for (const n in a) o[n] = lerp(a[n], b[n], k); return o; };
  // 책상 모서리를 도는 두 장면. 처음은 높이 떠서 창 그림자가 도는 것을 보고, 다음은 낮게 앉아 지는 해를 마주 본다
  const VIA = {
    netlab: () => ({ x: 33, y: 0, z: -R, yaw: 58, pitch: 56, dist: tall() ? 78 : 52, fov: 30, sx: .5, sy: .5, ap: 4, s: 88, fa: 60, fb: 200 }),
    barmate: () => ({ x: tall() ? -38 : -36, y: 2.6, z: -2 * R - 3, yaw: -80, pitch: 7.5, dist: tall() ? 30 : 23, fov: tall() ? 46 : 38, sx: .5, sy: .56, ap: 6, s: 173, fa: 40, fb: 260 }),
  };
  function pathCam(p) {
    const i = clamp(Math.floor(p), 0, ORDER.length - 1), j = Math.min(i + 1, ORDER.length - 1), f = p - i, A = still(ORDER[i]); if (f <= 0 || i === j) return A; const B = still(ORDER[j]);
    if (VIA[ORDER[i]]) { const M = VIA[ORDER[i]](), o = {}, u = lerp(f, smooth(f), .6), h = u < .5, q = h ? u * 2 : u * 2 - 1; for (const n in A) { const v = (B[n] - A[n]) * .5, a = h ? A[n] : M[n], b = h ? M[n] : B[n], m0 = h ? 0 : v, m1 = h ? v : 0, q2 = q * q, q3 = q2 * q; o[n] = (2 * q3 - 3 * q2 + 1) * a + (q3 - 2 * q2 + q) * m0 + (3 * q2 - 2 * q3) * b + (q3 - q2) * m1; } o.ap = Math.max(0, o.ap); return o; }
    const k = lerp(f, smooth(smooth(f)), .72), o = mix(A, B, k);
    if (i > 0) { // 책상을 따라 간다
      const c = place(o.s), a = place(A.s), b = place(B.s); o.x += c[0] - lerp(a[0], b[0], k); o.z += c[1] - lerp(a[1], b[1], k); const far = Math.abs(B.s - A.s) > 30; o.dist += Math.sin(Math.PI * k) * (far ? 4 : 1.2); if (B.pitch - A.pitch > 25) { const e = smooth(clamp((k - .34) / .66)); o.pitch = lerp(A.pitch, B.pitch, e); o.fov = lerp(A.fov, B.fov, e); o.dist = lerp(A.dist, B.dist, e) + Math.sin(Math.PI * k) * 2.2; } else o.pitch += Math.sin(Math.PI * k) * (far ? 8 : 2.4); }
    return o;
  }
  function deepCam(id, step) { if (special[id]) return special[id](); const l = STOP[id].detail, n = l.length - 1, i = clamp(Math.floor(step), 0, n), j = Math.min(n, i + 1), A = frame(id, l[i], true), k = smooth(clamp((step - i - .12) / .76)); return j === i || k <= 0 ? A : mix(A, frame(id, l[j], true), k); }

  /* 움직임 */
  let goal = 0, p = 0, deep = null, step = 0, stepGoal = 0, from = null, tw = 1, cur = null, fly = null, air = 0, act = "", born = 0, fold = 0, air2 = 0, settle = false, frozen = null, mist = 1, veil = null, veilAt = 0, fresh = true, last = 0, frames = [], stamp = 0; const V = new T.Vector3(), listeners = [];
  function camera(c) {
    cur = c; const a = c.yaw * D, b = c.pitch * D; V.set(c.x + Math.sin(a) * Math.cos(b) * c.dist, c.y + Math.sin(b) * c.dist, c.z + Math.cos(a) * Math.cos(b) * c.dist); cam.position.copy(V); cam.fov = c.fov; cam.lookAt(c.x, c.y, c.z);
    cam.setViewOffset(W, Hh, -(c.sx - .5) * W, -(c.sy - .5) * Hh, W, Hh); cam.updateMatrixWorld();
  }
  const project = (v) => { V.copy(v).project(cam); return [(V.x * .5 + .5) * W, (.5 - V.y * .5) * Hh, V.z]; };
  const ease2 = (a, b, dt) => a + (b - a) * (1 - Math.exp(-dt * 5));
  function light(c, at, h) {
    const li = clamp(Math.round(at), 0, ORDER.length - 1);
    const ext = clamp(c.dist * .62, 13, 74); sun.target.position.set(c.x + (deep || p > .5 ? 0 : ext * .1), 0, c.z); sun.position.copy(sun.target.position).addScaledVector(h.dir, 120); const sc = sun.shadow.camera; sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.near = 20; sc.far = 230; sc.updateProjectionMatrix(); sun.shadow.normalBias = ext * .0022; gl.shadowMap.needsUpdate = true;
    const L = LAMP[ORDER[li]]; if (L) { const [x, z] = STOP[ORDER[li]].at; lamp.color.set(L[0]); lamp.position.set(x + L[2][0], L[2][1], z + L[2][2]); lamp.intensity = L[1] * (1 - air) * smooth(clamp(1.9 - Math.abs(at - li) * 3.6)); } else lamp.intensity = 0;
  }
  const span = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z, a.dist - b.dist, (a.yaw - b.yaw) * .4, (a.pitch - b.pitch) * .4) + .01;
  function spring(c, dt) {
    const o = {}, q = 11.5, e = Math.exp(-q * dt); let run = 0; for (const n in c) { const d = cur[n] - c[n], v = fly.v[n] ?? 0, k = (v + q * d) * dt; o[n] = c[n] + (d + k) * e; fly.v[n] = (v - q * k) * e; run = Math.max(run, Math.abs(fly.v[n])); }
    const left = span(o, c); air = Math.min(1, left / fly.d); if (left < .03 && run < .2) { fly = null; air = 0; return c; } return o;
  }
  function launch() { const c = pathCam(p); if (calm || !cur) { fly = null; air = 0; return; } fly = { v: fly?.v ?? {}, d: Math.max(6, span(cur, c)) }; air = 1; from = null; tw = 1; w.touch(); }
  function tick(t) {
    const dt = Math.min(.05, (t - last) / 1000 || .016), raw = t - last; last = t; if (calm) { p = goal; step = Math.round(stepGoal); tw = 1; }
    p = Math.abs(goal - p) < .0004 ? goal : lerp(p, goal, 1 - Math.exp(-dt * 6.5)); step = Math.abs(stepGoal - step) < .0004 ? stepGoal : lerp(step, stepGoal, 1 - Math.exp(-dt * 5)); if (tw < 1) tw = Math.min(1, tw + dt / 1.15);
    let c = deep ? deepCam(deep, step) : pathCam(p); if (from && tw < 1) { const e = tw < .5 ? 4 * tw ** 3 : 1 - (-2 * tw + 2) ** 3 / 2, d = Math.hypot(c.x - from.x, c.z - from.z); const near = d < 1 && deep ? Math.sin(Math.PI * clamp((tw - .3) / .7)) : 0; c = mix(from, c, e); c.dist += Math.sin(Math.PI * e) * d * .3; c.dist *= 1 - near * .2; c.sx = lerp(c.sx, .5, near * .55); } else from = null;
    if (fly && !deep) c = spring(c, Math.min(.1, raw / 1000)); else if (fly) { fly = null; air = 0; }
    const moved = !cur || Object.keys(c).some((k) => Math.abs(c[k] - cur[k]) > 1e-4); camera(c);
    const at = deep ? ORDER.indexOf(STOP[deep].host ?? deep) : p; let alive = false; w.near = !!deep; if (!deep) act = ""; ORDER.forEach((id, i) => { const th = things[id]; if (!th) return; const n = Math.abs(i - at) < .62 || (id === "phonemote" && at >= 0 && at < 1 && !fresh && w.warmed); if (n || th.was || (id === "chip8" && w.chipLive)) { const k = deep === id ? Math.round(step) : -1, key = id + k; if (deep === id && act !== key) { act = key; born = t; th.act?.(k); } alive = th.run(n, dt, t / 1000, k, calm ? 99 : frozen !== null ? frozen : Math.max(0, (t - born) / 1000 - (k === 0 ? 1.15 : .35))) || alive; } th.was = n; });
    if (!(moved || alive || dirty > 0)) { frames.length = 0; return; } dirty--;
    if (!calm && veil) { const u = (t - veilAt) / 1000; if (veil.mid) { if (u < .5) mist = smooth(u / .5); else { const f = veil.mid; veil.mid = null; goal = p = 0; fly = from = null; air = 0; mist = 1; f(); c = pathCam(0); camera(c); } } else { const s = veil.open ? .5 : 0; mist = 1 - smooth(clamp((u - s) / (veil.open ? .7 : .6))); if (mist <= 0) { veil = null; mist = 0; fresh = false; } } dirty = 3; } else if (calm) { mist = 0; fresh = false; }
    const li = clamp(Math.round(at), 0, ORDER.length - 1), front = li > 0 && !(deep && at < 0) && (deep ? tw > .55 : Math.abs(at - li) < .3 && air < .25) ? STOP[ORDER[li]].at[1] + 10 : 1e9; for (const id in things) things[id].g.visible = (front > 1e8 || !deep || id === ORDER[li]) && STOP[id].at[1] < front && !(id === "play" && front < 1e9 && ORDER[li] === "contact") && !(id === "contact" && c.s < 236 && c.fa < 200 && p > .5 && !(deep && at < 0));
    floorMat.color.lerpColors(floorDay, floorDim, deep ? (c.s < 165 ? .25 : 1) : clamp((c.fa - 4) / 60)); const h = hour(c.s); scene.background.setRGB(...h.bg); scene.fog.color.copy(scene.background); scene.fog.near = c.dist + c.fa; scene.fog.far = c.dist + c.fb;
    { const u = sky.material.uniforms, k = smooth(clamp((c.s - 158) / 9)) * smooth(clamp((200 - c.s) / 16)) * (deep && at < 0 ? 0 : 1); sky.visible = k > .004; u.k.value = k; u.y.value = lerp(30, -15, smooth(clamp((c.s - 164) / 25))); u.bg.value.copy(scene.background); }
    dusk.intensity = smooth(clamp((c.s - 190) / 16));
    light(c, at, h);
    gl.info.reset(); gl.setRenderTarget(rt); gl.render(scene, cam);
    const f = fin.uniforms; f.focus.value = c.dist; f.fogd.value.set(scene.fog.near, scene.fog.far); f.mist.value = mist; { const e = textEdge(), to = deep && deep !== "works" && !tall() ? 1 : 0; air2 = calm || settle || Math.abs(to - air2) < .004 ? to : ease2(air2, to, dt); if (air2 !== to) dirty = 3; if (deep === "archive") f.airc.value.setRGB(...hour(232).bg); else f.airc.value.copy(scene.background); f.txt.value.set(e - (flatPhone() ? .01 : .11), e + .065, STOP[deep ?? ORDER[clamp(Math.round(p), 0, ORDER.length - 1)]].side === "R" ? 1 : 0, air2); f.pane.value.set(c.yaw * .006 + step * .05, .1 + step * .03, deep === "me" || deep === "archive" ? .06 : lerp(.05, -.3, smooth(clamp(step)))); /* 글이 아래까지 오는 첫머리만 아래쪽을 더 가린다 */ } { const a = hour(p === 0 || !veil ? c.s : S4 + 30).bg, b = hour(3).bg, k = veil?.open && veil.mid ? mist : 1; if (mist > 0) f.mistc.value.setRGB(...(veil?.open ? a.map((v, i) => lerp(v, b[i], k)) : a)); } f.ap.value = c.ap * .5 * Hh * dpr / 420; f.time.value = calm ? 0 : t % 1000; const a = aoPass.uniforms, ty = Math.tan(c.fov * D / 2); a.ray.value.set(ty * W / Hh, ty); a.sh.value.set(c.sx * 2 - 1, 1 - c.sy * 2); a.rad.value = clamp(c.dist * .05, .7, 2.4);
    if (fin.defines.SHADE) { draw(aoPass, occ0); draw(aoBlur, occ); } draw(fin, null); w.calls = gl.info.render.calls;
    // 느린 기기에서는 해상도와 후처리를 한 단계씩 덜어 낸다
    if (raw < 200 && t - stamp > 1200) { frames.push(raw); if (frames.length > 50) { const m = [...frames].sort((x, y) => x - y)[25]; frames = []; if (m > 24 && level < 3) { level++; stamp = t; if (level === 1) scale = .8; if (level === 2) { delete fin.defines.SHADE; scale = .7; } if (level === 3) { delete fin.defines.BLUR; scale = .6; } size(); } } }
  }
  let level = low ? 1 : 0;
  function loop(t) { raf = document.hidden || w.hold ? 0 : requestAnimationFrame(loop); tick(t); listeners.forEach((f) => f(p, deep, cur)); }
  let raf = 0; const wake = () => { if (!raf && !document.hidden && !w.hold) { last = performance.now(); raf = requestAnimationFrame(loop); } }; document.addEventListener("visibilitychange", wake);
  addEventListener("resize", () => { if (canvas.clientWidth !== W || canvas.clientHeight !== Hh) size(); }); size(); bake();
  camera(still("about")); gl.setRenderTarget(rt); const built = gl.compileAsync(scene, cam); gl.setRenderTarget(null); await built;

  /* 첫 화면을 보여 준 뒤 쉬는 틈마다 조금씩: 셰이더, 그림, 자리 하나씩을 화면 밖에서 미리 그려 둔다 */
  const rest = () => new Promise((r) => (window.requestIdleCallback ?? ((f) => setTimeout(f, 50)))(() => r(), { timeout: 700 }));
  const lull = async () => { const t = performance.now(); do await rest(); while (cur && Math.abs(goal - p) > .002 && performance.now() - t < 1500); };
  function offstage(id, tiny) {
    const keep = { ...cur }, c = still(id), at = ORDER.indexOf(id), shown = Object.values(things).map((t) => [t.g, t.g.visible]); shown.forEach(([g]) => { g.visible = true; });
    camera(c); light(c, at, hour(c.s)); gl.setRenderTarget(tiny); gl.render(scene, cam); gl.setRenderTarget(null); shown.forEach(([g, v]) => { g.visible = v; }); camera(keep); dirty = 3;
  }
  async function warm() {
    const v = document.createElement("video"), film = new T.Mesh(new T.PlaneGeometry(.01, .01), things.phonemote.video.mat.clone()); film.material.defines.SCREEN = 1; film.material.emissiveMap = Object.assign(new T.VideoTexture(v), { colorSpace: T.SRGBColorSpace }); film.frustumCulled = false; film.position.y = -40; scene.add(film); // 영상용 셰이더를 붙잡아 둔다
    const ready = () => { gl.setRenderTarget(rt); const p = gl.compileAsync(scene, cam); gl.setRenderTarget(null); return p; }; // 실제로 그릴 곳과 같은 조건으로 엮는다
    await lull(); await ready(); await lull();
    const toys = things.phonemote.ready(); await toys?.catch?.(() => {}); await lull(); await ready(); await lull(); bake();
    const maps = new Set(); scene.traverse((o) => { const m = o.material; if (m) for (const k of ["map", "emissiveMap"]) if (m[k] && !m[k].isVideoTexture) maps.add(m[k]); });
    for (const m of maps) { const im = m.image; if (im instanceof HTMLImageElement && !im.complete) await im.decode().catch(() => {}); await lull(); if (im) gl.initTexture(m); }
    const tiny = new T.WebGLRenderTarget(160, 100, { type: T.HalfFloatType, samples: low ? 2 : 4 }); for (const id of [...ORDER.slice(1), "works"]) { await lull(); if (!w.hold) offstage(id, tiny); } tiny.dispose(); film.visible = false;
    if (!calm) for (const id of ["phonemote", "last-login"]) { await lull(); things[id].video.ready(); }
    w.warmed = true;
  }

  /* 고르기 */
  const ray = new T.Raycaster(), m2 = new T.Vector2();
  function hit(x, y) {
    m2.set(x / W * 2 - 1, 1 - y / Hh * 2); ray.setFromCamera(m2, cam); const at = deep === "works" ? "works" : deep ?? ORDER[Math.round(p)];
    for (const [o, fn, id] of w.pick) if (id === at) { const h = ray.intersectObject(o, true)[0]; if (h && (o.name !== "card" || fn(h, 0))) return { fn, h }; }
    if (deep && at !== "works") return null; const l = at === "works" ? ORDER.slice(1) : [at]; let best = null; for (const id of l) if (things[id] && (id !== "play" && id !== "contact" || at === "works")) { const h = ray.intersectObject(things[id].g, true)[0]; if (h && (!best || h.distance < best.h.distance)) best = { id, h }; } return best;
  }
  return Object.defineProperties(w, Object.getOwnPropertyDescriptors({
    morning(f) { veil = { open: true, mid: f }; veilAt = performance.now(); w.touch(); }, get mist() { return mist; }, get fresh() { return fresh; }, lines() { return things.contact.lines().map((q) => { let a = 1e9, b = 1e9, e = -1e9, f = -1e9; for (const v of q) { const [x, y] = project(v); a = Math.min(a, x); b = Math.min(b, y); e = Math.max(e, x); f = Math.max(f, y); } return [a, b, e - a, f - b]; }); }, start() { veil = {}; veilAt = performance.now(); wake(); setTimeout(() => warm().catch(() => {}), 500); }, on: (f) => listeners.push(f), hit, project, things, STOP, gl, special,
    scroll(v) { goal = v; if (Math.abs(goal - p) > 3.2 && !deep) { /* 멀리 갈 때는 중간을 천천히 볼 필요가 없다 */ p = goal - Math.sign(goal - p) * 3.2; } }, jump(v) { goal = p = v; }, get p() { return p; },
    step(v) { stepGoal = v; },
    enter(id) { from = cur ? { ...cur } : null; tw = from ? 0 : 1; deep = id; step = stepGoal = 0; w.touch(); }, leave() { deep = null; launch(); }, hop(i) { goal = p = i; launch(); }, get air() { return air; }, get turning() { const i = Math.floor(p), f = p - i; return !deep && !!VIA[ORDER[i]] && f > .14 && f < .88; }, replay() { born = performance.now() + 350; act && things[deep]?.act?.(Math.round(step)); w.touch(); }, fold(v) { if (Math.abs(v - fold) > .002) { fold = v; w.touch(); } }, clock(v) { born = performance.now() - v * 1000; frozen = v; }, land() { tw = 1; from = fly = null; air = 0; },
    get at() { return deep ? Math.round(step) : -1; }, get deep() { return deep; }, get moving() { return tw < 1; },
    hour, sideOf, spot(id) { const [x, z] = STOP[id].at; return V.set(x, 0, z).clone(); }, target(id) { const c = still(id); return { v: new T.Vector3(c.x, c.y, c.z), x: c.sx * W, y: c.sy * Hh }; },
    setCalm(v) { calm = w.calm = v; w.touch(); }, once(t = performance.now()) { p = goal; step = stepGoal; tw = 1; fly = null; air = 0; mist = 0; veil = null; dirty = 3; last = t - 16; settle = true; tick(t); settle = false; listeners.forEach((f) => f(p, deep, cur)); },
  }));
}
