// First-party, read-only helper: never imports or executes installed skill code.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const policy = require('./skill-routing.json');

const projectRoot = path.resolve(__dirname, '..');
const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

function defaultRoots(root = projectRoot) {
  const user = os.homedir();
  return [
    ['project-agents', path.join(root, '.agents', 'skills')],
    ['project-codex', path.join(root, '.codex', 'skills')],
    ['project-claude', path.join(root, '.claude', 'skills')],
    ['project-gemini', path.join(root, '.gemini', 'skills')],
    ...(process.env.CODEX_HOME ? [['codex-home', path.join(process.env.CODEX_HOME, 'skills')]] : []),
    ['user-agents', path.join(user, '.agents', 'skills')],
    ['user-codex', path.join(user, '.codex', 'skills')],
    ['user-claude', path.join(user, '.claude', 'skills')],
    ['user-gemini', path.join(user, '.gemini', 'skills')],
    ['user-antigravity', path.join(user, '.gemini', 'antigravity', 'skills')],
    ['user-config-agents', path.join(user, '.config', 'agents', 'skills')]
  ].map(([id, directory]) => ({ id, directory }));
}

// Read only required scalar fields. This is deliberately not an executable YAML loader.
function metadata(body) {
  const header = body.replace(/^\uFEFF/, '').match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1];
  if (!header) throw new Error('Missing YAML frontmatter');
  function field(key) {
    const value = header.match(new RegExp(`^${key}:\\s*([^\\r\\n]*)(?:\\r?\\n((?:[ \\t]+[^\\r\\n]*(?:\\r?\\n|$))*))?`, 'm'));
    if (!value) return '';
    const scalar = value[1].trim();
    return (/^[>|][+-]?$/.test(scalar) ? (value[2] || '').trim().replace(/\s+/g, ' ') : scalar.replace(/^(["'])([\s\S]*)\1$/, '$2')).trim();
  }
  const name = field('name');
  const description = field('description');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) || !description) throw new Error('Invalid name/description');
  return { name, description };
}

function classification(name) {
  const groups = Object.entries(policy.groups).filter(([, names]) => names.includes(name)).map(([group]) => group);
  const status = policy.otherEnginePrefixes.some(prefix => name.startsWith(prefix)) || policy.otherEngineNames.includes(name)
    ? 'other-engine' : policy.supportNames.includes(name) ? 'support' : policy.conditionalNames.includes(name) ? 'conditional' : groups.length ? 'available' : 'unclassified';
  return { groups, status };
}

function discoverSkills(roots = defaultRoots()) {
  const skills = [];
  const errors = [];
  const locations = [];
  const visited = new Set();
  const paths = new Set();
  const names = new Set();
  function walk(directory, root) {
    let real;
    try { real = fs.realpathSync(directory); } catch (error) { errors.push({ path: directory, error: error.message }); return; }
    if (visited.has(real)) return;
    visited.add(real);
    let entries;
    try { entries = fs.readdirSync(real, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)); }
    catch (error) { errors.push({ path: directory, error: error.message }); return; }
    for (const entry of entries) {
      const filename = path.join(real, entry.name);
      if (entry.isDirectory()) walk(filename, root);
      else if (entry.isSymbolicLink()) {
        try { if (fs.statSync(filename).isDirectory()) walk(filename, root); }
        catch (error) { errors.push({ path: filename, error: error.message }); }
      } else if (entry.isFile() && entry.name === 'SKILL.md' && !paths.has(filename)) {
        paths.add(filename);
        try {
          const bytes = fs.readFileSync(filename);
          const info = metadata(bytes.toString('utf8'));
          skills.push({ ...info, ...classification(info.name), root: root.id,
            relativePath: path.relative(root.directory, filename).replace(/\\/g, '/'),
            path: filename, sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
            shadowed: names.has(info.name) });
          names.add(info.name);
        } catch (error) { errors.push({ path: filename, error: error.message }); }
      }
    }
  }
  for (const root of roots) {
    try { fs.accessSync(root.directory); }
    catch (error) {
      if (error.code !== 'ENOENT') errors.push({ path: root.directory, error: error.message });
      locations.push({ ...root, exists: false });
      continue;
    }
    locations.push({ ...root, exists: true });
    walk(root.directory, root);
  }
  return { roots: locations, skills, errors };
}

function selectSkills(task, inventory, files = []) {
  const text = normalize(task);
  const signals = normalize([task, ...files.map(file => file.replace(/\\/g, '/'))].join(' '));
  const selected = new Map();
  const missing = [];
  const add = (name, reason, role = 'support') => {
    if (selected.has(name)) return;
    const skill = inventory.skills.find(item => item.name === name && !item.shadowed);
    if (!skill) {
      if (!missing.some(item => item.name === name)) missing.push({ name, reason, role });
      return;
    }
    if (skill.status === 'other-engine' || skill.status === 'unclassified') return;
    selected.set(name, { ...skill, reason, role });
  };
  const performance = /\b(fps|performance|stutter|memory|toi uu|hieu nang|giat|lag|optimize|profiling|frame rate)\b/.test(text);
  const debugging = /\b(bug|crash|debug|loi|hong|mat save|fix|sua)\b/.test(text);
  const testing = /\b(test|testing|kiem thu|regression|hoi quy|playwright)\b/.test(text);
  const docs = /\b(tai lieu|handover|agents\.md|quy trinh|documentation)\b/.test(text);
  const github = /\b(github|commit|push|merge|pull request|git|dong bo)\b/.test(text);
  // English "skill effects" means combat abilities, not installed Agent Skills.
  const skillManagement = /\b(agent skills?|skill\.md|skill-router|skill-routing)\b/.test(text)
    || (/\bskills?\b/.test(text) && /\b(cai dat|kiem ke|phan loai|dieu phoi|dinh tuyen|routing|inventory|install)\b/.test(text));
  const primary = (name, reason) => add(name, reason, 'primary');
  if (skillManagement) primary('skill-creator', 'Thiết lập/cập nhật quy trình Skill');
  else if (performance) primary('game-optimize', 'Đo và xử lý nút thắt hiệu năng');
  else if (debugging) primary('game-debug', 'Tái hiện và tìm nguyên nhân lỗi');
  else if (/\b(review|audit|ra soat)\b/.test(text)) primary('game-review', 'Rà soát diff/thiết kế');
  else if (testing) primary('game-test', 'Kiểm chứng hành vi');
  else if (/\b(design|thiet ke|plan|ke hoach|gdd)\b/.test(text)) primary('game-plan', 'Thiết kế/đặc tả trước triển khai');
  else if (docs) primary('game-docs', 'Tài liệu dự án');
  else if (!github) primary('game-implement', 'Triển khai theo kiến trúc Canvas/JavaScript hiện có');
  for (const rule of policy.rules) if (new RegExp(rule.pattern).test(signals)) {
    for (const name of rule.skills) add(name, rule.reason);
  }
  const matchedGroups = [];
  for (const group of policy.taskGroups) {
    const rules = group.rules.filter(rule => new RegExp(rule.pattern).test(signals));
    if (!rules.length) continue;
    matchedGroups.push({ id: group.id, label: group.label });
    for (const rule of rules) for (const name of rule.skills) add(name, rule.reason);
  }
  if ((debugging || performance || testing) && !docs) add('game-test', 'Xác minh lỗi/hồi quy sau thay đổi');
  return { stack: 'HTML / Vanilla JavaScript / Canvas 2D / WebAudio',
    matchedGroups, selected: [...selected.values()], missing, errors: inventory.errors,
    unclassified: inventory.skills.filter(skill => skill.status === 'unclassified').map(skill => skill.name),
    githubWorkflow: github ? 'AGENTS.md: commit cục bộ sau kiểm tra; push cần xác nhận riêng; không tự merge main.' : null,
    executionPolicy: { mode: 'read-only', executesSkillCode: false,
      reviewRequired: ['Đọc đầy đủ SKILL.md đã chọn', 'Đọc script, script được gọi tiếp và phụ thuộc trước khi chạy',
        'Xét tác động file/network, phạm vi và quyền hiện có; chỉ chạy nếu cần thiết'],
      grantsExecutionPermission: false },
    note: 'Gợi ý theo từ khóa và file. Agent phải xét ý định, phủ định và phạm vi thực tế; đọc đầy đủ Skill đã chọn. Không thực thi helper hay cấp quyền qua kết quả này.' };
}

function main(args) {
  let task;
  const files = [];
  const allowed = new Set(['--list', '--check', '--matrix', '--read', '--task', '--file']);
  for (let i = 0; i < args.length; i++) {
    if (!allowed.has(args[i])) throw new Error(`Unknown argument: ${args[i]}`);
    if (args[i] === '--task' || args[i] === '--file') {
      const flag = args[i++];
      if (!args[i] || args[i].startsWith('--')) throw new Error(`Missing value for ${flag}`);
      if (flag === '--task') task = args[i]; else files.push(args[i]);
    }
  }
  if (!args.length || (!task && !args.some(arg => ['--list', '--check', '--matrix'].includes(arg)))) {
    throw new Error('Usage: node tools/skill-router.cjs --list | --check | --matrix | --task "Mô tả nhiệm vụ" [--file src/save.js] [--read]');
  }
  const inventory = discoverSkills();
  let output;
  if (args.includes('--matrix')) output = { taskGroups: policy.taskGroups, additionalRules: policy.rules };
  else if (args.includes('--list')) output = inventory;
  else if (args.includes('--check')) output = { count: inventory.skills.length,
    roots: inventory.roots.filter(root => root.exists), errors: inventory.errors,
    unclassified: inventory.skills.filter(skill => skill.status === 'unclassified').map(skill => skill.name),
    shadowed: inventory.skills.filter(skill => skill.shadowed).map(skill => skill.name) };
  else {
    output = selectSkills(task, inventory, files);
    if (args.includes('--read')) output.selected = output.selected.map(skill => ({ ...skill, content: fs.readFileSync(skill.path, 'utf8') }));
  }
  console.log(JSON.stringify(output, null, 2));
  if (inventory.errors.length || output.missing?.length || output.unclassified?.length) process.exitCode = 1;
}

if (require.main === module) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = { defaultRoots, metadata, classification, discoverSkills, selectSkills };
