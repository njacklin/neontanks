// Copies Three.js out of node_modules into phone/www/vendor so the app runs fully offline.
// Run with `npm run vendor` after changing the three version.
import { cpSync, mkdirSync } from 'node:fs';
const src = 'node_modules/three', dst = 'phone/www/vendor/three';
mkdirSync(dst + '/addons', { recursive: true });
cpSync(src + '/build/three.module.js', dst + '/three.module.js');
for (const d of ['postprocessing', 'shaders']) cpSync(`${src}/examples/jsm/${d}`, `${dst}/addons/${d}`, { recursive: true });
cpSync(src + '/LICENSE', dst + '/LICENSE');
console.log('Three.js copied to', dst);
