'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const TARGET_DIRS = ['src', 'scripts', 'tests'];
const SRC_DIR = path.join(ROOT, 'src');

function collectJsFiles(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectJsFiles(fullPath, acc);
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      acc.push(fullPath);
    }
  }
  return acc;
}

const files = TARGET_DIRS.flatMap((dir) => collectJsFiles(path.join(ROOT, dir)));
let failed = false;

for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  if (result.status !== 0) {
    failed = true;
    console.error(`[lint] Syntax error in ${path.relative(ROOT, file)}:\n${result.stderr.toString()}`);
  }
}

const srcFiles = collectJsFiles(SRC_DIR);
const forbiddenPatterns = [
  { regex: /\beval\s*\(/, label: 'eval(' },
  { regex: /\bnew\s+Function\s*\(/, label: 'new Function(' },
  { regex: /\bconsole\.log\s*\(/, label: 'console.log(' },
];

for (const file of srcFiles) {
  const rel = path.relative(ROOT, file);
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split(/\r?\n/);

  lines.forEach((line, idx) => {
    for (const rule of forbiddenPatterns) {
      if (rule.regex.test(line)) {
        failed = true;
        console.error(`[lint] Forbidden ${rule.label} in ${rel}:${idx + 1} (use structured logger instead)`);
      }
    }
  });
}

if (failed) {
  process.exit(1);
}
console.log(`[lint] Checked ${files.length} JS files — OK`);
