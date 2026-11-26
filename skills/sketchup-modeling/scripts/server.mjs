import { createInterface } from 'node:readline';
import {
  callSketchup,
  installBridgeForVersion,
  launchSketchup,
  listVersions,
  selectVersion,
} from './sketchup-client.mjs';

const schema = (properties, required = []) => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
});

const versionProp = {
  type: 'string',
  description: '目标 SketchUp 年份版本，例如 "2026" 或 "2027"；省略时使用默认版本或唯一运行中的实例。',
};
const pidProp = {
  type: 'integer',
  description: '可选：指定运行中 SketchUp 实例的 PID（同一版本开了多个窗口时用于区分）。',
};

export const TOOLS = [
  {
    name: 'list_versions',
    description: '扫描电脑上已安装的 SketchUp 版本、Ruby 桥接安装状态、默认版本以及当前正在运行且已连接的 SketchUp 实例。',
    inputSchema: schema({}),
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'select_version',
    description: '选择并记住默认使用的 SketchUp 版本（例如 "2026" 或 "2027"），并自动安装/更新该版本的 HIOS Ruby 桥接插件。',
    inputSchema: schema({
      version: { type: 'string', description: '要设定的 SketchUp 版本年份，如 "2026" 或 "2027"。' },
      installBridge: { type: 'boolean', description: '是否同时安装/更新该版本的 Ruby 桥接插件，默认 true。' },
    }, ['version']),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'install_bridge',
    description: '将 HIOS SketchUp Ruby 桥接插件安装或更新到指定版本（省略 version 则安装到本机所有已安装版本）。安装后需重启对应 SketchUp 生效。',
    inputSchema: schema({ version: versionProp }),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'launch',
    description: '启动指定版本的 SketchUp（若尚未安装桥接会自动安装），可选打开指定 .skp 文件，并等待桥接连接就绪。若同版本已运行则直接复用。',
    inputSchema: schema({
      version: versionProp,
      filePath: { type: 'string', description: '可选：启动后要打开的 .skp 模型文件绝对路径。' },
      waitSeconds: { type: 'integer', description: '等待桥接就绪的秒数，默认 45。' },
    }),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'status',
    description: '检查当前目标 SketchUp 实例的连接状态、模型名称/路径、单位、图元数量与选中数量。',
    inputSchema: schema({ version: versionProp, pid: pidProp }),
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'inspect_model',
    description: '读取当前 SketchUp 模型的单位、包围盒（毫米）、群组/组件层级、标签(Tags)、场景、材质、相机位置及当前选中内容。修改现有模型前应先调用。',
    inputSchema: schema({
      version: versionProp,
      pid: pidProp,
      selectionOnly: { type: 'boolean', description: '仅检查当前选中的对象，默认 false。' },
      maxDepth: { type: 'integer', description: '群组/组件递归展开深度（0-4），默认 2。' },
    }),
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'run_ruby',
    description: '在目标 SketchUp 主线程中执行 Ruby 建模或修改脚本。默认包裹在可一键 Ctrl+Z 撤销的 start_operation 事务中，内置 model、entities、selection、definitions、materials、layers、view 局部变量。',
    inputSchema: schema({
      code: { type: 'string', description: '要执行的 SketchUp Ruby 脚本。长度请使用 .mm / .cm / .m 单位方法（如 1200.mm）。' },
      operationName: { type: 'string', description: '显示在 SketchUp 撤销列表中的操作名称，如 "创建餐桌"。' },
      undoable: { type: 'boolean', description: '是否包裹在单一可撤销事务中，默认 true。' },
      version: versionProp,
      pid: pidProp,
    }, ['code']),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'capture_view',
    description: '截取当前 SketchUp 视口图像并返回图片供视觉验收，可选切换视角（iso/front/back/left/right/top）与自动缩放全图。',
    inputSchema: schema({
      version: versionProp,
      pid: pidProp,
      cameraPreset: { type: 'string', enum: ['current', 'iso', 'front', 'back', 'left', 'right', 'top'], description: '视角预设，默认 current（保持当前视角）。' },
      zoomExtents: { type: 'boolean', description: '截图前是否充满视窗显示全模型，默认 false。' },
      restoreCamera: { type: 'boolean', description: '若切换了预设视角，截图后是否恢复原相机，默认 true。' },
      width: { type: 'integer', description: '截图宽度像素（320-2560），默认 1024。' },
      height: { type: 'integer', description: '截图高度像素（240-1920），默认 768。' },
      outputPath: { type: 'string', description: '可选：自定义 PNG 保存绝对路径。' },
    }),
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'model_file',
    description: '打开 .skp 文件、保存当前模型（或另存为 .skp），或导出为 .dae / .obj / .stl / .fbx 等格式。',
    inputSchema: schema({
      action: { type: 'string', enum: ['open', 'save', 'export'], description: '文件操作类型：open / save / export。' },
      path: { type: 'string', description: '目标文件绝对路径（save 已命名模型时可省略）。' },
      version: versionProp,
      pid: pidProp,
    }, ['action']),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'undo',
    description: '在目标 SketchUp 实例中执行一次撤销（相当于 Ctrl+Z）。',
    inputSchema: schema({ version: versionProp, pid: pidProp }),
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
];

async function executeTool(name, args = {}) {
  switch (name) {
    case 'list_versions':
      return { content: [{ type: 'text', text: JSON.stringify(await listVersions(), null, 2) }] };
    case 'select_version':
      return { content: [{ type: 'text', text: JSON.stringify(selectVersion(args.version, args.installBridge !== false), null, 2) }] };
    case 'install_bridge':
      return { content: [{ type: 'text', text: JSON.stringify({ installed: installBridgeForVersion(args.version) }, null, 2) }] };
    case 'launch':
      return { content: [{ type: 'text', text: JSON.stringify(await launchSketchup(args), null, 2) }] };
    case 'status':
      return { content: [{ type: 'text', text: JSON.stringify(await callSketchup('GET', '/ping', undefined, args), null, 2) }] };
    case 'inspect_model':
      return {
        content: [{
          type: 'text',
          text: JSON.stringify(await callSketchup('POST', '/inspect', {
            selectionOnly: Boolean(args.selectionOnly),
            maxDepth: args.maxDepth,
          }, args), null, 2),
        }],
      };
    case 'run_ruby': {
      const res = await callSketchup('POST', '/run_ruby', {
        code: args.code,
        operationName: args.operationName,
        undoable: args.undoable !== false,
      }, { ...args, timeoutMs: 110000 });
      return {
        isError: !res.ok,
        content: [{ type: 'text', text: JSON.stringify(res, null, 2) }],
      };
    }
    case 'capture_view': {
      const res = await callSketchup('POST', '/capture_view', {
        cameraPreset: args.cameraPreset || 'current',
        zoomExtents: Boolean(args.zoomExtents),
        restoreCamera: args.restoreCamera !== false,
        width: args.width,
        height: args.height,
        outputPath: args.outputPath,
      }, { ...args, timeoutMs: 60000 });
      if (!res.ok) {
        return { isError: true, content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
      }
      const { base64, ...meta } = res;
      const content = [{ type: 'text', text: JSON.stringify(meta, null, 2) }];
      if (typeof base64 === 'string' && base64.length > 0) {
        content.push({ type: 'image', data: base64, mimeType: 'image/png' });
      }
      return { content };
    }
    case 'model_file': {
      const res = await callSketchup('POST', '/model_file', {
        action: args.action,
        path: args.path,
      }, { ...args, timeoutMs: 60000 });
      return {
        isError: !res.ok,
        content: [{ type: 'text', text: JSON.stringify(res, null, 2) }],
      };
    }
    case 'undo': {
      const res = await callSketchup('POST', '/undo', {}, args);
      return {
        isError: !res.ok,
        content: [{ type: 'text', text: JSON.stringify(res, null, 2) }],
      };
    }
    default:
      throw new Error(`未知 SketchUp MCP 工具：${name}`);
  }
}

const send = value => process.stdout.write(JSON.stringify(value) + '\n');

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', async line => {
  if (!line || !line.trim()) return;
  let req;
  try {
    req = JSON.parse(line);
  } catch {
    return;
  }
  if (req.id === undefined) return; // notification
  try {
    let result;
    if (req.method === 'initialize') {
      result = {
        protocolVersion: req.params?.protocolVersion || '2025-03-26',
        capabilities: { tools: {} },
        serverInfo: { name: 'hios-sketchup-mcp', version: '1.0.0' },
        instructions: '本地 SketchUp 多版本建模桥接工具。操作前请先调用 list_versions 确认已安装/运行中的版本；修改模型前先调用 inspect_model；建模后调用 capture_view 进行视觉验收。',
      };
    } else if (req.method === 'ping') {
      result = {};
    } else if (req.method === 'tools/list') {
      result = { tools: TOOLS };
    } else if (req.method === 'tools/call') {
      const toolName = req.params?.name;
      if (!TOOLS.some(t => t.name === toolName)) {
        result = { isError: true, content: [{ type: 'text', text: `未知工具：${toolName}` }] };
      } else {
        try {
          result = await executeTool(toolName, req.params?.arguments || {});
        } catch (err) {
          result = { isError: true, content: [{ type: 'text', text: String(err?.message || err) }] };
        }
      }
    } else {
      send({ jsonrpc: '2.0', id: req.id, error: { code: -32601, message: `Method not found: ${req.method}` } });
      return;
    }
    send({ jsonrpc: '2.0', id: req.id, result });
  } catch (err) {
    send({ jsonrpc: '2.0', id: req.id, error: { code: -32603, message: String(err?.message || err) } });
  }
});

process.on('SIGTERM', () => process.exit(0));
process.on('SIGINT', () => process.exit(0));
