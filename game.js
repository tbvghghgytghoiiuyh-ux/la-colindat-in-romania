import * as THREE from 'three';
import { Sky } from 'three/addons/Sky.js';

// ================= STATE & SAVE =================
const $ = id => document.getElementById(id);
const SAVE_KEY = 'colindat_save_v1';
const SET_KEY = 'colindat_settings_v1';
const CUST_KEY = 'colindat_custom_v1';
const DAYS = [
  { d: 24, m: 'Decembrie', title: 'Ajunul Crăciunului', obj: ['Colindă la 5 case', 'Invită 3 copii în gașcă', 'Împodobește bradul din piață'] },
  { d: 25, m: 'Decembrie', title: 'Crăciunul', obj: ['Deschide cadoul de sub brad (acasă)', 'Colindă la 3 case', 'Construiește un om de zăpadă'] },
  { d: 26, m: 'Decembrie', title: 'A doua zi de Crăciun', obj: ['Explorează satul', 'Lovește 5 ținte cu bulgări', 'Vorbește cu 5 oameni'] },
  { d: 27, m: 'Decembrie', title: 'Zi liberă', obj: ['Cumpără un cadou de la magazin', 'Colindă la 3 case', 'Vorbește cu 3 oameni'] },
  { d: 28, m: 'Decembrie', title: 'Zi liberă', obj: ['Construiește un om de zăpadă', 'Lovește 5 ținte cu bulgări', 'Colindă la 3 case'] },
  { d: 29, m: 'Decembrie', title: 'Zi liberă', obj: ['Cumpără un cadou de la magazin', 'Vorbește cu 5 oameni', 'Colindă la 4 case'] },
  { d: 30, m: 'Decembrie', title: 'Pregătiri de Revelion', obj: ['Cumpără un cadou de la magazin', 'Colindă la 4 case', 'Invită 3 copii în gașcă'] },
  { d: 31, m: 'Decembrie', title: 'Revelion', obj: ['Mergi în piață la miezul nopții', 'Colindă cu Pluguşorul la 4 case', 'Dansează în piață'] },
  { d: 1, m: 'Ianuarie', title: 'Anul Nou', obj: ['Mergi cu Sorcova la 4 case', 'Vorbește cu 5 oameni', 'Construiește un om de zăpadă'] },
];
function dayInfo(i) {
  if (i < DAYS.length) return DAYS[i];
  const n = i - DAYS.length + 2;
  return { d: n, m: 'Ianuarie', title: 'Zi de iarnă', obj: ['Colindă la 3 case', 'Lovește 5 ținte cu bulgări', 'Vorbește cu 3 oameni'] };
}
let settings = Object.assign({ quality: 'high', music: 0.4, sfx: 0.7, sens: 1, snow: true }, JSON.parse(localStorage.getItem(SET_KEY) || '{}'));
let custom = Object.assign({ gender: 'boy', jacket: '#b3202a', pants: '#22304a', hat: '#f2f2f2', hair: '#3b2414', skin: '#e8b896' }, JSON.parse(localStorage.getItem(CUST_KEY) || '{}'));
let S = null; // game state
function newState() {
  return { day: 0, time: 17 * 60, money: 20, inv: {}, pos: [0, 0, 40], visited: {}, progress: {}, gang: 0, totalCarols: 0, treeDecor: 0 };
}

// ================= RENDERER =================
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.domElement.className = 'game';
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x9fb0c8, 0.012);
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 900);
function applyQuality() {
  const q = settings.quality;
  const pr = { low: 0.6, medium: 0.85, high: 1, ultra: Math.min(devicePixelRatio, 2) }[q];
  renderer.setPixelRatio(pr * (q === 'ultra' ? 1 : Math.min(devicePixelRatio, 1.5)));
  renderer.shadowMap.enabled = q !== 'low';
  sun.shadow.mapSize.set(q === 'ultra' ? 4096 : q === 'high' ? 2048 : 1024, q === 'ultra' ? 4096 : q === 'high' ? 2048 : 1024);
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  renderer.setSize(innerWidth, innerHeight);
}
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// ================= LIGHTS & SKY =================
const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x8a8f9a, 0.6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1dd, 2.2);
sun.castShadow = true; sun.shadow.camera.left = -80; sun.shadow.camera.right = 80; sun.shadow.camera.top = 80; sun.shadow.camera.bottom = -80;
sun.shadow.camera.far = 400; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(sun); scene.add(sun.target);
const moon = new THREE.DirectionalLight(0x8fa8ff, 0.0); scene.add(moon);
const sky = new Sky(); sky.scale.setScalar(4000); scene.add(sky);
const su = sky.material.uniforms; su.turbidity.value = 6; su.rayleigh.value = 1.5; su.mieCoefficient.value = 0.005; su.mieDirectionalG.value = 0.8;
// stars
const starGeo = new THREE.BufferGeometry(); const sp = [];
for (let i = 0; i < 2500; i++) { const v = new THREE.Vector3().randomDirection(); if (v.y < 0.05) v.y = -v.y + 0.05; v.multiplyScalar(1500); sp.push(v.x, v.y, v.z); }
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, fog: false }));
scene.add(stars);
const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: 0xf4f1e0, fog: false }));
scene.add(moonMesh);

// ================= TEXTURES (procedural) =================
function canvasTex(w, h, draw, repeat = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const rnd = (a, b) => a + Math.random() * (b - a);
const snowTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#eef3fa'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { const v = 215 + Math.random() * 40 | 0; g.fillStyle = `rgba(${v},${v + 5},${v + 15},${Math.random() * .5})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2 + Math.random() * 3); }
  for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(Math.random() * w, Math.random() * h, 1, 1); }
}, 60);
const snowNorm = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8080ff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgb(${110 + Math.random() * 40},${110 + Math.random() * 40},255)`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } }, 60);
snowNorm.colorSpace = THREE.NoColorSpace;
const roadTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#5d6168'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 12000; i++) { const v = 70 + Math.random() * 60 | 0; g.fillStyle = `rgb(${v},${v},${v + 4})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  for (let i = 0; i < 160; i++) { g.fillStyle = "rgba(240,245,250,.45)"; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rnd(3, 14), rnd(2, 6), Math.random() * 3, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(235,235,220,.8)'; for (let y = 0; y < h; y += 64) g.fillRect(w / 2 - 4, y, 8, 34);
  g.fillStyle = 'rgba(245,248,252,.9)'; g.fillRect(0, 0, 40, h); g.fillRect(w - 40, 0, 40, h);
});
function windowTex(cols, rows, base, litChance) {
  return canvasTex(cols * 32, rows * 32, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .08})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(c * 32 + 6, r * 32 + 7, 20, 18);
      g.fillStyle = '#1b2230'; g.fillRect(c * 32 + 7, r * 32 + 8, 18, 16);
      g.fillStyle = 'rgba(200,200,200,.5)'; g.fillRect(c * 32 + 4, r * 32 + 25, 24, 3);
    }
  });
}
function emissiveWin(cols, rows, litChance) {
  return canvasTex(cols * 32, rows * 32, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (Math.random() < litChance) {
      const warm = Math.random(); g.fillStyle = warm < .7 ? '#ffb85c' : warm < .9 ? '#ffe2a8' : '#9ec8ff';
      g.fillRect(c * 32 + 7, r * 32 + 8, 18, 16);
      if (Math.random() < .3) { for (let k = 0; k < 6; k++) { g.fillStyle = ['#ff3040', '#30ff60', '#4080ff', '#ffd030'][k % 4]; g.fillRect(c * 32 + 7 + k * 3, r * 32 + 6, 2, 2); } }
    }
  });
}
const woodTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6b4526'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = `rgba(0,0,0,${.15 + Math.random() * .15})`; g.fillRect(0, y, w, 2); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(40,20,5,.2)'; g.fillRect(Math.random() * w, y + Math.random() * 14, rnd(10, 50), 1); } } });
const roofTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f4f7fb'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(150,160,180,${Math.random() * .25})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 2); } }, 2);

// ================= MATERIALS =================
const M = {
  snow: new THREE.MeshStandardMaterial({ map: snowTex, normalMap: snowNorm, normalScale: new THREE.Vector2(.4, .4), roughness: .85, metalness: 0 }),
  road: new THREE.MeshStandardMaterial({ map: roadTex, roughness: .55, metalness: .05 }),
  roof: new THREE.MeshStandardMaterial({ map: roofTex, roughness: .9 }),
  wood: new THREE.MeshStandardMaterial({ map: woodTex, roughness: .85 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x222222, roughness: .6 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x555b66, roughness: .4, metalness: .8 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x111822, roughness: .05, metalness: .9 }),
  trunk: new THREE.MeshStandardMaterial({ color: 0x4a3020, roughness: .9 }),
  pine: new THREE.MeshStandardMaterial({ color: 0x1d4a2c, roughness: .8 }),
  pineSnow: new THREE.MeshStandardMaterial({ color: 0xf0f4fa, roughness: .9 }),
  lampOn: new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffc070, emissiveIntensity: 0 }),
};
const bulbMats = [0xff2a3a, 0x2aff5a, 0x3a7bff, 0xffd02a, 0xffffff].map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2 }));
const nightMats = []; // materials whose emissive turns on at night

// ================= WORLD =================
const WORLD = 260;
const colliders = []; // {minX,maxX,minZ,maxZ}
const interact = []; // {pos:Vector3, type, data, label}
const snowTargets = [];
function addBox(minX, maxX, minZ, maxZ) { colliders.push({ minX, maxX, minZ, maxZ }); }
function shadowAll(o) { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; }

const ground = new THREE.Mesh(new THREE.PlaneGeometry(WORLD * 2.4, WORLD * 2.4, 1, 1), M.snow);
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
// snow drifts around edges (hills)
for (let i = 0; i < 70; i++) {
  const a = Math.random() * Math.PI * 2, r = rnd(WORLD * .95, WORLD * 1.15);
  const h = new THREE.Mesh(new THREE.SphereGeometry(rnd(20, 45), 16, 10), M.snow);
  h.scale.y = rnd(.3, .7); h.position.set(Math.cos(a) * r, -3, Math.sin(a) * r); h.receiveShadow = true; scene.add(h);
}

// Road grid for city (x,z in [-120,120]), village on z>140
const ROADS = [];
function road(x, z, w, l, rotY) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), M.road.clone());
  m.material.map = roadTex.clone(); m.material.map.repeat.set(1, l / w); m.material.map.needsUpdate = true;
  m.rotation.x = -Math.PI / 2; m.rotation.z = rotY; m.position.set(x, 0.02, z); m.receiveShadow = true; scene.add(m);
  ROADS.push({ x, z, w, l, rot: rotY });
}
const GRID = [-120, -60, 0, 60, 120];
GRID.forEach(x => road(x, 0, 12, 252, 0));
GRID.forEach(z => road(0, z, 12, 252, Math.PI / 2));
road(0, 190, 10, 140, 0); // road to village
road(0, 200, 10, 200, Math.PI / 2);

// --- Communist block
function block(x, z, w, d, floors, rot = 0) {
  const g = new THREE.Group();
  const h = floors * 3;
  const base = ['#c9c1b0', '#bfb5a2', '#d6cdb8', '#a9a59b', '#c7b79a'][Math.random() * 5 | 0];
  const cols = Math.round(w / 2.6), rows = floors;
  const tex = windowTex(cols, rows, base); const em = emissiveWin(cols, rows, .45);
  const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: em, emissive: 0xffffff, emissiveIntensity: 0, roughness: .9 });
  nightMats.push({ m: mat, k: 1.4 });
  const side = new THREE.MeshStandardMaterial({ map: windowTex(Math.round(d / 2.6), rows, base), roughness: .9 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, M.roof, M.roof, mat, mat]);
  body.position.y = h / 2; g.add(body);
  // balconies
  for (let f = 1; f < floors; f++) for (let c = 0; c < cols; c += 2) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1, .9), new THREE.MeshStandardMaterial({ color: base, roughness: .9 }));
    b.position.set(-w / 2 + (c + .5) * (w / cols), f * 3 + .5, d / 2 + .45); g.add(b);
    const bs = new THREE.Mesh(new THREE.BoxGeometry(2.2, .12, .9), M.pineSnow); bs.position.set(b.position.x, f * 3 + 1.06, b.position.z); g.add(bs);
  }
  // entrance
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.4, .2), M.dark); door.position.set(0, 1.2, d / 2 + .1); g.add(door);
  const can = new THREE.Mesh(new THREE.BoxGeometry(3, .2, 1.5), M.metal); can.position.set(0, 2.7, d / 2 + .75); g.add(can);
  const roofSnow = new THREE.Mesh(new THREE.BoxGeometry(w + .3, .4, d + .3), M.pineSnow); roofSnow.position.y = h + .2; g.add(roofSnow);
  g.position.set(x, 0, z); g.rotation.y = rot; scene.add(shadowAll(g));
  const hw = (rot % Math.PI === 0 ? w : d) / 2, hd = (rot % Math.PI === 0 ? d : w) / 2;
  addBox(x - hw, x + hw, z - hd, z + hd);
  const dp = new THREE.Vector3(0, 0, d / 2 + 1.5).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot).add(g.position);
  interact.push({ pos: dp, type: 'house', id: 'b' + x + '_' + z, label: 'Bloc – scara ' + (Math.random() * 9 + 1 | 0), owner: randomOwner() });
  snowTargets.push(null);
}

// --- House (traditional or modern)
function house(x, z, rot, style) {
  const g = new THREE.Group();
  const w = rnd(8, 11), d = rnd(7, 9), h = style === 'villa' ? 6.5 : 3.4;
  const wall = style === 'trad' ? ['#f3efe6', '#e8e2d2', '#dfe8f0', '#f0e2c6'][Math.random() * 4 | 0] : ['#ece9e4', '#d9d4cc', '#c8cfd6', '#f1e7d8'][Math.random() * 4 | 0];
  const wm = new THREE.MeshStandardMaterial({ color: wall, roughness: .95 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wm); body.position.y = h / 2; g.add(body);
  if (style === 'trad') { // blue trim band
    const band = new THREE.Mesh(new THREE.BoxGeometry(w + .05, .5, d + .05), new THREE.MeshStandardMaterial({ color: 0x2b5ea8 })); band.position.y = .25; g.add(band);
  }
  // roof
  if (style === 'villa') {
    const r = new THREE.Mesh(new THREE.BoxGeometry(w + 1, .5, d + 1), M.pineSnow); r.position.y = h + .25; g.add(r);
  } else {
    const roofH = 3.2; const shape = new THREE.Shape(); shape.moveTo(-w / 2 - .6, 0); shape.lineTo(0, roofH); shape.lineTo(w / 2 + .6, 0); shape.lineTo(-w / 2 - .6, 0);
    const rg = new THREE.ExtrudeGeometry(shape, { depth: d + 1.2, bevelEnabled: false }); rg.translate(0, 0, -(d + 1.2) / 2);
    const roof = new THREE.Mesh(rg, M.roof); roof.position.y = h; g.add(roof);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(.8, 2, .8), new THREE.MeshStandardMaterial({ color: 0x8a4b3a })); ch.position.set(w / 4, h + 2.4, 0); g.add(ch);
  }
  // windows
  const winMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, emissive: 0xffb060, emissiveIntensity: 0, roughness: .2 });
  nightMats.push({ m: winMat, k: 1.6 });
  for (const sx of [-w / 3, w / 3]) {
    const wi = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, .1), winMat); wi.position.set(sx, h * .55, d / 2 + .05); g.add(wi);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(1.6, .12, .2), M.wood); fr.position.set(sx, h * .55 - .7, d / 2 + .1); g.add(fr);
    if (style === 'villa') { const w2 = wi.clone(); w2.position.y = h * .8; g.add(w2); }
  }
  // door
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, .15), M.wood); door.position.set(0, 1.1, d / 2 + .08); g.add(door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.06), M.metal); knob.position.set(.4, 1.1, d / 2 + .2); g.add(knob);
  // christmas lights on facade
  const lights = new THREE.Group();
  for (let i = 0; i <= 16; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.07, 6, 4), bulbMats[i % 5]); b.position.set(-w / 2 + i * w / 16, h - .15 - Math.sin(i / 16 * Math.PI * 4) * .12, d / 2 + .15); lights.add(b); }
  g.add(lights);
  // wreath
  const wr = new THREE.Mesh(new THREE.TorusGeometry(.3, .08, 8, 16), M.pine); wr.position.set(0, 1.8, d / 2 + .2); g.add(wr);
  // fence
  const fence = new THREE.Group();
  for (let i = -6; i <= 6; i++) { if (Math.abs(i) < 1) continue; const p = new THREE.Mesh(new THREE.BoxGeometry(.12, 1.1, .08), M.wood); p.position.set(i * .9, .55, d / 2 + 5); fence.add(p); }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(11, .1, .06), M.wood); rail.position.set(0, .8, d / 2 + 5); fence.add(rail);
  g.add(fence);
  g.position.set(x, 0, z); g.rotation.y = rot; scene.add(shadowAll(g));
  const c = Math.cos(rot), s = Math.sin(rot); const hw = Math.abs(c) * w / 2 + Math.abs(s) * d / 2, hd = Math.abs(s) * w / 2 + Math.abs(c) * d / 2;
  addBox(x - hw, x + hw, z - hd, z + hd);
  const dp = new THREE.Vector3(0, 0, d / 2 + 1.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot).add(g.position);
  interact.push({ pos: dp, type: 'house', id: 'h' + Math.round(x) + '_' + Math.round(z), label: style === 'trad' ? 'Casă tradițională' : style === 'villa' ? 'Vilă' : 'Casă', owner: randomOwner() });
}

function pine(x, z, s = 1, lights = false) {
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.CylinderGeometry(.25 * s, .35 * s, 2 * s), M.trunk); t.position.y = s; g.add(t);
  for (let i = 0; i < 4; i++) {
    const r = (2.6 - i * .55) * s, hh = 2.4 * s;
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, hh, 10), M.pine); c.position.y = 2 * s + i * 1.3 * s + hh / 2; g.add(c);
    const sc = new THREE.Mesh(new THREE.ConeGeometry(r * .92, hh * .35, 10), M.pineSnow); sc.position.y = c.position.y + hh * .33; g.add(sc);
    if (lights) for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2 + i; const b = new THREE.Mesh(new THREE.SphereGeometry(.12 * s, 6, 4), bulbMats[(k + i) % 5]); b.position.set(Math.cos(a) * r * .8, c.position.y - hh * .25, Math.sin(a) * r * .8); g.add(b); }
  }
  g.position.set(x, 0, z); scene.add(shadowAll(g)); addBox(x - .5 * s, x + .5 * s, z - .5 * s, z + .5 * s);
  return g;
}

function lamp(x, z) {
  const g = new THREE.Group();
  const p = new THREE.Mesh(new THREE.CylinderGeometry(.08, .12, 6), M.metal); p.position.y = 3; g.add(p);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.2, .08, .08), M.metal); arm.position.set(.5, 5.9, 0); g.add(arm);
  const head = new THREE.Mesh(new THREE.BoxGeometry(.6, .2, .35), M.lampOn); head.position.set(1, 5.8, 0); g.add(head);
  g.position.set(x, 0, z); scene.add(shadowAll(g));
  return new THREE.Vector3(x + 1, 5.6, z);
}

const carColors = [0xb01818, 0x1a3a7a, 0xdddddd, 0x222222, 0x3d6b3d, 0x8a8a8a, 0xd9b21c];
function car(color) {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color, roughness: .25, metalness: .7 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.9, .7, 4.3), paint); b.position.y = .65; g.add(b);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.7, .6, 2.2), M.glass); cab.position.set(0, 1.3, -.2); g.add(cab);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.72, .12, 2), M.pineSnow); top.position.set(0, 1.66, -.2); g.add(top);
  for (const [wx, wz] of [[-.9, 1.4], [.9, 1.4], [-.9, -1.4], [.9, -1.4]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, .25, 14), M.dark); w.rotation.z = Math.PI / 2; w.position.set(wx, .35, wz); g.add(w); }
  const hl = new THREE.MeshStandardMaterial({ color: 0xffffee, emissive: 0xffffcc, emissiveIntensity: 1.5 }); const tl = new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff1010, emissiveIntensity: 1 });
  for (const x of [-.65, .65]) { const h = new THREE.Mesh(new THREE.BoxGeometry(.35, .15, .05), hl); h.position.set(x, .75, 2.16); g.add(h); const t = new THREE.Mesh(new THREE.BoxGeometry(.35, .15, .05), tl); t.position.set(x, .75, -2.16); g.add(t); }
  return shadowAll(g);
}

function snowman(x, z) {
  const g = new THREE.Group(); const sm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9 });
  [[.9, .9], [.65, 2.3], [.45, 3.3]].forEach(([r, y]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), sm); s.position.y = y; g.add(s); });
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.08, .45, 8), new THREE.MeshStandardMaterial({ color: 0xff7a00 })); nose.rotation.x = Math.PI / 2; nose.position.set(0, 3.3, .6); g.add(nose);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, .6, 16), M.dark); hat.position.y = 3.95; g.add(hat);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .06, 16), M.dark); brim.position.y = 3.68; g.add(brim);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(.45, .1, 8, 16), new THREE.MeshStandardMaterial({ color: 0xc8102e })); scarf.rotation.x = Math.PI / 2; scarf.position.y = 2.85; g.add(scarf);
  for (const ex of [-.15, .15]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.05), M.dark); e.position.set(ex, 3.45, .4); g.add(e); }
  g.position.set(x, 0, z); scene.add(shadowAll(g)); return g;
}

function randomOwner() {
  const names = ['Doamna Ionescu', 'Nea Gheorghe', 'Tanti Maria', 'Domnul Popescu', 'Bunica Ana', 'Familia Dumitru', 'Nea Vasile', 'Doamna Stan', 'Domnul Radu', 'Tanti Elena', 'Familia Munteanu', 'Bunicul Ion'];
  return names[Math.random() * names.length | 0];
}

// Build city
const lampPositions = [];
const blockCells = [[-90, -90], [-90, -30], [-30, -90], [30, -90], [90, -90], [-90, 30], [90, -30], [90, 30], [-90, 90], [90, 90]];
blockCells.forEach(([cx, cz]) => { block(cx, cz - 12, 34, 11, 4 + (Math.random() * 7 | 0)); block(cx, cz + 14, 34, 11, 4 + (Math.random() * 5 | 0), Math.PI); });
// modern houses & villas
[[-30, 30], [30, 30], [-30, 90], [30, 90]].forEach(([cx, cz]) => {
  house(cx - 12, cz - 13, 0, Math.random() < .5 ? 'villa' : 'modern'); house(cx + 12, cz - 13, 0, 'modern');
  house(cx - 12, cz + 13, Math.PI, 'modern'); house(cx + 12, cz + 13, Math.PI, Math.random() < .5 ? 'villa' : 'modern');
});
// main square (0,0 cell) is crossroad; plaza at (-30,-30) & (30,-30): church + market
function church(x, z) {
  const g = new THREE.Group(); const wm = new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: .9 });
  const nave = new THREE.Mesh(new THREE.BoxGeometry(12, 9, 22), wm); nave.position.y = 4.5; g.add(nave);
  const shape = new THREE.Shape(); shape.moveTo(-6.6, 0); shape.lineTo(0, 5); shape.lineTo(6.6, 0);
  const rg = new THREE.ExtrudeGeometry(shape, { depth: 23, bevelEnabled: false }); rg.translate(0, 0, -11.5);
  const roof = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: 0x3a4a5a, roughness: .6, metalness: .3 })); roof.position.y = 9; g.add(roof);
  const rs = new THREE.Mesh(rg, M.pineSnow); rs.scale.set(.98, .4, .98); rs.position.y = 11.8; g.add(rs);
  const tower = new THREE.Mesh(new THREE.BoxGeometry(5, 20, 5), wm); tower.position.set(0, 10, 12); g.add(tower);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(3.6, 9, 4), new THREE.MeshStandardMaterial({ color: 0x2a3442, roughness: .4, metalness: .6 })); spire.rotation.y = Math.PI / 4; spire.position.set(0, 24.5, 12); g.add(spire);
  const cross = new THREE.Group(); const cm = new THREE.MeshStandardMaterial({ color: 0xffd23f, metalness: 1, roughness: .2 });
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(.2, 2, .2), cm), c2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, .2, .2), cm); c2.position.y = .4; cross.add(c1, c2); cross.position.set(0, 30, 12); g.add(cross);
  const winM = new THREE.MeshStandardMaterial({ color: 0x334, emissive: 0xffc070, emissiveIntensity: 0 }); nightMats.push({ m: winM, k: 2 });
  for (let i = -3; i <= 3; i++) for (const sx of [-6.05, 6.05]) { const w = new THREE.Mesh(new THREE.BoxGeometry(.1, 3, 1.2), winM); w.position.set(sx, 5, i * 3); g.add(w); }
  const door = new THREE.Mesh(new THREE.BoxGeometry(2, 3.5, .2), M.wood); door.position.set(0, 1.75, 14.55); g.add(door);
  g.position.set(x, 0, z); scene.add(shadowAll(g)); addBox(x - 6, x + 6, z - 11, z + 14.6);
  interact.push({ pos: new THREE.Vector3(x, 0, z + 16), type: 'church', label: 'Biserica Sf. Nicolae' });
}
church(-30, -38);
// Market / shop
function shop(x, z, name, kind) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(16, 5, 10), new THREE.MeshStandardMaterial({ color: kind === 'gas' ? 0xe6e6e6 : 0xdad5cc, roughness: .8 })); b.position.y = 2.5; g.add(b);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(12, 3, .1), new THREE.MeshStandardMaterial({ color: 0x223, emissive: 0xfff0d0, emissiveIntensity: .9, roughness: .1 })); glass.position.set(0, 1.9, 5.05); g.add(glass);
  const sign = canvasTex(512, 96, (gg, w, h) => { gg.fillStyle = kind === 'gas' ? '#0a7a3a' : '#c8102e'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#fff'; gg.font = 'bold 56px Arial'; gg.textAlign = 'center'; gg.fillText(name, w / 2, 68); });
  const sm = new THREE.MeshStandardMaterial({ map: sign, emissiveMap: sign, emissive: 0xffffff, emissiveIntensity: .8 });
  const s = new THREE.Mesh(new THREE.BoxGeometry(14, 1.4, .3), sm); s.position.set(0, 5.6, 5); g.add(s);
  const top = new THREE.Mesh(new THREE.BoxGeometry(16.3, .3, 10.3), M.pineSnow); top.position.y = 5.1; g.add(top);
  if (kind === 'gas') { const can = new THREE.Mesh(new THREE.BoxGeometry(14, .5, 9), new THREE.MeshStandardMaterial({ color: 0x0a7a3a })); can.position.set(0, 5.5, 12); g.add(can); for (const px of [-5, 5]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.5, 5.3, .5), M.metal); p.position.set(px, 2.65, 12); g.add(p); const pump = new THREE.Mesh(new THREE.BoxGeometry(1, 1.8, .7), new THREE.MeshStandardMaterial({ color: 0xdddddd })); pump.position.set(px * .5, .9, 12); g.add(pump); } }
  g.position.set(x, 0, z); scene.add(shadowAll(g)); addBox(x - 8, x + 8, z - 5, z + 5);
  interact.push({ pos: new THREE.Vector3(x, 0, z + 6.5), type: 'shop', label: name });
}
shop(30, -42, 'SUPERMARKET', 'shop'); shop(30, -18, 'COVRIGĂRIE', 'shop'); shop(-90, 150, 'PETROM', 'gas');
// Central square with big tree at (0,-30) area? put plaza in cell (-30,-30) front of church & (30,-30)
const plaza = new THREE.Mesh(new THREE.CircleGeometry(14, 40), new THREE.MeshStandardMaterial({ color: 0xcfd6df, roughness: .5, metalness: .1 })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(-30, .03, -18); scene.add(plaza);
const bigTree = pine(-30, -18, 2.4, true);
const treeStar = new THREE.Mesh(new THREE.OctahedronGeometry(1.2), new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffc020, emissiveIntensity: 3 })); treeStar.position.set(-30, 19.5, -18); scene.add(treeStar);
interact.push({ pos: new THREE.Vector3(-30, 0, -10), type: 'tree', label: 'Bradul din piață' });
const treeLight = new THREE.PointLight(0xffc070, 0, 40, 1.5); treeLight.position.set(-30, 8, -18); scene.add(treeLight);
// home (player's home) – a house with gift
house(-12, 47, Math.PI, 'trad'); interact.pop();
interact.push({ pos: new THREE.Vector3(-12, 0, 41.5), type: 'home', label: 'Acasă' });
// Park with trees & snow targets
for (let i = 0; i < 40; i++) { let x, z; do { x = rnd(-125, 125); z = rnd(-125, 125); } while (onRoad(x, z, 8) || inCollider(x, z, 3)); pine(x, z, rnd(.8, 1.4)); }
function onRoad(x, z, m = 7) { return GRID.some(g => Math.abs(x - g) < m) || GRID.some(g => Math.abs(z - g) < m) || (Math.abs(x) < m && z > 120 && z < 260) || (Math.abs(z - 200) < m); }
function inCollider(x, z, m = 0) { return colliders.some(c => x > c.minX - m && x < c.maxX + m && z > c.minZ - m && z < c.maxZ + m); }
// Snowmen decor & targets
[[-40, -5], [44, 44], [-75, 60], [5, 150]].forEach(([x, z]) => { const s = snowman(x, z); snowTargets.push(s); addBox(x - .8, x + .8, z - .8, z + .8); });
// Village (z 160-240): traditional houses along road z=200
for (let i = -8; i <= 8; i++) { if (i === 0) continue; const x = i * 12; house(x, 186, 0, 'trad'); house(x, 214, Math.PI, 'trad'); }
for (let i = 0; i < 30; i++) { const x = rnd(-120, 120), z = rnd(225, 250); pine(x, z, rnd(1, 1.6)); }
// Village church
church(110, 160);
// lamps along roads
for (const gx of GRID) for (let z = -115; z <= 115; z += 23) { if (Math.abs(z % 60) < 8) continue; lampPositions.push(lamp(gx + 7, z)); }
for (let x = -110; x <= 110; x += 20) lampPositions.push(lamp(x, 206));
// a limited pool of real point lights that follow the nearest lamps (perf)
const lampPool = []; for (let i = 0; i < 8; i++) { const l = new THREE.PointLight(0xffc27a, 0, 22, 1.6); scene.add(l); lampPool.push(l); }
// parked cars
for (let i = 0; i < 40; i++) { const gx = GRID[Math.random() * 5 | 0]; const z = rnd(-115, 115); if (Math.abs(z % 60) < 10) continue; const c = car(carColors[Math.random() * carColors.length | 0]); const side = Math.random() < .5 ? -1 : 1; c.position.set(gx + side * 4.3, 0, z); c.rotation.y = side > 0 ? 0 : Math.PI; scene.add(c); addBox(c.position.x - 1, c.position.x + 1, z - 2.2, z + 2.2); }
// traffic
const traffic = [];
for (let i = 0; i < 12; i++) {
  const c = car(carColors[Math.random() * carColors.length | 0]); scene.add(c);
  const axis = Math.random() < .5 ? 'x' : 'z'; const lane = GRID[Math.random() * 5 | 0]; const dir = Math.random() < .5 ? 1 : -1;
  traffic.push({ c, axis, lane, dir, t: rnd(-125, 125), speed: rnd(8, 13) });
}

// ================= SNOWFALL =================
const SNOW_N = 9000;
const snowGeo = new THREE.BufferGeometry(); const snowPos = new Float32Array(SNOW_N * 3); const snowVel = new Float32Array(SNOW_N);
for (let i = 0; i < SNOW_N; i++) { snowPos[i * 3] = rnd(-60, 60); snowPos[i * 3 + 1] = rnd(0, 40); snowPos[i * 3 + 2] = rnd(-60, 60); snowVel[i] = rnd(1, 2.5); }
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const flake = canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
const snowPts = new THREE.Points(snowGeo, new THREE.PointsMaterial({ size: .18, map: flake, transparent: true, depthWrite: false, opacity: .9 }));
scene.add(snowPts);
let weather = 'snow', weatherTimer = 120;

// ================= CHARACTERS =================
function humanoid(o) {
  const g = new THREE.Group();
  const k = o.kid ? .72 : o.old ? .95 : 1;
  const skin = new THREE.MeshStandardMaterial({ color: o.skin, roughness: .6 });
  const jacket = new THREE.MeshStandardMaterial({ color: o.jacket, roughness: .75 });
  const pants = new THREE.MeshStandardMaterial({ color: o.pants, roughness: .85 });
  const hatM = new THREE.MeshStandardMaterial({ color: o.hat, roughness: .9 });
  const hairM = new THREE.MeshStandardMaterial({ color: o.hair, roughness: .8 });
  const bootM = new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: .7 });
  const parts = {};
  const hips = new THREE.Group(); hips.position.y = .95 * k; g.add(hips);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.27 * k, .55 * k, 6, 12), jacket); torso.position.y = .45 * k; torso.scale.z = .75; hips.add(torso);
  const zip = new THREE.Mesh(new THREE.BoxGeometry(.03, .6 * k, .02), M.metal); zip.position.set(0, .45 * k, .21 * k); hips.add(zip);
  const head = new THREE.Group(); head.position.y = 1.07 * k; hips.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(.2 * k, 20, 16), skin); skull.scale.set(.92, 1.05, .98); head.add(skull);
  for (const ex of [-.07, .07]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.025 * k, 8, 6), M.dark); e.position.set(ex * k, .03 * k, .18 * k); head.add(e); }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.03 * k, 8, 6), skin); nose.position.set(0, -.02 * k, .2 * k); head.add(nose);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(.215 * k, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), hairM); hair.position.y = .02 * k; head.add(hair);
  if (o.girl) { const pony = new THREE.Mesh(new THREE.CapsuleGeometry(.07 * k, .3 * k, 4, 8), hairM); pony.position.set(0, -.15 * k, -.18 * k); head.add(pony); }
  if (o.old) { const beard = new THREE.Mesh(new THREE.SphereGeometry(.12 * k, 10, 8), new THREE.MeshStandardMaterial({ color: 0xdddddd })); beard.position.set(0, -.13 * k, .12 * k); beard.scale.set(1, .8, .6); if (!o.girl) head.add(beard); }
  const hat = new THREE.Mesh(new THREE.SphereGeometry(.22 * k, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.1), hatM); hat.position.y = .05 * k; hat.scale.y = 1.1; head.add(hat);
  if (o.santa) { const cone = new THREE.Mesh(new THREE.ConeGeometry(.2 * k, .4 * k, 12), new THREE.MeshStandardMaterial({ color: 0xc8102e })); cone.position.set(0, .3 * k, -.05); cone.rotation.x = -.4; head.add(cone); const pom = new THREE.Mesh(new THREE.SphereGeometry(.06 * k), new THREE.MeshStandardMaterial({ color: 0xffffff })); pom.position.set(0, .45 * k, -.15); head.add(pom); }
  else { const pom = new THREE.Mesh(new THREE.SphereGeometry(.07 * k, 10, 8), hatM); pom.position.y = .27 * k; head.add(pom); }
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(.13 * k, .05 * k, 8, 16), new THREE.MeshStandardMaterial({ color: o.scarf || 0xc8102e })); scarf.rotation.x = Math.PI / 2; scarf.position.y = .87 * k; hips.add(scarf);
  function limb(len, r, mat, x, y, parent, foot) {
    const j = new THREE.Group(); j.position.set(x, y, 0); parent.add(j);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 10), mat); m.position.y = -len / 2 - r; j.add(m);
    if (foot) { const f = new THREE.Mesh(new THREE.BoxGeometry(r * 2.2, r * 1.4, r * 3.4), bootM); f.position.set(0, -len - r * 1.6, r * .8); j.add(f); }
    else { const hnd = new THREE.Mesh(new THREE.SphereGeometry(r * 1.15, 8, 6), new THREE.MeshStandardMaterial({ color: o.gloves || 0x333333 })); hnd.position.y = -len - r * 1.6; j.add(hnd); }
    return j;
  }
  parts.legL = limb(.55 * k, .1 * k, pants, -.13 * k, 0, hips, true);
  parts.legR = limb(.55 * k, .1 * k, pants, .13 * k, 0, hips, true);
  parts.armL = limb(.5 * k, .08 * k, jacket, -.36 * k, .82 * k, hips);
  parts.armR = limb(.5 * k, .08 * k, jacket, .36 * k, .82 * k, hips);
  parts.hips = hips; parts.head = head; parts.k = k;
  g.userData.parts = parts; shadowAll(g);
  return g;
}
function animate(g, speed, t, mode) {
  const p = g.userData.parts; const k = p.k;
  if (mode === 'dance') {
    p.armL.rotation.z = Math.sin(t * 8) * 1.2 - 1.4; p.armR.rotation.z = -Math.sin(t * 8) * 1.2 + 1.4;
    p.legL.rotation.x = Math.sin(t * 8) * .4; p.legR.rotation.x = -Math.sin(t * 8) * .4; p.hips.position.y = .95 * k + Math.abs(Math.sin(t * 8)) * .12; p.hips.rotation.y = Math.sin(t * 4) * .5; return;
  }
  if (mode === 'sing') {
    p.armL.rotation.x = -1.2 + Math.sin(t * 3) * .1; p.armR.rotation.x = -1.2 + Math.sin(t * 3 + 1) * .1; p.armL.rotation.z = p.armR.rotation.z = 0;
    p.legL.rotation.x = p.legR.rotation.x = 0; p.hips.position.y = .95 * k + Math.sin(t * 6) * .02; p.head.rotation.x = Math.sin(t * 3) * .1 - .1; p.hips.rotation.y = 0; return;
  }
  p.hips.rotation.y = 0; p.head.rotation.x = 0;
  const sw = Math.min(speed / 4, 1.6); const f = t * (4 + speed * 1.3);
  p.legL.rotation.x = Math.sin(f) * .7 * sw; p.legR.rotation.x = -Math.sin(f) * .7 * sw;
  p.armL.rotation.x = -Math.sin(f) * .6 * sw; p.armR.rotation.x = Math.sin(f) * .6 * sw; p.armL.rotation.z = .12; p.armR.rotation.z = -.12;
  p.hips.position.y = .95 * k + Math.abs(Math.sin(f)) * .05 * sw + (speed < .1 ? Math.sin(t * 2) * .008 : 0);
}

// Player
let player = null;
function buildPlayer() {
  if (player) scene.remove(player);
  player = humanoid({ skin: custom.skin, jacket: custom.jacket, pants: custom.pants, hat: custom.hat, hair: custom.hair, girl: custom.gender === 'girl', scarf: 0xffd23f, gloves: 0x222222 });
  scene.add(player);
}

// NPCs
const NPC_TYPES = [
  { type: 'copil', kid: true, w: 30 }, { type: 'adolescent', w: 10 }, { type: 'părinte', w: 15 }, { type: 'bunic', old: true, w: 10 },
  { type: 'vecin', w: 10 }, { type: 'comerciant', w: 4 }, { type: 'trecător', w: 15 }, { type: 'deszăpezește', w: 4 }, { type: 'împodobește', w: 4 },
];
const FIRST = ['Andrei', 'Ioana', 'Mihai', 'Elena', 'Vlad', 'Maria', 'Radu', 'Ana', 'Ștefan', 'Bianca', 'Matei', 'Sara', 'David', 'Ilinca', 'Luca', 'Daria', 'Tudor', 'Alexia', 'Gheorghe', 'Florica', 'Costel', 'Viorica'];
const LINES = {
  copil: ['Hai cu noi la colindat! Am învățat „Steaua sus răsare”!', 'Mama mi-a zis că la casa cu brad mare dau covrigi!', 'Ai văzut ce zăpadă e? Hai la bătaie cu bulgări!', 'Eu am strâns deja zece nuci!'],
  adolescent: ['Sincer, colindatul e cea mai tare tradiție.', 'Diseară e lume multă în piață.', 'Am pierdut mănușile prin zăpadă, ce ger!'],
  părinte: ['Aveți grijă pe stradă, copii, e alunecos!', 'Mai am de cumpărat cozonac și portocale.', 'Crăciun fericit! Să ne colindați și pe noi!'],
  bunic: ['Pe vremea mea mergeam cu Capra prin tot satul!', 'Colindătorii aduc noroc în casă, maică.', 'Ninge ca-n copilăria mea…'],
  vecin: ['Bună seara, vecine! Sărbători fericite!', 'Ai auzit? Se fac artificii de Revelion în piață.', 'Am pus luminițe noi la balcon, ce zici?'],
  comerciant: ['Avem covrigi calzi și vin fiert!', 'Reduceri la jucării, doar azi!'],
  trecător: ['Ce frumos e orașul luminat!', 'Crăciun fericit!', 'Brrr, e frig rău azi.'],
  'deszăpezește': ['Iar a nins toată noaptea… iau lopata.', 'Ai grijă, am făcut potecă aici.'],
  'împodobește': ['Mă ajuți să pun steaua în vârful bradului?', 'Încă o instalație și gata!'],
};
const npcs = [];
const waypoints = [];
for (const gx of GRID) for (const gz of GRID) waypoints.push(new THREE.Vector3(gx + rnd(-5, 5), 0, gz + rnd(-5, 5)));
for (let i = -8; i <= 8; i += 2) waypoints.push(new THREE.Vector3(i * 12, 0, 200 + rnd(-3, 3)));
interact.forEach(it => { if (it.type === 'house') waypoints.push(it.pos.clone()); });
function pickType() { const tot = NPC_TYPES.reduce((a, b) => a + b.w, 0); let r = Math.random() * tot; for (const t of NPC_TYPES) { if ((r -= t.w) < 0) return t; } return NPC_TYPES[0]; }
const jColors = [0x1f3b73, 0xc8102e, 0x2e6b3a, 0x555555, 0x7a2e8a, 0xd4a017, 0x0e5e6f, 0x8b4513, 0x222222, 0xe0e0e0, 0xff6f61];
function spawnNPCs(n) {
  for (let i = 0; i < n; i++) {
    const t = pickType();
    const g = humanoid({ kid: t.kid, old: t.old, girl: Math.random() < .5, skin: ['#f1c7a5', '#e0ac8a', '#c98d6a', '#f6d5bd'][Math.random() * 4 | 0], jacket: jColors[Math.random() * jColors.length | 0], pants: jColors[Math.random() * jColors.length | 0], hat: jColors[Math.random() * jColors.length | 0], hair: ['#2b1a0e', '#5a3a1a', '#c9a45c', '#111', '#888'][t.old ? 4 : Math.random() * 4 | 0], santa: t.kid && Math.random() < .25, scarf: jColors[Math.random() * jColors.length | 0] });
    const wp = waypoints[Math.random() * waypoints.length | 0];
    g.position.set(wp.x + rnd(-3, 3), 0, wp.z + rnd(-3, 3)); scene.add(g);
    const name = FIRST[Math.random() * FIRST.length | 0];
    const npc = { g, t, name, target: waypoints[Math.random() * waypoints.length | 0].clone(), speed: (t.old ? .9 : t.kid ? 1.8 : 1.3) * rnd(.85, 1.15), wait: rnd(0, 5), follow: false, talked: false, tm: Math.random() * 10, mode: 'walk' };
    if (t.type === 'deszăpezește' || t.type === 'împodobește') { npc.stay = true; const sh = new THREE.Mesh(new THREE.BoxGeometry(.05, 1.2, .05), M.wood); sh.position.set(.4, .5, .2); g.add(sh); }
    npcs.push(npc);
  }
}

// ================= AUDIO =================
let AC = null, musicGain, sfxGain;
function audioInit() {
  if (AC) return; AC = new (window.AudioContext || window.webkitAudioContext)();
  musicGain = AC.createGain(); sfxGain = AC.createGain(); musicGain.connect(AC.destination); sfxGain.connect(AC.destination); setVolumes();
  ambientWind(); startMusic();
}
function setVolumes() { if (!AC) return; musicGain.gain.value = settings.music; sfxGain.gain.value = settings.sfx; }
function ambientWind() {
  const len = AC.sampleRate * 4, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0); let last = 0;
  for (let i = 0; i < len; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3; }
  const src = AC.createBufferSource(); src.buffer = buf; src.loop = true; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; const g = AC.createGain(); g.gain.value = .25;
  src.connect(f); f.connect(g); g.connect(sfxGain); src.start();
}
function tone(freq, t0, dur, type = 'sine', vol = .2, dest = musicGain) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .02); g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
  o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + .05);
}
const N = n => 440 * Math.pow(2, (n - 69) / 12);
// public-domain melodies (MIDI note, beats)
const CAROLS = [
  { name: 'O, brad frumos', lyrics: ['O, brad frumos, o, brad frumos,', 'Cu cetina tot verde,', 'Tu ești copacul cel mai drag,', 'Cu cetina tot verde!'], tune: [[62, 1], [67, .75], [67, .25], [67, 1.5], [69, .5], [71, .75], [71, .25], [71, 1.5], [71, .5], [69, .5], [71, .5], [72, 1], [66, 1], [69, 1], [67, 2]] },
  { name: 'Steaua sus răsare', lyrics: ['Steaua sus răsare', 'Ca o taină mare,', 'Steaua strălucește', 'Și lumii vestește…'], tune: [[67, 1], [67, 1], [72, 1], [71, 1], [69, 1], [67, 1], [69, 2], [67, 1], [65, 1], [64, 1], [62, 1], [64, 1], [65, 1], [67, 2]] },
  { name: 'Moș Crăciun cu plete dalbe', lyrics: ['Moș Crăciun cu plete dalbe', 'A sosit de la Ploiești,', 'Ia aduce daruri multe', 'La copii și la bunici.'], tune: [[64, 1], [64, 1], [67, 1], [67, 1], [69, 1], [69, 1], [67, 2], [65, 1], [65, 1], [64, 1], [64, 1], [62, 1], [62, 1], [60, 2]] },
  { name: 'Pluguşorul (de Anul Nou)', lyrics: ['Aho, aho, copii și frați,', 'Stați puțin și nu mânați,', 'Lângă boi v-alăturați', 'Și cuvântul mi-ascultați!'], tune: [[60, .5], [64, .5], [67, .5], [64, .5], [60, .5], [64, .5], [67, 1], [65, .5], [62, .5], [65, .5], [69, .5], [67, 2]] },
];
function playCarol(c) {
  if (!AC) return 0; let t = AC.currentTime + .1; const bpm = .5;
  c.tune.forEach(([n, b]) => { tone(N(n), t, b * bpm * 1.1, 'triangle', .22, sfxGain); tone(N(n - 12), t, b * bpm * 1.1, 'sine', .08, sfxGain); t += b * bpm; });
  return (t - AC.currentTime);
}
function bell() { if (!AC) return; const t = AC.currentTime; tone(N(84), t, .6, 'sine', .25, sfxGain); tone(N(79), t + .35, .9, 'sine', .25, sfxGain); }
let lastStep = 0;
function step() { if (!AC) return; const len = AC.sampleRate * .08, b = AC.createBuffer(1, len, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len); const s = AC.createBufferSource(); s.buffer = b; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800 + Math.random() * 600; const g = AC.createGain(); g.gain.value = .25; s.connect(f); f.connect(g); g.connect(sfxGain); s.start(); }
function startMusic() {
  // soft ambient original music loop (music box)
  const seq = [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 76, 74];
  let i = 0; setInterval(() => { if (!AC || settings.music === 0 || gameMode !== 'play') return; const t = AC.currentTime; tone(N(seq[i % seq.length]), t, 1.2, 'sine', .07); if (i % 4 === 0) tone(N(seq[i % seq.length] - 24), t, 2, 'sine', .05); i++; }, 450);
}
let roVoice = null;
function loadVoices() { const v = speechSynthesis.getVoices(); roVoice = v.find(x => x.lang && x.lang.toLowerCase().startsWith('ro')) || null; }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function say(text, pitch = 1) {
  if (!('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'ro-RO'; if (roVoice) u.voice = roVoice; u.pitch = pitch; u.rate = 1; u.volume = settings.sfx; speechSynthesis.speak(u);
}

// ================= INPUT =================
const keys = {}; let yaw = 0, pitch = -.15, camMode = 'third', camDist = 5.5;
addEventListener('keydown', e => { keys[e.code] = true; onKey(e.code); });
addEventListener('keyup', e => { keys[e.code] = false; });
renderer.domElement.addEventListener('click', () => { if (gameMode === 'play' && !isTouch) renderer.domElement.requestPointerLock?.(); });
addEventListener('mousemove', e => { if (document.pointerLockElement === renderer.domElement) { yaw -= e.movementX * .0025 * settings.sens; pitch -= e.movementY * .0025 * settings.sens; pitch = Math.max(-1.2, Math.min(.8, pitch)); } });
addEventListener('wheel', e => { camDist = Math.max(2.5, Math.min(12, camDist + e.deltaY * .005)); });
const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
const joy = { x: 0, y: 0, id: null }; let lookId = null, lookX = 0, lookY = 0;
if (isTouch) {
  const jEl = $('joy'), kn = $('joyKnob');
  jEl.addEventListener('touchstart', e => { e.preventDefault(); joy.id = e.changedTouches[0].identifier; }, { passive: false });
  addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (t.identifier === joy.id) { const r = jEl.getBoundingClientRect(); let dx = (t.clientX - r.left - 75) / 60, dy = (t.clientY - r.top - 75) / 60; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } joy.x = dx; joy.y = dy; kn.style.left = 45 + dx * 50 + 'px'; kn.style.top = 45 + dy * 50 + 'px'; }
      else if (t.identifier === lookId) { yaw -= (t.clientX - lookX) * .005 * settings.sens; pitch -= (t.clientY - lookY) * .005 * settings.sens; pitch = Math.max(-1.2, Math.min(.8, pitch)); lookX = t.clientX; lookY = t.clientY; }
    }
  }, { passive: false });
  addEventListener('touchend', e => { for (const t of e.changedTouches) { if (t.identifier === joy.id) { joy.id = null; joy.x = joy.y = 0; kn.style.left = kn.style.top = '45px'; } if (t.identifier === lookId) lookId = null; } });
  renderer.domElement.addEventListener('touchstart', e => { const t = e.changedTouches[0]; if (t.clientX > innerWidth * .35) { lookId = t.identifier; lookX = t.clientX; lookY = t.clientY; } }, { passive: true });
  document.querySelectorAll('#tbtns button').forEach(b => {
    b.addEventListener('touchstart', e => { e.preventDefault(); const k = b.dataset.k; if (k === 'ShiftLeft') { keys.ShiftLeft = !keys.ShiftLeft; b.style.background = keys.ShiftLeft ? '#c8102e' : ''; return; } keys[k] = true; onKey(k); setTimeout(() => keys[k] = false, 150); }, { passive: false });
  });
}
let gpPrev = {};
function pollGamepad() {
  const gp = navigator.getGamepads ? navigator.getGamepads()[0] : null; if (!gp) return null;
  const dz = v => Math.abs(v) < .15 ? 0 : v;
  yaw -= dz(gp.axes[2] || 0) * .05 * settings.sens; pitch -= dz(gp.axes[3] || 0) * .04 * settings.sens; pitch = Math.max(-1.2, Math.min(.8, pitch));
  const map = { 0: 'Space', 2: 'KeyE', 1: 'KeyF', 3: 'KeyV', 9: 'Escape', 4: 'KeyG', 5: 'KeyB' };
  for (const [i, k] of Object.entries(map)) { const p = gp.buttons[i]?.pressed; if (p && !gpPrev[i]) { keys[k] = true; onKey(k); setTimeout(() => keys[k] = false, 120); } gpPrev[i] = p; }
  return { x: dz(gp.axes[0]), y: dz(gp.axes[1]), run: gp.buttons[10]?.pressed || gp.buttons[7]?.value > .5 };
}

// ================= UI =================
let gameMode = 'menu';
function show(id) { ['menu', 'settings', 'custom', 'controls', 'inventory', 'bigmap', 'carol', 'pause', 'loading'].forEach(s => $(s).classList.toggle('hidden', s !== id)); }
function toast(msg, ms = 2200) { const t = $('toast'); t.innerHTML = msg; t.style.opacity = 1; clearTimeout(t._h); t._h = setTimeout(() => t.style.opacity = 0, ms); }
function dialog(name, text, ms = 4000) { $('dialogName').textContent = name; $('dialogText').textContent = text; $('dialog').classList.remove('hidden'); clearTimeout($('dialog')._h); $('dialog')._h = setTimeout(() => $('dialog').classList.add('hidden'), ms); }
$('btnContinue').disabled = !localStorage.getItem(SAVE_KEY);
$('btnContinue').onclick = () => { S = Object.assign(newState(), JSON.parse(localStorage.getItem(SAVE_KEY))); startGame(); };
$('btnNew').onclick = () => { S = newState(); startGame(); setTimeout(() => toast('🎄 24 Decembrie – Ajunul Crăciunului<br><small>Strânge-ți gașca și pornește la colindat!</small>', 4500), 800); };
$('btnSettings').onclick = () => { prevScreen = gameMode === 'pause' ? 'pause' : 'menu'; show('settings'); };
$('btnCustom').onclick = () => show('custom');
$('btnControls').onclick = () => show('controls');
let prevScreen = 'menu';
document.querySelectorAll('.back').forEach(b => b.onclick = () => { saveSettings(); show(prevScreen); prevScreen = 'menu'; });
['setQuality', 'setMusic', 'setSfx', 'setSens', 'setSnow'].forEach(id => $(id).onchange = saveSettings);
$('setQuality').value = settings.quality; $('setMusic').value = settings.music; $('setSfx').value = settings.sfx; $('setSens').value = settings.sens; $('setSnow').checked = settings.snow;
['cGender', 'cJacket', 'cPants', 'cHat', 'cHair', 'cSkin'].forEach(id => { const k = { cGender: 'gender', cJacket: 'jacket', cPants: 'pants', cHat: 'hat', cHair: 'hair', cSkin: 'skin' }[id]; $(id).value = custom[k]; $(id).onchange = () => { custom[k] = $(id).value; localStorage.setItem(CUST_KEY, JSON.stringify(custom)); }; });
function saveSettings() { settings = { quality: $('setQuality').value, music: +$('setMusic').value, sfx: +$('setSfx').value, sens: +$('setSens').value, snow: $('setSnow').checked }; localStorage.setItem(SET_KEY, JSON.stringify(settings)); applyQuality(); setVolumes(); snowPts.visible = settings.snow; }
$('btnResume').onclick = () => { gameMode = 'play'; show(null); };
$('btnSave').onclick = () => { save(); toast('💾 Joc salvat'); };
$('btnMenu').onclick = () => { save(); gameMode = 'menu'; $('hud').classList.add('hidden'); $('btnContinue').disabled = false; show('menu'); };
document.querySelectorAll('.closeOverlay').forEach(b => b.onclick = () => { gameMode = 'play'; show(null); });

function startGame() {
  audioInit(); show('loading');
  setTimeout(() => {
    buildPlayer(); player.position.set(...S.pos);
    if (!npcs.length) spawnNPCs({ low: 35, medium: 55, high: 75, ultra: 100 }[settings.quality]);
    applyQuality(); snowPts.visible = settings.snow;
    show(null); $('hud').classList.remove('hidden'); $('touch').classList.toggle('hidden', !isTouch); gameMode = 'play'; updateObjectives();
  }, 300);
}
function save() { if (!S || !player) return; S.pos = [player.position.x, 0, player.position.z]; localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }
setInterval(() => { if (gameMode === 'play') save(); }, 15000);

const ITEMS = { covrig: ['🥨', 'Covrigi'], mar: ['🍎', 'Mere'], nuca: ['🌰', 'Nuci'], cozonac: ['🍞', 'Cozonac'], bomboane: ['🍬', 'Bomboane'], portocala: ['🍊', 'Portocale'], cadou: ['🎁', 'Cadouri'], glob: ['🔴', 'Globuri'], steaua: ['⭐', 'Steaua'], sorcova: ['🌸', 'Sorcova'] };
function addItem(k, n = 1) { S.inv[k] = (S.inv[k] || 0) + n; }
function openInventory() {
  gameMode = 'overlay'; document.exitPointerLock?.();
  const list = Object.entries(S.inv).filter(([, v]) => v > 0).map(([k, v]) => `<div class="item"><div class="ico">${ITEMS[k][0]}</div>${ITEMS[k][1]}<br><b>${v}</b></div>`).join('');
  $('invList').innerHTML = (list || '<p>Nimic încă – mergi la colindat!</p>') + `<div class="item"><div class="ico">🎶</div>Colinde cântate<br><b>${S.totalCarols}</b></div><div class="item"><div class="ico">👥</div>Gașcă<br><b>${S.gang}</b></div>`;
  show('inventory');
}
function prog(key, n = 1) { const k = S.day + ':' + key; S.progress[k] = (S.progress[k] || 0) + n; updateObjectives(); }
function objectiveDone(o) {
  const m = o.match(/(\d+)/); const need = m ? +m[1] : 1; let key;
  if (/Colind|Sorcova|Pluguşor/.test(o)) key = 'carol'; else if (/copii/.test(o)) key = 'invite'; else if (/bradul/.test(o)) key = 'tree'; else if (/cadoul de sub/.test(o)) key = 'homegift';
  else if (/om de zăpadă/.test(o)) key = 'snowman'; else if (/ținte/.test(o)) key = 'hit'; else if (/Vorbește/.test(o)) key = 'talk'; else if (/satul/.test(o)) key = 'village'; else if (/magazin/.test(o)) key = 'buy'; else if (/miezul/.test(o)) key = 'midnight'; else if (/Dansează/.test(o)) key = 'dance';
  return [(S.progress[S.day + ':' + key] || 0) >= need, Math.min(S.progress[S.day + ':' + key] || 0, need), need];
}
function updateObjectives() {
  if (!S) return; const di = dayInfo(S.day);
  $('objectives').innerHTML = `<b>${di.title}</b><br>` + di.obj.map(o => { const [d, c, n] = objectiveDone(o); return `<div class="${d ? 'done' : ''}">${d ? '✅' : '⬜'} ${o}${n > 1 ? ` (${c}/${n})` : ''}</div>`; }).join('');
  const all = di.obj.every(o => objectiveDone(o)[0]); const k = 'bonus' + S.day;
  if (all && !S.progress[k]) { S.progress[k] = 1; S.money += 50; toast('🏆 Toate misiunile zilei! +50 lei'); }
}

// ================= INTERACTIONS =================
let nearest = null, carolling = null;
function onKey(code) {
  if (code === 'Escape') { if (gameMode === 'play') { gameMode = 'pause'; document.exitPointerLock?.(); show('pause'); } else if (gameMode === 'overlay') { gameMode = 'play'; show(null); } return; }
  if (gameMode === 'overlay') { if (code === 'KeyI' || code === 'KeyM') { gameMode = 'play'; show(null); } return; }
  if (gameMode !== 'play' || carolling) return;
  if (code === 'KeyV') { camMode = camMode === 'third' ? 'first' : camMode === 'first' ? 'free' : 'third'; toast({ third: 'Cameră: Third Person', first: 'Cameră: First Person', free: 'Cameră liberă (rotire automată)' }[camMode], 1200); }
  if (code === 'KeyI') openInventory();
  if (code === 'KeyM') { gameMode = 'overlay'; document.exitPointerLock?.(); show('bigmap'); drawMap($('bigmapCanvas'), 700, 260, true); }
  if (code === 'KeyF') throwSnowball();
  if (code === 'KeyG') invite();
  if (code === 'KeyB') { dancing = 2.5; const h = Math.hypot(player.position.x + 30, player.position.z + 18); if (h < 20) prog('dance'); }
  if (code === 'KeyN') buildSnowman();
  if (code === 'KeyZ') sleep();
  if (code === 'KeyE') doInteract();
}
let dancing = 0;
function doInteract() {
  // NPC first
  let bestN = null, bd = 2.8;
  for (const n of npcs) { const d = n.g.position.distanceTo(player.position); if (d < bd) { bd = d; bestN = n; } }
  if (bestN) { talk(bestN); return; }
  if (!nearest) return;
  const it = nearest;
  if (it.type === 'house') startCarol(it);
  else if (it.type === 'shop') buy(it);
  else if (it.type === 'tree') { if (S.inv.glob > 0) { S.inv.glob--; S.treeDecor++; prog('tree'); toast('🎄 Ai pus un glob în brad!'); } else { S.treeDecor++; prog('tree'); toast('🎄 Ai ajutat la împodobirea bradului!'); } bell(); }
  else if (it.type === 'church') { dialog('Preotul', 'Bine ați venit! Sărbători binecuvântate! Colindătorii sunt mereu primiți cu drag.'); say('Bine ați venit! Sărbători binecuvântate!'); prog('talk'); }
  else if (it.type === 'home') { if (S.day >= 1 && !S.progress['homegift' + S.day]) { S.progress['homegift' + S.day] = 1; prog('homegift'); addItem('cadou'); S.money += 30; toast('🎁 Ai deschis cadoul de la Moș Crăciun! +30 lei'); } else dialog('Mama', S.day === 0 ? 'Mâine dimineață vezi ce ți-a adus Moșul! Acum du-te la colindat.' : 'Ai grijă să nu răcești! Te așteptăm la masă.'); }
}
function talk(n) {
  const lines = LINES[n.t.type]; const line = lines[Math.random() * lines.length | 0];
  dialog(`${n.name} (${n.t.type})`, line); say(line, n.t.kid ? 1.5 : n.t.old ? .8 : 1);
  n.g.lookAt(player.position.x, 0, player.position.z); n.wait = 3;
  if (!n.talked) { n.talked = true; prog('talk'); }
}
function invite() {
  let c = 0; for (const n of npcs) { if (n.t.kid && !n.follow && n.g.position.distanceTo(player.position) < 8) { n.follow = true; c++; S.gang++; prog('invite'); } }
  if (c) { toast(`👥 ${c} copii s-au alăturat găștii! (${npcs.filter(n => n.follow).length} în total)`); say('Hai cu noi la colindat!', 1.4); } else toast('Niciun copil prin apropiere. Caută copii cu căciuli colorate!');
}
function startCarol(it) {
  const key = S.day + ':' + it.id;
  if (S.visited[key]) { dialog(it.owner, 'Ați mai fost la noi azi, dragii mei! Veniți și mâine!'); return; }
  gameMode = 'overlay'; document.exitPointerLock?.(); bell(); toast('🔔 Ding-dong!', 1000);
  const special = dayInfo(S.day);
  $('carolList').innerHTML = CAROLS.map((c, i) => `<button data-i="${i}">${c.name}</button>`).join('');
  show('carol');
  $('carolList').querySelectorAll('button').forEach(b => b.onclick = () => { show(null); gameMode = 'play'; performCarol(it, CAROLS[+b.dataset.i], key); });
}
function performCarol(it, c, key) {
  carolling = { t: 0 };
  const dur = playCarol(c); let li = 0;
  const show1 = () => { if (li < c.lyrics.length) { dialog('🎶 ' + c.name, c.lyrics[li++], 3000); setTimeout(show1, dur * 1000 / c.lyrics.length); } };
  show1();
  setTimeout(() => {
    carolling = null; S.visited[key] = 1; S.totalCarols++; prog('carol');
    const gang = npcs.filter(n => n.follow).length; const mult = 1 + gang * .25;
    const r = Math.random(); let reaction;
    const pool = ['covrig', 'mar', 'nuca', 'cozonac', 'bomboane', 'portocala'];
    const got = []; const nItems = 1 + (Math.random() * 2 | 0) + (gang > 2 ? 1 : 0);
    for (let i = 0; i < nItems; i++) { const k = pool[Math.random() * pool.length | 0]; const q = Math.ceil(rnd(1, 4) * mult); addItem(k, q); got.push(`${ITEMS[k][0]} ${q} ${ITEMS[k][1].toLowerCase()}`); }
    const lei = Math.round(rnd(5, 20) * mult); S.money += lei;
    if (r < .2) reaction = 'Vai, ce frumos ați cântat! Mi-au dat lacrimile!';
    else if (r < .4) reaction = 'Bravo, copii! Poftiți, să fie de sărbători!';
    else if (r < .55) reaction = 'Ce voci! Mai cântați unul data viitoare!';
    else if (r < .7) reaction = 'Uite, am copt cozonac azi-dimineață. Luați!';
    else reaction = 'Sărbători fericite și la mulți ani!';
    dialog(it.owner, reaction + '  Ați primit: ' + got.join(', ') + `, 💰 ${lei} lei`, 5500); say(reaction);
  }, dur * 1000 + 300);
}
function buy(it) {
  if (it.label === 'COVRIGĂRIE') { if (S.money >= 5) { S.money -= 5; addItem('covrig', 3); toast('🥨 Ai cumpărat covrigi calzi (-5 lei)'); prog('buy'); } else toast('Nu ai destui bani!'); return; }
  if (S.money >= 25) { S.money -= 25; addItem(Math.random() < .5 ? 'cadou' : 'glob', 1); toast('🛍️ Ai cumpărat un cadou de Crăciun (-25 lei)'); prog('buy'); } else toast('Îți trebuie 25 lei. Mergi la colindat ca să strângi bani!');
  dialog('Vânzătoarea', 'Mulțumim! Sărbători fericite!'); say('Mulțumim! Sărbători fericite!');
}
const snowballs = [];
const sbGeo = new THREE.SphereGeometry(.13, 10, 8), sbMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9 });
function throwSnowball() {
  const b = new THREE.Mesh(sbGeo, sbMat); b.castShadow = true;
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  b.position.copy(player.position).add(new THREE.Vector3(0, 1.5, 0)).addScaledVector(dir, .6);
  scene.add(b); snowballs.push({ b, v: dir.multiplyScalar(22).add(new THREE.Vector3(0, 4, 0)), life: 3 });
  player.userData.parts.armR.rotation.x = -2.5;
}
function buildSnowman() {
  const d = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)); const p = player.position.clone().addScaledVector(d, 2.5);
  if (inCollider(p.x, p.z, 1)) { toast('Nu e loc aici pentru un om de zăpadă.'); return; }
  const s = snowman(p.x, p.z); s.scale.setScalar(.01); s.userData.grow = 0; snowTargets.push(s); addBox(p.x - .8, p.x + .8, p.z - .8, p.z + .8);
  growing.push(s); prog('snowman'); toast('☃️ Ai construit un om de zăpadă!');
}
const growing = [];
function sleep() {
  const h = S.time / 60;
  if (h < 20 && h > 6) { toast('Poți dormi doar seara (după ora 20:00).'); return; }
  const fade = document.createElement('div'); fade.style.cssText = 'position:fixed;inset:0;background:#000;z-index:30;transition:opacity 1s;opacity:0'; document.body.appendChild(fade);
  requestAnimationFrame(() => fade.style.opacity = 1);
  setTimeout(() => { nextDay(9 * 60); fade.style.opacity = 0; setTimeout(() => fade.remove(), 1000); }, 1200);
}
function nextDay(t) { S.day++; S.time = t; npcs.forEach(n => { n.follow = false; n.talked = false; }); const di = dayInfo(S.day); toast(`📅 ${di.d} ${di.m} – ${di.title}`, 4000); updateObjectives(); save(); }

// ================= FIREWORKS (31 Dec) =================
const fireworks = [];
function launchFirework() {
  const n = 120, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), vel = [];
  const c = new THREE.Vector3(-30 + rnd(-30, 30), rnd(35, 55), -18 + rnd(-30, 30));
  for (let i = 0; i < n; i++) { pos.set([c.x, c.y, c.z], i * 3); vel.push(new THREE.Vector3().randomDirection().multiplyScalar(rnd(6, 12))); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: new THREE.Color().setHSL(Math.random(), 1, .6), size: .8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const p = new THREE.Points(geo, m); scene.add(p); fireworks.push({ p, vel, life: 2.2 });
  if (AC) { const t = AC.currentTime; tone(80, t, .6, 'sawtooth', .15, sfxGain); }
}

// ================= MAP =================
function drawMap(cv, size, range, big) {
  const g = cv.getContext('2d'); const sc = size / (range * 2); const cx = big ? 0 : player.position.x, cz = big ? 60 : player.position.z;
  const tx = x => (x - cx) * sc + size / 2, tz = z => (z - cz) * sc + size / 2;
  g.fillStyle = '#dfe7f1'; g.fillRect(0, 0, size, size);
  g.fillStyle = '#7d848e'; ROADS.forEach(r => { if (r.rot === 0) g.fillRect(tx(r.x - r.w / 2), tz(r.z - r.l / 2), r.w * sc, r.l * sc); else g.fillRect(tx(r.x - r.l / 2), tz(r.z - r.w / 2), r.l * sc, r.w * sc); });
  g.fillStyle = '#9a8f7e'; colliders.forEach(c => { if (c.maxX - c.minX > 2) g.fillRect(tx(c.minX), tz(c.minZ), (c.maxX - c.minX) * sc, (c.maxZ - c.minZ) * sc); });
  interact.forEach(it => { const col = { house: S.visited[S.day + ':' + it.id] ? '#4caf50' : '#ffd23f', shop: '#2196f3', church: '#9c27b0', tree: '#0a7a3a', home: '#ff5722' }[it.type]; g.fillStyle = col; g.beginPath(); g.arc(tx(it.pos.x), tz(it.pos.z), big ? 5 : 3, 0, 7); g.fill(); });
  if (big) { g.fillStyle = '#c8102e'; npcs.forEach(n => { g.fillRect(tx(n.g.position.x) - 1, tz(n.g.position.z) - 1, 2, 2); }); g.fillStyle = '#000'; g.font = 'bold 16px Arial'; g.fillText('🏠 Acasă  🟡 Case de colindat  🔵 Magazine  🟣 Biserici  🟢 Vizitat', 10, size - 12); g.fillText('ORAȘ', tx(-20), tz(-125)); g.fillText('SAT', tx(-10), tz(170)); }
  g.save(); g.translate(tx(player.position.x), tz(player.position.z)); g.rotate(-yaw); g.fillStyle = '#c8102e'; g.beginPath(); g.moveTo(0, -8); g.lineTo(6, 6); g.lineTo(-6, 6); g.fill(); g.restore();
}

// ================= DAY/NIGHT =================
function updateSky(dt) {
  S.time += dt * (60 / 50); // 1 game hour = 50 real seconds
  if (S.time >= 24 * 60) { S.time -= 24 * 60; nextDay(S.time); }
  const h = S.time / 60;
  const sunAng = (h - 6) / 24 * Math.PI * 2; // 6 -> sunrise, 18 -> sunset (winter shorter)
  const elev = Math.sin(sunAng) * .9 - .15;
  const sdir = new THREE.Vector3(Math.cos(sunAng) * .8, elev, -.6).normalize();
  su.sunPosition.value.copy(sdir);
  const day = THREE.MathUtils.clamp((elev + .1) * 4, 0, 1);
  sun.intensity = day * 2.4; sun.color.setHSL(.09, .6, .5 + day * .4);
  hemi.intensity = .08 + day * .55; hemi.color.setHSL(.6, .4, .3 + day * .5);
  moon.intensity = (1 - day) * .35; moon.position.set(-60, 80, 40);
  stars.material.opacity = 1 - day; stars.visible = day < .9;
  sky.visible = day > 0;
  moonMesh.position.copy(player.position).add(new THREE.Vector3(-400, 380, -600)); moonMesh.visible = day < .6;
  const fogDay = new THREE.Color(0xb6c4d6), fogNight = new THREE.Color(0x0c1426);
  const fogC = fogNight.clone().lerp(fogDay, day); scene.fog.color.copy(fogC);
  if (day <= 0) scene.background = fogNight; else scene.background = null;
  const dens = weather === 'fog' ? .03 : weather === 'snow' ? .014 : .006; scene.fog.density += (dens - scene.fog.density) * .01;
  renderer.toneMappingExposure = .55 + day * .45;
  const night = 1 - day;
  nightMats.forEach(n => n.m.emissiveIntensity = night * n.k);
  M.lampOn.emissiveIntensity = night * 3;
  treeLight.intensity = 40 * night + 5;
  // sun follows player for shadows
  sun.position.copy(player.position).addScaledVector(sdir, 120); sun.target.position.copy(player.position);
  // lamp pool
  if (night > .2) { const pp = player.position; const sorted = lampPositions.map(l => [l, l.distanceToSquared(pp)]).sort((a, b) => a[1] - b[1]); lampPool.forEach((l, i) => { l.position.copy(sorted[i][0]); l.intensity = night * 30; }); } else lampPool.forEach(l => l.intensity = 0);
  // HUD
  const di = dayInfo(S.day); $('date').textContent = `${di.d} ${di.m}`;
  const hh = Math.floor(h), mm = Math.floor(S.time % 60); $('clock').textContent = `🕐 ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const temp = Math.round(-6 + day * 5 + (weather === 'clear' ? 1 : -1)); $('temp').textContent = `🌡️ ${temp}°C · ${{ snow: '🌨️ Ninsoare', fog: '🌫️ Ceață', clear: '✨ Senin' }[weather]}`;
  $('money').textContent = `💰 ${S.money} lei`;
  // weather change
  weatherTimer -= dt; if (weatherTimer < 0) { weatherTimer = rnd(90, 200); weather = ['snow', 'snow', 'fog', 'clear'][Math.random() * 4 | 0]; }
  snowPts.material.opacity = weather === 'snow' ? .9 : weather === 'fog' ? .3 : 0;
  // events
  if (di.d === 31 && (h >= 23.9 || h < 1) && Math.random() < .06) launchFirework();
  if (di.d === 31 && h >= 23.95 && Math.hypot(player.position.x + 30, player.position.z + 18) < 25 && !S.progress['midn']) { S.progress['midn'] = 1; prog('midnight'); toast('🎆 LA MULȚI ANI! 🎆', 5000); say('La mulți ani!'); }
  if (player.position.z > 170) prog0('village');
}
function prog0(k) { if (!S.progress[S.day + ':' + k]) prog(k); }

// ================= LOOP =================
const clock = new THREE.Clock(); let T = 0;
const vel = new THREE.Vector3(); let onGround = true, vy = 0;
function collide(p, r = .35) {
  for (const c of colliders) {
    if (p.x > c.minX - r && p.x < c.maxX + r && p.z > c.minZ - r && p.z < c.maxZ + r) {
      const dx1 = p.x - (c.minX - r), dx2 = (c.maxX + r) - p.x, dz1 = p.z - (c.minZ - r), dz2 = (c.maxZ + r) - p.z;
      const m = Math.min(dx1, dx2, dz1, dz2);
      if (m === dx1) p.x = c.minX - r; else if (m === dx2) p.x = c.maxX + r; else if (m === dz1) p.z = c.minZ - r; else p.z = c.maxZ + r;
    }
  }
  const lim = WORLD; p.x = Math.max(-lim, Math.min(lim, p.x)); p.z = Math.max(-lim, Math.min(lim, p.z));
}
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), .05); T += dt;
  if (gameMode === 'menu' || !player) { camera.position.set(Math.cos(T * .05) * 60 - 30, 25, Math.sin(T * .05) * 60 - 18); camera.lookAt(-30, 8, -18); if (S) updateSky(0); else { S = newState(); buildPlayer(); player.visible = false; updateSky(0); S = null; } renderer.render(scene, camera); return; }
  player.visible = camMode !== 'first';
  if (gameMode === 'play') {
    const gp = pollGamepad();
    let ix = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x + (gp?.x || 0), iz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0) + joy.y + (gp?.y || 0);
    if (keys.ArrowLeft) yaw += dt * 2; if (keys.ArrowRight) yaw -= dt * 2;
    const len = Math.hypot(ix, iz); if (len > 1) { ix /= len; iz /= len; }
    if (carolling) { ix = iz = 0; }
    const run = keys.ShiftLeft || keys.ShiftRight || gp?.run; const spd = run ? 7.5 : 3.6;
    const fw = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), rt = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const target = new THREE.Vector3().addScaledVector(rt, ix).addScaledVector(fw, -iz).multiplyScalar(spd);
    vel.lerp(target, 1 - Math.exp(-dt * 8)); // icy inertia
    player.position.addScaledVector(vel, dt); collide(player.position);
    if (keys.Space && onGround) { vy = 5.5; onGround = false; }
    vy -= 14 * dt; player.position.y += vy * dt; if (player.position.y <= 0) { player.position.y = 0; vy = 0; onGround = true; }
    const sp = Math.hypot(vel.x, vel.z);
    if (sp > .3) { const ang = Math.atan2(vel.x, vel.z); let d = ang - player.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); player.rotation.y += d * Math.min(1, dt * 10); }
    if (camMode === 'first') player.rotation.y = yaw + Math.PI;
    if (carolling) player.rotation.y = player.rotation.y;
    dancing -= dt;
    animate(player, sp, T, carolling ? 'sing' : dancing > 0 ? 'dance' : 'walk');
    if (sp > 1 && onGround && T - lastStep > (run ? .28 : .42)) { lastStep = T; step(); }
    if (camMode === 'free') yaw += dt * .3;
    updateSky(dt);
    // nearest interactable
    nearest = null; let bd = 3.2;
    for (const it of interact) { const d = Math.hypot(it.pos.x - player.position.x, it.pos.z - player.position.z); if (d < bd) { bd = d; nearest = it; } }
    let nearNpc = npcs.find(n => n.g.position.distanceTo(player.position) < 2.8);
    const pr = $('prompt');
    if (carolling) pr.classList.add('hidden');
    else if (nearNpc) { pr.textContent = `E – Vorbește cu ${nearNpc.name}` + (nearNpc.t.kid && !nearNpc.follow ? ' · G – Invită în gașcă' : ''); pr.classList.remove('hidden'); }
    else if (nearest) { const txt = { house: S.visited[S.day + ':' + nearest.id] ? `${nearest.label} – deja colindat azi` : `E – Sună la ușă și colindă (${nearest.label})`, shop: `E – Cumpără de la ${nearest.label}`, church: 'E – Intră în biserică', tree: 'E – Împodobește bradul', home: 'E – Intră acasă' }[nearest.type]; pr.textContent = txt; pr.classList.remove('hidden'); }
    else pr.classList.add('hidden');
  }
  // camera
  const head = player.position.clone().add(new THREE.Vector3(0, 1.65 * (player.userData.parts.k), 0));
  if (camMode === 'first') { camera.position.copy(head); camera.rotation.order = 'YXZ'; camera.rotation.set(pitch, yaw, 0); }
  else {
    const off = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(camDist);
    const want = head.clone().add(off); want.y = Math.max(.4, want.y);
    camera.position.lerp(want, 1 - Math.exp(-dt * 12)); camera.lookAt(head);
  }
  // NPCs
  const pp = player.position;
  npcs.forEach((n, idx) => {
    const g = n.g; const d2 = g.position.distanceToSquared(pp);
    if (d2 > 140 * 140) { g.visible = false; return; } g.visible = true;
    let moving = 0;
    if (n.follow) {
      const k = npcs.filter(x => x.follow).indexOf(n); const ang = yaw + Math.PI + (k - 2) * .5; const tgt = pp.clone().add(new THREE.Vector3(Math.sin(ang) * (1.8 + k * .3), 0, Math.cos(ang) * (1.8 + k * .3)));
      const dir = tgt.sub(g.position); dir.y = 0; const dl = dir.length();
      if (dl > .4) { moving = Math.min(dl * 2, 7); g.position.addScaledVector(dir.normalize(), moving * dt); g.rotation.y = Math.atan2(dir.x, dir.z); }
      animate(g, moving, T + idx, carolling ? 'sing' : dancing > 0 ? 'dance' : 'walk'); collide(g.position, .3);
      return;
    }
    if (n.stay) { n.tm += dt; animate(g, 0, T + idx, 'walk'); g.userData.parts.armR.rotation.x = -1 + Math.sin(n.tm * 3) * .5; g.userData.parts.armL.rotation.x = -1 + Math.sin(n.tm * 3) * .5; return; }
    if (n.wait > 0) { n.wait -= dt; animate(g, 0, T + idx, 'walk'); // react to player
      if (d2 < 9) { const dx = pp.x - g.position.x, dz = pp.z - g.position.z; g.rotation.y = Math.atan2(dx, dz); }
      return; }
    const dir = n.target.clone().sub(g.position); dir.y = 0; const dl = dir.length();
    if (dl < 1) { n.target.copy(waypoints[Math.random() * waypoints.length | 0]).add(new THREE.Vector3(rnd(-3, 3), 0, rnd(-3, 3))); n.wait = rnd(1, 6); }
    else { dir.normalize(); g.position.addScaledVector(dir, n.speed * dt); let a = Math.atan2(dir.x, dir.z) - g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); g.rotation.y += a * Math.min(1, dt * 5); moving = n.speed; collide(g.position, .3); }
    if (d2 < 4) { // step aside & greet
      if (!n.greet || T - n.greet > 20) { n.greet = T; n.wait = 1.5; if (Math.random() < .3) dialog(n.name, ['Bună!', 'Sărbători fericite!', 'Crăciun fericit!', 'Salut!'][Math.random() * 4 | 0], 1500); }
    }
    animate(g, moving, T + idx, 'walk');
  });
  // traffic
  traffic.forEach(tr => {
    tr.t += tr.dir * tr.speed * dt; if (tr.t > 125) tr.t = -125; if (tr.t < -125) tr.t = 125;
    const lane = tr.lane + tr.dir * 2.2 * (tr.axis === 'z' ? 1 : -1);
    const next = tr.axis === 'z' ? new THREE.Vector3(lane, 0, tr.t) : new THREE.Vector3(tr.t, 0, lane);
    // stop for player
    if (next.distanceTo(pp) < 6) { tr.t -= tr.dir * tr.speed * dt; return; }
    tr.c.position.copy(next); tr.c.rotation.y = tr.axis === 'z' ? (tr.dir > 0 ? 0 : Math.PI) : (tr.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
  });
  // snow particles follow player
  if (snowPts.visible) {
    const a = snowGeo.attributes.position.array;
    for (let i = 0; i < SNOW_N; i++) {
      a[i * 3 + 1] -= snowVel[i] * dt; a[i * 3] += Math.sin(T + i) * .3 * dt;
      if (a[i * 3 + 1] < 0) { a[i * 3 + 1] = 40; a[i * 3] = rnd(-60, 60); a[i * 3 + 2] = rnd(-60, 60); }
    }
    snowGeo.attributes.position.needsUpdate = true; snowPts.position.set(pp.x, 0, pp.z);
  }
  // snowballs
  for (let i = snowballs.length - 1; i >= 0; i--) {
    const s = snowballs[i]; s.v.y -= 12 * dt; s.b.position.addScaledVector(s.v, dt); s.life -= dt; let hit = false;
    for (const n of npcs) if (n.g.visible && n.g.position.distanceTo(s.b.position) < .9 && s.b.position.y < 2) { hit = true; dialog(n.name, ['Hei! Stai că-ți arăt eu!', 'Ha-ha, m-ai prins!', 'Bătaie cu bulgări!'][Math.random() * 3 | 0], 1500); n.wait = 2; prog('hit'); break; }
    for (const t of snowTargets) if (t && t.position.distanceTo(new THREE.Vector3(s.b.position.x, 0, s.b.position.z)) < 1.2 && s.b.position.y < 4) { hit = true; prog('hit'); break; }
    if (s.b.position.y < 0 || s.life < 0 || hit) { scene.remove(s.b); snowballs.splice(i, 1); if (hit) toast('❄️ Lovit!', 700); }
  }
  growing.forEach((s, i) => { s.userData.grow += dt; s.scale.setScalar(Math.min(1, s.userData.grow)); if (s.userData.grow > 1) growing.splice(i, 1); });
  // fireworks
  for (let i = fireworks.length - 1; i >= 0; i--) { const f = fireworks[i]; f.life -= dt; const a = f.p.geometry.attributes.position.array; f.vel.forEach((v, j) => { v.y -= 4 * dt; a[j * 3] += v.x * dt; a[j * 3 + 1] += v.y * dt; a[j * 3 + 2] += v.z * dt; }); f.p.geometry.attributes.position.needsUpdate = true; f.p.material.opacity = f.life / 2.2; if (f.life < 0) { scene.remove(f.p); fireworks.splice(i, 1); } }
  treeStar.rotation.y += dt;
  if (gameMode === 'play' && (T * 10 | 0) % 2 === 0) drawMap($('minimap'), 180, 45, false);
  renderer.render(scene, camera);
}
applyQuality();
loop();
