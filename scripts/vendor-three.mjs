// Copies three.js's add-ons (effects, loaders, extra shapes) into src/vendor/three-addons.
// The installer builder drops every "examples" folder from bundled libraries, and three.js keeps its add-ons in one,
// so Shotline loads its own copy instead. Runs after npm install; run it by hand after updating three.js.
import fs from 'node:fs';
const from = new URL('../node_modules/three/examples/jsm/', import.meta.url), to = new URL('../src/vendor/three-addons/', import.meta.url);
fs.rmSync(to, { recursive: true, force: true });
fs.cpSync(from, to, { recursive: true });
console.log('three.js add-ons copied to src/vendor/three-addons');
