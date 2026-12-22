import * as THREE from 'three';
import { ARENA } from './config.js';
import { rng, TAU, lerp } from './core.js';
import { renderer, scene } from './stage.js';
import { neonLines, neonGeometry, neonMaterial, hdr } from './neon.js';

// ---------- textures ----------
function gridTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(40,170,230,0.32)'; g.lineWidth = 2;
  for (const p of [64, 128, 192]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 256); g.moveTo(0, p); g.lineTo(256, p); g.stroke(); }
  g.shadowColor = '#3ef'; g.shadowBlur = 10; g.strokeStyle = '#6ff6ff'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(2, 0); g.lineTo(2, 256); g.moveTo(0, 2); g.lineTo(256, 2); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
function glowTexture() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'), img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const r = Math.min(1, Math.hypot(x - N / 2 + 0.5, y - N / 2 + 0.5) / (N / 2 - 1)), a = (1 - r * r) ** 2 * Math.exp(-1.2 * r), o = (y * N + x) * 4;
    img.data[o] = img.data[o + 1] = img.data[o + 2] = 255; img.data[o + 3] = Math.round(a * 255);
  }
  g.putImageData(img, 0, 0);
  return new THREE.CanvasTexture(c);
}
export const GLOW = glowTexture();
export const glowSprite = (color, size, opacity = 1) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity }));
  s.scale.setScalar(size); return s;
};

// ---------- world ----------
scene.add(new THREE.HemisphereLight(0x3a5a9a, 0x05060c, 0.55));
const moon = new THREE.DirectionalLight(0x8fb8ff, 0.5); moon.position.set(-60, 120, 40); scene.add(moon);

const gridTex = gridTexture(); gridTex.repeat.set(125, 125);
// the floor sits back a hair so lines resting on it show whole. Never do this to walls: seen at a
// shallow angle they'd slip behind whatever they should be hiding.
const floor = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.MeshStandardMaterial({ color: 0x060912, roughness: 0.38, metalness: 0.55, emissive: 0xffffff, emissiveMap: gridTex, emissiveIntensity: 0.62, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 4 }));
floor.rotation.x = -Math.PI / 2; scene.add(floor);

// boundary fence
export const fenceMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { uColor: { value: new THREE.Color(0x2bd9ff) }, uTime: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 uColor; uniform float uTime; varying vec2 vUv; void main(){ float up=clamp(1.0-vUv.y*1.15,0.0,1.0); float a=pow(up,2.2)*0.75; float scan=0.5+0.5*sin(vUv.y*40.0-uTime*3.0); float tx=vUv.x*60.0, tw=fwidth(tx); float ticks=(1.0-smoothstep(0.02,0.02+tw,abs(fract(tx)-0.5)))*min(1.0,0.04/tw); a*=mix(1.0,0.7+0.3*scan,up); a+=ticks*up*0.35; gl_FragColor=vec4(uColor*a*1.6,a); }'
});
const fenceMats = [0x39ff88, 0xffe14a, 0x3ab8ff, 0xff4fd8].map(c => { const m = fenceMat.clone(); m.uniforms = { uColor: { value: new THREE.Color(c) }, uTime: fenceMat.uniforms.uTime }; return m; });
for (let i = 0; i < 4; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ARENA * 2, 10), fenceMats[i]);
  const a = i * Math.PI / 2;
  m.position.set(Math.sin(a) * ARENA, 5, Math.cos(a) * ARENA); m.rotation.y = a; scene.add(m);
  const railGeo = new THREE.BufferGeometry(); railGeo.setAttribute('position', new THREE.Float32BufferAttribute([-ARENA, 0, 0, ARENA, 0, 0], 3));
  const rail = neonLines(neonGeometry(railGeo), neonMaterial(hdr([0x39ff88, 0xffe14a, 0x3ab8ff, 0xff4fd8][i], 3), { width: 0.25, max: 2 }));
  rail.position.set(Math.sin(a) * ARENA, 0.15, Math.cos(a) * ARENA); rail.rotation.y = a; scene.add(rail);
}

// sky: stars, horizon band, distant wire peaks
{
  const n = 1600, p = new Float32Array(n * 3), r = rng(7);
  for (let i = 0; i < n; i++) {
    const th = r() * TAU, ph = Math.acos(lerp(0.05, 1, r())), R = 1100;
    p[i * 3] = R * Math.sin(ph) * Math.cos(th); p[i * 3 + 1] = R * Math.cos(ph); p[i * 3 + 2] = R * Math.sin(ph) * Math.sin(th);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x9fcfff, size: 3, map: GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: false, fog: false })));
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1000, 1000, 260, 64, 1, true), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float vY; void main(){ vY=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying float vY; void main(){ float a=pow(clamp(1.0-vY,0.0,1.0),3.0); vec3 c=mix(vec3(0.55,0.25,1.0),vec3(0.1,0.85,1.0),vY); gl_FragColor=vec4(c*a*0.55,a); }'
  }));
  band.position.y = 120; scene.add(band);
  const peaks = new THREE.Group(), pm = neonMaterial(0x5a3cff, { fog: false, opacity: 0.55 });
  for (let i = 0; i < 48; i++) {
    const h = 60 + r() * 160, w = 80 + r() * 120;
    const e = neonLines(neonGeometry(new THREE.EdgesGeometry(new THREE.ConeGeometry(w, h, 4))), pm);
    const a = i / 48 * TAU + r() * 0.05; e.position.set(Math.cos(a) * 900, h / 2 - 2, Math.sin(a) * 900); e.rotation.y = r() * 3;
    peaks.add(e);
  }
  scene.add(peaks);
}

// pooled dynamic lights (fixed count avoids shader recompiles)
export const lights = [];
for (let i = 0; i < 6; i++) { const L = new THREE.PointLight(0xffffff, 0, 30, 2); scene.add(L); lights.push({ L, t: 0, max: 0, life: 0 }); }
export function flash(x, y, z, color, intensity, dist, life) {
  let best = lights[0];
  for (const l of lights) if (l.t <= 0) { best = l; break; } else if (l.t < best.t) best = l;
  best.L.position.set(x, y, z); best.L.color.set(color); best.L.distance = dist; best.max = intensity; best.life = life; best.t = life;
}
export const playerLight = new THREE.PointLight(0x46f2ff, 26, 30, 2); scene.add(playerLight);
