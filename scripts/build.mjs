// Puts each version of the game together in dist/: the shared game from game/, plus web/ or phone/.
// `npm run build` makes both. No packages needed, just Node.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const read = f => readFileSync(root + f, 'utf8');

for (const version of ['web', 'phone']) {
  const out = `${root}dist/${version}/`;
  rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  // the game's own files keep their places, so imports work the same here as in the repo
  const wanted = src => !/(\.md|page\.html|\.DS_Store)$/.test(src);
  for (const dir of ['game', version]) cpSync(root + dir, out + dir, { recursive: true, filter: wanted });

  // the page: each part of web/page.html or phone/page.html goes into the slot with the same name
  const parts = {};
  for (const [, name, body] of read(`${version}/page.html`).matchAll(/<!-- part: (\w+) -->\n([\s\S]*?)(?=\n*<!-- part: |\s*$)/g)) parts[name] = body;
  const page = read('game/page.html').replace(/^<!-- slot: (\w+) -->\n|^ +<!-- slot: (\w+) -->\n|<!-- slot: (\w+) -->/gm, (slot, a, b, inline) => {
    const name = a || b || inline, body = parts[name]; delete parts[name];
    return body == null ? '' : inline ? body : body + '\n';
  });
  const lost = Object.keys(parts);
  if (lost.length) throw new Error(`${version}/page.html has parts with no slot in game/page.html: ${lost.join(', ')}`);
  writeFileSync(out + 'index.html', page);
  console.log(`dist/${version} is ready`);
}
