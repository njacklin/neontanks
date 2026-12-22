import * as THREE from 'three';
import { CONFIG } from './config.js';
import { TAU } from './core.js';
import { scene, camera } from './stage.js';
import { neonGeometry, neonLines, neonMaterial, hdr } from './neon.js';
import { glowSprite, flash } from './world.js';
import { burst, shock } from './effects.js';
import { SFX } from './sound.js';
import { G, P } from './state.js';
import { lootOpen } from './flourishes.js';
import { inWarpMouth } from './warp.js';
import { levelClear, warp, warpTarget } from './flow.js';
import { showMsg, updateHud } from './hud.js';

// ---------- cores and loot boxes ----------
// Cores glow in the player's own cyan, so they read as "your energy" and don't get mixed up with gold loot boxes or yellow rapid fire.
const CORE_COLOR = 0x46f2ff;
const CORE_GEO = new THREE.OctahedronGeometry(1.3), CORE_EDGES = neonGeometry(new THREE.EdgesGeometry(CORE_GEO));
export function makeCore(x, z) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(CORE_GEO, new THREE.MeshStandardMaterial({ color: 0x00262c, emissive: 0x2ad8f0, emissiveIntensity: 1.6, metalness: 0.4, roughness: 0.3 }));
  const e = neonLines(CORE_EDGES, neonMaterial(hdr(0xb4faff, 3.5)));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.06, 6, 40), new THREE.MeshBasicMaterial({ color: hdr(CORE_COLOR, 3) }));
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.6, 40, 8, 1, true), new THREE.MeshBasicMaterial({ color: hdr(CORE_COLOR, 0.7), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  beam.position.y = 20;
  g.add(m, e, ring, beam, glowSprite(0x2ad8f0, 9, 0.7));
  g.position.set(x, 2.4, z); scene.add(g);
  return { g, m, e, ring, x, z, phase: Math.random() * TAU };
}

export const ITEMS = {
  shield: { color: 0x5dff9a, label: 'Shield +' + CONFIG.powerups.shield },
  speed: { color: 0x3ab8ff, label: 'Speed boost' },
  rapid: { color: 0xffe14a, label: 'Full-auto' },
  cloak: { color: 0xff6bd8, label: 'Cloak' }
};
// Art deco loot boxes: a sunburst panel with a stepped gold frame and an insignia for each kind.
function decoTexture(kind) {
  const C = '#' + new THREE.Color(ITEMS[kind].color).getHexString();
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, 256); bg.addColorStop(0, '#141a33'); bg.addColorStop(1, '#05070f');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  // sunburst rays from the bottom centre
  g.save(); g.globalAlpha = 0.35; g.strokeStyle = C; g.lineWidth = 3;
  for (let i = 0; i <= 16; i++) { const a = Math.PI + i / 16 * Math.PI; g.beginPath(); g.moveTo(128, 236); g.lineTo(128 + Math.cos(a) * 260, 236 + Math.sin(a) * 260); g.stroke(); }
  g.restore();
  // stepped gold frame
  g.strokeStyle = '#ffd447'; g.lineWidth = 6; g.strokeRect(10, 10, 236, 236);
  g.lineWidth = 2; g.strokeRect(22, 22, 212, 212);
  g.fillStyle = '#ffd447';
  for (const [x, y] of [[10, 10], [222, 10], [10, 222], [222, 222]]) { g.fillRect(x, y, 24, 24); g.clearRect(x + 6, y + 6, 12, 12); g.fillStyle = '#05070f'; g.fillRect(x + 6, y + 6, 12, 12); g.fillStyle = '#ffd447'; }
  // chevron band
  g.strokeStyle = C; g.lineWidth = 4;
  for (const y of [42, 214]) { g.beginPath(); for (let x = 30; x <= 226; x += 14) g.lineTo(x, y + ((x / 14) % 2 ? -5 : 5)); g.stroke(); }
  // insignia
  g.save(); g.translate(128, 132); g.shadowColor = C; g.shadowBlur = 16;
  const metal = g.createLinearGradient(-50, -60, 50, 60); metal.addColorStop(0, '#f4f8ff'); metal.addColorStop(0.5, '#8a96b0'); metal.addColorStop(1, '#e0e6f5');
  g.fillStyle = metal; g.strokeStyle = C; g.lineWidth = 6;
  g.beginPath();
  if (kind === 'shield') { g.moveTo(0, -62); g.lineTo(52, -44); g.lineTo(46, 12); g.quadraticCurveTo(30, 48, 0, 66); g.quadraticCurveTo(-30, 48, -46, 12); g.lineTo(-52, -44); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, -46); g.lineTo(0, 50); g.moveTo(-34, -8); g.lineTo(34, -8); g.stroke(); }
  else if (kind === 'speed') { for (const o of [-26, 14]) { g.moveTo(-40 + o, -50); g.lineTo(10 + o, 0); g.lineTo(-40 + o, 50); g.lineTo(-20 + o, 50); g.lineTo(30 + o, 0); g.lineTo(-20 + o, -50); g.closePath(); } g.fill(); g.stroke(); }
  else if (kind === 'rapid') { g.moveTo(12, -66); g.lineTo(-34, 6); g.lineTo(-4, 6); g.lineTo(-16, 66); g.lineTo(36, -10); g.lineTo(6, -10); g.closePath(); g.fill(); g.stroke(); }
  else { g.moveTo(-58, 0); g.quadraticCurveTo(0, -52, 58, 0); g.quadraticCurveTo(0, 52, -58, 0); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.fillStyle = C; g.arc(0, 0, 18, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-50, 40); g.lineTo(50, -40); g.stroke(); }
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const DECO_TEX = {}; for (const k in ITEMS) DECO_TEX[k] = decoTexture(k);
const LOOT_BODY = new THREE.BoxGeometry(2.4, 2, 2.4), LOOT_BODY_E = neonGeometry(new THREE.EdgesGeometry(LOOT_BODY));
const LOOT_T1 = new THREE.BoxGeometry(1.9, 0.34, 1.9), LOOT_T2 = new THREE.BoxGeometry(1.3, 0.3, 1.3), LOOT_BASE = new THREE.BoxGeometry(2.9, 0.24, 2.9);
const LOOT_FIN = new THREE.OctahedronGeometry(0.34);
export function makeItem(kind, x, z) {
  const C = ITEMS[kind], g = new THREE.Group(), box = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ map: DECO_TEX[kind], emissiveMap: DECO_TEX[kind], emissive: 0xffffff, emissiveIntensity: 1.15, metalness: 0.5, roughness: 0.35, transparent: true });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc94a, metalness: 1, roughness: 0.28, emissive: 0xffb020, emissiveIntensity: 0.35, transparent: true });
  const edge = neonMaterial(hdr(0xffd447, 2.6));
  const body = new THREE.Mesh(LOOT_BODY, bodyMat);
  const t1 = new THREE.Mesh(LOOT_T1, gold); t1.position.y = 1.17;
  const t2 = new THREE.Mesh(LOOT_T2, gold); t2.position.y = 1.49;
  const fin = new THREE.Mesh(LOOT_FIN, new THREE.MeshBasicMaterial({ color: hdr(C.color, 3), transparent: true })); fin.position.y = 2.0;
  const base = new THREE.Mesh(LOOT_BASE, gold); base.position.y = -1.1;
  box.add(body, neonLines(LOOT_BODY_E, edge), t1, t2, fin, base);
  const pad = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.8, 8), new THREE.MeshBasicMaterial({ color: hdr(C.color, 2), side: THREE.DoubleSide, transparent: true, opacity: 0.7 }));
  pad.rotation.x = -Math.PI / 2; pad.position.y = -1.45;
  const glow = glowSprite(C.color, 7, 0.45);
  g.add(box, pad, glow);
  g.position.set(x, 1.6, z); scene.add(g);
  return { kind, g, box, t1, t2, fin, pad, glow, mats: [bodyMat, gold, edge, fin.material, pad.material], x, z, phase: Math.random() * TAU };
}

// ---------- the gate ----------
function makeGate() {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(7, 0.45, 12, 64), new THREE.MeshBasicMaterial({ color: hdr(0xbffcff, 3.2) }));
  ring.position.y = 7.5;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(8.6, 0.12, 8, 64), new THREE.MeshBasicMaterial({ color: hdr(0x9b8cff, 3) }));
  ring2.position.y = 7.5;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(6.6, 48), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform float uTime; varying vec2 vUv; void main(){ vec2 p=vUv-0.5; float r=length(p)*2.0; float a=atan(p.y,p.x); float s=0.5+0.5*sin(a*6.0+uTime*3.0-r*10.0); float k=(1.0-r)*(0.35+0.65*s); gl_FragColor=vec4(vec3(0.4,0.95,1.0)*k*1.4,k); }'
  }));
  disc.position.y = 7.5;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 120, 32, 1, true), new THREE.MeshBasicMaterial({ color: hdr(0x46f2ff, 0.5), transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 60;
  g.add(ring, ring2, disc, beam); scene.add(g);
  flash(0, 8, 0, 0x46f2ff, 1200, 120, 1.5);
  return { g, ring, ring2, disc, x: 0, z: 0 };
}

// ---------- pickups, cores, gate ----------
export function updateItems(dt) {
  const t = G.time;
  for (const c of G.cores) {
    c.g.position.y = 2.4 + Math.sin(t * 2 + c.phase) * 0.35; c.m.rotation.y += dt * 1.6; c.e.rotation.y = c.m.rotation.y;
    c.ring.rotation.x = t * 1.3 + c.phase; c.ring.rotation.y = t * 0.7;
  }
  for (const it of G.items) { it.box.rotation.y += dt * 0.9; it.t2.rotation.y = -t * 1.4; it.fin.rotation.y = t * 3; it.g.position.y = 1.6 + Math.sin(t * 2.4 + it.phase) * 0.22; it.pad.rotation.z = t * 0.5; }
  if (G.warpTube) { G.warpTube.swirl.material.uniforms.uTime.value = t; G.warpTube.inner.material.uniforms.uTime.value = t; }
  if (G.gate) { G.gate.ring.rotation.y += dt * 0.6; G.gate.ring2.rotation.y -= dt * 0.9; G.gate.ring2.rotation.x = Math.sin(t) * 0.3; G.gate.disc.material.uniforms.uTime.value = t; G.gate.disc.lookAt(camera.position.x, 7.5, camera.position.z); }
  if (G.mode !== 'play' || !P.alive) return;
  for (let i = G.cores.length - 1; i >= 0; i--) {
    const c = G.cores[i];
    if (Math.hypot(c.x - P.x, c.z - P.z) < 4.2) {
      scene.remove(c.g); G.cores.splice(i, 1); G.coreT = G.levelTime; G.lostTo = null; G.coresGot++; G.coresAll++; G.score += CONFIG.scoring.core * G.level; G.pts.cores += CONFIG.scoring.core * G.level;
      burst(c.x, 2.4, c.z, CORE_COLOR, 60, 16, 0.9); shock(c.x, c.z, CORE_COLOR, 12, 0.6); flash(c.x, 3, c.z, CORE_COLOR, 400, 40, 0.5); SFX.core();
      if (G.cores.length === 0) { G.gate = makeGate(); SFX.gate(); showMsg('Gate open', 'Get to the center of the arena', 3); }
      else showMsg(G.coresGot + ' / ' + G.coresTotal, 'Energy core', 1);
      updateHud();
    }
  }
  for (let i = G.items.length - 1; i >= 0; i--) {
    const it = G.items[i];
    if (Math.hypot(it.x - P.x, it.z - P.z) < 3.8) {
      G.items.splice(i, 1);
      const C = ITEMS[it.kind];
      lootOpen(it); burst(it.x, 2.4, it.z, C.color, 30, 10, 0.7); burst(it.x, 2.4, it.z, 0xffd447, 16, 8, 0.6); shock(it.x, it.z, C.color, 8, 0.5); flash(it.x, 3, it.z, C.color, 260, 30, 0.4);
      const PU = CONFIG.powerups;
      if (it.kind === 'shield') P.shield = Math.min(CONFIG.player.shield, P.shield + PU.shield);
      else if (it.kind === 'speed') P.speedT = PU.duration;
      else if (it.kind === 'rapid') P.rapidT = CONFIG.weapon.rapidTime;
      else if (it.kind === 'cloak') P.cloakT = PU.duration;
      SFX.pickup(); showMsg(C.label, '', 1.2); G.score += CONFIG.scoring.powerup; G.pts.items += CONFIG.scoring.powerup; G.itemsGot++;
    }
  }
  if (G.gate && Math.hypot(P.x, P.z) < 6.5) levelClear();
  else if (inWarpMouth()) {
    if (G.diedThisLevel) { if (G.time - (G.warpMsgT || -9) > 3) { G.warpMsgT = G.time; showMsg('Warp closed', 'Tubes only open if you clear a level without losing a tank', 2.4); SFX.denied(); } }
    else warp(warpTarget(G.level) - G.level);
  }
}
