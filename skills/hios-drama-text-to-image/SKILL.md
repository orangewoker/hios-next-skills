---
name: hios-drama-text-to-image
description: HIOS-根据文字描述生成角色定妆图、场景图或概念图，作为后续分镜的画面参考。
metadata:
  title: HIOS-短剧定妆与场景图
  category: 影视分镜
  risk-level: confirm
  recommended-model-kind: image
  origin: 短剧技能包
  applies-when:
  - user wants to create images from text
  required-inputs:
  - prompt
  missing-input-questions:
  - What image prompt should be used?
  - Do you prefer speed, quality, or low cost?
  canvas-commands:
  - node.create
  - node.setPrompt
  - node.setParams
  - generation.run
  version: 1.0.0
  source: SHUO Canvas 技能复刻包：text-to-image
---

本文的画布命令来自原始工作流。先核对当前宿主是否提供相应工具；缺少接口时只交付可用的方案或说明缺项，不报告已执行。

用一段文字提示词在画布上生成图片：`node.create` 建 `ai-image` 节点 → `node.setPrompt` 写入提示词 → `node.setParams` 设模型参数 → `generation.run` 运行。成功后画布上出现该节点的图片结果，工具返回 `nodeId`、`targetNodeId`、`status`、`taskId`、`value`。

## 何时使用

- 用户说“按这段描述生成一张图”、“帮我画一张”、“出一张海报或插画或概念图”。
- 画布上还没有对应图片资产，需要新建生成节点从零出图。
- 用户要在同一节点上换提示词或换参数重新生成。
- 用户只给文字描述，明确没有参考图。

## 何时不要使用

- 只问文生图原理或提示词怎么写、不要求在画布产出图片——直接给文字答复即可。
- 已有图片要改图、换背景、扩画幅——属于图片编辑类技能。
- 需要先做分镜或批量镜头提示词再出图——先做分镜规划再回到本技能。
- 目标产物是视频或音频，不是静态图片。

## 必需输入与缺失处理

必需输入：`prompt`。

缺失时按顺序提问，一次只问阻塞执行的那一项：
1. “What image prompt should be used?”
2. “Do you prefer speed, quality, or low cost?”

用户说“你决定”时：提示词取用户原话里最具体的一句；模型按画布当前 `modelRegistry` 可用项取默认；把所选项写进交付说明，不追加用户没提的设定。

## 风险与确认

- `risk-level` 为 `confirm`：`generation.run` 的契约风险级别是 `confirm`，执行前必须讲清节点、提示词、参数会消耗一次生成，并取得确认。
- `node.create`、`node.setPrompt`、`node.setParams` 是 `safe`，可直接执行；本技能命令白名单内没有 `danger` 命令。
- 确认后一次执行到底：不要在生成中途再插入新的确认点。
- 未确认不得调用 `generation.run`，也不得以“先试试”为理由偷偷运行。

## 执行步骤

1. `node.create`：`type` 填 `ai-image`（必填）；可同时给 `prompt`、`model` 或 `modelId`、`provider`；`placement` 默认 `viewport-center-sequence`，`width`／`height` 默认取节点默认尺寸。返回 `nodeId`、`node`。
2. `node.setPrompt`：把定稿提示词写入该节点（作用：设置生成节点提示词）。该命令在契约中没有 `properties`，字段名由应用内部工厂补齐，不要臆造参数名。
3. `node.setParams`：`nodeId` 必填，`params` 传对象；也可用 `field`、`param`、`modelId` 做单项设置。返回 `nodeId`、`modelId`、`params`、`changedParamIds`。本技能 `defaultParams` 为空，可用参数取决于所选模型清单，不要用清单外的参数名。
4. 把“节点 + 提示词 + 参数 + 将消耗一次生成”复述给用户，取得确认。
5. `generation.run`：`nodeId` 必填，`options` 默认空对象。返回 `nodeId`、`targetNodeId`、`status`、`taskId`、`value`；把 `taskId` 和 `status` 报给用户。

## 失败与回退

- 契约中本技能四个命令都未声明失败码，因此不要编造错误码，一律以返回字段判断。
- `status` 落入失败值 `failed`、`fail`、`error`、`cancelled`、`canceled`：如实告知失败，并出示当时的提示词与参数，不得声称已出图。
- 未返回 `taskId`：视为未真正提交，先核对 `nodeId` 是否等于第 1 步返回值，再取得同意后重发一次。
- 参数被模型拒绝：改用 `node.setParams` 调整（`safe`），重新确认后再运行，禁止连续盲跑 `generation.run`。
- 本技能白名单不含查询状态、取消或重试生成的命令：用户要求轮询、取消、重试时，说明这部分需要对应命令或技能支持，本技能不冒充能做。

## 完成判据

- `generation.run` 返回了 `taskId`，且 `status` 不在失败值集合内。
- 画布上该 `nodeId` 对应节点出现可见结果图，用户能看到图。
- 不得声称成功的情况：只有 `nodeId` 没有 `taskId`；`status` 为失败值；尚未取得用户确认因而根本没运行。

## 证据

- 来源：canonical/text-to-image.skill.json（origin：内置）。
- 命令契约：`node.create`、`node.setPrompt`、`node.setParams`、`generation.run`——已对照 tools/commands.json 校验。
- 局限：`node.setPrompt` 在契约中无 `properties`，参数工厂与提示词落库细节未取证；模型清单与可选参数由运行时 `modelRegistry` 决定，此处不列举；确认界面呈现未取证。
