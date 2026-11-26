import { readFileSync } from 'node:fs';
import {
  callSketchup,
  installBridgeForVersion,
  launchSketchup,
  listVersions,
  selectVersion,
} from './sketchup-client.mjs';

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i++;
      }
    } else {
      positionals.push(token);
    }
  }
  return { command: positionals[0] || '', rest: positionals.slice(1), flags };
}

function readStdin() {
  return new Promise(resolve => {
    if (process.stdin.isTTY) { resolve(''); return; }
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', chunk => { data += chunk; });
    process.stdin.on('end', () => resolve(data));
  });
}

async function main() {
  const { command, rest, flags } = parseArgs(process.argv.slice(2));
  const target = {
    version: typeof flags.version === 'string' ? flags.version : undefined,
    pid: flags.pid ? Number(flags.pid) : undefined,
  };

  let out;
  switch (command) {
    case 'list-versions':
      out = await listVersions();
      break;
    case 'select-version': {
      const ver = rest[0] || flags.version;
      if (!ver) throw new Error('用法：node sketchup.mjs select-version <年份，如 2026>');
      out = selectVersion(ver, flags['no-bridge'] !== true);
      break;
    }
    case 'install-bridge':
      out = { installed: installBridgeForVersion(rest[0] || target.version) };
      break;
    case 'launch':
      out = await launchSketchup({
        version: rest[0] || target.version,
        filePath: typeof flags.file === 'string' ? flags.file : undefined,
        waitSeconds: flags.wait ? Number(flags.wait) : 45,
      });
      break;
    case 'status':
      out = await callSketchup('GET', '/ping', undefined, target);
      break;
    case 'inspect':
      out = await callSketchup('POST', '/inspect', {
        selectionOnly: Boolean(flags['selection-only']),
        maxDepth: flags['max-depth'] !== undefined ? Number(flags['max-depth']) : 2,
      }, target);
      break;
    case 'run-ruby': {
      let code = typeof flags.code === 'string' ? flags.code : '';
      if (typeof flags.file === 'string') code = readFileSync(flags.file, 'utf8');
      if (!code) code = await readStdin();
      if (!code.trim()) throw new Error('请通过 --file <脚本.rb>、--code "<Ruby>" 或标准输入提供 Ruby 代码');
      out = await callSketchup('POST', '/run_ruby', {
        code,
        operationName: typeof flags.op === 'string' ? flags.op : 'HIOS DSH 建模操作',
        undoable: flags['no-undo'] !== true,
      }, { ...target, timeoutMs: 110000 });
      break;
    }
    case 'capture-view': {
      const res = await callSketchup('POST', '/capture_view', {
        cameraPreset: typeof flags.preset === 'string' ? flags.preset : 'current',
        zoomExtents: Boolean(flags.zoom),
        restoreCamera: flags['no-restore'] !== true,
        width: flags.width ? Number(flags.width) : 1024,
        height: flags.height ? Number(flags.height) : 768,
        outputPath: typeof flags.out === 'string' ? flags.out : undefined,
      }, { ...target, timeoutMs: 60000 });
      const { base64: _omit, ...meta } = res;
      out = meta;
      break;
    }
    case 'model-file': {
      const action = typeof flags.action === 'string' ? flags.action : rest[0];
      if (!action) throw new Error('用法：node sketchup.mjs model-file --action open|save|export [--path <文件路径>]');
      out = await callSketchup('POST', '/model_file', {
        action,
        path: typeof flags.path === 'string' ? flags.path : rest[1],
      }, { ...target, timeoutMs: 60000 });
      break;
    }
    case 'undo':
      out = await callSketchup('POST', '/undo', {}, target);
      break;
    default:
      throw new Error('支持命令：list-versions | select-version | install-bridge | launch | status | inspect | run-ruby | capture-view | model-file | undo');
  }
  console.log(JSON.stringify(out, null, 2));
}

main().catch(err => {
  console.error(JSON.stringify({ ok: false, error: String(err?.message || err) }, null, 2));
  process.exit(1);
});
