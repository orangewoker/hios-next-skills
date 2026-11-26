import { copyFileSync, existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installBridgeForVersion, listVersions } from './sketchup-client.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = resolve(HERE, '..');
const SERVER_PATH = join(HERE, 'server.mjs');
const NODE_EXE = process.execPath;

function yamlSingleQuote(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

function buildInsertBlock() {
  return [
    '- insert:',
    '    - id: sketchup-mcp',
    "      name: '@deepseek-ai/dsh-mcp-client'",
    '      config:',
    '        serverName: sketchup',
    '        transport: stdio',
    `        command: ${yamlSingleQuote(NODE_EXE)}`,
    '        args:',
    `          - ${yamlSingleQuote(SERVER_PATH)}`,
    '        toolCallTimeoutMs: 120000',
    '        failOnStartupError: false',
  ].join('\n');
}

function registerMcpInCordisPatch(patchPath) {
  if (!existsSync(patchPath)) return { path: patchPath, skipped: true, reason: 'not found' };
  const original = readFileSync(patchPath, 'utf8');
  const eol = original.includes('\r\n') ? '\r\n' : '\n';

  if (/^\s*-\s*id:\s*sketchup-mcp\s*$/m.test(original)) {
    // Update command and server path in place if already registered
    let updated = original.replace(
      /(id:\s*sketchup-mcp[\s\S]*?command:\s*)([^\r\n]+)/,
      `$1${yamlSingleQuote(NODE_EXE)}`,
    );
    updated = updated.replace(
      /(id:\s*sketchup-mcp[\s\S]*?args:\s*\r?\n\s*-\s*)([^\r\n]+)/,
      `$1${yamlSingleQuote(SERVER_PATH)}`,
    );
    if (updated === original) return { path: patchPath, changed: false, alreadyRegistered: true };
    const backup = `${patchPath}.sketchup-backup-${Date.now()}`;
    copyFileSync(patchPath, backup);
    const tmp = `${patchPath}.tmp-${process.pid}`;
    writeFileSync(tmp, updated, 'utf8');
    renameSync(tmp, patchPath);
    return { path: patchPath, changed: true, updatedPath: true, backup };
  }

  const trimmed = original.trim();
  const block = buildInsertBlock().replace(/\n/g, eol);
  const next = (!trimmed || trimmed === '[]')
    ? `${block}${eol}`
    : `${original.replace(/\s*$/, '')}${eol}${block}${eol}`;

  const backup = `${patchPath}.sketchup-backup-${Date.now()}`;
  copyFileSync(patchPath, backup);
  const tmp = `${patchPath}.tmp-${process.pid}`;
  writeFileSync(tmp, next, 'utf8');
  renameSync(tmp, patchPath);
  return { path: patchPath, changed: true, backup };
}

function detectHiosDataRoots() {
  const roots = new Set();
  // 1. Walk up from installed skill directory (<HIOS_DATA_ROOT>/skills/sketchup-modeling)
  const parentOfSkills = resolve(SKILL_ROOT, '..', '..');
  if (existsSync(join(parentOfSkills, 'deepseek-harness'))) {
    roots.add(parentOfSkills);
  }
  // 2. Installed HIOS pointer file
  const pointer = join(process.env.APPDATA || '', 'com.hios.next', 'hios-data-location.json');
  if (existsSync(pointer)) {
    try {
      const p = JSON.parse(readFileSync(pointer, 'utf8'))?.path;
      if (p && existsSync(join(p, 'deepseek-harness'))) roots.add(resolve(p));
    } catch {}
  }
  // 3. Common AppData roots
  for (const candidate of [
    join(process.env.APPDATA || '', 'com.hios.next'),
    join(process.env.APPDATA || '', 'HIOS Next'),
  ]) {
    if (candidate && existsSync(join(candidate, 'deepseek-harness'))) roots.add(resolve(candidate));
  }
  return [...roots];
}

async function main() {
  const bridgeInstalled = installBridgeForVersion();
  const hiosRoots = detectHiosDataRoots();
  const mcpRegistrations = [];

  for (const root of hiosRoots) {
    const patch = join(root, 'deepseek-harness', 'home', 'profiles', 'web', 'cordis.patch.yml');
    mcpRegistrations.push(registerMcpInCordisPatch(patch));
  }

  console.log(JSON.stringify({
    ok: true,
    nodeExe: NODE_EXE,
    serverPath: SERVER_PATH,
    bridgeInstalled,
    mcpRegistrations,
    versions: await listVersions(),
  }, null, 2));
}

main().catch(err => {
  console.error(JSON.stringify({ ok: false, error: String(err?.message || err) }, null, 2));
  process.exit(1);
});
