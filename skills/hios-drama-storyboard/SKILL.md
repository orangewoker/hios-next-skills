---
name: hios-drama-storyboard
description: HIOS-把剧本拆成包含镜号、景别、时长和画面动作的镜头清单，并编写逐镜提示词。
metadata:
  title: HIOS-短剧分镜脚本
  category: 影视分镜
  risk-level: confirm
  recommended-model-kind: text
  origin: 短剧技能包
  applies-when:
  - user wants shot planning, storyboard script, or batch shot prompts
  required-inputs:
  - story idea or source media
  missing-input-questions:
  - Should the storyboard be based on text, image, or video?
  - How many shots do you need?
  canvas-commands:
  - node.create
  - graph.connect
  - node.setPrompt
  - generation.run
  version: 1.0.0
  source: SHUO Canvas 技能复刻包：storyboard
---

本文的画布命令来自原始工作流。先核对当前宿主是否提供相应工具；缺少接口时只交付可用的方案或说明缺项，不报告已执行。

实验特性，用于分镜规划与批量镜头提示词：确认故事或源素材 → `node.create` 建 `storyboard` 或 `storyboard-script` 节点 → `graph.connect` 连上故事文本或素材节点 → `node.setPrompt` 写分镜规划要求（镜头数、景别、节奏）→ 确认后 `generation.run`。返回 `nodeId`、`edgeId`、`taskId`、`status`、`value`，`value` 即分镜文本结果。

## 何时使用

- 用户说“帮我把这个故事拆成分镜”、“列一份镜头清单”、“给我每个镜头的提示词”。
- 用户已有故事梗概、脚本或源素材节点，需要转成镜头级规划。
- 用户要求指定镜头数量、时长节奏或画面风格后统一出提示词。
- 后续要拿这些镜头提示词去批量出图或出片。

## 何时不要使用

- 已有图片或关键帧要排成分镜板——那是分镜装配方向，本技能不出画布网格。
- 用户直接要最终图片或视频——用生成类技能，本技能只产出分镜文本。
- 用户只要一段普通文案或对白——用文本创作类技能。
- 用户只说“随便拍点什么”而给不出故事或素材——先问清输入再动手。

## 必需输入与缺失处理

必需输入：`story idea or source media`。

缺失时按顺序提问，一次只问阻塞项：
1. “Should the storyboard be based on text, image, or video?”
2. “How many shots do you need?”

用户说“你决定”时：按文本基座规划 6 个镜头；把镜头数与基座类型在结果开头写明，方便用户回改。

## 风险与确认

- `risk-level` 为 `confirm`：`generation.run` 是 `confirm` 级，执行前说明分镜基座、镜头数与将消耗一次生成，并取得确认。
- `node.create`、`graph.connect`、`node.setPrompt` 为 `safe`，可直接执行。
- 这是实验特性：目标版本可能未启用；不可用时如实说明，不假装产出分镜。白名单内无 `danger` 命令。

## 执行步骤

1. 明确基座：确认是文本故事还是某个图片/视频节点，拿到该节点 `nodeId` 或文本内容。
2. `node.create`：`type` 填 `storyboard` 或 `storyboard-script`（必填）；`name` 可写项目名；`placement` 默认 `viewport-center-sequence`。返回 `nodeId`、`node`。
3. 有源素材节点时 `graph.connect`：`sourceId` 填素材节点、`targetId` 填第 2 步 `nodeId`（两者必填），可用 `refSlot` 指定插槽。返回 `edgeId`、`edge`；纯文本基座可省略此步并说明原因。
4. `node.setPrompt`：写入分镜规划要求（作用：设置生成节点提示词），包含镜头数、景别与运镜、节奏与风格约束；契约未声明该命令参数属性，字段名由应用内部工厂补齐，不要臆造。
5. 复述“基座 + 镜头数 + 将消耗一次生成”，取得确认。
6. `generation.run`：`nodeId` 必填，`options` 默认空对象。返回 `nodeId`、`targetNodeId`、`status`、`taskId`、`value`；`value` 里的分镜文本要原样交付给用户。

## 失败与回退

- 本技能各命令在契约中均未声明失败码，不要编造错误码，用返回字段判断。
- `graph.connect` 未返回 `edgeId`：素材没接上，核对两个节点 id 后重连，或改为纯文本基座并向用户说明。
- `status` 为 `failed`、`fail`、`error`、`cancelled`、`canceled`：告知失败并出示当时的提示词，不声称已产出分镜。
- `value` 为空或没有镜头结构：说明结果不可用，先加强 `node.setPrompt` 的镜头数约束，重新确认后再运行一次，不要连续盲跑。
- 用户要在此基础上直接出图：本技能白名单不含生成图片所需的其他命令组合，说明需转到生成类技能继续。

## 完成判据

- `generation.run` 返回 `taskId`，`status` 不在失败值集合内，且 `value` 含可数的镜头条目。
- 画布上存在该分镜节点，用户能看到分镜文本内容。
- 不得声称成功：只有 `nodeId` 没有 `taskId`；`status` 为失败值；`value` 为空却被解释成“分镜已生成”。

## 证据

- 来源：canonical/storyboard.skill.json（origin：实验特性）。
- 命令契约：`node.create`、`graph.connect`、`node.setPrompt`、`generation.run`——已对照 tools/commands.json 校验。
- 局限：`node.setPrompt` 无 `properties`，参数工厂内部实现未取证；`storyboard` 与 `storyboard-script` 两种节点类型的行为差异、分镜文本的落库格式未取证；实验特性在目标版本的启用状态未取证。
