// Kiểm tra mẫu phổ biến, chỉ in vị trí/quy tắc; không in giá trị nghi là bí mật.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
process.chdir(path.resolve(__dirname, '..'));
const staged = process.argv.includes('--staged');
const args = staged ? ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z'] : ['ls-files', '--cached', '--others', '--exclude-standard', '-z'];
const files = [...new Set(execFileSync('git', args, { encoding: 'utf8' }).split('\0').filter(Boolean))];
const patterns = [
  ['private-key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
  ['github-token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/],
  ['google-api-key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['aws-access-key', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
  ['slack-token', /\bxox[baprs]-[A-Za-z0-9-]{20,}\b/],
  ['openai-token', /\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{40,}\b/],
  ['credential-assignment', /(?:password|client_secret|api_key|access_token|refresh_token|private_key)\s*["']?\s*[:=]\s*["'][^"'\r\n]{10,}["']/i],
  ['credential-url', /https?:\/\/[^\s/@]+:[^\s/@]+@/]
];
const findings = [];
let scanned = 0;
for (const file of files) {
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) continue;
  if (/(?:^|\/)(?:\.env(?:\..*)?|credentials[^/]*\.json|service-account[^/]*\.json)$|\.(?:pem|key|p12|pfx)$/i.test(file) && !file.endsWith('.env.example')) {
    findings.push({ file, rule: 'credential-file' });
  }
  const content = staged ? execFileSync('git', ['show', `:${file}`]) : fs.readFileSync(file);
  if (content.includes(0) || /\.(?:png|zip|jpg|webp)$/i.test(file)) continue;
  scanned++;
  content.toString('utf8').split(/\r?\n/).forEach((line, index) => {
    for (const [rule, pattern] of patterns) if (pattern.test(line)) findings.push({ file, line: index + 1, rule });
  });
}
console.log(JSON.stringify({ scope: staged ? 'staged' : 'working-tree', filesScanned: scanned, findings, result: findings.length ? 'REVIEW_REQUIRED' : 'PASS' }, null, 2));
if (findings.length) process.exitCode = 1;
