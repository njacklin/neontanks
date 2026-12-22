import * as THREE from 'three';
import { fwdX, fwdZ } from './core.js';
import { scene } from './stage.js';
import { hdr } from './neon.js';
import { G, P } from './state.js';

// ---------- warp tube: a ringed deco conduit lying on the floor; drive into its mouth ----------
export const warpLight = new THREE.PointLight(0xff6bd8, 0, 40, 2); scene.add(warpLight);
export const WARP_R = 4.2, WARP_LEN = 16;
const RAINBOW = [0xff4fd8, 0xffe14a, 0x39ff88, 0x3ab8ff];
export function makeWarpTube(x, z, h) {
  // h: heading the mouth faces; the tube body runs back from the mouth
  const g = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(WARP_R, WARP_R, WARP_LEN, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0x10142a, metalness: 0.9, roughness: 0.25, emissive: 0x2a1050, emissiveIntensity: 0.4 }));
  shell.rotation.x = Math.PI / 2; shell.position.z = WARP_LEN / 2;
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(WARP_R - 0.15, WARP_R - 0.15, WARP_LEN, 40, 1, true), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uClosed: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform float uTime; uniform float uClosed; varying vec2 vUv; vec3 hue(float h){ return clamp(abs(mod(h*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0,0.0,1.0); } void main(){ float bands=fract(vUv.y*6.0+uTime*1.6*(1.0-uClosed*0.9)+vUv.x*1.0); float a=smoothstep(0.0,0.2,bands)*smoothstep(1.0,0.6,bands); vec3 c=hue(vUv.y*1.5+vUv.x+uTime*0.3)*a*1.7*(0.3+vUv.y); c=mix(c,vec3(0.08,0.09,0.12)*a,uClosed); gl_FragColor=vec4(c,1.0); }'
  }));
  inner.rotation.x = Math.PI / 2; inner.position.z = WARP_LEN / 2;
  // rings of colour along the body, and a stepped gold collar at the mouth
  const rings = [];
  for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(WARP_R + 0.12, 0.16, 8, 48), new THREE.MeshBasicMaterial({ color: hdr(RAINBOW[i % 4], 2.6) }));
    r.position.z = 2.5 + i * 2.5; g.add(r); rings.push(r);
  }
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc94a, metalness: 1, roughness: 0.25, emissive: 0xffa020, emissiveIntensity: 0.5 });
  for (const [rr, zz, th] of [[WARP_R + 0.5, 0.15, 0.45], [WARP_R + 0.95, 0.6, 0.3], [WARP_R + 1.3, 1.0, 0.18]]) { const c = new THREE.Mesh(new THREE.TorusGeometry(rr, th, 8, 6), gold); c.position.z = zz; c.rotation.z = Math.PI / 6; g.add(c); }
  const back = new THREE.Mesh(new THREE.CircleGeometry(WARP_R, 40), gold); back.position.z = WARP_LEN; back.rotation.y = Math.PI; g.add(back);
  // the swirl: a rainbow accretion ring around a black centre
  const swirl = new THREE.Mesh(new THREE.CircleGeometry(WARP_R - 0.1, 64), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: { value: 0 }, uClosed: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform float uTime; uniform float uClosed; varying vec2 vUv; vec3 hue(float h){ return clamp(abs(mod(h*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0,0.0,1.0); } void main(){ vec2 p=(vUv-0.5)*2.0; float r=length(p); float a=atan(p.y,p.x); float sw=a+2.6/(r+0.15)-uTime*2.4; float arms=0.5+0.5*sin(sw*4.0); float ring=exp(-pow((r-0.55)*4.0,2.0)); vec3 c=hue(sw*0.16+uTime*0.1)*(arms*0.8+0.2)*(ring*2.2+0.35*r); float hole=smoothstep(0.18,0.34,r); c*=hole; c+=vec3(1.0)*exp(-pow((r-0.3)*22.0,2.0))*0.9; float alpha=smoothstep(1.0,0.92,r); float bars=step(0.82,fract(p.x*3.5)); vec3 shut=vec3(0.05,0.06,0.09)+vec3(1.0,0.78,0.28)*bars*0.9; c=mix(c*1.6,shut,uClosed); gl_FragColor=vec4(c,alpha); }'
  }));
  swirl.position.z = 0.3; g.add(swirl);
  g.add(shell, inner);
  g.position.set(x, WARP_R - 0.2, z); g.rotation.y = h + Math.PI; scene.add(g);
  // the body is solid; you can only get in through the mouth
  const bx = x - fwdX(h) * WARP_LEN / 2, bz = z - fwdZ(h) * WARP_LEN / 2, alongX = Math.abs(fwdX(h)) > 0.5;
  const hw = alongX ? WARP_LEN / 2 : WARP_R, hd = alongX ? WARP_R : WARP_LEN / 2;
  G.obstacles.push({ x0: bx - hw, x1: bx + hw, z0: bz - hd, z1: bz + hd, h: WARP_R * 2 });
  warpLight.position.set(x + fwdX(h) * 3, 3, z + fwdZ(h) * 3);
  return { g, swirl, inner, rings, x, z, h, closed: false };
}
export function setWarpClosed(w, closed) {
  w.closed = closed;
  w.swirl.material.uniforms.uClosed.value = closed ? 1 : 0;
  w.inner.material.uniforms.uClosed.value = closed ? 1 : 0;
  w.rings.forEach((r, i) => r.material.color.copy(hdr(closed ? 0x4a5068 : RAINBOW[i % 4], closed ? 1 : 2.6)));
}
export function inWarpMouth() {
  const w = G.warpTube; if (!w) return false;
  const fx = fwdX(w.h), fz = fwdZ(w.h), dx = P.x - w.x, dz = P.z - w.z;
  const front = dx * fx + dz * fz, lateral = Math.abs(-dx * fz + dz * fx);
  const into = -(P.vx * fx + P.vz * fz);
  return front > -0.5 && front < 4 && lateral < WARP_R - 1 && into > 2;
}
