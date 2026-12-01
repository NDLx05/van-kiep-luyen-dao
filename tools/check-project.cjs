const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
process.chdir(root);
const source = fs.readdirSync('src').filter(file => file.endsWith('.js'));
for (const file of source) new vm.Script(fs.readFileSync(`src/${file}`, 'utf8'), { filename: file });
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync('src/config.js', 'utf8'), sandbox);
const config = sandbox.window.GAME_CONFIG;
let pngCount = 0;
function filesIn(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? filesIn(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`]);
}
for (const [key, spec] of Object.entries(config.sprites)) {
  if (spec.procedural) continue;
  assert.ok(fs.existsSync(spec.src), `Missing sprite ${key}: ${spec.src}`);
  const png = fs.readFileSync(spec.src);
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `Invalid PNG: ${spec.src}`);
  if (spec.frameW) assert.ok(png.readUInt32BE(16) >= spec.frameW * (spec.frames || 1), `Sprite strip too narrow: ${spec.src}`);
  if (spec.frameH) assert.ok(png.readUInt32BE(20) >= spec.frameH, `Sprite strip too short: ${spec.src}`);
  pngCount++;
}
const html = fs.readFileSync('index.html', 'utf8');
const scripts = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/g)].map(match => match[1]);
for (const match of html.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)) {
  const ref = match[1];
  if (/^(?:data:|https?:|#)/.test(ref)) continue;
  assert.ok(fs.existsSync(ref.split(/[?#]/)[0]), `Missing HTML reference: ${ref}`);
}
for (const file of source) assert.ok(scripts.includes(`src/${file}`), `Module not loaded in HTML: ${file}`);
assert.ok(scripts.indexOf('src/config.js') < scripts.indexOf('src/save.js'));
assert.ok(scripts.indexOf('src/equipment.js') < scripts.indexOf('src/player.js'));
assert.equal(scripts.at(-1), 'src/game.js');
const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
assert.equal(new Set(ids).size, ids.length, 'Duplicate HTML ids');
for (const file of [...filesIn('tools'), ...filesIn('tests'), 'playwright.config.cjs'].filter(file => /\.c?js$/.test(file))) {
  new vm.Script(fs.readFileSync(file, 'utf8'), { filename: file });
}
console.log(JSON.stringify({ sourceModules: source.length, linkedModules: scripts.length, referencedPngs: pngCount, pngFiles: filesIn('assets').filter(file => file.endsWith('.png')).length, maps: Object.keys(config.maps), result: 'PASS' }, null, 2));
