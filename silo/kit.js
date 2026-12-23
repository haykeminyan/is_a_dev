// Shared dimensions, geometry builder and the one material everything is made of.
import * as T from '../vendor/three.bundle.js';

export const TAU = Math.PI * 2;
export const H = 14;               // metres between two career levels
export const TURN = TAU * 0.85;    // how far the stair turns between two levels
export const FH = H / 3;           // gallery floor height
export const SEGS = 24;            // town sectors around the shaft
export const STEPS = 72;           // stair steps between two levels
export const TOP = 8;              // last finished level
export const R = { pillar: 1.9, stair: 4.6, ring: 6.6, deck: 8.4, gallery: 21.5, wall: 27 };

export const angleAt = y => (y / H) * TURN;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rand = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

const _m = new T.Matrix4(), _e = new T.Euler(), _q = new T.Quaternion(), _c = new T.Color();

// Collects primitives into a single geometry with colour and glow per vertex.
export class Builder {
  constructor() { this.parts = []; }

  add(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = 1, glow = 0, leg = 0 } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    _m.compose(new T.Vector3(...p), _q.setFromEuler(_e.set(...r)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s));
    g.applyMatrix4(_m);
    const n = g.attributes.position.count, col = new Float32Array(n * 3), em = new Float32Array(n).fill(glow), lg = new Float32Array(n).fill(leg);
    _c.set(color);
    for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.setAttribute('emis', new T.BufferAttribute(em, 1));
    g.setAttribute('leg', new T.BufferAttribute(lg, 1));
    this.parts.push(g);
    return this;
  }
  box(w, h, d, color, o) { return this.add(new T.BoxGeometry(w, h, d), color, o); }
  cyl(r0, r1, h, color, o, seg = 12) { return this.add(new T.CylinderGeometry(r0, r1, h, seg), color, o); }
  ball(r, color, o, seg = 10) { return this.add(new T.SphereGeometry(r, seg, Math.max(6, seg * 0.7 | 0)), color, o); }
  arc(opts, color, o) { return this.add(arcSolid(opts), color, o); }
  // A round bar between two points.
  bar(a, b, r, color, o = {}) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), g = new T.CylinderGeometry(r, r, d.length(), 6);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()));
    g.translate(...A.add(B).multiplyScalar(0.5).toArray());
    return this.add(g, color, o);
  }
  ladder(x, y, z, h, color = '#6d6a5c', ry = 0) {
    const g = new Builder();
    g.bar([-0.24, 0, 0], [-0.24, h, 0], 0.03, color).bar([0.24, 0, 0], [0.24, h, 0], 0.03, color);
    for (let i = 0.25; i < h; i += 0.32) g.bar([-0.24, i, 0], [0.24, i, 0], 0.02, color);
    const m = new T.Matrix4().makeRotationY(ry).setPosition(x, y, z);
    for (const q of g.parts) this.parts.push(q.applyMatrix4(m));
    return this;
  }
  build() { return T.mergeGeometries(this.parts); }
}

// Solid swept around the shaft axis. `rise` makes it climb like a stair.
export function arcSolid({ r0, r1, a0, a1, y0, y1, rise = 0, seg = 1 }) {
  const pos = [], nor = [];
  const pt = (r, a, y) => [r * Math.cos(a), y + rise * (a - a0), r * Math.sin(a)];
  const quad = (a, b, c, d, na, nb) => {
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    nor.push(...na, ...nb, ...nb, ...na, ...nb, ...na);
  };
  for (let i = 0; i < seg; i++) {
    const a = lerp(a0, a1, i / seg), b = lerp(a0, a1, (i + 1) / seg);
    const oa = [Math.cos(a), 0, Math.sin(a)], ob = [Math.cos(b), 0, Math.sin(b)], neg = v => v.map(x => -x), up = [0, 1, 0], dn = [0, -1, 0];
    quad(pt(r1, a, y1), pt(r1, b, y1), pt(r1, b, y0), pt(r1, a, y0), oa, ob);
    quad(pt(r0, a, y0), pt(r0, b, y0), pt(r0, b, y1), pt(r0, a, y1), neg(oa), neg(ob));
    quad(pt(r0, a, y1), pt(r0, b, y1), pt(r1, b, y1), pt(r1, a, y1), up, up);
    quad(pt(r1, a, y0), pt(r1, b, y0), pt(r0, b, y0), pt(r0, a, y0), dn, dn);
  }
  for (const [a, s] of [[a0, 1], [a1, -1]]) {
    const n = [Math.sin(a) * s, 0, -Math.cos(a) * s], q = [pt(r0, a, y0), pt(r0, a, y1), pt(r1, a, y1), pt(r1, a, y0)];
    if (s < 0) q.reverse();
    quad(...q, n, n);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  return g;
}

export const U = {
  uTime: { value: 0 },
  uPower: { value: 0 },   // height up to which the lights have been switched on
  uDay: { value: 0 },     // daylight falling in from the open top
};

// Hundreds of lamps would be far too many real lights. They repeat on a regular
// grid, so each fragment works out its nearest lamp and lights itself.
const GLOW = {
  town: /* glsl */`
    vec3 lampGlow(vec3 p, vec3 n){
      float f = floor(p.y / ${FH.toFixed(5)}), seg = ${(TAU / SEGS).toFixed(6)};
      float ia = floor(atan(p.z, p.x) / seg + .5), la = ia * seg, h = hash(vec2(ia, f));
      vec3 lp = vec3(24.3 * cos(la), (f + 1.) * ${FH.toFixed(5)} - 1., 24.3 * sin(la));
      vec3 d = lp - p; float r2 = dot(d, d);
      float nl = max(dot(n, d) / sqrt(r2), 0.) * .9 + .06;
      float on = step(.16, h) * (h > .93 ? .55 + .45 * step(.3, fract(sin(floor(uTime * 9.) * 12.98 + h * 90.) * 43758.5)) : 1.);
      vec3 c = mix(vec3(1., .52, .2), vec3(.62, .86, .66), step(.8, h) * step(h, .93));
      return c * on * nl * 7.5 / (1. + r2 * .42) * lit(lp.y);
    }`,
  core: /* glsl */`
    vec3 lampGlow(vec3 p, vec3 n){
      float a = atan(p.z, p.x), s = .785398, la = floor(a / s + .5) * s;
      float yb = la * ${(H / TURN).toFixed(6)} + 2.35, D = ${(Math.PI * H / TURN).toFixed(6)};
      float y = yb + D * floor((p.y - yb) / D + .62);
      vec3 lp = vec3(2.25 * cos(la), y, 2.25 * sin(la)), d = lp - p; float r2 = dot(d, d);
      float nl = max(dot(n, d) / sqrt(r2), 0.) * .85 + .15;
      return vec3(1., .6, .28) * nl * 3.6 / (1. + r2 * .8) * lit(y);
    }`,
  prop: /* glsl */`vec3 lampGlow(vec3 p, vec3 n){ return vec3(0.); }`,
};

export function material(kind, { walk = false, rough = 0.88, metal = 0, grime = kind === 'prop' ? 0.35 : 1, side = T.FrontSide } = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal, side });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, { uGrime: { value: grime } });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float emis; ${walk ? 'attribute float leg; attribute float phase; uniform float uTime;' : ''}
        varying float vEmis; varying vec3 vObj; varying vec3 vObjN;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${walk ? 'transformed.z += leg * sin(uTime * 6.5 + phase) * .34 * max(0., .85 - position.y); transformed.y += abs(cos(uTime * 6.5 + phase)) * .05;' : ''}
        vec4 op = vec4(transformed, 1.); vec3 on = objectNormal;
        #ifdef USE_INSTANCING
          op = instanceMatrix * op; on = mat3(instanceMatrix) * on;
        #endif
        vEmis = emis; vObj = op.xyz; vObjN = on;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uTime, uPower, uDay, uGrime; varying float vEmis; varying vec3 vObj; varying vec3 vObjN;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float hash3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
          return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z); }
        // Floors switch on from the bottom up, with a stutter as each one catches.
        float lit(float y){ float e = uPower - y; return step(0., e) * (e < 5. ? step(.45, fract(sin(floor(uTime * 22.) + floor(y)) * 4375.5)) : 1.); }
        ${GLOW[kind]}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        ${kind === 'town' ? 'if (length(vViewPosition) < 1.5 + 3. * hash(gl_FragCoord.xy)) discard;' : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float stain = noise(vObj * vec3(1.7, .35, 1.7)) * .6 + noise(vObj * vec3(6., 2.2, 6.)) * .4;
        float speck = noise(vObj * 19.);
        diffuseColor.rgb *= mix(1., .42 + stain * .95, uGrime) * mix(1., .82 + speck * .36, uGrime);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vColor.rgb * vEmis * ${kind === 'prop' ? '1.' : 'lit(vObj.y)'};`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 gn = normalize(vObjN);
        reflectedLight.directDiffuse += diffuseColor.rgb * lampGlow(vObj, gn);
        reflectedLight.directDiffuse += diffuseColor.rgb * vec3(.62, .8, .95) * uDay * (.35 + .65 * max(gn.y, 0.));`);
  };
  m.customProgramCacheKey = () => kind + walk;
  return m;
}

export function label(draw, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
