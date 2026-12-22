// Copies the parts of Three.js the game uses out of node_modules into game/vendor, so it runs with no connection.
// Run with `npm run vendor` after changing the three version. Using another add-on? List it here too.
import { cpSync } from 'node:fs';
const src = 'node_modules/three/', dst = 'game/vendor/three/';
for (const [from, to] of [
  ['build/three.module.js', 'three.module.js'],
  ['examples/jsm/postprocessing/Pass.js', 'addons/postprocessing/Pass.js'],
  ['LICENSE', 'LICENSE']
]) cpSync(src + from, dst + to);
console.log('Three.js copied to', dst);
