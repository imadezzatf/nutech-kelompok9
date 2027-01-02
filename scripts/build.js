'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

function getCommitSha() {
  if (process.env.GIT_COMMIT) {
    return process.env.GIT_COMMIT.slice(0, 12);
  }

  try {
    return execSync('git rev-parse --short HEAD', {
      cwd: ROOT,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim()
      .slice(0, 12);
  } catch {
    return 'unknown';
  }
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function build() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });
  copyDir(path.join(ROOT, "src"), DIST);
  copyDir(path.join(ROOT, "public"), path.join(DIST, "public"));

  const pkg = JSON.parse(
    fs.readFileSync(path.join(ROOT, "package.json"), "utf8"),
  );
  const buildMeta = {
    name: pkg.name,
    version: process.env.APP_VERSION || pkg.version,
    builtAt: new Date().toISOString(),
    commit: getCommitSha(),
  };
  fs.writeFileSync(
    path.join(DIST, "build-meta.json"),
    JSON.stringify(buildMeta, null, 2),
  );
  console.log(`[build] Artifact created in dist/ (v${buildMeta.version})`);
}

build();
