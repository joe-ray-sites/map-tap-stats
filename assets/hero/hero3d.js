/* The homepage artwork, brought to life. Sits exactly over the drawn globe and rings, starts as a perfect match,
   then eases into motion: the globe turns slowly and the rings behind it fold like a kaleidoscope.
   Every frame is a pure function of t (seconds). Same units as the drawing: 1200 x 480, rings centred. */
import * as THREE from '../splash/three.module.min.js';
import { buildTrophy } from '../splash/splash3d.js';

const TURN = 48;          // seconds for one turn of the globe
const DRIFT = 38;         // seconds for the colours to drift out and back
const LEAN = 26;          // seconds for the rings to open into stars and close again
const FPS = 30;

const hex = (h) => { const n = parseInt(h.slice(1), 16); return `vec3(${[n >> 16, (n >> 8) & 255, n & 255].map((v) => (v / 255).toFixed(4)).join(',')})`; };
const RINGS = ['#fff0a0', '#ffd01f', '#ffa51a', '#ff7a1a', '#ff4a2a', '#ff2f6e', '#ff1f9a', '#c80fb0', '#7d3fd8', '#3f6fe8'];
const smooth = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };

const FIELD = `
  precision highp float;
  uniform vec2 uC; uniform float uU, uAmt; uniform vec2 uLean, uFlow;
  const float PI = 3.14159265, WEDGE = PI / 4.0;
  vec3 ring(int k){ vec3 c[10] = vec3[10](${RINGS.map(hex).join(',')}); k = abs(k) % 18; return c[k > 9 ? 18 - k : k]; }
  vec3 scene(vec2 p){
    float row = floor((240.0 - p.y) / 40.0), pair = 5.5 - abs(row - 5.5);      // the drawing's 12 rows, mirrored top to bottom
    if (pair < 0.0) return ${hex('#0b57c4')};
    int par = int(mod(pair, 2.0)), reach[6] = int[6](10, 8, 10, 7, 9, 8);
    float r = length(p);
    if (ceil((r - 146.0) / 33.0) >= float(reach[int(pair)])) return ${hex('#0b57c4')};   // outer edge never moves
    // Eight mirrored wedges, fixed like a kaleidoscope's glass. Each circle leans into a facet, so the rings
    // open into stars and close into polygons. Neighbouring rows are slightly out of step with each other.
    float a = atan(p.y, p.x) - PI * 0.5;
    a = abs(mod(a + WEDGE * 0.5, WEDGE) - WEDGE * 0.5);
    float lean = par == 0 ? uLean.x : uLean.y, flow = par == 0 ? uFlow.x : uFlow.y;
    float q = r * mix(1.0, cos(a - lean) / cos(WEDGE * 0.25 - lean), uAmt);     // keeps the average size, whatever the lean
    return ring(int(ceil((q - 146.0) / 33.0 - flow)) + par);
  }
  void main(){
    vec3 c = vec3(0.0);
    for (int i = 0; i < 4; i++) c += scene((gl_FragCoord.xy + vec2(mod(float(i), 2.0) * 0.5 - 0.25, float(i / 2) * 0.5 - 0.25) - uC) / uU);
    gl_FragColor = vec4(c / 4.0, 1.0);
  }`;

export function create(hero, art) {
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;opacity:0;transition:opacity .4s';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(0, 1, 1, 0, -4000, 4000), keep = (x) => x;
  const u = Object.fromEntries(['uU', 'uAmt'].map((n) => [n, { value: 0 }])); for (const n of ['uC', 'uLean', 'uFlow']) u[n] = { value: new THREE.Vector2() };
  const field = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FIELD,
  }));
  field.frustumCulled = false; field.renderOrder = -1; scene.add(field);
  const { trophy, tilt, ball, pins, depth } = buildTrophy(keep); scene.add(trophy);
  art.after(canvas);

  function resize() {
    const H = hero.getBoundingClientRect(), A = art.getBoundingClientRect();
    const B = getComputedStyle(art).overflow === 'visible' ? H : A;              // wide screens: whole hero. Phones: just the picture
    const w = Math.max(1, Math.round(B.width)), h = Math.max(1, Math.round(B.height)), dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.left = B.left - H.left + 'px'; canvas.style.top = B.top - H.top + 'px'; canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.right = w; camera.top = h; camera.updateProjectionMatrix();
    const s = Math.max(A.width / 1200, A.height / 480), x = A.left - B.left + A.width / 2, y = A.top - B.top + A.height / 2;
    u.uU.value = s * dpr; u.uC.value.set(x * dpr, (h - y) * dpr);
    trophy.position.set(x, h - y + 10.2 * s, 0); trophy.scale.setScalar(s * 2.3);
  }

  function renderAt(t) {
    const on = smooth(0, 7, t), run = t < 6 ? t * t / 12 : t - 3;               // motion builds up over the first six seconds
    u.uAmt.value = on;
    const wave = (secs, late) => Math.sin(run * 2 * Math.PI / secs - late);
    u.uLean.value.set(0.2 + 0.75 * wave(LEAN, 0.3), 0.2 + 0.75 * wave(LEAN, 0.75));
    u.uFlow.value.set(1.7 * on * wave(DRIFT, 0), 1.7 * on * wave(DRIFT, 0.35));
    ball.rotation.y = run * 2 * Math.PI / TURN;
    depth.value = 0.6 * on; tilt.rotation.set(0.1 * on, 0, -0.22 * on);
    pins.forEach((p) => p.scale.setScalar(Math.max(0.0001, on)));
    renderer.render(scene, camera);
  }

  resize(); renderAt(0);
  return {
    canvas, resize, renderAt,
    /* Runs only while the picture is on screen and the tab is in front. */
    play() {
      let t = 0, last = 0, due = 0, raf = 0, seen = false;
      const tick = (now) => {
        raf = requestAnimationFrame(tick);
        if (now < due) return; due = Math.max(due + 1000 / FPS, now - 1000 / FPS);
        if (last) t += Math.min((now - last) / 1000, 0.1); last = now; renderAt(t);
      };
      const gate = () => { const go = seen && !document.hidden; if (go && !raf) { last = 0; raf = requestAnimationFrame(tick); } else if (!go && raf) { cancelAnimationFrame(raf); raf = 0; } };
      new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; gate(); }).observe(canvas);
      document.addEventListener('visibilitychange', gate);
      new ResizeObserver(() => { resize(); renderAt(t); }).observe(hero);
      canvas.addEventListener('webglcontextlost', () => { canvas.style.display = 'none'; seen = false; gate(); });   // the drawing is still underneath
      canvas.style.opacity = 1;
    },
  };
}
