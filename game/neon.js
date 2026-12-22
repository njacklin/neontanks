import * as THREE from 'three';
import { scene } from './stage.js';

// ---------- neon lines ----------
// Browsers only draw plain 1-pixel lines, which break up into dashes and shimmer. Each neon line is
// instead a thin strip that always faces the camera, with soft edges and round ends. Its width follows
// distance but stays between a thin minimum and maximum, in screen points.
export const LINE_RES = { value: new THREE.Vector2(1, 1) }, LINE_DPR = { value: 1 };
export function neonGeometry(edges) {
  const src = edges.attributes.position, n = src.count / 2, pos = [], other = [], end = [], idx = [];
  for (let i = 0; i < n; i++) {
    const a = [src.getX(i * 2), src.getY(i * 2), src.getZ(i * 2)], b = [src.getX(i * 2 + 1), src.getY(i * 2 + 1), src.getZ(i * 2 + 1)], o = i * 4;
    pos.push(...a, ...a, ...b, ...b); other.push(...b, ...b, ...a, ...a); end.push(0, -1, 0, 1, 1, -1, 1, 1);
    idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('other', new THREE.Float32BufferAttribute(other, 3));
  g.setAttribute('end', new THREE.Float32BufferAttribute(end, 2));      // x: which end, y: which side
  g.setIndex(idx); return g;
}
export function neonMaterial(color, { width = 0.04, min = 0.9, max = 1.25, opacity = 1, fog = true } = {}) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uRes: LINE_RES, uDpr: LINE_DPR, uWidth: { value: new THREE.Vector3(width, min, max) }, uFog: { value: fog ? scene.fog.density : 0 } },
    vertexShader: `
      attribute vec3 other; attribute vec2 end; uniform vec2 uRes; uniform float uDpr; uniform vec3 uWidth;
      varying vec4 vLine; varying float vHalf; varying float vDist;
      // t: the part of the line kept so far; da, db: how far inside an edge of the view each end is
      vec2 trim(vec2 t, float da, float db){
        if(da<0.0&&db<0.0) return vec2(1.0,0.0);
        if(da<0.0) t.x=max(t.x,da/(da-db)); else if(db<0.0) t.y=min(t.y,da/(da-db));
        return t; }
      void main(){
        // trim to just outside the view, so long lines running past the camera stay precise
        vec4 a=projectionMatrix*modelViewMatrix*vec4(position,1.0), b=projectionMatrix*modelViewMatrix*vec4(other,1.0);
        vec2 t=vec2(0.0,1.0);
        t=trim(t,a.w-0.12,b.w-0.12);
        t=trim(t,1.2*a.w-a.x,1.2*b.w-b.x); t=trim(t,1.2*a.w+a.x,1.2*b.w+b.x);
        t=trim(t,1.2*a.w-a.y,1.2*b.w-b.y); t=trim(t,1.2*a.w+a.y,1.2*b.w+b.y);
        if(t.x>=t.y){ gl_Position=vec4(2.0,2.0,2.0,1.0); vLine=vec4(1.0); vHalf=0.0; vDist=0.0; return; }
        vec4 ca=mix(a,b,t.x), cb=mix(a,b,t.y);
        vDist=ca.w;
        vec2 pa=ca.xy/ca.w*uRes*0.5, pb=cb.xy/cb.w*uRes*0.5, d=pb-pa;
        float len=length(d); d=len>1e-4?d/len:vec2(1.0,0.0);
        float halfW=0.5*clamp(uWidth.x*projectionMatrix[1][1]*uRes.y*0.5/ca.w,uWidth.y*uDpr,uWidth.z*uDpr), pad=halfW+1.0;
        // the far end sees the line the other way round, so its side flips to match
        float side=end.x>0.5?-end.y:end.y;
        ca.xy+=(-d+vec2(-d.y,d.x)*side)*pad/(uRes*0.5)*ca.w;
        // step 0.5% closer to the eye, so an edge always wins over the faces it belongs to
        float z=ca.w*0.995;
        ca.z=(-projectionMatrix[2][2]*z+projectionMatrix[3][2])/z*ca.w;
        gl_Position=ca;
        // carried times w, so the pixel shader gets plain screen distances back
        vLine=vec4(end.x>0.5?len+pad:-pad, end.y*pad, len, 1.0)*ca.w; vHalf=halfW*ca.w;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity, uFog; varying vec4 vLine; varying float vHalf; varying float vDist;
      void main(){
        vec3 l=vLine.xyz/vLine.w;
        float d=length(vec2(max(max(-l.x,l.x-l.z),0.0),l.y)), a=clamp(vHalf/vLine.w+0.5-d,0.0,1.0);
        float f=uFog*vDist;
        gl_FragColor=vec4(uColor*a*uOpacity*exp(-f*f),a*uOpacity);
      }`
  });
  // keep the usual color and opacity handles
  Object.defineProperty(m, 'color', { get: () => m.uniforms.uColor.value });
  Object.defineProperty(m, 'opacity', { get: () => m.uniforms.uOpacity.value, set: v => { m.uniforms.uOpacity.value = v; } });
  return m;
}
// drawn after the solid shapes, so a tank body never paints over its own edges
export const neonLines = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = 1; return m; };
// a color pushed past full brightness, so it glows
export const hdr = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

// ---------- ribbons on the floor ----------
// Flat glowing strips for tank trails and the tether. Each point along a ribbon has two corners, one per side.
// Seen from far away a flat strip gets thinner than a pixel and would break up into dots, so the shader
// keeps it at least RIBBON_MIN screen points thick. The fog still fades it with distance.
const RIBBON_MIN = 3;
export function ribbonGeometry(points) {
  const g = new THREE.BufferGeometry(), side = new Float32Array(points * 2), idx = [];
  for (let i = 0; i < points; i++) { side[i * 2] = -1; side[i * 2 + 1] = 1; if (i) { const o = i * 2; idx.push(o - 2, o - 1, o, o - 1, o + 1, o); } }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points * 6), 3));
  g.setAttribute('across', new THREE.BufferAttribute(new Float32Array(points * 4), 2)); // floor offset (x, z) from the middle to the right-hand edge
  g.setAttribute('side', new THREE.BufferAttribute(side, 1));
  g.setAttribute('along', new THREE.BufferAttribute(new Float32Array(points * 2), 1)); // distance along the ribbon, for dashes
  g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(points * 2), 1));  // brightness
  g.setIndex(idx); return g;
}
// dash: the length of each dash and each gap, or 0 for a solid ribbon
export const ribbonMaterial = (color, dash = 0) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { uColor: { value: new THREE.Color(color) }, uDash: { value: dash }, uShift: { value: 0 }, uRes: LINE_RES, uDpr: LINE_DPR, uMin: { value: RIBBON_MIN }, uFog: { value: scene.fog.density } },
  vertexShader: `
    attribute vec2 across; attribute float side, along, glow; uniform vec2 uRes; uniform float uDpr, uMin;
    varying float vSide, vAlong, vGlow, vDist;
    vec4 at(vec2 off){ return projectionMatrix*modelViewMatrix*vec4(position+vec3(off.x,0.0,off.y),1.0); }
    vec2 px(vec4 p){ return p.xy/p.w*uRes*0.5; }
    void main(){
      vec4 mid=at(vec2(0.0)), p=at(across*side); vSide=side; vAlong=along; vGlow=glow; vDist=mid.w;
      if(mid.w>8.0){
        // how thick the strip looks on screen, measured square to the way it runs
        vec2 run=px(at(vec2(-across.y,across.x)))-px(mid), n=normalize(vec2(-run.y,run.x)+vec2(0.0,1e-6));
        float d=dot(px(at(across))-px(mid),n), least=0.5*uMin*uDpr, thick=abs(d);
        if(thick<least){ p.xy+=n*(d<0.0?-1.0:1.0)*side*(least-thick)/(uRes*0.5)*p.w; }
      }
      gl_Position=p;
    }`,
  fragmentShader: `
    uniform vec3 uColor; uniform float uDash, uShift, uFog; varying float vSide, vAlong, vGlow, vDist;
    void main(){
      // edge smoothing can sample just past the strip's sides, so keep that dark
      float e=max(0.0,1.0-vSide*vSide), a=e*e*vGlow;
      if(uDash>0.0){
        // on for half of every dash-and-gap, with edges smoothed to about a pixel
        float s=(vAlong+uShift)/(uDash*2.0), d=abs(fract(s)-0.5)*2.0;
        a*=clamp((0.5-d)/max(fwidth(s)*2.0,1e-4)+0.5,0.0,1.0);
      }
      float f=uFog*vDist;
      gl_FragColor=vec4(uColor*a*exp(-f*f),a);
    }`
});
