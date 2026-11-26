---
name: sketchup-modeling
description: "通过本地桥接操作电脑上指定版本的 SketchUp（支持 2021–2027 多版本选择）创建 3D 模型、修改当前打开的模型、视口截图验收及导出保存。标签：3D、建模、SketchUp、建筑、室内设计、家具设计、MCP。"
metadata:
  title: SketchUp 多版本 3D 建模与修改
  category: HIOS开发
  tags:
    - 3D
    - 建模
    - SketchUp
    - 建筑
    - 室内设计
    - 家具设计
    - MCP
  version: "1.0.0"
---

# SketchUp 多版本 3D 建模与修改

本技能自带完整的 **SketchUp Ruby 桥接插件**、**零依赖 Node 控制器（开箱即用）** 与 **标准 MCP Server**，可在 Windows 上控制本机已安装的任意版本 SketchUp（如 2026、2027 等）进行建模、修改当前模型、多视角截图验收与保存导出。

---

## 一、调用方式（自动适配，无需先折腾配置）

1. **优先模式 — 原生 MCP 工具（若当前会话已有 `mcp__sketchup__*` 工具）**：
   - 直接调用 `mcp__sketchup__list_versions`、`select_version`、`install_bridge`、`launch`、`status`、`inspect_model`、`run_ruby`、`capture_view`、`model_file`、`undo`。
2. **开箱即用模式 — 技能内置零依赖 CLI（未配置 MCP 时立刻可用）**：
   - 从本次加载的 `SKILL.md` 所在真实目录（记为 `<技能目录>`）调用内置脚本 `scripts/sketchup.mjs`：
   ```powershell
   node "<技能目录>/scripts/sketchup.mjs" list-versions
   node "<技能目录>/scripts/sketchup.mjs" select-version 2027
   node "<技能目录>/scripts/sketchup.mjs" launch --version 2027
   node "<技能目录>/scripts/sketchup.mjs" inspect
   node "<技能目录>/scripts/sketchup.mjs" run-ruby --file "<脚本路径.rb>" --op "创建木质餐桌"
   node "<技能目录>/scripts/sketchup.mjs" capture-view --preset iso --zoom
   node "<技能目录>/scripts/sketchup.mjs" model-file --action save --path "<路径.skp>"
   node "<技能目录>/scripts/sketchup.mjs" undo
   ```
   - 如用户希望以后在 DSH 里直接出现 `mcp__sketchup__*` 原生工具，可经用户同意后运行一次自动注册脚本：
   ```powershell
   node "<技能目录>/scripts/install-to-dsh.mjs"
   ```
   运行完成后提示用户重启一次 DSH 即可生效。

---

## 二、标准建模与修改工作流

### 1. 确认 SketchUp 版本与桥接状态
- 首次操作先执行 `list_versions`（或 `node "<技能目录>/scripts/sketchup.mjs" list-versions`），检查电脑上安装了哪些 SketchUp 版本、是否已安装 Ruby 桥接、以及当前是否有运行中的实例。
- 若用户明确指定了版本（如“用 2027 版本”），调用 `select_version` / 传 `--version 2027`。
- 若电脑安装了多个版本、当前均未运行且未设默认版本，先询问用户要使用哪个版本再调用 `launch`。
- 首次安装桥接插件时，若目标 SketchUp 已经在运行，必须提示用户重启一次该 SketchUp 窗口以加载 `HIOS SketchUp Bridge`。

### 2. 修改模型前必须先检查现状
- 对现有模型做任何修改、加建或编辑选中对象前，**必须先执行 `inspect_model` / `inspect`**（必要时只看选区 `--selection-only` 并先 `capture_view`），明确单位、包围盒（毫米）、群组/组件结构、标签（Tags）和坐标原点，严禁盲猜坐标或误删无关几何。

### 3. 规范的 SketchUp Ruby 建模原则
- **单位规则**：SketchUp 内部默认长度单位是**英寸**！所有尺寸一律使用 Ruby 长度单位方法，例如 `2000.mm`、`900.mm`、`18.mm`、`2.4.m`，禁止裸写毫米数字。
- **独立分组与组件**：每个结构构件（桌面、桌腿、牙板、横撑、墙体、门板等）必须放入独立命名的 `Sketchup::Group`（`g = entities.add_group; g.name = '...'`），重复零件使用 `Sketchup::ComponentDefinition` 实例化，避免裸露边面粘连。
- **法线方向**：SketchUp 在 XY 平面新建的面默认朝下（`normal.z < 0`），推拉前务必检查并翻转：`face.reverse! if face.normal.z < 0`。
- **可撤销事务**：`run_ruby` 默认自动包裹在单一 `model.start_operation(op_name, true)` 事务中，每次提交填写清晰的操作名称，保证用户在 SketchUp 里可以一步 `Ctrl+Z` 撤销。
- **局部修改原则**：修改已有模型时通过 `entityID` 或精确群组名称定位，只修改用户要求的部分，不动其他物件。
- **安全边界**：Ruby 脚本只执行 SketchUp 建模与场景操作，禁止执行系统命令或删除外部文件。

### 4. 视觉验收后再交付
- 建模或修改完成后，必须调用 `capture_view`（新建模型推荐 `iso` + `zoomExtents: true`，复杂结构补充局部特写或正交立面视角），查看真实 PNG 截图核对比例、榫卯/接缝、穿插和朝向。
- 若使用 CLI 模式截图，请用 DSH 的看图工具打开返回的 PNG 文件路径后再做视觉判断；未看真实截图不得宣称视觉验收通过。
- 发现缺陷时通过 `undo` 或针对性 `run_ruby` 修复并再次截图复核，最后汇报构件清单、关键毫米尺寸、所用 SketchUp 版本、撤销步数及保存路径。

---

## 三、常用 Ruby 辅助模板

`run_ruby` 已预置局部变量：`model`, `entities`, `selection`, `definitions`, `materials`, `layers`, `view`。

```ruby
def add_box(parent_entities, name, x, y, z, w, d, h, mat = nil)
  grp = parent_entities.add_group
  grp.name = name
  pts = [
    Geom::Point3d.new(x, y, z),
    Geom::Point3d.new(x + w, y, z),
    Geom::Point3d.new(x + w, y + d, z),
    Geom::Point3d.new(x, y + d, z)
  ]
  face = grp.entities.add_face(pts)
  face.reverse! if face.normal.z < 0
  face.pushpull(h)
  grp.material = mat if mat
  grp
end
```

坐标系：右手系，X 向右，Y 向里，Z 向上，地面 `Z = 0`。
