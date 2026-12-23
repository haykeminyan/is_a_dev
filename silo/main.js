import * as T from '../vendor/three.bundle.js';
import { U, H, TURN, TOP, STEPS, FH, R, clamp, lerp, smooth, angleAt, material } from './kit.js';
import { buildShaft, growingStair, personGeometry } from './shaft.js';
import { buildStations, STATION_COLORS } from './stations.js';
import { setSound } from './sound.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sections = $$('.stop'), levels = $$('.level');

/* ---------- the page works on its own; the shaft is drawn behind it ---------- */

const weeks = Math.max(1, Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 6048e5));
$('#weeks').textContent = weeks;

const rail = $('#rail');
levels.forEach((s, i) => {
  const a = document.createElement('a');
  a.href = `#${s.id}`; a.dataset.i = i + 1;
  a.innerHTML = `<span>${$('.dept', s).textContent}</span><b>${String(i).padStart(2, '0')}</b>`;
  rail.prepend(a);
});
const links = $$('a', rail).reverse();

// Position on the climb: 0 is the opening view, n + 1 is level n.
// Each section holds the camera while its panel is pinned, then hands over.
let tops = [], vh = 1;
const measure = () => { vh = innerHeight; tops = sections.map(s => [s.offsetTop, s.offsetHeight]); };
function scrollState() {
  const y = scrollY;
  let i = tops.findIndex(([t, h]) => y < t + h); if (i < 0) i = tops.length - 1;
  const [t, h] = tops[i], hold = Math.max(1, h - vh), q = (y - t) / hold;
  const k = q <= 1 ? 0 : clamp((y - t - hold) / vh);
  return { s: Math.min(i + k * k * k * (k * (k * 6 - 15) + 10), tops.length - 1), hold: clamp(q), i };
}

function goTo(i) { const [t, h] = tops[clamp(i, 0, tops.length - 1)]; scrollTo({ top: t + (h - vh) * (i ? 0.45 : 0), behavior: calm ? 'auto' : 'smooth' }); }
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const i = sections.findIndex(s => '#' + s.id === a.hash); if (i < 0) return;
  e.preventDefault(); stopAuto(); goTo(i); history.replaceState(null, '', a.hash);
});
addEventListener('keydown', e => {
  if (e.target.closest('input, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  const d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
  if (d) { e.preventDefault(); stopAuto(); goTo(scrollState().i + d); }
});

const autoBtn = $('#auto'); let auto = false, autoY = 0;
function stopAuto() { auto = false; autoBtn.setAttribute('aria-pressed', 'false'); autoBtn.textContent = 'Climb for me'; }
autoBtn.addEventListener('click', () => {
  if (auto) return stopAuto();
  auto = true; autoY = scrollY; autoBtn.setAttribute('aria-pressed', 'true'); autoBtn.textContent = 'Stop climbing';
  if (scrollY > document.documentElement.scrollHeight - vh * 1.5) { autoY = 0; scrollTo(0, 0); }
});
for (const ev of ['wheel', 'touchstart']) addEventListener(ev, () => auto && stopAuto(), { passive: true });

const soundBtn = $('#sound');
soundBtn.addEventListener('click', () => { const on = soundBtn.getAttribute('aria-pressed') !== 'true'; soundBtn.setAttribute('aria-pressed', on); soundBtn.textContent = on ? 'Sound on' : 'Sound off'; setSound(on); });

let shown = -1;
const stepsEl = $('#steps');
function updatePage(s) {
  const i = Math.round(s);
  if (i !== shown) {
    shown = i;
    sections.forEach((x, k) => x.classList.toggle('on', k === i));
    links.forEach((a, k) => { a.classList.toggle('on', k + 1 === i); k + 1 === i ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'); });
    document.documentElement.style.setProperty('--lamp', STATION_COLORS[Math.max(0, i - 1)]);
  }
  rail.style.setProperty('--at', clamp((s - 1) / (levels.length - 1)));
  stepsEl.textContent = Math.round(clamp(s - 1, 0, TOP) * STEPS + clamp(s - 1 - TOP) * weeks);
}
measure(); addEventListener('resize', measure); addEventListener('load', measure);
document.fonts.ready.then(measure);

/* ---------- the shaft ---------- */

const Grade = {
  uniforms: { tDiffuse: { value: null }, uTime: U.uTime, uAspect: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453); }
    void main(){ vec2 c = vUv - .5; float d = dot(c, c);
      vec3 k = vec3(texture2D(tDiffuse, vUv - c * d * .012).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + c * d * .012).b);
      float l = dot(k, vec3(.3, .59, .11));
      k = mix(k, k * vec3(.86, 1.03, .98), smoothstep(.5, .0, l) * .8);
      k *= 1. - d * 1.15; k += (h(gl_FragCoord.xy) - .5) * .035;
      gl_FragColor = vec4(k, 1.); }`,
};
// Air colour from the bottom of the shaft to the daylight at the top.
const AIR = ['#0d100d', '#14100b', '#15130f', '#160f0b', '#10150f', '#0c1417', '#141215', '#0b1418', '#17120d', '#3b4a49'].map(c => new T.Color(c));

async function start() {
  await document.fonts.load('800 60px "Big Shoulders Stencil"').catch(() => {});
  const canvas = $('#shaft'), touch = matchMedia('(pointer: coarse)').matches, low = touch || innerWidth < 800;
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance', antialias: false });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = !low; renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(46, 1, 0.3, 260);
  scene.fog = new T.FogExp2(AIR[0].clone(), 0.0165); scene.background = scene.fog.color;

  const shaft = buildShaft(scene, levels.map(l => $('.dept', l).textContent), low);
  const stations = buildStations(scene);
  const grow = growingStair(weeks); scene.add(grow.mesh);

  const hemi = new T.HemisphereLight('#a9c2b8', '#3a2c1f', 0.5); scene.add(hemi);
  const spot = new T.SpotLight('#fff', 260, 30, 0.72, 0.6, 1.7); spot.castShadow = !low;
  spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.002; spot.shadow.normalBias = 0.03; spot.shadow.camera.near = 2; scene.add(spot, spot.target);
  const fill = new T.PointLight('#9fc0b4', 22, 24, 1.6); scene.add(fill);

  // The climber.
  const me = new T.Group(), geo = personGeometry(true), body = new T.Mesh(geo, material('prop', { walk: true, grime: 0.15 }));
  geo.setAttribute('phase', new T.BufferAttribute(new Float32Array(geo.attributes.position.count), 1));
  const col = geo.attributes.color; for (let i = 0; i < col.count; i++) if (col.getX(i) > 0.7) col.setXYZ(i, 0.82, 0.27, 0.06); // jacket
  body.scale.setScalar(1.12); body.castShadow = true;
  const lantern = new T.Mesh(new T.SphereGeometry(0.1, 10, 10), new T.MeshBasicMaterial({ color: new T.Color('#ffc27a').multiplyScalar(3) })); lantern.position.set(0.42, 0.78, 0.18);
  const lampLight = new T.PointLight('#ffae5c', 3.5, 8, 1.6); lampLight.position.copy(lantern.position);
  me.add(body, lantern, lampLight); scene.add(me);

  // Crane, cable and welding sparks at the end of the stair.
  const da = TURN / STEPS, dy = H / STEPS, endA = TOP * TURN + weeks * da, endY = TOP * H + weeks * dy;
  const iron = new T.MeshStandardMaterial({ color: '#b48a3a', roughness: 0.6 }), crane = new T.Group();
  const beam = (w, h, d, x, y, z, rz = 0) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), iron); m.position.set(x, y, z); m.rotation.z = rz; crane.add(m); };
  for (const z of [-0.35, 0.35]) { beam(11, 0.12, 0.12, 2.5, 0, z); beam(11, 0.12, 0.12, 2.5, 0.9, z); for (let i = 0; i < 10; i++) beam(1.45, 0.07, 0.07, -2.4 + i * 1.08, 0.45, z, i % 2 ? 0.68 : -0.68); }
  beam(0.9, 5, 0.9, 0, -2.4, 0); beam(1.4, 1.2, 1.2, -2.2, 0.2, 0);
  crane.position.set(0, Math.max(TOP * H + 15.5, endY + 9), 0); scene.add(crane);
  const step = new T.Mesh(new T.BoxGeometry(2.6, 0.22, 0.42), new T.MeshStandardMaterial({ color: '#8c8872', roughness: 0.9 })); scene.add(step);
  const cable = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 1, 5).translate(0, 0.5, 0), new T.MeshStandardMaterial({ color: '#222' })); scene.add(cable);
  const NS = 150, sp = new Float32Array(NS * 3), sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3));
  const sparks = new T.Points(sg, new T.PointsMaterial({ color: new T.Color('#ffd9a0').multiplyScalar(5), size: 0.07, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); sparks.frustumCulled = false; scene.add(sparks);
  const weld = new T.PointLight('#bfe0ff', 0, 16, 1.6); scene.add(weld);
  function build(t) {
    const c = t % 7, down = smooth(0.4, 3.4, c), gone = smooth(6.3, 6.9, c), hx = 3.3 * Math.cos(endA + da / 2), hz = 3.3 * Math.sin(endA + da / 2);
    const swing = (1 - down) * 0.5; crane.rotation.y = -(endA + da / 2) + swing;
    const a = endA + da / 2 - swing, y = lerp(crane.position.y - 1.6, endY + dy / 2, down);
    step.position.set(3.3 * Math.cos(a), y, 3.3 * Math.sin(a)); step.rotation.y = -a + (1 - down) * Math.sin(t * 1.5) * 0.4; step.scale.setScalar(1 - gone || 0.001);
    cable.position.copy(step.position); cable.scale.y = Math.max(0.01, crane.position.y - y);
    const on = c > 3.5 && c < 6.2; sparks.visible = on; weld.intensity = on ? 10 + 26 * Math.random() : 0; weld.position.set(hx * 1.3, endY + 0.6, hz * 1.3);
    if (on) for (let i = 0; i < NS; i++) {
      const q = (t * 1.6 + i / NS) % 1, r1 = Math.sin(i * 12.9) * 1.7, r2 = Math.sin(i * 78.2) * 1.7, side = i % 2 ? 1.3 : 0.75;
      sp.set([hx * side + r1 * q, endY + 0.2 + (1.6 + (i % 7) * 0.2) * q - 5 * q * q, hz * side + r2 * q], i * 3);
    }
    sg.attributes.position.needsUpdate = true;
  }

  const target = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: low ? 2 : 4 });
  const composer = new T.EffectComposer(renderer, target), bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), 0.5, 0.65, 1);
  composer.addPass(new T.RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new T.OutputPass()); composer.addPass(new T.ShaderPass(Grade));

  let W = 1, HH = 1, wide = true, dpr = Math.min(devicePixelRatio, low ? 1.5 : 1.75);
  const resize = () => {
    W = canvas.clientWidth || innerWidth; HH = canvas.clientHeight || innerHeight; wide = W > 820 && W > HH;
    renderer.setPixelRatio(dpr); renderer.setSize(W, HH, false); composer.setPixelRatio(dpr); composer.setSize(W, HH); camera.aspect = W / HH;
  };
  resize(); addEventListener('resize', resize);

  // Grab the shaft and spin it.
  let yaw = 0, vel = 0, drag = null, mx = 0, my = 0, px = 0, py = 0;
  addEventListener('pointerdown', e => { if (e.button || e.target.closest('a, button, .copy')) return; drag = e.clientX; document.body.classList.add('drag'); });
  addEventListener('pointermove', e => {
    if (drag !== null) { vel = (e.clientX - drag) * 0.0045; yaw += vel; drag = e.clientX; }
    else if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }
  });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { drag = null; document.body.classList.remove('drag'); });

  const pos = new T.Vector3(), look = new T.Vector3(), a3 = new T.Vector3(), b3 = new T.Vector3(), tint = new T.Color(), c1 = new T.Color();
  let lastL = -1, stride = 0;
  function pose(s, hold, t, dt) {
    const L = s - 1, l = Math.max(0, L), f = l - Math.floor(l), mid = Math.sin(Math.PI * f), y = l * H;
    const hero = 1 - smooth(-1, 0, L), end = smooth(TOP + 0.35, TOP + 1, L);
    const ang = l * TURN + (hold - 0.5) * 0.24 * (1 - hero) + (calm ? 0 : Math.sin(t * 0.21) * 0.07) - yaw + px * 0.12 - hero * (2.1 - t * (calm ? 0 : 0.035));
    const rad = (wide ? 17.4 : 19.4) - mid * 2;
    pos.set(rad * Math.cos(ang), y + 3.5 - mid * 1.1 - py * 1.4, rad * Math.sin(ang)); look.set(0, y + 1.75 + mid * 2.4, 0);
    // Opening: standing at the bottom, looking up at everything still to climb.
    a3.set(18.4 * Math.cos(ang), 1.5 - py, 18.4 * Math.sin(ang)); const sw = wide ? 0 : 7; b3.set(-3 * Math.cos(ang) + sw * Math.sin(ang), wide ? 33 : 24, -3 * Math.sin(ang) - sw * Math.cos(ang));
    pos.lerp(a3, hero); look.lerp(b3, hero);
    // Ending: hanging over the open stair with the whole climb below.
    const e = endA - 0.35 + (hold - 0.5) * 0.7 + (calm ? 0 : Math.sin(t * 0.13) * 0.16) - yaw;
    a3.set(13.2 * Math.cos(e), endY + 9.5, 13.2 * Math.sin(e)); b3.set(0.6 * Math.cos(e), endY - 2.5, 0.6 * Math.sin(e));
    pos.lerp(a3, end); look.lerp(b3, end);
    camera.position.copy(pos); camera.fov = lerp(wide ? 46 : 58, wide ? 70 : 80, Math.max(hero, end * 0.55)); camera.lookAt(look);
    const k = 1 - hero;
    camera.setViewOffset(W, HH, wide ? -W * 0.17 * k : 0, wide ? 0 : HH * 0.2 * k, W, HH); camera.updateProjectionMatrix();

    // Climber follows the first spiral and steps out onto each deck.
    const cy = l <= TOP ? y : TOP * H + Math.min((l - TOP) * H, (weeks - 1) * dy), n = Math.min(TOP, Math.round(l)), out = 1 - smooth(0.0, 0.11, Math.abs(l - n));
    const ca = angleAt(cy), na = n * TURN; a3.set(3.6 * Math.cos(ca), cy + (out ? 0 : dy / 2), 3.6 * Math.sin(ca));
    b3.set(10.3 * Math.cos(na - 0.215), n * H, 10.3 * Math.sin(na - 0.215)); me.position.lerpVectors(a3, b3, out);
    const moved = L - lastL; stride += Math.min(Math.abs(moved) * 60, dt * 9); lastL = L;
    if (Math.abs(moved) > 1e-5) me.userData.dir = Math.sign(moved);
    const d = me.userData.dir || 1, ry = out > 0.5 ? Math.atan2(-Math.cos(na), -Math.sin(na)) + 0.5 : Math.atan2(-Math.sin(ca) * d, Math.cos(ca) * d);
    let dr = (ry - me.rotation.y) % (Math.PI * 2); if (dr > Math.PI) dr -= Math.PI * 2; if (dr < -Math.PI) dr += Math.PI * 2; me.rotation.y += dr * Math.min(1, dt * 8);
    const ph = geo.attributes.phase, want = stride - t * 6.5; ph.array.fill(want); ph.needsUpdate = true;

    // Light and air for this height.
    const i = Math.min(9, Math.floor(l)), j = Math.min(9, i + 1);
    scene.fog.color.lerpColors(AIR[i], AIR[j], l - i); scene.fog.density = lerp(0.0165, 0.0115, Math.max(end, hero * 0.8));
    const near = Math.round(l); tint.set(STATION_COLORS[i]).lerp(c1.set(STATION_COLORS[j]), l - i);
    const da2 = near * TURN + 0.12, power = smooth(near * H - 1, near * H + 4, U.uPower.value);
    spot.color.copy(tint); spot.intensity = 360 * (1 - smooth(0.12, 0.5, Math.abs(l - near))) * power * (near > TOP ? 0.3 : 1);
    spot.position.set(11.4 * Math.cos(da2 - 0.42), near * H + 8.6, 11.4 * Math.sin(da2 - 0.42)); spot.target.position.set(8.3 * Math.cos(near * TURN), near * H + 0.8, 8.3 * Math.sin(near * TURN));
    fill.position.set(13.5 * Math.cos(ang + 0.5), y + 4.5, 13.5 * Math.sin(ang + 0.5));
    hemi.intensity = lerp(0.42, 1.5, smooth(TOP - 1, TOP + 1, L)); U.uDay.value = smooth(TOP - 0.7, TOP + 1, L) * 0.5;

    const ys = lerp(lerp(y, 22, hero), endY - 6, end);
    shaft(t, camera, ys, tint, renderer.getPixelRatio()); stations(l, t, near === 6 ? clamp(hold + 0.12 + Math.max(0, l - 6) * 3) * smooth(5.4, 6, l) : 1);
    grow.mesh.visible = crane.visible = step.visible = cable.visible = L > TOP - 1.3;
    sparks.visible = false; if (grow.mesh.visible) { grow.update(smooth(TOP - 0.05, TOP + 0.95, L)); if (L > TOP - 0.3) build(t); }
    updatePage(s);
  }

  let s = scrollState().s, prev = performance.now(), t = 0, slow = 0, frames = 0, running = true;
  const powerAt = x => { U.uPower.value = calm ? 400 : Math.max(0, (x - 0.35) / 3.4) ** 1.5 * 150; };
  const draw = () => { U.uTime.value = t; composer.render(); };
  function frame(now) {
    if (!running) return;
    const raw = (now - prev) / 1000, dt = Math.min(raw, 0.05); prev = now; t += dt; powerAt(t);
    if (auto) { autoY += dt * vh * 0.2; scrollTo({ top: autoY, behavior: 'instant' }); if (autoY > document.documentElement.scrollHeight - vh) stopAuto(); }
    const st = scrollState(); s += (st.s - s) * (calm ? 1 : 1 - Math.exp(-dt * 5.5));
    if (Math.abs(st.s - s) < 1e-5) s = st.s;
    if (drag === null) { yaw += vel; vel *= Math.exp(-dt * 2.6); yaw *= Math.exp(-dt * (0.12 + Math.abs(st.s - s) * 6)); }
    px += (mx - px) * dt * 3; py += (my - py) * dt * 3;
    pose(s, st.hold, t, dt); draw();
    // Give up resolution first, then bloom, when the machine cannot keep pace.
    if (raw < 0.3 && ++frames > 30) { slow = lerp(slow, raw, 0.06); if (frames > 90 && slow > 0.026) { frames = 0; slow = 0.016; if (dpr > 0.75) { dpr *= 0.8; resize(); } else bloom.enabled = false; } }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(x => { prev = x; document.body.classList.add('live'); frame(x); });
  canvas.addEventListener('webglcontextlost', () => { running = false; document.body.classList.remove('live'); });

  // For stills: stop the loop and draw one exact moment of the climb.
  window.silo = { still(at, time = 20, hold = 0.5) { running = false; t = time; powerAt(time); me.rotation.y = 0; pose(at, hold, t, 1); draw(); return renderer.info.render; }, renderer };
}
start().catch(e => { console.warn('Shaft could not start, showing the plain page.', e); addEventListener('scroll', () => updatePage(scrollState().s), { passive: true }); updatePage(scrollState().s); });
