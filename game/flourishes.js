import * as THREE from 'three';
import { clamp, fwdX, fwdZ } from './core.js';
import { scene } from './stage.js';
import { hdr } from './neon.js';
import { P } from './state.js';
import { ITEMS } from './items.js';

// ---------- pickup flourishes (visual only, never touch the game rules) ----------
const VFX = [];
const holoMat = (color, k) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uFade: { value: 1 }, uK: { value: k } },
  vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vP=position; vN=normalize(normalMatrix*normal); vV=normalize(-(viewMatrix*w).xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: 'uniform vec3 uColor; uniform float uTime; uniform float uFade; uniform float uK; varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ float f=pow(max(0.0,1.0-abs(dot(vN,vV))),2.2); float scan=0.55+0.45*sin(vP.y*9.0-uTime*7.0); float hex=step(0.86,fract(vP.x*1.6+vP.z*0.9))+step(0.86,fract(vP.z*1.6-vP.x*0.9)); float a=(f*0.9+0.06*scan+hex*0.14*uK)*uFade; gl_FragColor=vec4(uColor*a*1.1,a); }'
});
const BUBBLE_GEO = new THREE.IcosahedronGeometry(3.8, 3);
function holoBubble(color, life, k) {
  const m = new THREE.Mesh(BUBBLE_GEO, holoMat(color, k)); scene.add(m);
  VFX.push({ type: 'bubble', m, t: 0, life });
}
export function lootOpen(it) {
  // the box keeps its spot and plays its opening: lids lift and spin away, body sinks and fades
  VFX.push({ type: 'open', it, t: 0, life: 1.1 });
  const C = ITEMS[it.kind].color;
  if (it.kind === 'shield') holoBubble(C, 1.8, 1);
  else if (it.kind === 'cloak') holoBubble(C, 1.4, 0.3);
  else if (it.kind === 'speed') for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.08, 6, 32), new THREE.MeshBasicMaterial({ color: hdr(C, 3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(r); VFX.push({ type: 'streak', m: r, t: -i * 0.1, life: 0.6 }); }
  else if (it.kind === 'rapid') for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(3.2 - i * 0.5, 0.07, 6, 40), new THREE.MeshBasicMaterial({ color: hdr(C, 3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(r); VFX.push({ type: 'spin', m: r, t: -i * 0.08, life: 0.9, k: i }); }
}
export function updateVFX(dt) {
  const tank = P.tank.g.position;
  for (let i = VFX.length - 1; i >= 0; i--) {
    const v = VFX[i]; v.t += dt;
    const k = clamp(v.t / v.life, 0, 1);
    if (v.type === 'open') {
      const it = v.it, e = 1 - (1 - k) ** 3;
      it.t1.position.y = 1.17 + e * 3; it.t1.rotation.y = e * 4;
      it.t2.position.y = 1.49 + e * 5.5; it.t2.rotation.y = -e * 6;
      it.fin.position.y = 2 + e * 8; it.box.scale.setScalar(1 - e * 0.35); it.box.rotation.y += dt * 6 * (1 - k);
      for (const m of it.mats) m.opacity = 1 - k;
      it.glow.material.opacity = 0.45 + Math.sin(k * Math.PI) * 0.8; it.glow.scale.setScalar(7 + e * 10);
      if (k >= 1) scene.remove(it.g);
    } else if (v.type === 'bubble') {
      const pop = Math.min(1, v.t * 6);
      v.m.position.copy(tank); v.m.scale.setScalar((0.6 + pop * 0.45) * (1 + Math.sin(v.t * 14) * 0.02)); v.m.rotation.y += dt * 1.5;
      v.m.material.uniforms.uTime.value = v.t; v.m.material.uniforms.uFade.value = (1 - k) * pop;
      if (k >= 1) { scene.remove(v.m); v.m.material.dispose(); }
    } else if (v.type === 'streak') {
      if (v.t < 0) { v.m.visible = false; continue; }
      v.m.visible = true; const h = P.h;
      v.m.position.set(tank.x - fwdX(h) * k * 14, tank.y, tank.z - fwdZ(h) * k * 14); v.m.rotation.set(0, h, 0);
      v.m.scale.setScalar(1 - k * 0.4); v.m.material.opacity = 1 - k;
      if (k >= 1) { scene.remove(v.m); v.m.material.dispose(); }
    } else if (v.type === 'spin') {
      if (v.t < 0) { v.m.visible = false; continue; }
      v.m.visible = true; v.m.position.copy(tank); v.m.position.y += 0.4 + v.k * 0.5;
      v.m.rotation.set(Math.PI / 2 + Math.sin(v.t * 5 + v.k) * 0.3, 0, v.t * 12); v.m.scale.setScalar(1.4 - k * 0.9); v.m.material.opacity = 1 - k;
      if (k >= 1) { scene.remove(v.m); v.m.material.dispose(); }
    }
    if (k >= 1) VFX.splice(i, 1);
  }
}
