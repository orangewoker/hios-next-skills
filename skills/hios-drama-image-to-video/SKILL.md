---
name: hios-drama-image-to-video
description: HIOS-以分镜静帧作为首帧，指定人物动作、镜头运动和时长，生成单个视频镜头。
metadata:
  title: HIOS-短剧静帧转视频
  category: 影视分镜
  risk-level: confirm
  recommended-model-kind: video
  origin: 短剧技能包
  applies-when:
  - user wants to animate an image or generate video from selected images
  required-inputs:
  - source image
  - prompt or motion intent
  missing-input-questions:
  - Which image should be used as the video reference?
  - How long should the video be?
  - Do you prefer speed, quality, or low cost?
  canvas-commands:
  - node.create
  - graph.connect
  - layout.arrangeRow
  - node.setPrompt
  - node.setParams
  - generation.run
  version: 1.0.0
  source: SHUO Canvas 技能复刻包：image-to-video
---

本文的画布命令来自原始工作流。先核对当前宿主是否提供相应工具；缺少接口时只交付可用的方案或说明缺项，不报告已执行。

把画布上已有图片变成视频：`node.create` 建 `ai-video` 节点 → `graph.connect` 从参考图节点连到该节点 → `node.setPrompt` 写运镜动作 → `node.setParams` 设时长与画幅（canonical 默认 `duration` 5、`aspectRatio` `16:9`）→ 确认后 `generation.run` → `layout.arrangeRow` 把参考图与结果排成一行。返回 `nodeId`、`edgeId`、`taskId`、`status`。

## 何时使用

- 用户说“让这张图动起来”、“给这张图加运镜”、“用这张图生成视频”。
- 画布上已有 `source-image` 或 `ai-image` 节点，用户指定其中之一作为参考。
- 用户要基于多张已选图片分别做动效。
- 用户给的是运镜意图（推近、环绕、镜头左移）而不是全新文字创意。

## 何时不要使用

- 只有文字描述、没有参考图——用文生视频类技能。
- 用户要的是图片编辑（换背景、扩画幅）——用图片生成/编辑类技能。
- 参考图还没确定，或用户只在讨论“图生视频能做什么”而不要求产出。
- 目标是抽取已有视频的关键帧——那是媒体处理方向，本技能不覆盖。

## 必需输入与缺失处理

必需输入：`source image`、`prompt or motion intent`。

缺失时按顺序提问，一次只问阻塞项：
1. “Which image should be used as the video reference?”
2. “How long should the video be?”
3. “Do you prefer speed, quality, or low cost?”

参考图不唯一时先让用户指名具体节点；用户说“你决定”时按画布当前选择里的第一张图继续，并在交付说明中写清所用 `nodeId`。

## 风险与确认

- `risk-level` 为 `confirm`：`generation.run` 属于 `confirm`，执行前说明参考图节点、运镜描述、时长、画幅并取得确认。
- `node.create`、`graph.connect`、`layout.arrangeRow`、`node.setPrompt`、`node.setParams` 均为 `safe`，可直接执行。
- 本技能白名单内没有 `danger` 命令；确认后一次执行完毕，不做中途二次确认。

## 执行步骤

1. `node.create`：`type` 填 `ai-video`（必填）；可带 `model` 或 `modelId`、`provider`；`placement` 默认 `viewport-center-sequence`。返回 `nodeId`、`node`。
2. `graph.connect`：`sourceId` 填参考图节点、`targetId` 填第 1 步 `nodeId`（两者必填）；参考插槽可用 `refSlot` 指定。返回 `edgeId`、`edge`。
3. `node.setPrompt`：写运镜与动作意图（作用：设置生成节点提示词）；契约未声明参数属性，字段名由应用内部工厂补齐，不要臆造。
4. `node.setParams`：`nodeId` 必填；`params` 对象整体设置，或用 `field`、`param`、`modelId` 单项设置。canonical 默认 `duration` 5、`aspectRatio` `16:9`；实际可选值以模型清单为准。返回 `nodeId`、`modelId`、`params`、`changedParamIds`。
5. 复述“参考图节点 + 运镜 + 时长 + 画幅 + 将消耗一次视频生成”，取得确认。
6. `generation.run`：`nodeId` 必填，`options` 默认空对象。返回 `nodeId`、`targetNodeId`、`status`、`taskId`、`value`。
7. `layout.arrangeRow`：`ids` 传参考图节点与结果节点，`gap` 默认 40、`align` 默认 `top`。返回 `ids`、`movedIds`、`gap`。

## 失败与回退

- 本技能各命令在契约中均未声明失败码，不要编造错误码，用返回字段判断。
- `graph.connect` 未返回 `edgeId`：说明连边未建立，先核对两个 id（参考图节点与新建节点）是否都存在，再重连；不要直接运行生成。
- `status` 为 `failed`、`fail`、`error`、`cancelled`、`canceled`：告知失败并说明可能与参考图、运镜描述、时长或模型能力有关，不声称已出片。
- 未返回 `taskId`：视为未提交，取用户同意后重发一次。
- 参考图被用户换掉：先 `graph.connect` 重新指向新节点或断开旧边所需命令不在本技能白名单内，若需断开要如实说明超出范围。

## 完成判据

- `graph.connect` 返回 `edgeId`，`generation.run` 返回 `taskId`，且 `status` 不在失败值集合内。
- 画布上参考图与视频结果通过连线相连，且视频节点有可见结果。
- 不得声称成功：缺少 `edgeId`；只有 `nodeId` 没有 `taskId`；`status` 为失败值；未经确认未运行。

## 证据

- 来源：canonical/image-to-video.skill.json（origin：内置）。
- 命令契约：`node.create`、`graph.connect`、`layout.arrangeRow`、`node.setPrompt`、`node.setParams`、`generation.run`——已对照 tools/commands.json 校验。
- 局限：`node.setPrompt` 无 `properties`，参数工厂内部实现未取证；`refSlot` 的合法取值、模型清单、`aspectRatio` 与时长可选值均未取证；确认界面行为未取证。
