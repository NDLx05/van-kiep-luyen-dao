const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { metadata, classification, discoverSkills, selectSkills } = require('../tools/skill-router.cjs');

const names = ['game-debug', 'game-test', 'save-systems', 'game-optimize', 'game-review', 'game-plan',
  'game-docs', 'game-implement', 'skill-creator', 'rpg', 'game-ai', 'input-systems', 'create-game-assets',
  'gamedev-game-feel-designer', 'game-ui-ux', 'audio-design', 'level-design', 'procedural-gen',
  'gamedev-engine-architect', 'gamedev-delivery-release', 'godot-animation', 'phaser-core', 'unity-animation'];
const inventory = { errors: [], skills: names.map(name => ({ name, ...classification(name), shadowed: false })) };
const chosen = (task, files = []) => selectSkills(task, inventory, files).selected.map(skill => skill.name);

test('Vietnamese save bug combines diagnosis, persistence and verification', () => {
  assert.deepEqual(chosen('Sửa mất save sau tải lại trang', ['src/save.js']), ['game-debug', 'save-systems', 'game-test']);
  assert.deepEqual(chosen('Sua mat save sau tai lai trang', ['src/save.js']), chosen('Sửa mất save sau tải lại trang', ['src/save.js']));
});

test('independent specialties combine without requiring another engine', () => {
  const result = chosen('Thêm âm thanh và animation cho sprite đòn đánh trên UI mobile');
  for (const name of ['audio-design', 'gamedev-game-feel-designer', 'create-game-assets', 'game-ui-ux']) assert.ok(result.includes(name));
  assert.equal(new Set(result).size, result.length);
  assert.ok(!result.some(name => /^(godot|unity|phaser)-/.test(name)));
});

test('file context routes tasks even when the description has no specialty keyword', () => {
  assert.ok(chosen('Thêm tính năng', ['src/audio.js']).includes('audio-design'));
  assert.ok(chosen('Thêm tính năng', ['src/char_visuals.js']).includes('gamedev-game-feel-designer'));
  assert.ok(chosen('Thêm tính năng', ['src/touch.js']).includes('input-systems'));
});

test('performance regression gets measurement and verification', () => {
  assert.deepEqual(chosen('Giảm giật FPS khi mở HUD'), ['game-optimize', 'game-ui-ux', 'game-test']);
});

test('GitHub operations use repository workflow without granting publication permission', () => {
  const result = selectSkills('Commit và push GitHub', inventory);
  assert.deepEqual(result.selected, []);
  assert.ok(result.githubWorkflow.includes('xác nhận riêng'));
  assert.ok(chosen('Thiết kế GitHub Actions pipeline').includes('gamedev-delivery-release'));
});

test('missing skills are reported without substituting an engine-specific skill', () => {
  const result = selectSkills('Sửa animation', { errors: [], skills: inventory.skills.filter(skill => skill.name !== 'gamedev-game-feel-designer') });
  assert.ok(result.missing.some(skill => skill.name === 'gamedev-game-feel-designer'));
  assert.ok(!result.selected.some(skill => skill.status === 'other-engine'));
});

test('frontmatter supports installed scalar/block styles and rejects incomplete metadata', () => {
  assert.deepEqual(metadata('\uFEFF---\r\nname: "example-skill"\r\ndescription: >-\r\n  First line\r\n  second line\r\nmetadata:\r\n  pack: demo\r\n---\r\nBody'), { name: 'example-skill', description: 'First line second line' });
  assert.throws(() => metadata('---\nname: example\n---\nBody'));
  assert.throws(() => metadata('name: example\ndescription: text'));
});

test('discovery prefers project skills, reports malformed files and never loads helpers', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vkld-skill-router-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  function skill(scope, name, description) {
    const folder = path.join(root, scope, name);
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, 'SKILL.md'), `---\nname: ${name}\ndescription: ${description}\n---\nRead helpers before execution.\n`);
    // Invalid executable code must remain inert during discovery and selection.
    fs.writeFileSync(path.join(folder, 'helper.cjs'), 'throw new Error("Must never execute");');
  }
  skill('project', 'game-test', 'Project version');
  skill('user', 'game-test', 'User version');
  skill('user', 'new-unknown-skill', 'New skill pending classification');
  fs.mkdirSync(path.join(root, 'user', 'broken'));
  fs.writeFileSync(path.join(root, 'user', 'broken', 'SKILL.md'), 'broken');
  const result = discoverSkills([{ id: 'project', directory: path.join(root, 'project') }, { id: 'user', directory: path.join(root, 'user') }]);
  assert.equal(result.skills.length, 3);
  assert.equal(result.errors.length, 1);
  assert.equal(result.skills.filter(item => item.name === 'game-test' && item.shadowed).length, 1);
  assert.equal(selectSkills('Kiểm thử', result).selected[0].description, 'Project version');
  assert.equal(result.skills.find(item => item.name === 'new-unknown-skill').status, 'unclassified');
  assert.deepEqual(selectSkills('Kiểm thử', result).unclassified, ['new-unknown-skill']);
});
