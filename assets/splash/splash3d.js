/* Tap That Map loading screen, in three.js.
   The homepage globe pops up on its stand and starts to spin. The first turn taps the map: the site's ribbon
   patterns burst out from behind it as a kaleidoscope, then regroup as a mandala of counter-turning bands. As the
   globe slows, the sea sweeps the patterns away, the sunset rings bloom, and globe and rings settle exactly on
   top of the ones drawn on the homepage. The rows below slide off and the page is there.

   Units are the homepage artwork's own (1200 x 480, rings centred), so the last frame lines up with it.
   Every frame is a pure function of t (seconds), so renderAt(t) can draw any moment. */
import * as THREE from './three.module.min.js';

const TAP = 0.55, BANDS = 2.05, SEA = 4.0;          // when each wave leaves the globe
const MOVE = [3.75, 5.2];                           // centre of the screen -> the hero
const TURNS = 5, SPIN = [0.25, 5.3];
export const HANDOFF = 5.5, END = 6.0;            // canvas starts to fade, canvas gone

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ramp = (a, b, x) => clamp((x - a) / (b - a));
const smooth = (a, b, x) => { const u = ramp(a, b, x); return u * u * u * (u * (6 * u - 15) + 10); };
const pop = (a, b, x) => { const u = ramp(a, b, x) - 1; return u <= -1 ? 0 : 1 + 2.4 * u * u * u + 1.4 * u * u; };   // overshoots, settles
const lerp = (a, b, u) => a + (b - a) * u;
const D = Math.PI / 180;

/* ── the globe's skin: the homepage drawing wrapped round a sphere, with the far side filled in ── */
function skin() {
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), U = W / (2 * Math.PI * 50);                    // pixels per drawing unit at the equator
  const px = (lon) => (lon / 360 + 0.25) * W, py = (lat) => (90 - lat) / 180 * H;
  g.fillStyle = '#efdcae'; g.fillRect(0, 0, W, H);
  const fill = (pts, colour) => {                                              // pts in lon/lat; drawn thrice to cross the seam
    g.fillStyle = colour;
    for (const s of [-W, 0, W]) { g.beginPath(); pts.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](px(a) + s, py(b))); g.closePath(); g.fill(); }
  };
  // Front: read each outline off the flat drawing (centre 60,56, radius 50) back on to the sphere.
  const front = (d, colour) => {
    let x = 0, y = 0; const v = [];
    for (const [, cmd, a] of d.matchAll(/([Ml])([^Mlz]*)/g)) {
      const n = a.match(/-?\d+/g).map(Number);
      for (let i = 0; i < n.length; i += 2) { if (cmd === 'M') { x = n[i]; y = n[i + 1]; } else { x += n[i]; y += n[i + 1]; } v.push([x, y]); }
    }
    const out = [];
    v.forEach((p, i) => { const q = v[(i + 1) % v.length]; for (let k = 0; k < 14; k++) out.push([p[0] + (q[0] - p[0]) * k / 14, p[1] + (q[1] - p[1]) * k / 14]); });
    fill(out.map(([a, b]) => {
      let X = (a - 60) / 50, Y = (56 - b) / 50; const r = Math.hypot(X, Y); if (r > 0.999) { X *= 0.999 / r; Y *= 0.999 / r; }
      const lat = Math.asin(Y); return [Math.asin(clamp(X / Math.cos(lat), -1, 1)) / D, lat / D];
    }), colour);
  };
  // Far side first, so the drawn shapes sit on top where they meet at the edge.
  fill([[70, 44], [96, 62], [128, 66], [158, 58], [166, 47], [146, 40], [138, 22], [122, 12], [108, 24], [96, 10], [84, 22]], '#e6c25a');
  fill([[76, -16], [96, -12], [112, -20], [108, -36], [90, -40], [74, -34]], '#e79a55');
  fill([[-92, 40], [-112, 58], [-140, 64], [-156, 54], [-134, 46], [-118, 30], [-100, 26]], '#9fbf7a');
  fill([[138, 4], [150, 9], [158, 3], [168, 1], [163, -9], [152, -5], [143, -8]], '#a9c48a');
  fill([[-168, -14], [-154, -10], [-148, -24], [-164, -28]], '#e79a55');
  front('M22 26l12-9 16 2 3 8-9 5-1 9-9 3-3 9-6-7-8-3z', '#9fbf7a');
  front('M36 56l11 3 7 9-5 9-2 13-7 7-3-15-6-10z', '#e79a55');
  front('M62 18l17-5 22 9 9 17-11 5-7-7-6 10-7-9-11 1-8-8z', '#e6c25a');
  front('M65 42l14-1 9 11-7 9-4 15-8-9-1-10-7-7z', '#a9c48a');
  front('M86 72l12-4 10 8-4 11-13 1-7-8z', '#e79a55');
  g.strokeStyle = 'rgba(138,106,53,.55)'; g.lineWidth = 0.7 * U; g.beginPath();
  for (const a of [0, 19.88, 47.73, 90, 132.27, 160.12, 180, 199.88, 227.73, -90, -47.73, -19.88]) { g.moveTo(px(a), 0); g.lineTo(px(a), H); }
  for (const b of [30, 0, -30]) { g.moveTo(0, py(b)); g.lineTo(W, py(b)); }
  g.stroke();
  g.setTransform(U, 0, 0, U, px(0), py(0));
  g.fillStyle = '#5f9fb5'; g.strokeStyle = '#6b4c1d'; g.lineWidth = 1;
  g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#6b4c1d'; g.fill(new Path2D('M0-12L2-2 12 0 2 2 0 12-2 2-12 0-2-2z'));
  g.fillStyle = '#efdcae'; g.beginPath(); g.arc(0, 0, 1.6, 0, 7); g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 8;
  return tex;
}

/* ── the ten ribbon tiles, straight from the page's own --rib artwork ── */
async function tiles() {
  const css = getComputedStyle(document.documentElement).getPropertyValue('--rib').trim();
  const src = css.slice(css.indexOf('data:'), css.lastIndexOf(')')).replace(/["']\s*$/, '');
  const N = 10, S = 512, img = new Image();
  img.src = src.replace(/width='2400' height='240'/, `width='${N * S}' height='${S}'`);
  await img.decode();
  const c = document.createElement('canvas'); c.width = N * S; c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, N * S, S);
  const data = new Uint8Array(N * S * S * 4);
  for (let i = 0; i < N; i++) data.set(g.getImageData(i * S, 0, S, S).data, i * S * S * 4);
  const tex = new THREE.DataArrayTexture(data, S, S, N);
  tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;                        // mirrored edges: the kaleidoscope's glass
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
  return tex;
}

const hex = (h) => { const n = parseInt(h.slice(1), 16); return `vec3(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => (v / 255).toFixed(4)).join(',')})`; };
const RINGS = ['#fff0a0', '#ffd01f', '#ffa51a', '#ff7a1a', '#ff4a2a', '#ff2f6e', '#ff1f9a', '#c80fb0', '#7d3fd8', '#3f6fe8'];

const FIELD = `
  precision highp float; precision highp sampler2DArray;
  uniform sampler2DArray map; uniform vec2 uC, uRes; uniform float uU, uT, uA, uB, uS, uGrow, uHalo, uExtra, uWipe, uFloor;
  const float PI = 3.14159265;
  const vec3 SEA = ${hex('#0b57c4')};
  vec3 ring(int k){ vec3 c[10] = vec3[10](${RINGS.map(hex).join(',')}); return c[k % 10]; }
  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  mat2 rot(float a){ float s = sin(a), c = cos(a); return mat2(c, s, -s, c); }
  // unit = how many artwork units one tile spans here, so the right mip level is known without derivatives
  vec3 tile(vec2 uv, float layer, float unit){ return textureLod(map, vec3(uv, mod(layer, 10.0)), max(0.0, log2(512.0 / max(unit * uU, 1.0)))).rgb; }

  // Six mirrors round the globe, looking down on a drifting quilt of tiles.
  vec3 mirrors(vec2 p){
    float wedge = PI / 3.0, a = atan(p.y, p.x) + uT * 0.16;
    a = abs(mod(a, wedge) - wedge * 0.5);
    vec2 q = length(p) * vec2(cos(a), sin(a));
    float size = 160.0 + 34.0 * sin(uT * 0.9);
    q = rot(0.5 + uT * 0.3) * q / size + vec2(uT * 0.34, uT * -0.2);
    vec2 cell = floor(q);
    return tile(q, floor(hash(cell + 3.0) * 10.0), size);
  }
  // Bands of tiles that turn against each other like gears and swell outwards.
  vec3 bands(vec2 p, float r){
    const float H = 0.52;
    float L = log(max(r, 1.0) / 150.0) / H - uT * 0.42 + 8.0, i = floor(L), f = L - i;
    float m = mod(i, 3.0), n = m < 1.0 ? 12.0 : m < 2.0 ? 8.0 : 16.0;
    float a = atan(p.y, p.x) + (mod(i, 2.0) * 2.0 - 1.0) * uT * 0.24;
    vec2 uv = vec2(abs(mod(a / (2.0 * PI) * n, 2.0) - 1.0), f);                 // mirrored tile to tile, so it closes up all the way round
    float z = 1.0 + 0.45 * sin(uT * 1.3 + i * 1.7);                             // each band breathes, so its shapes split and rejoin
    return tile((uv - 0.5) * z + 0.5, i * 3.0 + 2.0, r * H / z);
  }
  vec3 scene(vec2 p){
    float row = floor((240.0 - p.y) / 40.0), pair = 5.5 - abs(row - 5.5);       // the homepage's 12 rows, mirrored top to bottom
    bool inside = pair >= 0.0; pair = mod(abs(pair), 6.0);
    int par = int(mod(pair, 2.0)), reach[6] = int[6](10, 8, 10, 7, 9, 8);
    float r = length(p), e = r + float(par) * 30.0;                             // every wave has the same toothed edge as the rings
    int k = int(max(0.0, ceil((r / max(uGrow, 0.001) - 146.0) / 33.0)));
    if (e < uS) { float lim = inside ? float(reach[int(pair)]) : uExtra; return float(k) < lim ? ring(k + par) : SEA; }
    int h = int(max(0.0, ceil((r / max(uHalo, 0.001) - 146.0) / 33.0)));
    if (h < 2) return ring(h + par);
    if (uS > 0.0 && e < uS + 90.0) return ring(int((e - uS) / 30.0) + 7);        // wave crests
    if (e < uB) return bands(p, r);
    if (uB > 0.0 && e < uB + 90.0) return ring(int((e - uB) / 30.0));
    if (e < uA) return mirrors(p);
    if (uA > 0.0 && e < uA + 120.0) return ring(int((e - uA) / 30.0) * 2 + 1);
    return SEA;
  }
  float kept(vec2 px){                                                          // rows below the hero slide off to alternate sides
    float y = uRes.y - px.y; if (uWipe <= 0.0 || y < uFloor) return 1.0;
    float row = floor((240.0 - (px.y - uC.y) / uU) / 40.0), x = px.x / uRes.x;
    if (mod(row, 2.0) < 1.0) x = 1.0 - x;
    float n = (y - uFloor) / max(uRes.y - uFloor, 1.0);
    return step(uWipe * 1.45 - 0.45 * n, x);
  }
  void main(){
    vec3 c = vec3(0.0); float al = 0.0;
    for (int i = 0; i < AA; i++) {
      vec2 px = gl_FragCoord.xy + (AA == 2 ? vec2(0.25) - 0.5 * float(i) : vec2(mod(float(i), 2.0) * 0.5 - 0.25, float(i / 2) * 0.5 - 0.25));
      float a = kept(px); if (a > 0.0) c += scene((px - uC) / uU) * a; al += a;
    }
    gl_FragColor = vec4(c, al) / float(AA);
  }`;

/* Shared with the homepage globe (assets/hero/hero3d.js). keep() collects what has to be disposed of later. */
export function buildTrophy(keep) {
  /* ── the trophy, in the drawing's units: globe radius 50, centred on 0,0 ── */
  const depth = { value: 0 };                       // 0 = flat like the drawing, 1 = lit and solid
  const trophy = new THREE.Group(), tilt = new THREE.Group(), ball = new THREE.Group(); trophy.add(tilt); tilt.add(ball);
  const globe = new THREE.Mesh(keep(new THREE.SphereGeometry(50, 96, 64)), keep(new THREE.ShaderMaterial({
    uniforms: { map: { value: keep(skin()) }, depth },
    vertexShader: `varying vec2 vUv; varying vec3 vN; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vN; uniform sampler2D map; uniform float depth;
      void main(){ vec3 n = normalize(vN), c = texture2D(map, vUv).rgb;
        float g = length(n.xy * vec2(0.5, -0.5) + 0.5 - vec2(0.34, 0.28)) / 0.8;               // the drawing's own highlight and shade
        c = g < 0.5 ? mix(c, vec3(1.0), 0.55 * (1.0 - g * 2.0)) : mix(c, mix(vec3(1.0), vec3(0.353, 0.196, 0.0), g * 2.0 - 1.0), 0.45 * min(1.0, g * 2.0 - 1.0));
        float spec = pow(max(0.0, dot(n, normalize(vec3(-0.42, 0.5, 0.9)))), 42.0);
        c = c * mix(1.0, 0.7 + 0.3 * max(0.0, dot(n, normalize(vec3(-0.5, 0.6, 0.8)))), depth) + spec * 0.14 * depth;
        gl_FragColor = vec4(c, 1.0); }`,
  })));
  ball.add(globe);
  const metal = (colour) => keep(new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Vector3(...[1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16) / 255)) }, depth },
    vertexShader: 'varying vec3 vN; void main(){ vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vN; uniform vec3 c; uniform float depth; void main(){ vec3 n = normalize(vN);
      float l = max(0.0, dot(n, normalize(vec3(-0.5, 0.65, 0.7)))), s = pow(max(0.0, dot(n, normalize(vec3(-0.3, 0.42, 0.9)))), 26.0);
      gl_FragColor = vec4(mix(c, c * (0.55 + 0.6 * l) + vec3(1.0, 0.92, 0.7) * s * 0.55, depth), 1.0); }`,
  }));
  const gold = metal('#f2bd45');
  const rim = new THREE.Mesh(keep(new THREE.TorusGeometry(50, 1.25, 20, 160)), metal('#f2bd45'));
  rim.material.depthTest = false; rim.renderOrder = 1; tilt.add(rim);            // the whole band shows, as it does in the drawing
  const pins = [1, -1].map((s) => { const m = new THREE.Mesh(keep(new THREE.SphereGeometry(2.6, 20, 14)), gold); m.position.y = s * 51.5; tilt.add(m); return m; });
  const stand = new THREE.Group(); stand.rotation.x = Math.asin(7 / 36); trophy.add(stand);
  const lathe = (pts, mat) => stand.add(new THREE.Mesh(keep(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 96)), mat));
  lathe([[14, -72], [9.5, -69.5], [7, -66], [6, -61], [6, -46]], metal('#c98a1c'));
  lathe([[36, -72.4], [30, -72.2], [0, -72.2]], gold);
  lathe([[0, -77], [38, -77], [38, -75.4], [36.4, -72.6], [36, -72.4]], metal('#a86f10'));
  return { trophy, tilt, ball, pins, depth };
}

export async function create(canvas, anchor) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.autoClear = false;
  const trash = [], keep = (x) => { trash.push(x); return x; };
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(0, 1, 1, 0, -4000, 4000);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const u = Object.fromEntries(['uU', 'uT', 'uA', 'uB', 'uS', 'uGrow', 'uHalo', 'uExtra', 'uWipe', 'uFloor'].map((n) => [n, { value: 0 }]));
  Object.assign(u, { map: { value: keep(await tiles()) }, uC: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2(1, 1) } });
  const field = new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), keep(new THREE.ShaderMaterial({
    uniforms: u, defines: { AA: dpr > 1.4 ? 2 : 4 }, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FIELD,
  })));
  field.frustumCulled = false; field.renderOrder = -1; scene.add(field);

  const { trophy, tilt, ball, pins, depth } = buildTrophy(keep); scene.add(trophy);

  let w = 1, h = 1, from, to;
  function resize() {
    w = canvas.clientWidth || innerWidth; h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    u.uRes.value.set(w * dpr, h * dpr);
    camera.right = w; camera.top = h; camera.updateProjectionMatrix();
    from = { x: w / 2, y: h * 0.46, s: Math.min(w * 0.3, h * 0.235) / 115 };
    to = anchor();
    u.uFloor.value = to.floor * dpr;
  }

  function renderAt(t) {
    const go = smooth(MOVE[0], MOVE[1], t), x = lerp(from.x, to.x, go), y = lerp(from.y, to.y, go), s = from.s * Math.pow(to.s / from.s, go);
    const far = Math.hypot(w, h) / s * 1.05;                                     // past every corner
    const wave = (a, len) => { const k = ramp(a, a + len, t); return k ? 60 + (far + 60) * Math.pow(k, 1.7) : 0; };
    u.uT.value = t; u.uU.value = s * dpr; u.uC.value.set(x * dpr, (h - y) * dpr);
    u.uA.value = wave(TAP, 1.15); u.uB.value = wave(BANDS, 1.25); u.uS.value = wave(SEA, 1.05);
    u.uHalo.value = pop(TAP - 0.1, TAP + 0.5, t);
    u.uGrow.value = pop(SEA + 0.1, SEA + 1.35, t);
    u.uExtra.value = 9 * (1 - ramp(SEA + 0.75, SEA + 1.3, t));
    u.uWipe.value = smooth(4.75, 5.6, t);

    const up = pop(0.05, 0.6, t), solid = smooth(0.1, 0.5, t) * (1 - smooth(MOVE[0] + 0.5, MOVE[1], t));
    depth.value = solid;
    trophy.position.set(x, h - y + 10.2 * s, 0); trophy.scale.setScalar(Math.max(0.0001, s * 2.3 * up));
    // Spins up, runs, then coasts to rest with the drawing's face to the front.
    const k = ramp(SPIN[0], SPIN[1], t), ease = k * k * (3 - 2 * k), late = 1 - Math.pow(1 - k, 2.6);
    ball.rotation.y = TURNS * 2 * Math.PI * lerp(ease, late, ease);
    tilt.rotation.set(0.16 * solid, 0, -0.36 * solid + 0.025 * solid * Math.sin(t * 5));
    pins.forEach((p) => p.scale.setScalar(Math.max(0.0001, solid)));

    renderer.clear();
    renderer.render(scene, camera);
  }

  resize();
  renderAt(2.6); renderAt(0);        // compile every shader and upload every texture now, not mid-spin

  let stop = () => {};
  return {
    renderAt, resize,
    /* Plays once. A stalled page pauses the clock instead of skipping ahead. hurry() runs it at 4x. */
    play(onHandoff, onEnd) {
      let t = 0, last = 0, raf = 0, handed = false, rate = 1;
      addEventListener('resize', resize);
      const frame = (now) => {
        if (last) t += Math.min((now - last) / 1000, 0.05) * rate;
        last = now;
        if (!handed && t >= HANDOFF) { handed = true; onHandoff(); }
        if (t >= END) { stop(); onEnd(); return; }
        renderAt(t);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      stop = () => { cancelAnimationFrame(raf); removeEventListener('resize', resize); };
      return { hurry() { rate = 4; } };
    },
    dispose() { stop(); trash.forEach((x) => x.dispose()); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
