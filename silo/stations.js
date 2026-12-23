// One stage per level, standing on a deck in front of the stair.
// Local axes: x to the right, y up, z towards the camera.
import * as T from '../vendor/three.bundle.js';
import { Builder, material, label, rand, lerp, clamp, smooth, TAU, H, TURN, TOP, R } from './kit.js';

const prop = material('prop'), metal = material('prop', { rough: 0.42, metal: 0.28, grime: 0.5 });
const glass = new T.MeshStandardMaterial({ color: '#9fc4bd', transparent: true, opacity: 0.16, roughness: 0.1, metalness: 0.2, depthWrite: false, side: T.DoubleSide });
const O = new T.Object3D(), RUST = '#8a5636', IRON = '#4b4d47', BONE = '#cfc3a2', BRASS = '#b08a48', WOOD = '#6f4e33';

const mesh = (b, m = prop) => { const x = new T.Mesh(b.build(), m); x.castShadow = x.receiveShadow = true; return x; };
const glow = (color, k = 3) => new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k) });
function swarm(geo, mat, n, group) { const m = new T.InstancedMesh(geo, mat, n); m.castShadow = true; m.frustumCulled = false; group.add(m); return m; }
function put(m, i, x, y, z, s = 1, rx = 0, ry = 0, rz = 0) { O.position.set(x, y, z); O.rotation.set(rx, ry, rz); Array.isArray(s) ? O.scale.set(...s) : O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
function table(b, x, z, w = 1.6, d = 0.8, ry = 0) {
  b.box(w, 0.08, d, WOOD, { p: [x, 0.8, z], r: [0, ry, 0] });
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.box(0.08, 0.8, 0.08, WOOD, { p: [x + i * (w / 2 - 0.08), 0.4, z + j * (d / 2 - 0.08)] });
}
function gear(r, teeth, w, color) {
  const b = new Builder(), q = [Math.PI / 2, 0, 0];
  b.add(new T.TorusGeometry(r * 0.84, r * 0.15, 6, 28), color, { s: [1, 1, w / (r * 0.3)] }).cyl(r * 0.2, r * 0.2, w * 1.5, BRASS, { r: q });
  for (let i = 0; i < teeth; i++) { const a = i / teeth * TAU; b.box(r * 0.2, r * 0.22, w, color, { p: [Math.cos(a) * r * 1.03, Math.sin(a) * r * 1.03, 0], r: [0, 0, a] }); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.box(r * 0.75, r * 0.13, w * 0.7, color, { p: [Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, 0], r: [0, 0, a] }); }
  return mesh(b, metal);
}

const builders = [
  // 00 University: a blackboard drawing a Fourier series, books, a lamp
  g => {
    const b = new Builder();
    b.box(4.9, 2.7, 0.12, WOOD, { p: [0, 2, -1.3] }).box(0.12, 3.3, 0.12, WOOD, { p: [-2.2, 1.65, -1.42] }).box(0.12, 3.3, 0.12, WOOD, { p: [2.2, 1.65, -1.42] });
    b.box(4.6, 0.08, 0.2, WOOD, { p: [0, 0.75, -1.18] });
    table(b, 1.5, 0.7, 1.9, 0.9, -0.2);
    ['#7b3a2c', '#33524e', '#a9853f', '#5b4a6b', '#8d8468'].forEach((c, i) => b.box(0.62 - i * 0.04, 0.1, 0.44, c, { p: [1.15, 0.9 + i * 0.1, 0.75], r: [0, i * 0.3, 0] }));
    b.cyl(0.03, 0.03, 0.6, BRASS, { p: [2, 1.14, 0.55] }).cyl(0.08, 0.24, 0.2, BRASS, { p: [1.95, 1.5, 0.6], r: [0, 0, -0.3] }).ball(0.09, '#ffd59a', { p: [1.93, 1.4, 0.6], glow: 6 });
    for (let i = 0; i < 3; i++) { table(b, -2.4 + i * 1.3, 1.5 + (i % 2) * 0.3, 0.9, 0.5); b.box(0.8, 0.07, 0.3, WOOD, { p: [-2.4 + i * 1.3, 0.45, 2.1 + (i % 2) * 0.3] }); }
    g.add(mesh(b));
    const tex = label((c, w, h) => {
      c.fillStyle = '#1d2f29'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(220,230,215,${Math.random() * 0.035})`; c.fillRect(Math.random() * w, Math.random() * h, 260, 30); }
      c.fillStyle = 'rgba(232,232,215,.85)'; c.font = 'italic 38px Georgia, serif';
      ['f(x) = a₀/2 + Σ (aₙ cos nx + bₙ sin nx)', '∇f = 0', 'A = U Σ Vᵀ', 'xₙ₊₁ = xₙ − f(xₙ) / f′(xₙ)', '|x| < ε'].forEach((s, i) => c.fillText(s, [40, 760, 700, 40, 800][i], [64, 150, 240, 470, 470][i]));
    }, 1024, 512);
    const board = new T.Mesh(new T.PlaneGeometry(4.6, 2.4), new T.MeshStandardMaterial({ map: tex, roughness: 1 })); board.position.set(0, 2, -1.23); board.receiveShadow = true; g.add(board);
    const N = 420, pos = new Float32Array(N * 3), lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(pos, 3));
    const line = new T.Line(lg, new T.LineBasicMaterial({ color: new T.Color('#fff1c9').multiplyScalar(1.7) })); line.frustumCulled = false; g.add(line);
    const dot = new T.Mesh(new T.SphereGeometry(0.045, 8, 8), glow('#ffd08a', 5)); g.add(dot);
    return t => {
      const k = 1 + 2 * (Math.floor(t / 6) % 4), pr = (t % 6) / 5;
      for (let i = 0; i < N; i++) { const x = i / N; let y = 0; for (let n = 1; n <= k; n += 2) y += Math.sin(n * x * TAU * 1.5) / n; pos.set([lerp(-2, 1, x), 1.93 + y * 0.42, -1.2], i * 3); }
      const n = Math.floor(clamp(pr) * N); lg.setDrawRange(0, n); lg.attributes.position.needsUpdate = true;
      const j = Math.max(0, n - 1) * 3; dot.position.set(pos[j], pos[j + 1], pos[j + 2]);
    };
  },
  // 01 Mines: raw ore leaves the heap and lands sorted in a grid
  g => {
    const b = new Builder(), ore = ['#ffb347', '#e8794a', '#6fc3b2', '#e9d8a6'];
    for (let i = 0; i < 24; i++) { const s = 0.35 + rand(i) * 0.6; b.add(new T.DodecahedronGeometry(s), i % 3 ? '#5a554a' : '#6e6350', { p: [-2.2 + (rand(i + 5) - 0.5) * 2.2, s * 0.4 + rand(i + 9) * 0.8 * (i % 2), -0.4 + (rand(i + 3) - 0.5) * 2], r: [i, i * 2, 0] }); }
    for (const z of [-1.9, 0.9]) { b.box(0.26, 3.5, 0.26, WOOD, { p: [-3.2, 1.75, z] }).box(0.26, 3.5, 0.26, WOOD, { p: [0, 1.75, z] }).box(3.8, 0.28, 0.28, WOOD, { p: [-1.6, 3.5, z] }).bar([-3.1, 2.6, z], [-2.3, 3.4, z], 0.08, WOOD).bar([-0.1, 2.6, z], [-0.9, 3.4, z], 0.08, WOOD); }
    for (const z of [1.55, 2.15]) b.box(6.4, 0.07, 0.07, IRON, { p: [0, 0.09, z] });
    for (let i = 0; i < 9; i++) b.box(0.18, 0.05, 1, WOOD, { p: [-3 + i * 0.75, 0.04, 1.85] });
    b.box(2.7, 0.12, 2, IRON, { p: [1.9, 0.5, -0.6] }); for (const x of [0.7, 3.1]) b.box(0.1, 0.5, 1.8, IRON, { p: [x, 0.25, -0.6] });
    b.ball(0.12, '#ffbe7a', { p: [-1.6, 3.1, 0.9], glow: 6 }).bar([-1.6, 3.2, 0.9], [-1.6, 3.5, 0.9], 0.02, IRON);
    g.add(mesh(b));
    const c = new Builder(); c.cyl(0.62, 0.45, 0.62, RUST, { p: [0, 0.65, 0], s: [1.15, 1, 0.75], r: [0, Math.PI / 4, 0] }, 4);
    for (const [x, z] of [[-0.35, 0.3], [0.35, 0.3], [-0.35, -0.3], [0.35, -0.3]]) c.cyl(0.15, 0.15, 0.07, IRON, { p: [x, 0.25, z], r: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 9; i++) c.box(0.2, 0.2, 0.2, ore[i % 4], { p: [(rand(i) - 0.5) * 0.7, 0.98 + rand(i + 2) * 0.12, (rand(i + 4) - 0.5) * 0.45], r: [i, i, 0], glow: 0.9 });
    const cart = mesh(c); g.add(cart);
    const n = 60, m = swarm(new T.BoxGeometry(0.2, 0.2, 0.2), new T.MeshStandardMaterial({ roughness: 0.4, emissive: '#fff', emissiveIntensity: 0.12 }), n, g), col = new T.Color();
    for (let i = 0; i < n; i++) m.setColorAt(i, col.set(ore[Math.floor(i % 20 / 5)]).multiplyScalar(1.5));
    return t => {
      cart.position.set(Math.sin(t * 0.45) * 2.3, 0.05, 1.85);
      for (let i = 0; i < n; i++) {
        const c = (t * 0.09 + 1 - i / n * 0.55) % 1, k = ease(clamp(c / 0.22)), out = ease((c - 0.92) / 0.08);
        const col = i % 10, row = Math.floor(i % 20 / 10), lay = Math.floor(i / 20);
        const x0 = -2.2 + (rand(i) - 0.5) * 1.6, z0 = -0.4 + (rand(i + 30) - 0.5) * 1.5;
        put(m, i, lerp(x0, 0.8 + col * 0.245, k), lerp(0.9 + rand(i + 60) * 0.5, 0.68 + lay * 0.23, k) + Math.sin(k * Math.PI) * 1.9, lerp(z0, -0.95 + row * 0.7, k), 1 - out, (1 - k) * (i + t), (1 - k) * i, 0);
      }
      m.instanceMatrix.needsUpdate = true;
    };
  },
  // 02 Housing: a scale model of a district being scanned
  g => {
    const b = new Builder(); b.box(5.8, 0.3, 3.6, '#5d6357', { p: [0, 0.65, 0] }).box(5.4, 0.5, 3.2, WOOD, { p: [0, 0.25, 0] });
    for (let i = 0; i < 5; i++) b.box(0.05, 0.012, 3.5, BONE, { p: [-2.35 + i * 1.18, 0.81, 0] });
    for (let i = 0; i < 4; i++) b.box(5.7, 0.012, 0.05, BONE, { p: [0, 0.81, -1.4 + i * 0.94] });
    g.add(mesh(b));
    const towers = [];
    for (let i = 0; i < 20; i++) {
      const x = i % 5, z = Math.floor(i / 5), h = 0.5 + rand(i + 3) * 1.5, w = 0.58 + rand(i) * 0.16, q = new Builder(), col = ['#a08a6c', '#8a5b45', '#7f8a78', '#b5a583'][i % 4];
      q.box(w, h, w * 0.85, col, { p: [0, h / 2, 0] });
      if (i % 3) q.cyl(0.02, w * 0.72, 0.32, '#7b3f30', { p: [0, h + 0.16, 0], r: [0, Math.PI / 4, 0], s: [1, 1, 0.9] }, 4); else q.box(w * 0.4, 0.14, w * 0.3, IRON, { p: [0.05, h + 0.07, 0] });
      for (let f = 0; f < Math.floor(h / 0.26); f++) for (let k = 0; k < 3; k++) { const on = rand(i * 31 + f * 7 + k) > 0.35; q.box(0.1, 0.13, 0.02, on ? '#ffc070' : '#2b2f2b', { p: [(k - 1) * w * 0.29, 0.18 + f * 0.26, w * 0.425], glow: on ? 2.6 : 0 }); }
      const m = mesh(q); m.position.set(-2.35 + x * 1.18, 0.8, -1.4 + z * 0.94); m.userData.x = m.position.x; g.add(m); towers.push(m);
    }
    const scan = new T.Mesh(new T.PlaneGeometry(3.6, 2.7), new T.MeshBasicMaterial({ color: '#ffb45e', transparent: true, opacity: 0.2, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false })); scan.rotation.y = Math.PI / 2; scan.position.y = 2.1; g.add(scan);
    const edge = new T.Mesh(new T.BoxGeometry(0.03, 0.03, 3.6), glow('#ffb45e', 4)); g.add(edge);
    const pins = [2, 8, 11, 19].map(i => { const q = new Builder(); q.ball(0.16, '#ff7a45', { p: [0, 0.35, 0], glow: 1.8 }).cyl(0.13, 0.005, 0.32, '#ff7a45', { p: [0, 0.12, 0], glow: 1.8 }); const m = mesh(q); m.userData.t = towers[i]; g.add(m); return m; });
    return t => {
      const sx = Math.sin(t * 0.5) * 2.9; scan.position.x = edge.position.x = sx; edge.position.y = 0.84;
      towers.forEach(m => { const d = m.userData.x - sx; m.scale.y = 1 + Math.exp(-d * d * 3) * 0.35; });
      pins.forEach((p, i) => { const m = p.userData.t; m.geometry.boundingBox || m.geometry.computeBoundingBox(); p.position.set(m.position.x, 0.95 + m.geometry.boundingBox.max.y * m.scale.y + Math.abs(Math.sin(t * 2 + i)) * 0.14, m.position.z); p.rotation.y = t; });
    };
  },
  // 03 Mechanical: the generator, and traffic routed to the models
  g => {
    const b = new Builder();
    b.box(3, 0.4, 2, IRON, { p: [-1.7, 0.2, -0.5] }).cyl(1.25, 1.25, 1.7, '#5f6f63', { p: [-1.7, 1.65, -0.8], r: [Math.PI / 2, 0, 0] }, 28);
    for (const z of [-1.6, 0.02]) b.add(new T.TorusGeometry(1.28, 0.11, 8, 32), RUST, { p: [-1.7, 1.65, z] });
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; b.ball(0.05, BRASS, { p: [-1.7 + Math.cos(a) * 1.28, 1.65 + Math.sin(a) * 1.28, 0.12] }, 6); }
    for (let i = 0; i < 3; i++) {
      const y = 0.75 + i * 1.1; b.box(1, 0.85, 0.9, '#3f4a45', { p: [2.8, y, -0.4] }).box(0.7, 0.07, 0.02, ['#ffb45e', '#7fe0c0', '#ff7d5a'][i], { p: [2.8, y + 0.22, 0.06], glow: 3 });
      for (let k = 0; k < 4; k++) b.box(0.6, 0.035, 0.02, '#1d211e', { p: [2.8, y + 0.02 - k * 0.09, 0.06] });
      b.bar([1.1, 1.85, -0.3], [2.3, y, -0.3], 0.1, RUST);
    }
    b.bar([-0.5, 1.85, -0.3], [1.1, 1.85, -0.3], 0.14, RUST).ball(0.26, BRASS, { p: [1.1, 1.85, -0.3] });
    b.bar([-2.8, 2.6, -1], [-2.8, 4.6, -1], 0.13, RUST).bar([-2.2, 2.8, -1.2], [-2.2, 4.9, -1.2], 0.1, IRON);
    g.add(mesh(b, metal));
    const rotor = gear(0.98, 16, 0.2, BRASS); rotor.position.set(-1.7, 1.65, 0.2); g.add(rotor);
    const g2 = gear(0.5, 9, 0.18, RUST); g2.position.set(-0.28, 0.95, 0.24); g.add(g2);
    const g3 = gear(0.34, 7, 0.18, IRON); g3.position.set(0.42, 0.45, 0.24); g.add(g3);
    const core = new T.Mesh(new T.SphereGeometry(0.2, 12, 12), glow('#ff7a2c', 2.6)); core.position.set(-1.7, 1.65, 0.34); g.add(core);
    const n = 24, p = swarm(new T.SphereGeometry(0.085, 8, 8), glow('#ffb060', 1.9), n, g), ns = 12;
    const steam = swarm(new T.SphereGeometry(0.3, 8, 6), new T.MeshBasicMaterial({ color: '#8c9a90', transparent: true, opacity: 0.09, depthWrite: false }), ns, g); steam.castShadow = false;
    return t => {
      rotor.rotation.z = t * 1.1; g2.rotation.z = -t * 1.1 * 16 / 9; g3.rotation.z = t * 1.1 * 16 / 7;
      core.scale.setScalar(1 + Math.sin(t * 9) * 0.12);
      for (let i = 0; i < n; i++) {
        const k = (t * 0.32 + i / n) % 1, y = 0.75 + (i % 3) * 1.1;
        k < 0.55 ? put(p, i, lerp(-0.5, 1.1, k / 0.55), 2.03, -0.12) : put(p, i, lerp(1.1, 2.3, (k - 0.55) / 0.45), lerp(2.05, y + 0.12, (k - 0.55) / 0.45), -0.1);
      }
      for (let i = 0; i < ns; i++) { const k = (t * 0.22 + i / ns) % 1; put(steam, i, (i % 2 ? -2.8 : -2.2) + Math.sin(i + t * 0.6) * k * 0.5, 4.6 + k * 2.4, -1, 0.4 + k * 2.2 * (1 - k * 0.3)); }
      p.instanceMatrix.needsUpdate = steam.instanceMatrix.needsUpdate = true;
    };
  },
  // 04 Records: filing wall with sliding drawers and flying ledgers
  g => {
    const b = new Builder(); b.box(5.9, 3.5, 0.7, '#4f5a4c', { p: [0, 1.75, -1.6] }).box(6.1, 0.14, 0.9, WOOD, { p: [0, 3.55, -1.6] });
    table(b, 0.6, 1, 2.4, 1); b.box(0.5, 0.05, 0.7, BONE, { p: [0.2, 0.87, 1], r: [0, 0.2, 0] }).box(0.5, 0.05, 0.7, BONE, { p: [0.75, 0.87, 1], r: [0, 0.1, 0] });
    b.box(0.5, 0.36, 0.45, IRON, { p: [1.4, 1, 0.95] }).cyl(0.03, 0.03, 0.5, BRASS, { p: [-0.3, 1.1, 0.8] }).cyl(0.16, 0.2, 0.14, '#2f6a50', { p: [-0.3, 1.36, 0.85], r: [Math.PI / 2, 0, Math.PI / 2], s: [1, 3, 1] }).ball(0.08, '#ffe0a0', { p: [-0.3, 1.28, 0.88], glow: 6 });
    b.ladder(-2.1, 0, -0.95, 3.5, WOOD);
    g.add(mesh(b));
    const q = new Builder(); q.box(0.62, 0.42, 0.62, '#6f7a63', { p: [0, 0, 0] }).box(0.54, 0.34, 0.02, '#7d876c', { p: [0, 0, 0.32] }).box(0.2, 0.1, 0.03, BONE, { p: [0, 0.07, 0.33] }).box(0.2, 0.04, 0.06, BRASS, { p: [0, -0.08, 0.35] }).box(0.5, 0.1, 0.5, BONE, { p: [0, 0.2, 0] });
    const n = 56, d = swarm(q.build(), prop, n, g); d.receiveShadow = true;
    const np = 44, paper = swarm(new T.PlaneGeometry(0.3, 0.4), new T.MeshStandardMaterial({ color: '#9c9172', side: T.DoubleSide, roughness: 1, emissive: '#e4d8b4', emissiveIntensity: 0.06 }), np, g);
    return t => {
      for (let i = 0; i < n; i++) put(d, i, -2.52 + (i % 8) * 0.72, 0.32 + Math.floor(i / 8) * 0.48, -1.52 + 0.55 * ease(Math.sin(t * 0.7 + rand(i) * 40) * 3 - 2));
      for (let i = 0; i < np; i++) { const k = (t * 0.055 + i / np) % 1, a = k * TAU * 2.5 + i, r = 0.7 + k * 2; put(paper, i, 0.4 + Math.cos(a) * r, 0.95 + k * 4, 0.6 + Math.sin(a) * r * 0.7, Math.min(1, k * 12, (1 - k) * 8), a + t, a * 1.3, t * 0.7 + i); }
      d.instanceMatrix.needsUpdate = paper.instanceMatrix.needsUpdate = true;
    };
  },
  // 05 The Gate: a round door that checks everyone who passes
  g => {
    const b = new Builder(); b.add(new T.TorusGeometry(2, 0.34, 10, 48), '#6a6f66', { p: [0, 2.05, -1] }).add(new T.TorusGeometry(2.36, 0.1, 8, 48), RUST, { p: [0, 2.05, -0.85] });
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; b.cyl(0.07, 0.07, 0.12, BRASS, { p: [Math.cos(a) * 2, 2.05 + Math.sin(a) * 2, -0.64], r: [Math.PI / 2, 0, 0] }, 6); }
    b.box(5.4, 0.3, 1.6, IRON, { p: [0, 0.1, -0.8] });
    for (const x of [-2.9, 2.9]) b.box(0.6, 1.3, 0.6, '#5b625a', { p: [x, 0.65, 0.7] }).box(0.44, 0.3, 0.03, '#8ae0ff', { p: [x, 1.02, 1.01], glow: 2 });
    for (let i = 0; i < 6; i++) b.box(0.42, 0.015, 0.8, i % 2 ? '#c9a13d' : '#22241f', { p: [-1.05 + i * 0.42, 0.02, 1.7], r: [0, 0.5, 0] });
    g.add(mesh(b, metal));
    const half = s => { const q = new Builder(); q.add(new T.CylinderGeometry(1.78, 1.78, 0.22, 24, 1, false, s > 0 ? 0 : Math.PI, Math.PI), '#7c7f72', { r: [Math.PI / 2, 0, 0] }); for (let i = -1; i < 2; i++) q.box(0.9, 0.14, 0.12, RUST, { p: [s * 0.65, i * 0.75, 0.14] }); q.box(0.05, 3.4, 0.24, IRON, { p: [s * 0.03, 0, 0] }); const m = mesh(q, metal); m.position.set(0, 2.05, -1.05); g.add(m); return m; };
    const l = half(-1), r = half(1);
    const portal = new T.Mesh(new T.CircleGeometry(1.76, 40), new T.MeshBasicMaterial({ color: new T.Color('#ffe3b0').multiplyScalar(1.7) })); portal.position.set(0, 2.05, -1.3); g.add(portal);
    const lamp = new T.Mesh(new T.SphereGeometry(0.16, 12, 12), new T.MeshBasicMaterial()); lamp.position.set(0, 4.65, -0.8); g.add(lamp);
    const beam = new T.Mesh(new T.PlaneGeometry(5.2, 0.025), glow('#7fdcff', 5)); beam.position.z = 0.7; g.add(beam);
    const fan = new T.Mesh(new T.PlaneGeometry(5.2, 0.7), new T.MeshBasicMaterial({ color: '#4fc8ff', transparent: true, opacity: 0.09, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); fan.position.z = 0.7; g.add(fan);
    const red = new T.Color('#ff4a30').multiplyScalar(4), green = new T.Color('#5dffa0').multiplyScalar(3);
    return t => {
      const c = t % 9, open = ease((c - 3.4) / 1.4) * (1 - ease((c - 7.3) / 1.4));
      l.position.x = -open * 1.72; r.position.x = open * 1.72; l.scale.x = r.scale.x = 1 - open * 0.72;
      beam.visible = fan.visible = c < 3.3; beam.position.y = 1.25 + Math.sin(c * 2.9) * 1.05; fan.position.y = beam.position.y + 0.35;
      lamp.material.color.copy(c > 3.2 && c < 7.6 ? green : red);
    };
  },
  // 06 The Farm: rows that grow from bare soil
  g => {
    const b = new Builder();
    for (let r = 0; r < 3; r++) { const y = 0.55 + r * 0.32, z = 1.3 - r * 1.15; b.box(5.6, 0.36, 0.8, WOOD, { p: [0, y - 0.2, z] }).box(5.4, 0.08, 0.66, '#33251a', { p: [0, y, z] }); for (const x of [-2.6, 2.6]) b.box(0.1, y, 0.7, IRON, { p: [x, y / 2, z] }); }
    for (const x of [-3, 3]) b.bar([x, 0, -1.5], [x, 3.3, -1.5], 0.06, IRON).bar([x, 0, 1.8], [x, 2.9, 1.8], 0.06, IRON).bar([x, 3.3, -1.5], [x, 2.9, 1.8], 0.06, IRON);
    for (const [y, z] of [[3.3, -1.5], [2.9, 1.8]]) b.bar([-3, y, z], [3, y, z], 0.06, IRON);
    for (let i = 0; i < 3; i++) b.box(4.8, 0.06, 0.12, '#ffd9ec', { p: [0, 2.95 - i * 0.02, -1.1 + i * 1.1], glow: 3 }).box(4.9, 0.1, 0.26, IRON, { p: [0, 3.03 - i * 0.02, -1.1 + i * 1.1] });
    g.add(mesh(b));
    const gl = new T.Mesh(new T.PlaneGeometry(6, 3.3), glass); gl.position.set(0, 1.65, -1.5); g.add(gl);
    const lf = new Builder(); lf.cyl(0.02, 0.03, 0.6, '#5b7d3a', { p: [0, 0.3, 0] }, 5);
    for (let i = 0; i < 7; i++) { const a = i * 2.4; lf.ball(0.17, i % 2 ? '#6fa045' : '#8cba54', { p: [Math.cos(a) * 0.15, 0.24 + i * 0.075, Math.sin(a) * 0.15], s: [1.25, 0.26, 0.6], r: [0, -a, 0.5] }, 7); }
    const n = 48, m = swarm(lf.build(), prop, n, g), fr = swarm(new T.SphereGeometry(0.085, 8, 8), new T.MeshStandardMaterial({ color: '#d8442e', roughness: 0.35, emissive: '#d8442e', emissiveIntensity: 0.35 }), n, g);
    return (t, p) => {
      for (let i = 0; i < n; i++) {
        const r = Math.floor(i / 16), x = -2.5 + (i % 16) * 0.333, y = 0.58 + r * 0.32, z = 1.3 - r * 1.15, k = ease(p * 2.4 - (i % 16) / 16 * 0.8 - r * 0.25), s = 0.08 + k * (0.95 + rand(i) * 0.4), sw = Math.sin(t * 1.3 + i) * 0.07;
        put(m, i, x, y, z, s, sw, i, sw); put(fr, i, x + 0.12, y + 0.42 * s, z + 0.16, i % 2 ? ease(k * 3 - 2) : 0);
      }
      m.instanceMatrix.needsUpdate = fr.instanceMatrix.needsUpdate = true;
    };
  },
  // 07 Waterworks: one tank drains into two
  g => {
    const tanks = [[-2.3, 0.95, 3, '#4fa8ff'], [0.95, 0.68, 2.2, '#59d0c0'], [2.65, 0.68, 2.2, '#8be070']], b = new Builder();
    for (const [x, r, h] of tanks) { b.cyl(r + 0.12, r + 0.16, 0.35, IRON, { p: [x, 0.18, -0.5] }, 28).cyl(r + 0.12, r + 0.1, 0.22, IRON, { p: [x, h + 0.45, -0.5] }, 28); for (const a of [0.6, 2.4, 4.2, 5.6]) b.bar([x + Math.cos(a) * (r + 0.06), 0.3, -0.5 + Math.sin(a) * (r + 0.06)], [x + Math.cos(a) * (r + 0.06), h + 0.4, -0.5 + Math.sin(a) * (r + 0.06)], 0.035, RUST); }
    b.bar([-2.3, 3.5, -0.5], [-2.3, 4, -0.5], 0.13, RUST).bar([-2.3, 4, -0.5], [2.65, 4, -0.5], 0.13, RUST).bar([0.95, 4, -0.5], [0.95, 2.6, -0.5], 0.11, RUST).bar([2.65, 4, -0.5], [2.65, 2.6, -0.5], 0.11, RUST);
    for (const x of [-2.3, 0.95, 2.65]) b.ball(0.2, BRASS, { p: [x, 4, -0.5] });
    g.add(mesh(b, metal));
    const fluid = tanks.map(([x, r, h, c]) => {
      const s = new T.Mesh(new T.CylinderGeometry(r, r, h, 28, 1, true), glass); s.position.set(x, 0.35 + h / 2, -0.5); g.add(s);
      const f = new T.Mesh(new T.CylinderGeometry(r - 0.06, r - 0.06, 1, 28).translate(0, 0.5, 0), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.55, roughness: 0.2, transparent: true, opacity: 0.88 })); f.position.set(x, 0.36, -0.5); g.add(f); return f;
    });
    const wheel = new T.Group(), wb = new Builder(); wb.add(new T.TorusGeometry(0.42, 0.05, 8, 28), '#b8432c'); for (let i = 0; i < 3; i++) wb.box(0.8, 0.05, 0.05, '#b8432c', { r: [0, 0, i * Math.PI / 3] }); wb.ball(0.09, BRASS); wheel.add(mesh(wb, metal)); wheel.position.set(-0.65, 4, -0.2); g.add(wheel);
    const n = 40, m = swarm(new T.BoxGeometry(0.13, 0.13, 0.13), glow('#9fdcff', 2.6), n, g), path = [[-2.3, 3.4], [-2.3, 4], [0, 4], [0, 2.4]];
    return t => {
      const k = 0.5 - 0.5 * Math.cos(t * 0.24); fluid[0].scale.y = lerp(2.7, 0.35, k); fluid[1].scale.y = lerp(0.2, 1.9, k); fluid[2].scale.y = lerp(0.2, 1.75, k); wheel.rotation.z = Math.sin(t * 0.24) * 5;
      for (let i = 0; i < n; i++) {
        const d = i % 2 ? 0.95 : 2.65, L = [0.6, d + 2.3, 1.6], tot = L[0] + L[1] + L[2]; let u = ((t * 0.17 + i / n) % 1) * tot, x, y;
        if (u < L[0]) { x = path[0][0]; y = 3.4 + u; } else if ((u -= L[0]) < L[1]) { x = -2.3 + u; y = 4; } else { x = d; y = 4 - (u - L[1]); }
        put(m, i, x + Math.sin(i + t * 3) * 0.03, y, -0.28, 1, t * 2 + i, i, 0);
      }
      m.instanceMatrix.needsUpdate = true;
    };
  },
  // 08 The Market: stalls, lanterns, and an assistant that knows the stock
  g => {
    const b = new Builder(), stripes = [['#a83f2d', BONE], ['#2f6660', BONE], ['#b98633', '#5b3a28']];
    stripes.forEach(([c1, c2], s) => {
      const x = -2.25 + s * 2.25, z = -0.7 - (s === 1 ? 0.4 : 0);
      table(b, x, z + 0.6, 1.8, 0.8); b.box(1.8, 0.65, 0.05, c1, { p: [x, 0.42, z + 0.98] });
      for (const dx of [-0.95, 0.95]) b.bar([x + dx, 0, z + 1], [x + dx, 2.35, z + 1], 0.04, WOOD).bar([x + dx, 0, z - 0.4], [x + dx, 2.9, z - 0.4], 0.04, WOOD);
      for (let i = 0; i < 8; i++) b.box(0.255, 0.04, 1.65, i % 2 ? c1 : c2, { p: [x - 0.89 + i * 0.254, 2.68, z + 0.36], r: [0.38, 0, 0] }).box(0.255, 0.2, 0.03, i % 2 ? c1 : c2, { p: [x - 0.89 + i * 0.254, 2.28, z + 1.13] });
    });
    // clothes rail, pomegranates, books
    b.bar([-3, 1.9, -0.6], [-1.5, 1.9, -0.6], 0.025, BRASS); ['#7b3140', '#d2b98a', '#28444c', '#8d5a7a', '#c8c2b0', '#4f5b38'].forEach((c, i) => b.box(0.17, 0.75, 0.36, c, { p: [-2.9 + i * 0.26, 1.48, -0.6] }));
    for (let i = 0; i < 16; i++) b.ball(0.11, i % 3 ? '#b3273a' : '#c9473a', { p: [-0.55 + (i % 6) * 0.21, 0.94 + (i > 11 ? 0.16 : 0), -0.62 + Math.floor((i % 12) / 6) * 0.22] }, 8);
    for (let i = 0; i < 9; i++) b.box(0.12, 0.4 + rand(i) * 0.14, 0.32, ['#6c2b26', '#25484a', '#b18a45', '#594569'][i % 4], { p: [1.6 + i * 0.145, 1.06, -0.1] });
    g.add(mesh(b));
    const lc = ['#ffb347', '#ff7a4a', '#ffd98a', '#7fe0c8'], lanterns = [];
    for (let i = 0; i < 13; i++) { const q = new Builder(); q.ball(0.17, lc[i % 4], { s: [1, 1.2, 1], glow: 0.9 }, 10).cyl(0.07, 0.07, 0.05, BRASS, { p: [0, 0.2, 0] }).bar([0, 0.2, 0], [0, 0.42, 0], 0.01, IRON); const m = new T.Mesh(q.build(), prop); const u = i / 12 * 2 - 1; m.position.set(u * 3.4, 3 + u * u * 0.8, 1 - (i % 2) * 0.3); lanterns.push(m); g.add(m); }
    const bot = new T.Group(), q = new Builder(); q.ball(0.26, '#dcd3bb', {}, 16).add(new T.TorusGeometry(0.33, 0.035, 8, 28), BRASS, { r: [Math.PI / 2, 0, 0] }).ball(0.12, '#8ff0dc', { p: [0, 0, 0.18], glow: 4 }, 12); bot.add(mesh(q, metal));
    const cone = new T.Mesh(new T.ConeGeometry(0.55, 1.4, 20, 1, true).translate(0, -0.7, 0), new T.MeshBasicMaterial({ color: '#8ff0dc', transparent: true, opacity: 0.12, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); bot.add(cone); g.add(bot);
    return t => {
      const k = t * 0.16 % 3, s = Math.floor(k), f = ease((k - s) * 2.4 - 1.2), xs = [-2.25, 0, 2.25];
      bot.position.set(lerp(xs[s], xs[(s + 1) % 3], f), 2 + Math.sin(t * 2) * 0.07, 1.1); bot.rotation.set(0, Math.sin(t * 0.8) * 0.6, 0); cone.rotation.x = 0.35 + Math.sin(t * 1.6) * 0.15;
      lanterns.forEach((m, i) => { m.rotation.z = Math.sin(t * 1.1 + i) * 0.12; });
    };
  },
  // 09 Under construction: the crane, the welder, the gap in the stair
  g => {
    const b = new Builder();
    for (const x of [-3, 0, 3]) for (const z of [-0.4, 1.4]) b.bar([x, -13, z], [x, 3.4, z], 0.055, '#a58a4a');
    for (let y = -12; y < 4; y += 2.2) { for (const z of [-0.4, 1.4]) b.bar([-3, y, z], [3, y, z], 0.04, '#a58a4a').bar([-3, y, z], [0, y + 2.2, z], 0.03, '#a58a4a'); b.box(6, 0.07, 1.5, WOOD, { p: [0, y + 0.06, 0.5] }).ladder(y % 4.4 ? 1.2 : -1.6, y, 1.5, 2.3, '#a58a4a'); }
    g.add(mesh(b));
    return () => {};
  },
];

export const STATION_COLORS = ['#ffcf96', '#ffa652', '#ffc27d', '#ff9a5e', '#e8e0a8', '#bfe4ff', '#ffc4de', '#9fdcff', '#ffb56b', '#e4f1ee'];

export function buildStations(scene) {
  const deckMat = material('prop', { grime: 0.9 }), list = [];
  builders.forEach((make, i) => {
    const g = new T.Group(), a = i * TURN, last = i === builders.length - 1, r = last ? 8.6 : R.deck;
    g.position.set(r * Math.cos(a), i * H, r * Math.sin(a)); g.rotation.y = Math.PI / 2 - a;
    const inner = new T.Group(); g.add(inner);
    if (!last) {
      const d = new Builder(), w = 0.47;
      if (i) {
        d.arc({ r0: 4.76, r1: 11.6, a0: -w, a1: w, y0: -0.32, y1: 0, seg: 10 }, '#7f7c6c').arc({ r0: 11.6, r1: 11.75, a0: -w, a1: w, y0: -0.5, y1: 0.12, seg: 10 }, '#5f6f63');
        for (const s of [-0.36, 0, 0.36]) d.bar([5, -4, s * 4], [11.2 * Math.cos(s), -0.3, 11.2 * Math.sin(s)], 0.11, RUST);
        for (const s of [-w, w]) { for (let q = 5.6; q < 11.8; q += 1) d.bar([q * Math.cos(s), 0, q * Math.sin(s)], [q * Math.cos(s), 1, q * Math.sin(s)], 0.03, '#5f6f63'); d.bar([4.9 * Math.cos(s), 1, 4.9 * Math.sin(s)], [11.6 * Math.cos(s), 1, 11.6 * Math.sin(s)], 0.045, '#5f6f63'); }
        for (let k = 0; k < 7; k++) { const s = lerp(-w, w, (k + 0.5) / 7); d.box(0.05, 0.12, 0.5, '#ffb068', { p: [11.78 * Math.cos(s), -0.2, 11.78 * Math.sin(s)], r: [0, -s, 0], glow: 1.8 }); }
      } else d.arc({ r0: 4.9, r1: 11.6, a0: -w, a1: w, y0: -0.1, y1: 0.03, seg: 10 }, '#7f7c6c');
      const m = mesh(d, deckMat); m.rotation.y = -a; m.position.y = i * H; m.castShadow = false; scene.add(m);
      inner.position.z = 0.3;
    }
    const update = make(inner); scene.add(g); list.push({ group: g, update });
  });
  return (L, t, grow) => list.forEach((s, i) => { const near = Math.abs(L - i) < 1.15; s.group.visible = near || (i === 9 && L > 7); if (s.group.visible) s.update(t, i === 6 ? grow : 1); });
}
