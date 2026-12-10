#!/usr/bin/env node
/**
 * Reachability gate: every source module under src/ and electron/ must be
 * reachable from an app entry point by following static imports, re-exports,
 * dynamic import(), require() and new URL('...', import.meta.url).
 *
 * Usage: node scripts/check_reachability.cjs [rootDir]
 * Exit 0: all modules reachable. Exit 1: unreachable modules (listed).
 * Exit 2: an entry point is missing (the gate must never pass vacuously).
 *
 * Ignored: *.d.ts, *.test.*, *.spec.*. Non-code files (CSS, JSON, assets) are
 * not checked.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ENTRIES = ['src/main.tsx', 'electron/main.cjs', 'electron/preload.cjs'];
const SCAN_DIRS = ['src', 'electron'];
const EXTS = ['.tsx', '.ts', '.jsx', '.js', '.mjs', '.cjs', '.json'];
// Modules loaded by something the import graph can't see. Keep short; say why.
const ALLOWLIST = [];

const isSourceModule = (f) =>
  /\.(tsx?|jsx?|mjs|cjs)$/.test(f) && !/\.d\.ts$/.test(f) && !/\.(test|spec)\.[^/]+$/.test(f);

function walk(root, dir, out) {
  const abs = path.join(root, dir);
  if (!fs.existsSync(abs)) return out;
  for (const ent of fs.readdirSync(abs, { withFileTypes: true })) {
    if (ent.name === 'node_modules') continue;
    const rel = `${dir}/${ent.name}`;
    if (ent.isDirectory()) walk(root, rel, out);
    else out.push(rel);
  }
  return out;
}

// ponytail: comments are only stripped when they start a line (JSDoc, `//` lines);
// a trailing `// import './x'` after code would still count. Use a real parser if that bites.
const stripComments = (text) =>
  text.replace(/^\s*\/\*[\s\S]*?\*\//gm, '').replace(/^\s*\/\/.*$/gm, '');

const SPEC_RE =
  /(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|import\s+['"]([^'"]+)['"]|require\(\s*['"]([^'"]+)['"]\s*\)|new URL\(\s*['"]([^'"]+)['"]/g;

function resolveSpec(from, spec, files) {
  spec = spec.split('?')[0];
  if (spec.startsWith('@/')) spec = path.posix.relative(path.posix.dirname(from), `src/${spec.slice(2)}`) || '.';
  else if (!spec.startsWith('.')) return null; // package or built-in
  if (!spec.startsWith('.')) spec = `./${spec}`;
  const base = path.posix.normalize(path.posix.join(path.posix.dirname(from), spec));
  const noExt = base.replace(/\.(jsx?|tsx?|mjs|cjs)$/, ''); // './foo.js' may point at foo.ts
  const candidates = [base, ...EXTS.map((e) => base + e), ...EXTS.map((e) => `${base}/index${e}`), ...EXTS.map((e) => noExt + e)];
  return candidates.find((c) => files.has(c)) || null;
}

function checkReachability(root) {
  const files = new Set(SCAN_DIRS.flatMap((d) => walk(root, d, [])));
  const missing = ENTRIES.filter((e) => !files.has(e));
  if (missing.length) return { missing, modules: [], unreachable: [] };

  const seen = new Set();
  const stack = [...ENTRIES];
  while (stack.length) {
    const file = stack.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    if (!/\.(tsx?|jsx?|mjs|cjs)$/.test(file)) continue;
    const text = stripComments(fs.readFileSync(path.join(root, file), 'utf8'));
    for (const m of text.matchAll(SPEC_RE)) {
      const target = resolveSpec(file, m[1] || m[2] || m[3] || m[4] || m[5], files);
      if (target && !seen.has(target)) stack.push(target);
    }
  }
  const modules = [...files].filter(isSourceModule).sort();
  const unreachable = modules.filter((f) => !seen.has(f) && !ALLOWLIST.includes(f));
  return { missing: [], modules, unreachable };
}

if (require.main === module) {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const { missing, modules, unreachable } = checkReachability(root);
  if (missing.length) {
    console.error(`check:reach: entry point(s) not found under ${root}: ${missing.join(', ')}`);
    process.exit(2);
  }
  if (unreachable.length) {
    console.error(`check:reach: ${unreachable.length} of ${modules.length} source modules are not reachable from ${ENTRIES.join(', ')}:`);
    for (const f of unreachable) console.error(`  ${f}`);
    console.error('Wire each module into the app (import it from a reachable module) or delete it.');
    process.exit(1);
  }
  console.log(`check:reach: all ${modules.length} source modules are reachable.`);
}

module.exports = { checkReachability };
