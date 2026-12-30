'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const TARGET_DIRS = ['src', 'scripts', 'tests'];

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

if (failed) {
  process.exit(1);
}
console.log(`[lint] Checked ${files.length} JS files — OK`);
