const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { metadata, classification, discoverSkills, selectSkills } = require('../tools/skill-router.cjs');

const names = ['game-debug', 'game-test', 'save-systems', 'game-optimize', 'game-review', 'game-plan',
  'game-docs', 'game-implement', 'skill-creator', 'rpg', 'game-ai', 'input-systems', 'create-game-assets',
  'gamedev-game-feel-designer', 'game-ui-ux', 'audio-design', 'level-design', 'procedural-gen',
  'gamedev-engine-architect', 'gamedev-delivery-release', 'godot-animation', 'phaser-core', 'unity-animation',
  'gamedev-combat-designer', 'gamedev-meta-progression-designer', 'gamedev-simulation-designer',
  'gamedev-technical-artist', 'ai-behavior-trees-utility-ai'];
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

const domainCases = [
  ['gameplay-combat', 'Thêm chiến đấu phản kích', ['rpg', 'gamedev-combat-designer']],
  ['cultivation-breakthrough', 'Thiết kế tu luyện và đột phá cảnh giới', ['rpg', 'gamedev-meta-progression-designer']],
  ['pixel-art-2d', 'Thêm pixel art cho nhân vật', ['create-game-assets']],
  ['animation-effects', 'Thêm animation và hiệu ứng kỹ năng', ['gamedev-game-feel-designer']],
  ['maps-monsters', 'Thiết kế bản đồ và quái vật', ['level-design', 'game-ai']],
  ['equipment-balance', 'Cân bằng chỉ số trang bị và tẩy luyện', ['rpg']],
  ['ui-mobile', 'Cải thiện UI/UX và điều khiển mobile', ['game-ui-ux', 'input-systems']],
  ['fps-performance', 'Tối ưu FPS và hiệu năng', ['game-optimize', 'game-test']],
  ['testing-debugging', 'Sửa lỗi rồi kiểm thử hồi quy', ['game-debug', 'game-test']]
];
for (const [group, task, expected] of domainCases) test(`dispatch covers project domain: ${group}`, () => {
  const result = selectSkills(task, inventory);
  assert.ok(result.matchedGroups.some(item => item.id === group));
  for (const name of expected) assert.ok(result.selected.some(skill => skill.name === name), name);
  assert.equal(result.selected.filter(skill => skill.role === 'primary').length, 1);
  assert.equal(new Set(result.selected.map(skill => skill.name)).size, result.selected.length);
  assert.deepEqual(result.missing, []);
});

test('combat skill effects do not activate Agent Skill management', () => {
  assert.deepEqual(chosen('Add skill effects'), ['game-implement', 'gamedev-game-feel-designer']);
  assert.deepEqual(chosen('Thiết lập điều phối Agent Skills'), ['skill-creator']);
});

test('cultivation composes with persistence and offline simulation only when relevant', () => {
  assert.deepEqual(chosen('Thêm tu luyện offline và lưu đột phá'), [
    'game-implement', 'save-systems', 'rpg', 'gamedev-meta-progression-designer', 'gamedev-simulation-designer'
  ]);
  assert.ok(!chosen('Thêm tu luyện và đột phá').includes('gamedev-simulation-designer'));
});

test('map layout and monster behavior stay separate until both are requested', () => {
  assert.ok(!chosen('Sửa hành vi quái vật').includes('level-design'));
  assert.ok(!chosen('Thiết kế bản đồ').includes('game-ai'));
  for (const name of ['level-design', 'game-ai']) assert.ok(chosen('Thiết kế bản đồ và quái vật').includes(name));
});

test('Windows and slash-separated file context produce the same specialties', () => {
  assert.deepEqual(chosen('Thêm tính năng', ['src\\meridian.js']), chosen('Thêm tính năng', ['src/meridian.js']));
  assert.ok(chosen('Thêm tính năng', ['src\\forge.js']).includes('rpg'));
});

test('missing specialty is reported once and cannot silently change workflow or engine', () => {
  const result = selectSkills('Cân bằng chiến đấu và trang bị', { errors: [], skills: inventory.skills.filter(skill => skill.name !== 'rpg') });
  assert.equal(result.missing.filter(skill => skill.name === 'rpg').length, 1);
  assert.equal(result.selected[0].name, 'game-implement');
  assert.ok(!result.selected.some(skill => skill.status === 'other-engine'));
});

test('routing reports read-only execution boundaries and valid Canvas-compatible policy targets', () => {
  const policy = require('../tools/skill-routing.json');
  assert.equal(new Set(policy.taskGroups.map(group => group.id)).size, 9);
  for (const rule of [...policy.rules, ...policy.taskGroups.flatMap(group => group.rules)]) {
    assert.doesNotThrow(() => new RegExp(rule.pattern));
    for (const name of rule.skills) assert.ok(['available', 'conditional', 'support'].includes(classification(name).status), name);
  }
  const result = selectSkills('Sửa animation', inventory);
  assert.equal(result.executionPolicy.executesSkillCode, false);
  assert.equal(result.executionPolicy.grantsExecutionPermission, false);
});
