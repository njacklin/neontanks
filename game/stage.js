import * as THREE from 'three';
import { CONFIG } from './config.js';
import { $ } from './core.js';

// ---------- renderer ----------
const canvas = $('c');
export let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
catch (err) {
  window.__shardlineReady = true;
  const l = document.getElementById('load');
  if (l) l.textContent = 'This browser could not start 3D graphics (WebGL). Try another browser, or turn on hardware acceleration in its settings.';
  throw err;
}
export function fitRenderer() {
  const w = window.innerWidth, h = window.innerHeight, C = CONFIG.graphics;
  const roomy = Math.max(1, Math.sqrt(C.maxPixels / (w * h)));
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, C.pixelRatio, roomy));
  renderer.setSize(w, h);
}
fitRenderer();
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x02030a);
scene.fog = new THREE.FogExp2(0x040818, 0.0042);
export const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 2500);
camera.position.set(0, 40, 120);
