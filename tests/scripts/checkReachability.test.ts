import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SCRIPT = path.resolve(__dirname, '../../scripts/check_reachability.cjs');

const FIXTURE: Record<string, string> = {
  'src/main.tsx': "import App from './App';\n// import './commented';\n/* import './commented' */\n",
  'src/App.tsx': "export * from '@/shared';\nexport default function App() { return import('./lazy'); }\n",
  'src/shared.ts': 'export const shared = 1;\n',
  'src/lazy.ts': 'export const lazy = 1;\n',
  'src/orphan.ts': 'export const orphan = 1;\n',
  'src/commented.ts': 'export const commented = 1;\n',
  'src/types.d.ts': 'declare const x: number;\n',
  'src/App.test.tsx': "import App from './App';\n",
  'electron/main.cjs': "require('./helper.cjs');\n",
  'electron/helper.cjs': 'module.exports = {};\n',
  'electron/preload.cjs': "require('electron');\n",
  'electron/dead.cjs': 'module.exports = {};\n',
};

function run(root: string) {
  const res = spawnSync(process.execPath, [SCRIPT, root], { encoding: 'utf8' });
  return { code: res.status, out: `${res.stdout}${res.stderr}` };
}

describe('scripts/check_reachability.cjs', () => {
  let root: string;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'reach-'));
    for (const [rel, text] of Object.entries(FIXTURE)) {
      fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
      fs.writeFileSync(path.join(root, rel), text);
    }
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('fails and lists exactly the unreachable modules', () => {
    const { code, out } = run(root);
    expect(code).toBe(1);
    const listed = out.split('\n').filter((l) => l.startsWith('  ')).map((l) => l.trim()).sort();
    expect(listed).toEqual(['electron/dead.cjs', 'src/commented.ts', 'src/orphan.ts']);
  });

  it('passes once the unreachable modules are gone', () => {
    for (const rel of ['src/orphan.ts', 'src/commented.ts', 'electron/dead.cjs']) fs.rmSync(path.join(root, rel));
    const { code, out } = run(root);
    expect(code).toBe(0);
    expect(out).toContain('all 7 source modules are reachable');
  });

  it('refuses to pass when an entry point is missing', () => {
    fs.rmSync(path.join(root, 'electron/preload.cjs'));
    const { code, out } = run(root);
    expect(code).toBe(2);
    expect(out).toContain('electron/preload.cjs');
  });
});
