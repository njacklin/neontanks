import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { CONFIG } from './config.js';
import { renderer, scene, camera, fitRenderer } from './stage.js';
import { LINE_RES, LINE_DPR } from './neon.js';

// ---------- drawing and glow ----------
// The scene is drawn into a smoothed HDR image, then the glow is made by shrinking the bright parts
// step by step and blending them back up with a soft filter, so halos stay round at every size.
export const view = (() => {
  const LEVELS = 6, half = { type: THREE.HalfFloatType, depthBuffer: false };
  const sceneRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: CONFIG.graphics.samples });
  const down = [], up = [];
  for (let i = 0; i < LEVELS; i++) { down.push(new THREE.WebGLRenderTarget(1, 1, half)); if (i < LEVELS - 1) up.push(new THREE.WebGLRenderTarget(1, 1, half)); }
  const pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({
    uniforms, fragmentShader, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }'
  });
  const tent = `vec3 tent(sampler2D t, vec2 uv, vec2 p){
    vec3 c=texture2D(t,uv).rgb*4.0;
    c+=(texture2D(t,uv+vec2(p.x,0.0)).rgb+texture2D(t,uv-vec2(p.x,0.0)).rgb+texture2D(t,uv+vec2(0.0,p.y)).rgb+texture2D(t,uv-vec2(0.0,p.y)).rgb)*2.0;
    c+=texture2D(t,uv+p).rgb+texture2D(t,uv-p).rgb+texture2D(t,uv+vec2(p.x,-p.y)).rgb+texture2D(t,uv+vec2(-p.x,p.y)).rgb;
    return c/16.0; }`;
  const downMat = pass({ tMap: { value: null }, uPx: { value: new THREE.Vector2() }, uFrom: { value: new THREE.Vector2(...CONFIG.graphics.glowFrom) }, uFirst: { value: 0 } }, `
    varying vec2 vUv; uniform sampler2D tMap; uniform vec2 uPx, uFrom; uniform float uFirst;
    vec3 s(float x, float y){
      vec3 c=texture2D(tMap,vUv+vec2(x,y)*uPx).rgb;
      if(uFirst>0.5){ c=min(c,vec3(12.0)); c*=smoothstep(uFrom.x,uFrom.y,dot(c,vec3(0.299,0.587,0.114))); }
      return c; }
    void main(){
      vec3 c=s(0.0,0.0)*0.125;
      c+=(s(-1.0,-1.0)+s(1.0,-1.0)+s(-1.0,1.0)+s(1.0,1.0))*0.125;
      c+=(s(-2.0,0.0)+s(2.0,0.0)+s(0.0,-2.0)+s(0.0,2.0))*0.0625;
      c+=(s(-2.0,-2.0)+s(2.0,-2.0)+s(-2.0,2.0)+s(2.0,2.0))*0.03125;
      gl_FragColor=vec4(c,1.0); }`);
  const upMat = pass({ tMap: { value: null }, tWide: { value: null }, uPx: { value: new THREE.Vector2() } }, `
    varying vec2 vUv; uniform sampler2D tMap, tWide; uniform vec2 uPx; ${tent}
    void main(){ gl_FragColor=vec4(texture2D(tMap,vUv).rgb+tent(tWide,vUv,uPx),1.0); }`);
  // the last step adds a pinch of noise, finer than one color step, so soft glows fade without visible bands
  const outMat = pass({ tMap: { value: null }, tWide: { value: null }, uPx: { value: new THREE.Vector2() }, uGlow: { value: CONFIG.graphics.glow } }, `
    varying vec2 vUv; uniform sampler2D tMap, tWide; uniform vec2 uPx; uniform float uGlow; ${tent}
    void main(){
      gl_FragColor=vec4(texture2D(tMap,vUv).rgb+tent(tWide,vUv,uPx)*uGlow,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))-0.5)/255.0; }`);
  const quad = new FullScreenQuad(outMat);
  const draw = (mat, from, wide, to) => {
    const u = mat.uniforms, px = wide || from;
    u.tMap.value = from.texture; if (wide) u.tWide.value = wide.texture;
    u.uPx.value.set(1 / px.width, 1 / px.height);
    quad.material = mat; renderer.setRenderTarget(to); quad.render(renderer);
  };
  return {
    setSize() {
      const s = renderer.getDrawingBufferSize(new THREE.Vector2());
      sceneRT.setSize(s.x, s.y); LINE_RES.value.copy(s); LINE_DPR.value = renderer.getPixelRatio();
      down.forEach((t, i) => { const k = 2 ** (i + 1), w = Math.max(1, Math.round(s.x / k)), h = Math.max(1, Math.round(s.y / k)); t.setSize(w, h); if (up[i]) up[i].setSize(w, h); });
    },
    render() {
      renderer.setRenderTarget(sceneRT); renderer.render(scene, camera);
      for (let i = 0; i < LEVELS; i++) { downMat.uniforms.uFirst.value = i ? 0 : 1; draw(downMat, i ? down[i - 1] : sceneRT, null, down[i]); }
      for (let i = LEVELS - 2; i >= 0; i--) draw(upMat, down[i], up[i + 1] || down[i + 1], up[i]);
      draw(outMat, sceneRT, up[0], null);
    }
  };
})();

function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  fitRenderer(); view.setSize();
}
view.setSize();
window.addEventListener('resize', onResize);
