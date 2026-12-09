import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// ---------------------------------------------------------------- setup
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const FONT = '"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif';

const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
camera.position.set(11, 9.5, 11);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1.1, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = false;
controls.minZoom = 0.7;
controls.maxZoom = 2.6;
controls.minPolarAngle = 0.55;
controls.maxPolarAngle = 1.22;
controls.minAzimuthAngle = 0.12;
controls.maxAzimuthAngle = Math.PI / 2 - 0.12;
controls.zoom0 = 1;

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, stencilBuffer: true, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.45, 0.9);
composer.addPass(bloom);
composer.addPass(new OutputPass());

function resize() {
  const w = innerWidth, h = innerHeight, aspect = w / h;
  const view = aspect > 1 ? 5.4 : 7.4;
  camera.left = -view * aspect; camera.right = view * aspect;
  camera.top = view; camera.bottom = -view;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  bloom.resolution.set(w, h);
}
addEventListener('resize', resize);
resize();

// ---------------------------------------------------------------- helpers
const mats = new Map();
function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o }));
  return mats.get(key);
}
function mesh(geo, material, { shadow = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = shadow; m.receiveShadow = receive;
  return m;
}
const rbox = (w, h, d, color, r = 0.04, o) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), typeof color === 'string' || typeof color === 'number' ? mat(color, o) : color);
const box = (w, h, d, color, o) => mesh(new THREE.BoxGeometry(w, h, d), typeof color === 'string' || typeof color === 'number' ? mat(color, o) : color);
const cyl = (rt, rb, h, color, seg = 24, o) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof color === 'string' || typeof color === 'number' ? mat(color, o) : color);
const sphere = (r, color, o) => mesh(new THREE.SphereGeometry(r, 24, 16), typeof color === 'string' || typeof color === 'number' ? mat(color, o) : color);
function at(obj, x, y, z, ry = 0) { obj.position.set(x, y, z); obj.rotation.y = ry; return obj; }
function group(...children) { const g = new THREE.Group(); children.forEach(c => g.add(c)); return g; }

// Everything that "pops in" during the intro, plus click/hover info.
const items = [];
function place(obj, info) {
  obj.userData.baseY = obj.position.y;
  obj.userData.info = info;
  obj.userData.appear = items.length;
  obj.scale.setScalar(0.0001);
  items.push(obj);
  scene.add(obj);
  return obj;
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.userData = { ctx, w, h };
  return t;
}

// ---------------------------------------------------------------- palette
const C = {
  wood: '#c99a6b', woodDark: '#8a5a3b', woodLight: '#e3c39a',
  wall: '#f2e6d8', wallSide: '#e9dccb', trim: '#d9c4ab',
  teal: '#4f8a8b', coral: '#e2725b', mustard: '#e5b44b', navy: '#2f3e5c', cream: '#fff6e8',
  black: '#26262b', grey: '#9aa0a6', leaf: '#5f9d63', leafDark: '#3f7a4c', pot: '#d98e6a',
};

// ---------------------------------------------------------------- room shell
const ROOM = 3, H = 3.2, T = 0.14;

// plinth: the "box" of the diorama
const plinth = rbox(ROOM * 2 + 0.5, 0.5, ROOM * 2 + 0.5, '#5b4636', 0.08);
at(plinth, 0, -0.27, 0);
scene.add(plinth);
const plinthTop = box(ROOM * 2 + 0.36, 0.04, ROOM * 2 + 0.36, '#3f3129');
at(plinthTop, 0, -0.01, 0); scene.add(plinthTop);

// plank floor
const floor = new THREE.Group();
const plankTones = ['#c99a6b', '#c4936a', '#cfa274', '#bf8f63', '#d3a87a'];
for (let i = 0; i < 12; i++) {
  const p = box(0.5, 0.06, ROOM * 2, plankTones[(i * 7) % plankTones.length], { roughness: 0.6 });
  p.castShadow = false;
  at(p, -ROOM + 0.25 + i * 0.5, 0.03, 0);
  floor.add(p);
}
scene.add(floor);

// walls (back wall has a window cut out)
const W = { x0: 0.3, x1: 2.1, y0: 1.25, y1: 2.55 };
const wallMat = mat(C.wall, { roughness: 0.95 });
function wallPiece(x0, x1, y0, y1) {
  const b = box(x1 - x0, y1 - y0, T, wallMat);
  at(b, (x0 + x1) / 2, (y0 + y1) / 2, -ROOM - T / 2);
  scene.add(b);
}
wallPiece(-ROOM - T, W.x0, 0, H);
wallPiece(W.x1, ROOM, 0, H);
wallPiece(W.x0, W.x1, 0, W.y0);
wallPiece(W.x0, W.x1, W.y1, H);
const sideWall = box(T, H, ROOM * 2, mat(C.wallSide, { roughness: 0.95 }));
at(sideWall, -ROOM - T / 2, H / 2, 0); scene.add(sideWall);
// skirting boards
scene.add(at(box(ROOM * 2, 0.12, 0.04, C.trim), 0, 0.12, -ROOM + 0.02));
scene.add(at(box(0.04, 0.12, ROOM * 2, C.trim), -ROOM + 0.02, 0.12, 0));
// wall caps (show the wall thickness like a cut model)
scene.add(at(box(ROOM * 2 + T, 0.03, T + 0.02, '#cdb79c'), -T / 2, H + 0.015, -ROOM - T / 2));
scene.add(at(box(T + 0.02, 0.03, ROOM * 2, '#cdb79c'), -ROOM - T / 2, H + 0.015, 0));

// ---------------------------------------------------------------- the world outside the window
// Everything outside is only drawn where an invisible "portal" in the window
// opening has marked the stencil buffer, so it never leaks past the room.
const portal = new THREE.Mesh(new THREE.PlaneGeometry(W.x1 - W.x0, W.y1 - W.y0), new THREE.MeshBasicMaterial({
  colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1,
  stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
}));
portal.renderOrder = -10;
at(portal, (W.x0 + W.x1) / 2, (W.y0 + W.y1) / 2, -ROOM - T / 2);
scene.add(portal);
function throughPortal(m) {
  const c = m.clone();
  Object.assign(c, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc,
    stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp });
  return c;
}
const outside = new THREE.Group();
const skyUniforms = { top: { value: new THREE.Color('#3b4b8f') }, bottom: { value: new THREE.Color('#ff9e7a') } };
const skyMat = new THREE.ShaderMaterial({
  uniforms: skyUniforms,
  vertexShader: 'varying float wy; void main(){ wy=(modelMatrix*vec4(position,1.0)).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying float wy; void main(){ gl_FragColor=vec4(mix(bottom, top, smoothstep(-1.4,0.2,wy)),1.0); }',
});
const skyPanel = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), skyMat);
at(skyPanel, -1.0, 0.0, -6.2); outside.add(skyPanel);

const sun = new THREE.Mesh(new THREE.CircleGeometry(0.17, 32), new THREE.MeshBasicMaterial({ color: '#ffd9a0' }));
at(sun, -1.45, 0.1, -6.0); outside.add(sun);

const cityWindows = [];
const rng = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
for (let row = 0; row < 2; row++) for (let i = 0; i < 14; i++) {
  const w = 0.26 + rng() * 0.22, h = (row ? 0.6 : 0.85) + rng() * (row ? 0.42 : 0.6), x = -3.0 + i * 0.38 + row * 0.17;
  const z = row ? -5.0 : -4.3;
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.3), new THREE.MeshStandardMaterial({ color: row ? '#565a78' : '#6b6f8c', roughness: 1 }));
  at(b, x, -0.5 + h / 2, z); outside.add(b);
  for (let r = 0; r < Math.floor(h / 0.15); r++) for (let c = 0; c < 2; c++) {
    if (rng() < 0.5) continue;
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 0.065), new THREE.MeshStandardMaterial({ color: '#2a2a3a', emissive: '#ffcf7a', emissiveIntensity: 0 }));
    at(win, x - w / 4 + c * w / 2, -0.4 + r * 0.15, z + 0.151);
    outside.add(win); cityWindows.push(win);
  }
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.6), new THREE.MeshStandardMaterial({ color: '#3a3d52', roughness: 1 }));
ground.rotation.x = -Math.PI / 2; at(ground, -0.5, -0.5, -4.5); ground.rotation.x = -Math.PI / 2; outside.add(ground);
outside.traverse(o => { if (o.isMesh) { o.material = throughPortal(o.material); o.renderOrder = -5; o.castShadow = o.receiveShadow = false; } });
scene.add(outside);
// keep references to the cloned materials used by the day/night blend
const skyMatLive = skyPanel.material, sunMatLive = sun.material;
skyMatLive.uniforms = skyUniforms;

// window frame, glass & sill
const frameMat = mat('#fdfaf5');
scene.add(at(box(W.x1 - W.x0 + 0.12, 0.08, 0.2, frameMat), (W.x0 + W.x1) / 2, W.y1 + 0.02, -ROOM + 0.02));
scene.add(at(box(0.08, W.y1 - W.y0, 0.2, frameMat), W.x0 - 0.02, (W.y0 + W.y1) / 2, -ROOM + 0.02));
scene.add(at(box(0.08, W.y1 - W.y0, 0.2, frameMat), W.x1 + 0.02, (W.y0 + W.y1) / 2, -ROOM + 0.02));
scene.add(at(box(0.05, W.y1 - W.y0, 0.06, frameMat), (W.x0 + W.x1) / 2, (W.y0 + W.y1) / 2, -ROOM - 0.04));
const sill = rbox(W.x1 - W.x0 + 0.3, 0.07, 0.34, '#fdfaf5', 0.02);
at(sill, (W.x0 + W.x1) / 2, W.y0 - 0.02, -ROOM + 0.1); scene.add(sill);
const glass = new THREE.Mesh(new THREE.PlaneGeometry(W.x1 - W.x0, W.y1 - W.y0),
  new THREE.MeshPhysicalMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0 }));
at(glass, (W.x0 + W.x1) / 2, (W.y0 + W.y1) / 2, -ROOM - 0.06); scene.add(glass);

// ---------------------------------------------------------------- lights
const hemi = new THREE.HemisphereLight('#ffe9d6', '#8a6f5a', 0.9);
scene.add(hemi);
const sunLight = new THREE.DirectionalLight('#ffd2a8', 1.6);
sunLight.position.set(6, 9, 5);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
Object.assign(sunLight.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.02;
scene.add(sunLight);
const fill = new THREE.PointLight('#ffb36b', 0, 5, 1.6); // string-light warmth
at(fill, -1.5, 2.6, -1.5); scene.add(fill);

// ---------------------------------------------------------------- rug
const rugTex = canvasTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#efe0c8'; ctx.fillRect(0, 0, w, h);
  const ring = ['#e2725b', '#efe0c8', '#4f8a8b', '#efe0c8', '#e5b44b', '#efe0c8', '#2f3e5c'];
  ring.forEach((c, i) => { ctx.beginPath(); ctx.arc(w / 2, h / 2, w / 2 - i * 34, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill(); });
  ctx.beginPath(); ctx.arc(w / 2, h / 2, w / 2 - ring.length * 34, 0, Math.PI * 2); ctx.fillStyle = '#f6ecdc'; ctx.fill();
});
const rug = mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.025, 64), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1 }), { shadow: false });
place(at(rug, 0.7, 0.075, 0.9));

// ---------------------------------------------------------------- desk + monitors
const desk = new THREE.Group();
desk.add(at(rbox(2.6, 0.08, 1.0, C.woodLight, 0.03), 0, 0.78, 0));
const legMat = mat(C.black, { metalness: 0.4, roughness: 0.5 });
for (const [x, z] of [[-1.22, -0.42], [1.22, -0.42], [-1.22, 0.42], [1.22, 0.42]]) desk.add(at(box(0.05, 0.76, 0.05, legMat), x, 0.38, z));
// drawer unit
desk.add(at(rbox(0.55, 0.62, 0.85, C.cream, 0.03), 0.9, 0.34, 0));
for (let i = 0; i < 3; i++) {
  desk.add(at(box(0.5, 0.005, 0.005, '#d6c7b4'), 0.9, 0.17 + i * 0.2, 0.43));
  desk.add(at(cyl(0.012, 0.012, 0.1, C.black), 0.9, 0.12 + i * 0.2, 0.44).rotateZ(Math.PI / 2));
}
desk.add(at(box(2.5, 0.01, 0.9, mat('#3a3a42', { roughness: 0.9 })), 0, 0.825, 0.02)); // desk mat
at(desk, -1.05, 0, -2.35);
place(desk, { title: '书桌', body: '所有项目都从这张桌子开始：先写立项报告，再让 AI 动手。' });

function makeScreen(w, h) {
  const tex = canvasTex(512, Math.round(512 * h / w), () => {});
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.55, roughness: 0.4 }));
  return { tex, screen };
}
function monitor(w, h) {
  const g = new THREE.Group();
  g.add(at(rbox(w + 0.06, h + 0.06, 0.05, C.black, 0.02), 0, 0, 0));
  const s = makeScreen(w, h);
  at(s.screen, 0, 0, 0.027); g.add(s.screen);
  const stand = group(at(box(0.05, 0.36, 0.04, legMat), 0, -h / 2 - 0.12, -0.04), at(rbox(0.3, 0.02, 0.2, legMat, 0.01), 0, -h / 2 - 0.3, 0));
  g.add(stand);
  return { g, ...s };
}
const monL = monitor(0.95, 0.56);
at(monL.g, -1.65, 1.42, -2.55, 0.32);
place(monL.g, { title: '左屏 · Codex', body: '左边这块屏一直开着 Codex 会话。CareTalk 的上下文压缩、意图识别、记忆系统和安全检测四个 Agent，都是在这里一轮一轮对齐出来的。', link: 'https://trovetalk.cn/', linkText: '打开 CareTalk →' });
const monR = monitor(0.95, 0.56);
at(monR.g, -0.62, 1.42, -2.6, -0.05);
place(monR.g, { title: '右屏 · 作品轮播', body: '右屏轮流放三件作品：CareTalk 聊天记饮食、羽毛球训练热区、茂森视频工作室的剪辑时间轴。' });

// screen painters
const codeLines = Array.from({ length: 60 }, (_, i) => {
  const kinds = [['const ', 'memory', ' = await recall(user)'], ['if (', 'intent', ' === "meal") logMeal()'], ['// 记忆可见、可删、不评判', '', ''],
    ['export ', 'function', ' compress(ctx)'], ['  return ', 'agent', '.run(task)'], ['test(', '"召回：不喜欢香菜"', ')'], ['', '', '']];
  return kinds[(i * 5 + (i >> 2)) % kinds.length];
});
function paintCode(t) {
  const { ctx, w, h } = monL.tex.userData;
  ctx.fillStyle = '#1d1f27'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#2a2d38'; ctx.fillRect(0, 0, w, 26);
  ['#ff6b6b', '#ffd166', '#06d6a0'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(16 + i * 16, 13, 5, 0, 7); ctx.fill(); });
  ctx.fillStyle = '#8b90a0'; ctx.font = `13px ${FONT}`; ctx.fillText('codex — caretalk/agents/memory', 70, 18);
  ctx.font = '15px Menlo, monospace';
  const off = Math.floor(t * 2.2) % codeLines.length;
  for (let i = 0; i < 12; i++) {
    const [a, b, c] = codeLines[(off + i) % codeLines.length];
    let x = 40; const y = 50 + i * 20;
    ctx.fillStyle = '#4b5061'; ctx.fillText(String(off + i + 1).padStart(3, ' '), 6, y);
    ctx.fillStyle = a.startsWith('//') ? '#6a9955' : '#c792ea'; ctx.fillText(a, x, y); x += ctx.measureText(a).width;
    ctx.fillStyle = '#82aaff'; ctx.fillText(b, x, y); x += ctx.measureText(b).width;
    ctx.fillStyle = '#e6e6e6'; ctx.fillText(c, x, y);
  }
  if (Math.floor(t * 2) % 2) { ctx.fillStyle = '#e6e6e6'; ctx.fillRect(40, 50 + 11 * 20 + 4, 8, 2); }
  monL.tex.needsUpdate = true;
}
function paintShowcase(t) {
  const { ctx, w, h } = monR.tex.userData;
  const slide = Math.floor(t / 4) % 3;
  ctx.fillStyle = '#fbf7f1'; ctx.fillRect(0, 0, w, h);
  ctx.font = `bold 18px ${FONT}`;
  if (slide === 0) {
    ctx.fillStyle = '#ffe8e0'; ctx.fillRect(0, 0, w, 34); ctx.fillStyle = '#c4553f'; ctx.fillText('CareTalk', 16, 23);
    const bubbles = [['今天中午吃了牛肉面，有点撑', 1], ['听起来很满足呀～ 我帮你记下这一餐了', 0], ['晚上想吃清淡点', 1]];
    ctx.font = `15px ${FONT}`;
    bubbles.forEach(([s, me], i) => {
      const tw = ctx.measureText(s).width + 24, x = me ? w - tw - 14 : 14, y = 50 + i * 52;
      ctx.fillStyle = me ? '#e2725b' : '#efe6da'; ctx.beginPath(); ctx.roundRect(x, y, tw, 36, 14); ctx.fill();
      ctx.fillStyle = me ? '#fff' : '#333'; ctx.fillText(s, x + 12, y + 24);
    });
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#e5b44b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(14, 210, 230, 70, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9a6b12'; ctx.fillText('🍜 午餐 · 牛肉面  已记录', 26, 250);
  } else if (slide === 1) {
    ctx.fillStyle = '#2f6d5a'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.strokeRect(70, 24, w - 140, h - 48);
    ctx.beginPath(); ctx.moveTo(70, h / 2); ctx.lineTo(w - 70, h / 2); ctx.stroke();
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4 + t * 0.4, r = 30 + (i % 6) * 10;
      const g = ctx.createRadialGradient(w / 2 + Math.cos(a) * r * 1.8, h * 0.72 + Math.sin(a) * r * 0.5, 0, w / 2 + Math.cos(a) * r * 1.8, h * 0.72 + Math.sin(a) * r * 0.5, 34);
      g.addColorStop(0, 'rgba(255,120,60,.45)'); g.addColorStop(1, 'rgba(255,120,60,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    ctx.fillStyle = '#fff'; ctx.fillText('训练复盘 · 跑动热区', 16, 20);
  } else {
    ctx.fillStyle = '#1f2230'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff'; ctx.fillText('maosen-video · timeline.json', 16, 26);
    const tracks = [['视频', '#4f8a8b'], ['图卡', '#e5b44b'], ['字幕', '#e2725b'], ['小窗', '#8f7bd6']];
    ctx.font = `13px ${FONT}`;
    tracks.forEach(([n, c], i) => {
      const y = 56 + i * 52; ctx.fillStyle = '#9aa0b5'; ctx.fillText(n, 12, y + 22);
      for (let k = 0; k < 5; k++) { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(60 + k * 86 + (i * 23 % 40), y, 60 + (k * i * 13) % 30, 32, 6); ctx.fill(); }
    });
    const px = 60 + ((t * 60) % (w - 80)); ctx.fillStyle = '#ff5d5d'; ctx.fillRect(px, 44, 2, h - 50);
  }
  monR.tex.needsUpdate = true;
}

// keyboard, mouse, mug, notes on desk
const kb = new THREE.Group();
kb.add(at(rbox(0.62, 0.03, 0.2, '#e9e4dc', 0.01), 0, 0, 0));
const keyGeo = new RoundedBoxGeometry(0.035, 0.018, 0.035, 2, 0.006);
const keys = new THREE.InstancedMesh(keyGeo, mat('#fbf9f6'), 14 * 4);
let ki = 0; const dummy = new THREE.Object3D();
for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) { dummy.position.set(-0.27 + c * 0.0415, 0.02, -0.065 + r * 0.044); dummy.updateMatrix(); keys.setMatrixAt(ki++, dummy.matrix); }
keys.castShadow = true; kb.add(keys);
at(kb, -1.15, 0.845, -2.05, 0.12); place(kb);
const mouse = rbox(0.07, 0.035, 0.11, '#fbf9f6', 0.03);
place(at(mouse, -0.7, 0.845, -2.0));

function mug(color) {
  const g = new THREE.Group();
  const body = cyl(0.065, 0.06, 0.14, color); at(body, 0, 0.07, 0); g.add(body);
  const handle = mesh(new THREE.TorusGeometry(0.04, 0.012, 8, 16, Math.PI), mat(color)); at(handle, 0.065, 0.07, 0); handle.rotation.z = -Math.PI / 2; g.add(handle);
  g.add(at(cyl(0.058, 0.058, 0.005, '#4a2f20'), 0, 0.13, 0));
  return g;
}
const coffee = mug(C.coral);
at(coffee, -0.2, 0.83, -2.05); place(coffee, { title: '咖啡', body: '凌晨两点的标准配置。' });
// steam
const steam = [];
const steamTex = canvasTex(64, 64, (ctx) => { const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64); });
for (let i = 0; i < 6; i++) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0, depthWrite: false }));
  s.userData.phase = i / 6; scene.add(s); steam.push(s);
}
// sticky notes on the monitor edge
['#ffd166', '#ffadad', '#a0e7e5'].forEach((c, i) => {
  const n = box(0.12, 0.12, 0.004, mat(c, { roughness: 0.9 }));
  n.castShadow = false;
  at(n, -2.5 + i * 0.15, 1.75 - (i % 2) * 0.06, -ROOM + 0.005); n.rotation.z = (i - 1) * 0.12;
  place(n);
});

// desk lamp
const lamp = new THREE.Group();
lamp.add(at(cyl(0.12, 0.14, 0.03, C.mustard), 0, 0.015, 0));
const arm1 = at(cyl(0.015, 0.015, 0.5, C.mustard), 0, 0.25, 0); arm1.rotation.z = 0.35; lamp.add(arm1);
const arm2 = at(cyl(0.015, 0.015, 0.42, C.mustard), -0.17, 0.62, 0); arm2.rotation.z = -1.1; lamp.add(arm2);
const shade = at(cyl(0.05, 0.13, 0.16, C.mustard, 24), 0.05, 0.66, 0); shade.rotation.z = 0.9; lamp.add(shade);
const bulb = sphere(0.045, new THREE.MeshStandardMaterial({ color: '#fff4d6', emissive: '#ffd27a', emissiveIntensity: 3 }));
at(bulb, 0.1, 0.62, 0); bulb.castShadow = false; lamp.add(bulb);
const lampLight = new THREE.SpotLight('#ffc978', 6, 4, 0.9, 0.6, 1.5);
at(lampLight, 0.1, 0.6, 0); lampLight.castShadow = true; lampLight.shadow.mapSize.set(1024, 1024); lampLight.shadow.bias = -0.001;
lampLight.target.position.set(0.5, -0.4, 0.1); lamp.add(lampLight, lampLight.target);
at(lamp, 0.0, 0.83, -2.6, -0.5);
place(lamp, { title: '台灯', body: '点一下开关台灯。', action: 'lamp' });

// chair
const chair = new THREE.Group();
chair.add(at(rbox(0.6, 0.1, 0.58, C.navy, 0.05), 0, 0.52, 0));
chair.add(at(rbox(0.58, 0.75, 0.1, C.navy, 0.05), 0, 0.95, 0.27));
chair.add(at(rbox(0.3, 0.16, 0.08, C.coral, 0.04), 0, 1.12, 0.21)); // pillow
chair.add(at(cyl(0.035, 0.035, 0.36, legMat), 0, 0.3, 0));
for (let i = 0; i < 5; i++) {
  const a = i / 5 * Math.PI * 2;
  const leg = at(box(0.3, 0.03, 0.04, legMat), Math.cos(a) * 0.15, 0.08, Math.sin(a) * 0.15); leg.rotation.y = -a; chair.add(leg);
  chair.add(at(sphere(0.035, C.black), Math.cos(a) * 0.3, 0.035, Math.sin(a) * 0.3));
}
for (const s of [-1, 1]) chair.add(at(rbox(0.06, 0.04, 0.4, C.black, 0.02), s * 0.32, 0.75, 0.02));
at(chair, -1.15, 0, -1.25, 0.25);
place(chair);

// ---------------------------------------------------------------- bookshelf (left wall)
const shelf = new THREE.Group();
const sw = 1.5, sh = 2.1, sd = 0.38;
shelf.add(at(box(sd, sh, 0.04, C.woodDark), 0, sh / 2, -sw / 2));
shelf.add(at(box(sd, sh, 0.04, C.woodDark), 0, sh / 2, sw / 2));
shelf.add(at(box(0.02, sh, sw, mat('#7a4f34')), -sd / 2 + 0.01, sh / 2, 0));
for (let i = 0; i <= 4; i++) shelf.add(at(box(sd, 0.04, sw, C.woodDark), 0, 0.04 + i * 0.5, 0));
const bookColors = ['#e2725b', '#4f8a8b', '#e5b44b', '#2f3e5c', '#f2e6d8', '#8f7bd6', '#6aa36f', '#d65d7a'];
const bookGeo = new THREE.BoxGeometry(1, 1, 1);
for (let s = 0; s < 3; s++) {
  let z = -sw / 2 + 0.06;
  while (z < sw / 2 - 0.12) {
    const t = 0.04 + rng() * 0.04, hgt = 0.28 + rng() * 0.14;
    if (rng() < 0.12 && s !== 1) { z += 0.12; continue; }
    const b = mesh(bookGeo, mat(bookColors[Math.floor(rng() * bookColors.length)], { roughness: 0.85 }));
    b.scale.set(0.26, hgt, t); at(b, 0.02, 0.06 + s * 0.5 + hgt / 2, z + t / 2);
    if (rng() < 0.1) { b.rotation.x = 0.25; }
    shelf.add(b); z += t + 0.006;
  }
}
// figurines on the top shelf: three tiny characters
function figure(bodyC, hairC, x) {
  const g = new THREE.Group();
  g.add(at(cyl(0.05, 0.055, 0.02, '#ffffff', 20, { transparent: true, opacity: 0.6 }), 0, 0.01, 0));
  g.add(at(mesh(new THREE.CapsuleGeometry(0.035, 0.06, 4, 12), mat(bodyC)), 0, 0.08, 0));
  g.add(at(sphere(0.045, '#ffe0c7'), 0, 0.17, 0));
  const hair = sphere(0.05, hairC); hair.scale.set(1, 0.75, 1); at(hair, 0, 0.19, -0.008); g.add(hair);
  g.position.set(0.02, 2.06, x);
  return g;
}
shelf.add(figure('#e2725b', '#3b2a22', -0.45), figure('#4f8a8b', '#f2d16b', -0.25), figure('#8f7bd6', '#e8e8f0', -0.05));
// small cactus on top
const cactus = group(at(cyl(0.07, 0.06, 0.1, C.pot), 0, 0.05, 0), at(mesh(new THREE.CapsuleGeometry(0.04, 0.12, 4, 10), mat(C.leafDark)), 0, 0.2, 0));
cactus.position.set(0, 2.08, 0.45); shelf.add(cactus);
at(shelf, -ROOM + sd / 2 + 0.02, 0.0, 0.05);
place(shelf, { title: '书架', body: '左边是 AI 产品和 Agent 的书，顶层站着三个手办，负责精神陪伴。' });

// ---------------------------------------------------------------- neon sign (left wall)
const neonTex = canvasTex(512, 200, (ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  ctx.font = `bold 110px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = '#ff7aa8'; ctx.shadowBlur = 24; ctx.fillStyle = '#ffd1e3'; ctx.fillText('子星', w / 2 - 40, h / 2);
  ctx.shadowColor = '#7af3ff'; ctx.fillStyle = '#d4fbff'; ctx.font = `bold 70px ${FONT}`; ctx.fillText('★', w / 2 + 130, h / 2 - 20);
});
const neon = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.51), new THREE.MeshStandardMaterial({ map: neonTex, emissive: '#ffffff', emissiveMap: neonTex, emissiveIntensity: 1.4, transparent: true, depthWrite: false }));
neon.rotation.y = Math.PI / 2;
at(neon, -ROOM + 0.02, 2.55, -1.55); neon.rotation.y = Math.PI / 2;
place(neon, { title: '霓虹灯 · 子星', body: '我在 X 和公众号「子星的思绪」上写国产 AI 产品实测和拆解。', link: 'https://x.com/ZIXINGDESIXU', linkText: 'X @ZIXINGDESIXU →' });

// ---------------------------------------------------------------- wall clock (left wall)
const clock = new THREE.Group();
const face = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 40), mat('#fffaf2'));
face.rotation.z = Math.PI / 2; clock.add(face);
const rim = mesh(new THREE.TorusGeometry(0.26, 0.025, 10, 40), mat(C.coral)); rim.rotation.y = Math.PI / 2; clock.add(rim);
for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; clock.add(at(box(0.01, i % 3 ? 0.02 : 0.05, 0.012, C.black), 0.025, Math.cos(a) * 0.2, Math.sin(a) * 0.2)); }
const hourHand = new THREE.Group(), minHand = new THREE.Group();
hourHand.add(at(box(0.012, 0.12, 0.018, C.black), 0, 0.06, 0)); minHand.add(at(box(0.012, 0.18, 0.012, C.black), 0, 0.09, 0));
at(hourHand, 0.035, 0, 0); at(minHand, 0.045, 0, 0);
clock.add(hourHand, minHand);
at(clock, -ROOM + 0.03, 2.3, 1.55);
place(clock, { title: '挂钟', body: '' , action: 'clock' });

// ---------------------------------------------------------------- string lights along the top of the walls
const bulbs = [];
const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff1c9', emissive: '#ffb84d', emissiveIntensity: 0 });
function stringAlong(p0, p1, n, sag) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n; const p = p0.clone().lerp(p1, t); p.y -= Math.sin(t * Math.PI * 3) ** 2 * sag; pts.push(p);
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const wire = mesh(new THREE.TubeGeometry(curve, 120, 0.006, 4), mat('#3b3b3b'), { shadow: false });
  scene.add(wire);
  for (let i = 1; i < 18; i++) { const b = mesh(new THREE.SphereGeometry(0.028, 10, 8), bulbMat, { shadow: false }); b.position.copy(curve.getPoint(i / 18)); b.position.y -= 0.03; scene.add(b); bulbs.push(b); }
}
stringAlong(new THREE.Vector3(-ROOM + 0.08, 3.05, -ROOM + 0.08), new THREE.Vector3(ROOM - 0.1, 3.05, -ROOM + 0.08), 60, 0.16);
stringAlong(new THREE.Vector3(-ROOM + 0.08, 3.05, -ROOM + 0.1), new THREE.Vector3(-ROOM + 0.08, 3.05, ROOM - 0.1), 60, 0.16);

// ---------------------------------------------------------------- video corner: ring light, tripod, mic (right side)
const ring = new THREE.Group();
const legs = [0, 1, 2].map(i => { const l = cyl(0.012, 0.012, 1.3, C.black); const a = i / 3 * Math.PI * 2; l.position.set(Math.cos(a) * 0.18, 0.6, Math.sin(a) * 0.18); l.rotation.set(Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28); return l; });
ring.add(...legs, at(cyl(0.014, 0.014, 0.7, C.black), 0, 1.55, 0));
const ringTube = mesh(new THREE.TorusGeometry(0.26, 0.035, 12, 48), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6ea', emissiveIntensity: 1.2 }), { shadow: false });
at(ringTube, 0, 1.95, 0); ring.add(ringTube);
const phone = rbox(0.09, 0.17, 0.012, C.black, 0.01); at(phone, 0, 1.95, 0.02); ring.add(phone);
at(ring, 2.35, 0, -0.95, -Math.PI / 2 + 0.25);
place(ring, { title: '补光灯和手机', body: '口播就在这里录。剪辑交给自己做的 Skill「茂森视频工作室」：先问素材和转场，再按时间轴出片。', link: 'https://github.com/xuanmaosen-lab/maosen-video', linkText: 'GitHub · maosen-video →' });

const micArm = new THREE.Group();
micArm.add(at(cyl(0.025, 0.025, 0.1, C.black), 0, 0.05, 0));
const a1 = at(cyl(0.012, 0.012, 0.5, C.black), 0.1, 0.3, 0); a1.rotation.z = -0.4; micArm.add(a1);
const a2 = at(cyl(0.012, 0.012, 0.4, C.black), 0.15, 0.62, 0); a2.rotation.z = 1.1; micArm.add(a2);
const mic = mesh(new THREE.CapsuleGeometry(0.04, 0.12, 4, 12), mat('#55565c', { metalness: 0.6, roughness: 0.35 })); at(mic, -0.03, 0.6, 0); mic.rotation.z = 0.9; micArm.add(mic);
at(micArm, -2.2, 0.83, -2.05, 0.7); place(micArm);

// ---------------------------------------------------------------- badminton racket + shuttle on the back wall
const racket = new THREE.Group();
const head = mesh(new THREE.TorusGeometry(0.16, 0.012, 8, 32), mat(C.teal, { metalness: 0.3 })); head.scale.set(1, 1.3, 1); racket.add(head);
const strings = new THREE.Mesh(new THREE.CircleGeometry(0.155, 24), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, wireframe: true }));
strings.scale.set(1, 1.3, 1); racket.add(strings);
racket.add(at(cyl(0.01, 0.01, 0.32, C.grey), 0, -0.36, 0), at(cyl(0.018, 0.018, 0.2, '#f2f2f2'), 0, -0.6, 0));
racket.rotation.z = 0.35;
const shuttle = group(at(sphere(0.03, '#ffffff'), 0, 0, 0), at(cyl(0.06, 0.025, 0.09, mat('#ffffff', { transparent: true, opacity: 0.9 })), 0, 0.06, 0));
shuttle.position.set(0.28, -0.25, 0.04); shuttle.rotation.z = -0.4;
racket.add(shuttle);
at(racket, 2.55, 1.75, -ROOM + 0.05);
place(racket, { title: '羽毛球拍', body: '打球之余做了 AI 羽毛球训练复盘：手机拍一段训练视频，自动出姿态、跑动轨迹、热区和训练建议。', link: 'https://good-badminton-training.onrender.com', linkText: '打开训练复盘 →' });

// framed poster on the back wall
const posterTex = canvasTex(300, 400, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2f3e5c'); g.addColorStop(1, '#e2725b'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffe9b8'; ctx.beginPath(); ctx.arc(w / 2, h * 0.45, 70, 0, 7); ctx.fill();
  ctx.fillStyle = '#1f2a40'; for (let i = 0; i < 7; i++) ctx.fillRect(20 + i * 38, h * 0.6 - (i % 3) * 30, 30, h);
  ctx.fillStyle = '#fff'; ctx.font = `bold 34px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('VIBE', w / 2, 60); ctx.fillText('CODING', w / 2, 100);
});
const poster = group(at(box(0.62, 0.82, 0.03, C.black), 0, 0, 0), at(new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.76), new THREE.MeshStandardMaterial({ map: posterTex })), 0, 0, 0.017));
at(poster, -0.9, 2.3, -ROOM + 0.03);
place(poster);

// ---------------------------------------------------------------- plants
function monstera(scale = 1) {
  const g = new THREE.Group();
  g.add(at(cyl(0.2, 0.16, 0.36, C.pot), 0, 0.18, 0));
  g.add(at(cyl(0.18, 0.18, 0.02, '#5a3e2b'), 0, 0.35, 0));
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + rng(), len = 0.4 + rng() * 0.35;
    const stem = at(cyl(0.01, 0.012, len, C.leafDark, 6), Math.cos(a) * 0.06, 0.35 + len / 2, Math.sin(a) * 0.06);
    stem.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); g.add(stem);
    const leaf = mesh(new THREE.SphereGeometry(0.16, 14, 10), mat(i % 2 ? C.leaf : C.leafDark, { roughness: 0.6, side: THREE.DoubleSide }));
    leaf.scale.set(1, 0.12, 0.75);
    leaf.position.set(Math.cos(a) * (0.12 + len * 0.42), 0.35 + len * 0.95, Math.sin(a) * (0.12 + len * 0.42));
    leaf.rotation.set(Math.sin(a) * 0.6, -a, -Math.cos(a) * 0.6);
    leaf.userData.sway = rng() * 6; g.add(leaf);
  }
  g.scale.setScalar(scale);
  return g;
}
const plantBig = monstera(1.25);
at(plantBig, 2.5, 0.06, -2.45); place(plantBig, { title: '龟背竹', body: '工作室里唯一不需要 Prompt 就能自己长的东西。' });
const plantSmall = monstera(0.4);
at(plantSmall, 1.95, W.y0 + 0.02, -ROOM + 0.12); place(plantSmall);

// hanging pothos on the shelf side
const vine = new THREE.Group();
for (let i = 0; i < 14; i++) { const l = sphere(0.045, i % 2 ? C.leaf : C.leafDark); l.scale.set(1, 0.35, 0.8); at(l, 0, -i * 0.07, Math.sin(i * 0.9) * 0.05); vine.add(l); }
at(vine, -ROOM + 0.4, 2.12, 0.7); place(vine);

// ---------------------------------------------------------------- cat on a cushion
const cushion = rbox(0.7, 0.12, 0.7, '#e5b44b', 0.06);
const catG = new THREE.Group();
const catFur = mat('#f4a259', { roughness: 0.9 });
const catBody = sphere(0.22, catFur); catBody.scale.set(1.3, 0.62, 1); at(catBody, 0, 0.13, 0); catG.add(catBody);
const catHead = sphere(0.13, catFur); at(catHead, 0.26, 0.15, 0.08); catG.add(catHead);
for (const s of [-1, 1]) { const ear = mesh(new THREE.ConeGeometry(0.045, 0.08, 4), catFur); at(ear, 0.29, 0.27, 0.08 + s * 0.06); ear.rotation.z = -0.2; catG.add(ear); }
for (const s of [-1, 1]) { const eye = box(0.005, 0.008, 0.035, C.black); at(eye, 0.385, 0.17, 0.08 + s * 0.045); eye.rotation.y = 0.3 * s; catG.add(eye); }
const stripes = mat('#d9822b');
for (let i = 0; i < 3; i++) { const st = sphere(0.05, stripes); st.scale.set(0.35, 0.5, 1.6); at(st, -0.12 + i * 0.12, 0.23, 0); catG.add(st); }
const tailPivot = new THREE.Group(); at(tailPivot, -0.26, 0.08, 0);
const tail = mesh(new THREE.CapsuleGeometry(0.035, 0.32, 4, 8), catFur); tail.rotation.z = Math.PI / 2; at(tail, -0.12, 0, 0.12); tail.rotation.y = 0.9;
tailPivot.add(tail); catG.add(tailPivot);
at(catG, 0, 0.12, 0, 0.4);
const catSpot = group(cushion, catG);
cushion.position.y = 0.06;
at(catSpot, -0.15, 0.06, -0.2, -0.5);
place(catSpot, { title: '猫', body: '工作室监工。偶尔路过键盘，留下一行 “jjjjjjjjj”。', action: 'cat' });

// ---------------------------------------------------------------- side table: notebook, glasses, plant spray
const side = new THREE.Group();
side.add(at(cyl(0.34, 0.34, 0.04, C.woodLight, 32), 0, 0.5, 0), at(cyl(0.03, 0.03, 0.48, C.black), 0, 0.25, 0), at(cyl(0.2, 0.22, 0.03, C.black, 24), 0, 0.015, 0));
const nb = rbox(0.3, 0.04, 0.22, '#2f3e5c', 0.01); at(nb, -0.04, 0.54, 0.02, 0.3); side.add(nb);
side.add(at(rbox(0.28, 0.02, 0.2, '#fffaf0', 0.005), -0.04, 0.565, 0.02, 0.3));
const book2 = rbox(0.24, 0.05, 0.18, C.coral, 0.01); at(book2, 0.1, 0.545, -0.12, -0.4); side.add(book2);
at(side, 2.38, 0.06, 0.45);
place(side, { title: '立项本', body: '每个项目先在这里写立项报告：要解决什么、不做什么、怎么验收。' });

// robot vacuum
const robo = group(at(cyl(0.2, 0.2, 0.07, '#f5f5f7', 32), 0, 0.035, 0), at(cyl(0.07, 0.07, 0.02, C.teal, 24), 0, 0.075, 0));
const roboLed = sphere(0.015, new THREE.MeshStandardMaterial({ color: '#7cffb2', emissive: '#3dff8f', emissiveIntensity: 2 })); at(roboLed, 0.14, 0.08, 0); robo.add(roboLed);
at(robo, 0.6, 0.06, 1.6); place(robo, { title: '扫地机器人', body: '唯一一个不用写 Prompt、也会自己规划路径的 Agent。' });

// floor cushion stack + a basket of cables
const pouf = rbox(0.55, 0.3, 0.55, C.teal, 0.12); at(pouf, -2.0, 0.21, 1.9); place(pouf);
const basket = group(at(cyl(0.2, 0.17, 0.26, '#d9b98d', 20), 0, 0.13, 0), at(mesh(new THREE.TorusGeometry(0.07, 0.015, 8, 20), mat(C.black)), 0.03, 0.27, 0).rotateX(1.2));
at(basket, -2.45, 0.06, 1.2); place(basket);

// ---------------------------------------------------------------- day / dusk / night
const MODES = {
  day:   { bg: ['#efe7dc', '#dccab3'], hemi: ['#fff5e8', '#a08870', 1.15], sun: ['#fff1dc', 2.1, [6, 10, 4]], sky: ['#78bff2', '#d8eefc'], sunDisc: ['#fff3c4', 0.18], city: 0, bulbs: 0, fill: 0, neon: 0.6, exposure: 1.0, lamp: false },
  dusk:  { bg: ['#f3e1cf', '#d8b9a0'], hemi: ['#ffd9c0', '#6f5a64', 0.75], sun: ['#ffae74', 1.35, [7, 5, 3]], sky: ['#3e4c8f', '#ff9f7a'], sunDisc: ['#ffb070', -0.3], city: 1.2, bulbs: 1.2, fill: 1.2, neon: 1.3, exposure: 1.05, lamp: true },
  night: { bg: ['#1d2140', '#101225'], hemi: ['#7d8bd6', '#1b1a26', 0.3], sun: ['#9db3ff', 0.35, [5, 9, 6]], sky: ['#0b1030', '#2c2f63'], sunDisc: ['#e8eeff', 0.22], city: 2.6, bulbs: 2.4, fill: 2.6, neon: 2.0, exposure: 1.1, lamp: true },
};
const state = { mode: 'dusk', lampOn: true };
const cur = {
  bgTop: new THREE.Color(), bgBot: new THREE.Color(), hemiSky: new THREE.Color(), hemiGround: new THREE.Color(), hemiI: 0,
  sunC: new THREE.Color(), sunI: 0, sunPos: new THREE.Vector3(), skyTop: new THREE.Color(), skyBot: new THREE.Color(), discC: new THREE.Color(), discY: 0,
  city: 0, bulbs: 0, fill: 0, neon: 0, exposure: 1, lamp: 1,
};
function snapMode(m) {
  const p = MODES[m];
  cur.bgTop.set(p.bg[0]); cur.bgBot.set(p.bg[1]); cur.hemiSky.set(p.hemi[0]); cur.hemiGround.set(p.hemi[1]); cur.hemiI = p.hemi[2];
  cur.sunC.set(p.sun[0]); cur.sunI = p.sun[1]; cur.sunPos.fromArray(p.sun[2]); cur.skyTop.set(p.sky[0]); cur.skyBot.set(p.sky[1]);
  cur.discC.set(p.sunDisc[0]); cur.discY = p.sunDisc[1]; cur.city = p.city; cur.bulbs = p.bulbs; cur.fill = p.fill; cur.neon = p.neon; cur.exposure = p.exposure;
}
snapMode('dusk');
const bgCanvas = document.createElement('canvas'); bgCanvas.width = 2; bgCanvas.height = 256;
const bgTex = new THREE.CanvasTexture(bgCanvas); bgTex.colorSpace = THREE.SRGBColorSpace; scene.background = bgTex;
function paintBg() {
  const ctx = bgCanvas.getContext('2d'); const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#' + cur.bgTop.getHexString()); g.addColorStop(1, '#' + cur.bgBot.getHexString());
  ctx.fillStyle = g; ctx.fillRect(0, 0, 2, 256); bgTex.needsUpdate = true;
}
const tmpC = new THREE.Color();
function stepMode(dt) {
  const p = MODES[state.mode], k = 1 - Math.exp(-dt * 3);
  cur.bgTop.lerp(tmpC.set(p.bg[0]), k); cur.bgBot.lerp(tmpC.set(p.bg[1]), k);
  cur.hemiSky.lerp(tmpC.set(p.hemi[0]), k); cur.hemiGround.lerp(tmpC.set(p.hemi[1]), k); cur.hemiI += (p.hemi[2] - cur.hemiI) * k;
  cur.sunC.lerp(tmpC.set(p.sun[0]), k); cur.sunI += (p.sun[1] - cur.sunI) * k; cur.sunPos.lerp(new THREE.Vector3(...p.sun[2]), k);
  cur.skyTop.lerp(tmpC.set(p.sky[0]), k); cur.skyBot.lerp(tmpC.set(p.sky[1]), k); cur.discC.lerp(tmpC.set(p.sunDisc[0]), k); cur.discY += (p.sunDisc[1] - cur.discY) * k;
  for (const key of ['city', 'bulbs', 'fill', 'neon', 'exposure']) cur[key] += (p[key] - cur[key]) * k;
  cur.lamp += ((state.lampOn ? 1 : 0) - cur.lamp) * (1 - Math.exp(-dt * 8));

  paintBg();
  hemi.color.copy(cur.hemiSky); hemi.groundColor.copy(cur.hemiGround); hemi.intensity = cur.hemiI;
  sunLight.color.copy(cur.sunC); sunLight.intensity = cur.sunI; sunLight.position.copy(cur.sunPos);
  skyUniforms.top.value.copy(cur.skyTop); skyUniforms.bottom.value.copy(cur.skyBot);
  sunMatLive.color.copy(cur.discC); sun.position.y = cur.discY;
  cityWindows.forEach((w, i) => { w.material.emissiveIntensity = cur.city * (0.6 + 0.4 * Math.sin(i * 12.9)); });
  bulbMat.emissiveIntensity = cur.bulbs; fill.intensity = cur.fill;
  neon.material.emissiveIntensity = cur.neon;
  renderer.toneMappingExposure = cur.exposure;
  lampLight.intensity = 6 * cur.lamp; bulb.material.emissiveIntensity = 3 * cur.lamp;
}
function setMode(m) {
  state.mode = m;
  document.body.dataset.mode = m;
  document.querySelectorAll('.modes [data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
}
document.querySelectorAll('.modes [data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
const lampBtn = document.getElementById('lamp');
function toggleLamp() { state.lampOn = !state.lampOn; lampBtn.classList.toggle('on', state.lampOn); }
lampBtn.addEventListener('click', toggleLamp);

// ---------------------------------------------------------------- picking
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const tip = document.getElementById('tip');
const card = document.getElementById('card');
let hovered = null, downAt = null;
function pick(e) {
  const r = canvas.getBoundingClientRect();
  pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(items, true)[0];
  if (!hit) return null;
  let o = hit.object; while (o && !o.userData.info) o = o.parent;
  return o && o.userData.info ? o : null;
}
canvas.addEventListener('pointermove', e => {
  const o = pick(e);
  hovered = o;
  canvas.classList.toggle('pointing', !!o);
  if (o) { tip.hidden = false; tip.textContent = o.userData.info.title; tip.style.left = e.clientX + 'px'; tip.style.top = e.clientY + 'px'; }
  else tip.hidden = true;
});
canvas.addEventListener('pointerleave', () => { tip.hidden = true; hovered = null; });
canvas.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', e => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  const o = pick(e);
  if (!o) { card.hidden = true; return; }
  const info = o.userData.info;
  o.userData.bounce = 1;
  if (info.action === 'lamp') toggleLamp();
  if (info.action === 'cat') state.catWake = 2.5;
  let body = info.body;
  if (info.action === 'clock') { const d = new Date(Date.now() + (480 + new Date().getTimezoneOffset()) * 60000); body = `北京时间 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}。指针和你电脑上的时间同步走。`; }
  card.querySelector('h2').textContent = info.title;
  card.querySelector('.body').textContent = body;
  const a = card.querySelector('.link'); a.textContent = info.link ? (info.linkText || '打开 →') : ''; if (info.link) a.href = info.link; else a.removeAttribute('href');
  card.hidden = false;
});
card.querySelector('.close').addEventListener('click', () => { card.hidden = true; });

// ---------------------------------------------------------------- animate
const clockT = new THREE.Clock();
let introT = 0, lastPaint = -1;
const easeOutBack = t => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; };
const camFrom = new THREE.Vector3(16, 13, 16), camTo = camera.position.clone();
camera.position.copy(camFrom);
camera.zoom = 0.75; camera.updateProjectionMatrix();

function tick() {
  const dt = Math.min(clockT.getDelta(), 0.05), t = clockT.elapsedTime;
  introT += dt;

  // intro: camera glide + items pop in one by one
  if (introT < 2.2) {
    const k = 1 - (1 - Math.min(introT / 2.2, 1)) ** 3;
    camera.position.lerpVectors(camFrom, camTo, k);
    camera.zoom = 0.75 + 0.25 * k; camera.updateProjectionMatrix();
  }
  for (const o of items) {
    const start = 0.25 + o.userData.appear * 0.06, p = Math.min(Math.max((introT - start) / 0.55, 0), 1);
    const s = p === 0 ? 0.0001 : easeOutBack(p);
    let lift = 0;
    if (o.userData.bounce) { o.userData.bounce = Math.max(0, o.userData.bounce - dt * 2.5); lift = Math.sin((1 - o.userData.bounce) * Math.PI) * 0.12; }
    else if (o === hovered) lift = 0.04;
    o.scale.setScalar(s);
    o.position.y += ((o.userData.baseY + lift) - o.position.y) * Math.min(1, dt * 14);
  }

  // living details
  if (t - lastPaint > 0.12) { paintCode(t); paintShowcase(t); lastPaint = t; }
  steam.forEach(s => {
    const ph = (t * 0.35 + s.userData.phase) % 1;
    s.position.set(-0.2 + Math.sin(ph * 6 + s.userData.phase * 9) * 0.03, 1.0 + ph * 0.45, -2.05);
    s.scale.setScalar(0.08 + ph * 0.14); s.material.opacity = Math.sin(ph * Math.PI) * 0.35 * (introT > 3 ? 1 : 0);
  });
  catBody.scale.y = 0.62 + Math.sin(t * 2.2) * 0.02;
  const wake = state.catWake ? (state.catWake -= dt, Math.max(state.catWake, 0)) : 0;
  tailPivot.rotation.y = Math.sin(t * (wake ? 9 : 1.6)) * (wake ? 0.6 : 0.25);
  catHead.position.y = 0.15 + (wake ? 0.06 : 0) ;
  plantBig.children.forEach(c => { if (c.userData.sway !== undefined) c.rotation.z += Math.sin(t * 1.3 + c.userData.sway) * 0.0008; });
  // robot vacuum: a slow lissajous around the rug
  const ra = t * 0.18;
  robo.position.x = 0.7 + Math.sin(ra) * 0.95; robo.position.z = 1.0 + Math.sin(ra * 2) * 0.6;
  robo.rotation.y = -Math.atan2(Math.cos(ra * 2) * 1.2, Math.cos(ra) * 0.95) + Math.PI / 2;
  roboLed.material.emissiveIntensity = 1 + Math.sin(t * 4) * 1;
  bulbs.forEach((b, i) => { b.scale.setScalar(1 + Math.sin(t * 2 + i) * 0.08 * Math.min(cur.bulbs, 1)); });
  // clock hands follow Beijing time
  const now = new Date(Date.now() + (480 + new Date().getTimezoneOffset()) * 60000);
  const mins = now.getMinutes() + now.getSeconds() / 60, hrs = (now.getHours() % 12) + mins / 60;
  minHand.rotation.x = -mins / 60 * Math.PI * 2; hourHand.rotation.x = -hrs / 12 * Math.PI * 2;

  stepMode(dt);
  controls.update();
  composer.render();
  requestAnimationFrame(tick);
}
paintBg();
document.getElementById('loading').classList.add('done');
requestAnimationFrame(tick);

// expose a tiny hook for automated screenshots
window.__studio = { setMode, toggleLamp, camera, controls };
