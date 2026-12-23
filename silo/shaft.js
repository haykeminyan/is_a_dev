// The shaft itself: town galleries, central stair, bridges, people, sky and dust.
import * as T from '../vendor/three.bundle.js';
import { Builder, material, label, arcSolid, rand, clamp, lerp, angleAt, U, TAU, H, TURN, FH, SEGS, STEPS, TOP, R } from './kit.js';

const C = { wall: '#8d8a78', slab: '#77766a', dark: '#4a4a42', trim: '#5f6f63', rust: '#8a5a3a', warm: '#ffb068', cream: '#cfc3a2' };
const SEG = TAU / SEGS;

/* ---------- town ---------- */

function sector(kind) {
  const b = new Builder(), w = SEG / 2, h = FH;
  b.arc({ r0: R.gallery, r1: R.wall + 0.4, a0: -w, a1: w, y0: -0.42, y1: 0, seg: 2 }, C.slab);
  if (kind === 3) { // bare frame, for the floors nobody has finished
    b.box(0.34, h, 0.4, C.slab, { p: [R.gallery + 0.6, h / 2 - 0.2, 0] });
    for (let i = 0; i < 5; i++) b.bar([R.gallery - 0.05, -0.2, -2 + i], [R.gallery - 0.7 - (i % 2) * 0.4, -0.1 + (i % 3) * 0.1, -2 + i], 0.025, C.rust);
    b.bar([R.gallery + 0.2, 0, -2.4], [R.gallery + 0.2, h - 0.4, 0], 0.04, C.rust);
    return b.build();
  }
  b.arc({ r0: R.wall, r1: R.wall + 0.3, a0: -w, a1: w, y0: 0, y1: h - 0.42, seg: 2 }, C.wall);
  b.arc({ r0: R.gallery, r1: R.gallery + 0.2, a0: -w, a1: w, y0: 0, y1: 0.95, seg: 2 }, C.wall);
  b.arc({ r0: R.gallery - 0.06, r1: R.gallery + 0.28, a0: -w, a1: w, y0: 0.95, y1: 1.07, seg: 2 }, C.trim);
  b.arc({ r0: 0.45, r1: 0.6, a0: 0, a1: TAU, y0: 0, y1: 0.06, seg: 10 }, C.dark, { p: [24.3, h - 0.7, 0] });
  b.ball(0.17, '#ffc58a', { p: [24.3, h - 0.95, 0], glow: 5 }, 8);
  b.bar([24.3, h - 0.9, 0], [24.3, h - 0.4, 0], 0.03, C.dark);
  const colX = Math.cos(w) * (R.gallery + 0.25), colZ = Math.sin(w) * (R.gallery + 0.25);
  b.box(0.5, h, 0.62, C.wall, { p: [colX, h / 2 - 0.2, colZ], r: [0, -w, 0] });
  b.box(0.7, 0.35, 0.95, C.trim, { p: [colX, h - 0.6, colZ], r: [0, -w, 0] });
  const x = R.wall - 0.06;
  const win = (z, y, ww, hh, col, glow) => {
    b.box(0.16, hh + 0.2, ww + 0.2, C.dark, { p: [x + 0.02, y, z] });
    b.box(0.1, hh, ww, col, { p: [x - 0.06, y, z], glow });
    b.box(0.14, hh, 0.06, C.dark, { p: [x - 0.09, y, z] });
  };
  const door = (z, col) => {
    b.box(0.2, 2.35, 1.25, C.dark, { p: [x, 1.17, z] });
    b.box(0.12, 2.15, 1, col, { p: [x - 0.1, 1.1, z] });
    b.ball(0.05, C.warm, { p: [x - 0.2, 1.1, z + 0.35], glow: 1 }, 6);
  };
  if (kind === 0) {
    door(-1.6, '#5a6e62'); win(0.4, 1.75, 1.3, 1.1, C.warm, 1.7); win(2.2, 1.75, 1, 1.1, '#e8d9a8', 0.9);
    b.box(0.5, 0.45, 1.2, C.rust, { p: [x - 0.5, 0.25, 1.2] });
    for (let i = 0; i < 4; i++) b.ball(0.22, i % 2 ? '#51683a' : '#6d7f42', { p: [x - 0.5, 0.65, 0.75 + i * 0.3], s: [1, 1.3, 1] }, 6);
  } else if (kind === 1) {
    door(1.7, '#7c4a34'); win(-1.4, 1.9, 2.4, 0.9, '#a8d3b0', 0.9); win(0.45, 2, 0.6, 0.6, C.warm, 2);
    b.bar([x - 0.25, 3, -3.2], [x - 0.25, 3, 3.2], 0.11, C.rust).bar([x - 0.25, 3.3, -3.2], [x - 0.25, 3.3, 3.2], 0.07, C.trim);
    const cols = ['#a95f45', '#c8bda0', '#5d7b80', '#b5924c', '#8b8f78'];
    b.bar([R.gallery + 0.1, 2.5, -2.6], [R.gallery + 0.1, 2.5, 2.6], 0.012, C.dark);
    for (let i = 0; i < 7; i++) b.box(0.03, 0.7 + (i % 3) * 0.22, 0.52, cols[i % 5], { p: [R.gallery + 0.1, 2.12 - (i % 3) * 0.1, -2.1 + i * 0.68] });
  } else {
    door(0, '#3f5a5a'); win(-1.9, 1.7, 1.2, 1.4, C.warm, 1.4);
    b.ladder(R.gallery - 0.16, 0.9, 1.6, h, C.rust, Math.PI / 2);
    for (let i = 0; i < 6; i++) b.box(1.5, 0.05, 0.36, i % 2 ? '#a5432f' : C.cream, { p: [x - 0.8, 2.75, -2.9 + i * 0.36], r: [0, 0, 0.32] });
    b.box(0.9, 0.8, 1.7, C.rust, { p: [x - 0.9, 0.4, -2] });
    for (let i = 0; i < 6; i++) b.ball(0.13, ['#b8532f', '#c9a23f', '#6f8a43'][i % 3], { p: [x - 1.1, 0.9, -2.6 + i * 0.24] }, 6);
  }
  return b.build();
}

function town(names) {
  const g = new T.Group(), mat = material('town'), floors = 33, lists = [[], [], [], []];
  for (let f = 0; f < floors; f++) for (let s = 0; s < SEGS; s++) {
    const n = rand(f * 37 + s * 3.1), over = (f - TOP * 3 - 1) / 8;
    let k = n < 0.4 ? 0 : n < 0.75 ? 1 : 2;
    if (over > 0) { const d = rand(f * 11 + s * 7.7); if (d < over * 0.85) continue; if (d < over * 0.85 + 0.55) k = 3; }
    lists[k].push(new T.Matrix4().makeRotationY(-s * SEG).setPosition(0, f * FH, 0));
  }
  lists.forEach((l, k) => {
    const m = new T.InstancedMesh(sector(k), mat, l.length);
    l.forEach((x, i) => m.setMatrixAt(i, x));
    m.frustumCulled = false; g.add(m);
  });

  // Painted bands name the level on the gallery wall.
  names.forEach((name, i) => {
    const tex = label((c, w, h) => {
      c.fillStyle = i > TOP ? '#6b5a2c' : '#3d4a42'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#d9cda9'; c.fillRect(0, 10, w, 5); c.fillRect(0, h - 15, w, 5);
      c.font = `800 ${h * 0.62}px "Big Shoulders Stencil"`; c.textBaseline = 'middle';
      c.fillText(`LEVEL ${String(i).padStart(2, '0')}`, 60, h * 0.53);
      c.textAlign = 'right'; c.fillText(name.toUpperCase(), w - 60, h * 0.53);
      c.globalCompositeOperation = 'destination-out';
      for (let k = 0; k < 900; k++) { c.globalAlpha = Math.random() * 0.5; c.fillRect(Math.random() * w, Math.random() * h, Math.random() * 14, Math.random() * 3); }
    }, 1536, 160);
    const geo = new T.CylinderGeometry(R.gallery - 0.08, R.gallery - 0.08, 1.7, 20, 1, true, 0, TAU / 5);
    const m = new T.MeshStandardMaterial({ map: tex, side: T.BackSide, roughness: 0.9, transparent: true, emissive: '#fff', emissiveMap: tex, emissiveIntensity: 0.32 });
    tex.wrapS = T.RepeatWrapping; tex.repeat.x = -1; tex.offset.x = 1;
    for (let k = 0; k < (i > TOP ? 2 : 4); k++) {
      const b = new T.Mesh(geo, m); b.position.y = i * H + 0.3; b.rotation.y = k * TAU / 4 + i; g.add(b);
    }
  });

  // Bridges swing past between the levels, carried by the turning town.
  const b = new Builder();
  b.box(15, 0.3, 2.1, C.slab, { p: [14, -0.15, 0] });
  for (const z of [-1, 1]) {
    b.bar([6.6, 1, z], [21.5, 1, z], 0.05, C.trim).bar([6.6, 0.55, z], [21.5, 0.55, z], 0.03, C.trim);
    for (let x = 7; x < 21.5; x += 1.45) b.bar([x, 0, z], [x, 1, z], 0.04, C.trim);
    b.bar([8, -2.6, z * 0.4], [21.5, -0.3, z], 0.07, C.rust).bar([8, -2.6, z * 0.4], [7, -0.3, z], 0.07, C.rust);
  }
  for (let i = 0; i < 9; i++) {
    const x = 7.5 + i * 1.7, y = 2.3 + Math.pow((i - 4) / 4, 2) * 1.3;
    b.ball(0.1, '#ffd09a', { p: [x, y, 1], glow: 5 }, 6);
    if (i < 8) b.bar([x, y + 0.1, 1], [x + 1.7, 2.4 + Math.pow((i - 3) / 4, 2) * 1.3, 1], 0.012, C.dark);
  }
  const bridges = new T.InstancedMesh(b.build(), mat, TOP * 2);
  for (let i = 0; i < TOP; i++) for (let k = 0; k < 2; k++)
    bridges.setMatrixAt(i * 2 + k, new T.Matrix4().makeRotationY(-(i * 1.9 + k * Math.PI)).setPosition(0, i * H + 2 * FH, 0));
  bridges.frustumCulled = false; g.add(bridges);
  return g;
}

/* ---------- stair ---------- */

function flight(b, phase, a0, a1, y = 0) {
  // One run of the spiral: treads, sloping underside, parapet and rail.
  const da = TURN / STEPS, dy = H / STEPS, slope = H / TURN, n = Math.round((a1 - a0) / da);
  for (let i = 0; i < n; i++) b.arc({ r0: R.pillar, r1: R.stair, a0: phase + a0 + i * da, a1: phase + a0 + (i + 1) * da, y0: y + i * dy, y1: y + (i + 1) * dy }, i % 2 ? '#86836f' : '#7c7a69');
  b.arc({ r0: R.pillar, r1: R.stair, a0: phase + a0, a1: phase + a1, y0: y - 0.35, y1: y + 0.02, rise: slope, seg: Math.max(1, n >> 1) }, C.slab);
}
function parapet(b, a0, a1, y) {
  const o = { a0, a1, rise: H / TURN, seg: Math.max(1, Math.round((a1 - a0) / 0.12)) };
  b.arc({ r0: R.stair, r1: R.stair + 0.16, y0: y - 0.4, y1: y + 0.72, ...o }, C.wall);
  b.arc({ r0: R.stair - 0.03, r1: R.stair + 0.2, y0: y + 0.72, y1: y + 0.8, ...o }, C.trim);
  b.arc({ r0: R.stair + 0.03, r1: R.stair + 0.12, y0: y + 1.02, y1: y + 1.1, ...o }, C.rust);
}

function stair() {
  const g = new T.Group(), mat = material('core'), b = new Builder(), slope = H / TURN;
  for (const ph of [0, Math.PI]) {
    flight(b, ph, 0, TURN);
    const a = ph ? Math.PI : 0.36, e = ph ? Math.PI + TURN : TURN - 0.3;
    parapet(b, a, e, (a - ph) * slope);
  }
  for (let i = 0; i < 6; i++) b.arc({ r0: R.pillar - 0.05, r1: R.pillar + 0.1, a0: 0, a1: TAU, y0: i * H / 6, y1: i * H / 6 + 0.14, seg: 24 }, C.trim);
  b.cyl(R.pillar, R.pillar, H, '#8f8b78', { p: [0, H / 2, 0] }, 28);
  for (let i = 0; i < 7; i++) for (const ph of [0, Math.PI]) {
    const a = Math.floor((i * Math.PI / 4) / (Math.PI / 4)) * Math.PI / 4 + ph;
    b.ball(0.13, '#ffc890', { p: [2.05 * Math.cos(a), a * slope + 2.35 - (ph ? ph * slope : 0), 2.05 * Math.sin(a)], glow: 5 }, 8);
  }
  const mesh = new T.InstancedMesh(b.build(), mat, TOP);
  for (let i = 0; i < TOP; i++) mesh.setMatrixAt(i, new T.Matrix4().makeRotationY(-i * TURN).setPosition(0, i * H, 0));
  mesh.frustumCulled = false; g.add(mesh);

  // Ring platforms: at bridge height, and one under each career level.
  const rb = new Builder(), ring = (y, a0, a1) => {
    rb.arc({ r0: R.stair + 0.16, r1: R.ring, a0, a1, y0: y - 0.3, y1: y, seg: 40 }, C.slab);
    rb.arc({ r0: R.ring - 0.1, r1: R.ring, a0, a1, y0: y - 0.55, y1: y + 0.12, seg: 40 }, C.trim);
  };
  for (let i = 0; i < TOP; i++) ring(i * H + 2 * FH, 0, TAU);
  for (let i = 1; i <= TOP; i++) ring(i * H, i * TURN - 1.5, i * TURN + 1.5);
  g.add(new T.Mesh(rb.build(), mat));

  // Above the last finished level the pillar is raw and its rebar still shows.
  const u = new Builder(), y0 = TOP * H;
  u.cyl(R.pillar - 0.1, R.pillar, 9.5, '#827d6b', { p: [0, y0 + 4.75, 0] }, 28);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = R.pillar - 0.3; u.bar([r * Math.cos(a), y0 + 9, r * Math.sin(a)], [r * Math.cos(a), y0 + 11.6 + rand(i) * 1.8, r * Math.sin(a)], 0.045, C.rust); }
  for (let k = 0; k < 3; k++) u.arc({ r0: R.pillar - 0.36, r1: R.pillar - 0.3, a0: 0, a1: TAU, y0: y0 + 9.9 + k * 0.7, y1: y0 + 9.95 + k * 0.7, seg: 20 }, C.rust);
  g.add(new T.Mesh(u.build(), mat));
  return g;
}

// The part of the stair that is still being built: one step per week.
export function growingStair(count) {
  const b = new Builder(), da = TURN / STEPS, slope = H / TURN;
  flight(b, 0, 0, da); parapet(b, 0, da, 0);
  const n = count, mesh = new T.InstancedMesh(b.build(), material('core'), n), o = new T.Object3D();
  mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
  const place = (i, fly, t) => {
    // Steps drift in from the shaft and settle into the spiral.
    const k = fly * fly;
    o.position.set(0, TOP * H + (i * da) * slope + k * (3 + rand(i) * 6), 0);
    o.rotation.set(k * (rand(i + 9) - 0.5) * 0.7, -(TOP * TURN + i * da) + k * (rand(i + 5) - 0.5) * 1.6, k * (rand(i + 3) - 0.5) * 0.7);
    o.scale.setScalar(fly > 0.995 ? 0 : 1); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
  };
  return { mesh, update(p) { for (let i = 0; i < n; i++) place(i, 1 - clamp(p * (n * 0.25 + 12) / 12 - i / n * n * 0.25 / 12 - 0.02)); mesh.instanceMatrix.needsUpdate = true; } };
}

/* ---------- people ---------- */

export function personGeometry(pack = false) {
  const b = new Builder();
  b.box(0.15, 0.82, 0.18, '#555', { p: [-0.1, 0.41, 0], leg: 1 }).box(0.15, 0.82, 0.18, '#555', { p: [0.1, 0.41, 0], leg: -1 });
  b.cyl(0.19, 0.25, 0.68, '#fff', { p: [0, 1.12, 0], s: [1, 1, 0.72] }, 9);
  b.box(0.11, 0.6, 0.14, '#ddd', { p: [-0.28, 1.12, 0.02], r: [0.15, 0, -0.1] }).box(0.11, 0.6, 0.14, '#ddd', { p: [0.28, 1.12, 0.02], r: [-0.15, 0, 0.1] });
  b.ball(0.15, '#c99a78', { p: [0, 1.62, 0] }, 9).ball(0.16, '#3a2b20', { p: [0, 1.67, -0.03], s: [1, 0.85, 1] }, 9);
  if (pack) b.box(0.38, 0.5, 0.2, '#77604a', { p: [0, 1.2, -0.27] }).cyl(0.09, 0.09, 0.42, '#b9a37a', { p: [0, 1.52, -0.27], r: [0, 0, Math.PI / 2] }, 8);
  return b.build();
}

function crowd(kind, n, seed, scene) {
  const geo = personGeometry(), phase = new Float32Array(n), mesh = new T.InstancedMesh(geo, material(kind, { walk: true, grime: 0.3 }), n);
  const palette = ['#7d6a4f', '#5c6b63', '#8a4f3a', '#6f7480', '#9b8b63', '#4f5a4a', '#a37b4a'], c = new T.Color();
  for (let i = 0; i < n; i++) { phase[i] = rand(i + seed) * TAU; mesh.setColorAt(i, c.set(palette[i % 7])); }
  geo.setAttribute('phase', new T.InstancedBufferAttribute(phase, 1));
  mesh.frustumCulled = false; scene.add(mesh);
  const o = new T.Object3D(), SPAN = 52;
  const wrap = (v, c) => c + ((v - c) % SPAN + SPAN * 1.5) % SPAN - SPAN / 2;
  return (t, camY) => {
    for (let i = 0; i < n; i++) {
      const up = rand(i * 1.7 + seed) > 0.45 ? 1 : -1, v = 0.75 + rand(i * 2.3 + seed) * 0.4;
      let y, a, r, show;
      if (kind === 'core') {
        y = wrap(rand(i * 5.1 + seed) * SPAN + up * v * t * 0.42, camY);
        a = angleAt(y) + (i % 2) * Math.PI; r = up > 0 ? 4.05 : 2.75; show = y > 0.2 && y < TOP * H - 0.5;
      } else {
        const f = Math.round(camY / FH) + (i % 11) - 5; // follow the camera floor by floor
        y = f * FH; r = 22.3 + rand(i * 3.3 + f) * 1.6; a = rand(i * 9.7 + f * 13) * TAU + up * v * t / r; show = f >= 0 && f < TOP * 3 + 1;
      }
      o.position.set(r * Math.cos(a), y, r * Math.sin(a));
      o.rotation.y = Math.atan2(-Math.sin(a) * up, Math.cos(a) * up);
      o.scale.setScalar(show ? 0.94 + rand(i) * 0.14 : 0); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}

/* ---------- air ---------- */

function air(scene, low) {
  const n = low ? 500 : 1300, p = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) p[i] = Math.random();
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { uTime: U.uTime, uCam: { value: new T.Vector3() }, uTint: { value: new T.Color() }, uSize: { value: 1 } },
    vertexShader: `uniform float uTime, uSize; uniform vec3 uCam; varying float vA;
      void main(){ vec3 b = vec3(34., 26., 34.);
        vec3 w = position * b + vec3(sin(uTime * .11 + position.y * 40.) * 1.4, uTime * -.22, cos(uTime * .13 + position.x * 40.) * 1.4);
        w = uCam + mod(w - uCam, b) - b * .5;
        vec4 mv = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (18. + 30. * fract(position.x * 91.)) / max(1., -mv.z);
        vA = smoothstep(1., 4., -mv.z) * (1. - smoothstep(11., 17., -mv.z)) * (.4 + .6 * sin(uTime + position.z * 60.)); }`,
    fragmentShader: `uniform vec3 uTint; varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(uTint, vA * smoothstep(.5, .05, d) * .38); }`,
  });
  const dust = new T.Points(g, m); dust.frustumCulled = false; scene.add(dust);

  // Daylight at the open top, and the beams it throws down the shaft.
  const sky = new T.Mesh(new T.CircleGeometry(26, 48), new T.ShaderMaterial({
    fog: false, side: T.DoubleSide, uniforms: U,
    vertexShader: 'varying vec2 v; void main(){ v = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uPower; varying vec2 v; void main(){ float d = length(v) * 2.; gl_FragColor = vec4(mix(vec3(1.5, 1.6, 1.55), vec3(.35, .5, .52), smoothstep(0., 1., d)) * smoothstep(-6., 60., uPower), 1.); }`,
  }));
  sky.rotation.x = Math.PI / 2; sky.position.y = 168; scene.add(sky);
  const beam = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: U,
    vertexShader: `varying float vY; varying float vF; void main(){ vY = uv.y; vec3 n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.); vF = abs(dot(n, normalize(mv.xyz))); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime, uPower; varying float vY; varying float vF; void main(){ gl_FragColor = vec4(vec3(.7, .85, .85) * pow(vF, 2.5) * pow(vY, 1.8) * .13 * smoothstep(20., 110., uPower), 1.); }`,
  });
  for (let i = 0; i < 5; i++) {
    const c = new T.Mesh(new T.CylinderGeometry(1.2, 4 + i * 0.6, 110, 20, 1, true), beam), a = i * 2.3;
    c.position.set(9 * Math.cos(a), 112, 9 * Math.sin(a)); c.rotation.set(0.07 * Math.sin(a), 0, 0.07 * Math.cos(a)); scene.add(c);
  }
  return m.uniforms;
}

export function buildShaft(scene, names, low) {
  const spin = town(names); scene.add(spin);
  scene.add(stair());

  const f = new Builder(), mat = material('town');
  f.cyl(R.wall, R.wall, 0.4, '#6e6b5d', { p: [0, -0.21, 0] }, 64);
  for (let i = 0; i < 26; i++) {
    const a = rand(i) * TAU, r = 13 + rand(i + 40) * 7, s = 0.6 + rand(i + 80) * 0.8;
    f.box(s, s, s, i % 3 ? '#7b5b3b' : '#5d6b5f', { p: [r * Math.cos(a), s / 2, r * Math.sin(a)], r: [0, rand(i + 7) * 3, 0] });
  }
  scene.add(new T.Mesh(f.build(), mat));

  // Cargo hoists running the full height of the shaft.
  const cg = new Builder();
  cg.box(1.5, 1.1, 1.5, '#7b5b3b', { p: [0, 0, 0] }).box(1.6, 0.1, 1.6, C.dark, { p: [0, 0.5, 0] }).box(1.6, 0.1, 1.6, C.dark, { p: [0, -0.5, 0] });
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cg.bar([x * 0.7, 0.5, z * 0.7], [0, 2.2, 0], 0.03, C.dark);
  cg.ball(0.12, '#ffb068', { p: [0, 1.4, 0], glow: 5 }, 6).bar([0, 2.2, 0], [0, 60, 0], 0.025, C.dark);
  const cargo = Array.from({ length: 7 }, (_, i) => { const m = new T.Mesh(cg.build(), mat); m.userData = { a: i * 0.9 + 0.35, up: i % 2 ? 1 : -1 }; m.frustumCulled = false; spin.add(m); return m; });

  const stairs = crowd('core', low ? 40 : 80, 1, scene), walkers = crowd('town', low ? 60 : 130, 50, spin), dust = air(scene, low);
  return (t, camera, camY, tint, px) => {
    spin.rotation.y = t * 0.022;
    stairs(t, camY); walkers(t, camY);
    cargo.forEach((m, i) => {
      const s = 56, y = camY + ((i * 17 + m.userData.up * t * 1.5 - camY) % s + s * 1.5) % s - s / 2;
      m.position.set(20.1 * Math.cos(m.userData.a), y, 20.1 * Math.sin(m.userData.a)); m.visible = y > 1;
    });
    dust.uCam.value.copy(camera.position); dust.uTint.value.copy(tint); dust.uSize.value = px;
  };
}
