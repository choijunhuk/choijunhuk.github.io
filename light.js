// 책상 위의 자리가 곧 시각이다. 접힌 책상을 따라가는 거리 s 마다 해와 하늘빛을 정해 두고, 모든 재질이 자기 자리의 빛을 받는다.
import { ShaderChunk, Vector3 } from "three";

export const ROW = 72, R = 9.5, TURN = Math.PI * R, X0 = -40, X1 = 32, X2 = 54, LEN = ROW * 2 + TURN * 2 + (X2 - X0);
export const S1 = ROW, S2 = S1 + TURN, S3 = S2 + ROW, S4 = S3 + TURN;
/** 거리 s 의 자리 [x, z]. 첫 줄은 오른쪽으로, 둘째 줄은 왼쪽으로, 셋째 줄은 다시 오른쪽으로 간다 */
export function place(s) {
  if (s <= S1) return [X0 + s, 0];
  if (s <= S2) { const a = (s - S1) / R; return [X1 + Math.sin(a) * R, -R + Math.cos(a) * R]; }
  if (s <= S3) return [X1 - (s - S2), -2 * R];
  if (s <= S4) { const a = (s - S3) / R; return [X0 - Math.sin(a) * R, -3 * R + Math.cos(a) * R]; }
  return [X0 + (s - S4), -4 * R];
}
// [s, 햇빛 r g b, 하늘빛 r g b, 배경 r g b, 해의 방향 x y z]
const T = [
  [0, 7.600, 4.500, 1.950, 0.500, 0.640, 0.920, 0.880, 0.560, 0.300, -0.840, 0.340, -0.240],
  [19, 6.900, 4.700, 2.500, 0.560, 0.690, 0.900, 0.860, 0.640, 0.460, -0.760, 0.440, -0.280],
  [42, 5.200, 4.500, 3.400, 0.620, 0.760, 0.900, 0.560, 0.720, 0.830, -0.560, 0.640, -0.300],
  [69, 5.000, 4.700, 3.950, 0.740, 0.790, 0.790, 0.730, 0.820, 0.790, -0.120, 0.880, -0.320],
  [102, 4.950, 4.417, 3.505, 0.735, 0.746, 0.778, 0.661, 0.742, 0.777, 0.200, 0.840, -0.340],
  [130, 4.752, 3.649, 2.317, 0.672, 0.653, 0.700, 0.650, 0.661, 0.673, 0.500, 0.660, -0.300],
  [148, 4.900, 3.100, 1.450, 0.520, 0.540, 0.660, 0.740, 0.600, 0.480, 0.720, 0.420, -0.260],
  [168, 5.600, 2.150, 0.520, 0.290, 0.350, 0.540, 0.860, 0.455, 0.215, 0.880, 0.225, -0.220],
  [188, 0.550, 0.340, 0.500, 0.192, 0.209, 0.389, 0.120, 0.130, 0.240, 0.800, 0.340, -0.260],
  [214, 0.190, 0.248, 0.435, 0.195, 0.232, 0.393, 0.052, 0.064, 0.109, -0.300, 0.740, -0.420],
  [232, 0.147, 0.197, 0.363, 0.113, 0.138, 0.249, 0.026, 0.033, 0.061, -0.420, 0.720, -0.420],
  [250, 0.099, 0.135, 0.258, 0.062, 0.077, 0.144, 0.013, 0.017, 0.031, -0.500, 0.700, -0.400],
  [272, 0.159, 0.195, 0.318, 0.118, 0.131, 0.205, 0.026, 0.029, 0.049, -0.550, 0.620, -0.400],
  [275, 0.180, 0.190, 0.300, 0.125, 0.134, 0.215, 0.026, 0.030, 0.052, -0.300, 0.700, -0.300],
  [284, 2.200, 1.050, 0.560, 0.150, 0.165, 0.270, 0.060, 0.068, 0.120, 0.800, 0.340, 0.060],
  [293, 11.500, 5.700, 2.500, 0.200, 0.220, 0.350, 0.115, 0.120, 0.200, 0.880, 0.270, 0.160],
  [300, 12.000, 6.400, 3.000, 0.260, 0.270, 0.390, 0.200, 0.185, 0.260, 0.880, 0.280, 0.160],
];
const f = (v) => v.toFixed(4), v3 = (a, i) => `vec3(${f(a[i])},${f(a[i + 1])},${f(a[i + 2])})`;
const chain = T.slice(1).map((b, i) => { const a = T[i]; return `if(s<${f(b[0])}){float k=smoothstep(${f(a[0])},${f(b[0])},s);sun=mix(${v3(a, 1)},${v3(b, 1)},k);amb=mix(${v3(a, 4)},${v3(b, 4)},k);return;}`; }).join("\n");
const end = T.at(-1);
/** 카메라가 있는 시각의 배경색과 해의 방향 */
export function hour(s) {
  let i = 1; while (i < T.length - 1 && T[i][0] < s) i++; const a = T[i - 1], b = T[i], q = Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0]))), k = q * q * (3 - 2 * q), m = (n) => a[n] + (b[n] - a[n]) * k;
  return { bg: [m(7), m(8), m(9)], dir: new Vector3(m(10), m(11), m(12)).normalize() };
}

const GLOW = [[-34, -36.4, 4.6, [.22, .30, .46]], [-15, -35, 4.4, [.16, .40, .27]], [5, -36.6, 5.2, [.42, .50, .62]], [28, -35.4, 7.4, [.62, .46, .28]]];
const day = `
void dayAt(float s,out vec3 sun,out vec3 amb){
${chain}
sun=${v3(end, 1)};amb=${v3(end, 4)};}
float arc1(vec3 w){return ${f(S1)}+atan(max(w.x-(${f(X1)}),.001),w.z+${f(R)})*${f(R)};}
float arc2(vec3 w){return ${f(S3)}+atan(max(${f(X0)}-w.x,.001),w.z+${f(3 * R)})*${f(R)};}
void dayLight(vec3 w,out vec3 sun,out vec3 amb){
  float a,b,k;
  if(w.z>-${f(2 * R)}){k=smoothstep(-5.6,-13.4,w.z);a=max(w.x-(${f(X0)}),0.);b=w.x<${f(X0)}?arc2(w):${f(S2 + X1)}-w.x;if(w.x>${f(X1)}){a=arc1(w);k=0.;}}
  else{float o=w.y<-1.?5.5:0.;k=smoothstep(-24.6+o,-32.4+o,w.z);a=w.x>${f(X1)}?arc1(w):${f(S2 + X1)}-w.x;b=${f(S4 - X0)}+w.x;if(w.x<${f(X0)}){a=arc2(w);k=0.;}}
  dayAt(a,sun,amb);if(k>0.){vec3 u,v;dayAt(b,u,v);sun=mix(sun,u,k);amb=mix(amb,v,k);}
  if(w.z<-26.&&w.y>-2.){${GLOW.map(([x, z, r, c]) => `{vec2 q=(w.xz-vec2(${f(x)},${f(z)}))/${f(r)};amb+=vec3(${c.map(f).join()})*exp(-dot(q,q));}`).join("")}}
}
vec3 viewToWorld(vec3 p){return transpose(mat3(viewMatrix))*(p-viewMatrix[3].xyz);}
// 큰 창 여러 장을 지나온 햇빛. 창살의 그림자는 해가 움직이는 만큼 책상 위를 미끄러진다
float windows(vec3 w,vec3 viewDir){
  vec3 L=transpose(mat3(viewMatrix))*viewDir,r=normalize(cross(L,vec3(0.,1.,0.))),u=cross(r,L);
  vec2 q=vec2(dot(w,r)+3.2,dot(w,u)+1.5);
  vec2 c=vec2(mod(q.x,27.)-13.5,mod(q.y,21.)-10.5);
  if(w.y<-1.)return mix(.72,.05,smoothstep(-24.,-34.,w.z)*smoothstep(30.,46.,w.x));
  if(w.x>41.&&w.z<-28.){ // 책상 끝 창으로 막 들어온 첫 빛. 명함 위에만 닿는다
    vec2 g=w.xz-L.xz*(w.y/max(L.y,.05))-vec2(50.1,-37.0),a=normalize(L.xz+1e-4),l=vec2(dot(g,a),dot(g,vec2(-a.y,a.x)));
    float m=smoothstep(5.6,4.9,abs(l.x))*smoothstep(3.35,2.75,abs(l.y))*smoothstep(.07,.36,abs(l.y+1.55))*smoothstep(.08,.42,abs(l.x-3.1));return mix(.05,1.,m);}

  float e=.42,k=smoothstep(11.4+e,11.4-e,abs(c.x))*smoothstep(9.+e,9.-e,abs(c.y));
  k*=smoothstep(.16,.16+e,abs(c.x))*smoothstep(.14,.14+e,abs(c.y+2.6));
  return mix(.08,1.,k);
}
`;
let done = false;
export function patchLight() {
  if (done) return; done = true;
  const swap = (chunk, a, b) => { if (!ShaderChunk[chunk].includes(a)) throw new Error("three " + chunk); ShaderChunk[chunk] = ShaderChunk[chunk].replace(a, b); };
  ShaderChunk.lights_pars_begin = day + ShaderChunk.lights_pars_begin;
  swap("lights_fragment_begin", "IncidentLight directLight;", "IncidentLight directLight;\nvec3 daySun,dayAmb,dayW=viewToWorld(-vViewPosition);dayLight(dayW,daySun,dayAmb);{float zz=1.-.93*min(1.,ambientLightColor.r)*smoothstep(-27.,-24.,dayW.z);daySun*=zz;dayAmb*=zz;}");
  swap("lights_fragment_begin", "getDirectionalLightInfo( directionalLight, directLight );", "getDirectionalLightInfo( directionalLight, directLight );\n#ifdef SCREEN\ndirectLight.color=vec3(0.);\n#else\ndirectLight.color*=daySun*windows(dayW,directLight.direction);\n#endif");
  ShaderChunk.dithering_fragment += "\n#ifdef SCREEN\ngl_FragColor.a=0.;\n#endif\n"; // 화면은 톤 매핑에서 뺀다. 알파가 그 표시다
  swap("lights_fragment_begin", "getPointLightInfo( pointLight, geometryPosition, directLight );", "getPointLightInfo( pointLight, geometryPosition, directLight );\n#ifdef SCREEN\ndirectLight.color=vec3(0.);\n#endif");
  // 그림자 가장자리: 화소마다 흔드는 잡음 대신 5x5 로 고르게 흐린다
  { const c = ShaderChunk.shadowmap_pars_fragment, a = c.indexOf("float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;"), b = c.indexOf(") * 0.2;", a); if (a < 0 || b < 0) throw new Error("three shadow");
    ShaderChunk.shadowmap_pars_fragment = c.slice(0, a) + "shadow = 0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 o=vec2(float(x),float(y));shadow+=exp(-dot(o,o)*.32)*texture(shadowMap,vec3(shadowCoord.xy+o*radius*.5,shadowCoord.z));}shadow/=9.3;shadow=min(shadow,1.);" + c.slice(b + 8); }
  swap("lights_pars_begin", "vec3 irradiance = ambientLightColor;", "vec3 irradiance = vec3(0.);");
  ShaderChunk.lights_fragment_maps += `
#if defined( RE_IndirectDiffuse )
irradiance*=dayAmb;
#endif
#if defined( RE_IndirectSpecular )
radiance*=dayAmb;
#endif
#ifdef DESK
irradiance*=deskAO;radiance*=deskAO;
#endif
`;
}
