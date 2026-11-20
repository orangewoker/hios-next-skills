---
name: hios-drama-character-consistency
description: HIOS-以角色参考图约束后续镜头的脸型、发型与服装，让同一人物跨镜头保持可辨识。
metadata:
  title: HIOS-短剧角色一致性
  category: 影视分镜
  risk-level: confirm
  recommended-model-kind: image
  origin: 短剧技能包
  applies-when:
  - user wants the same character across images or videos
  required-inputs:
  - character reference
  - target scene prompt
  missing-input-questions:
  - Which node is the character reference?
  - What new scene should keep the character consistent?
  canvas-commands:
  - node.create
  - graph.connect
  - node.setPrompt
  - node.setParams
  - generation.run
  version: 1.0.0
  source: SHUO Canvas 技能复刻包：character-consistency
---

本文的画布命令来自原始工作流。先核对当前宿主是否提供相应工具；缺少接口时只交付可用的方案或说明缺项，不报告已执行。

实验特性，用于跨图或跨视频保持同一角色：确认角色参考节点 → `node.create` 建新的生成节点 → `graph.connect` 把参考节点连到新节点 → `node.setPrompt` 写目标场景并显式点名保持同一角色 → `node.setParams` 设参数 → 确认后 `generation.run`。返回 `nodeId`、`edgeId`、`taskId`、`status`。

## 何时使用

- 用户说“让这个角色出现在新场景里，长相和服装要一样”。
- 用户要把同一角色产出多张图或多个镜头，并保持身份外观一致。
- 画布上已有明确的角色参考图节点，用户指定它作为一致性依据。
- 用户在做系列素材（设定图、连续镜头），需要统一角色形象。

## 何时不要使用

- 只有一张图要换背景或微调，不涉及跨画面一致——用普通图片编辑/生成技能。
- 用户只问“怎么保证角色一致”“一致性原理”——直接解释，不动画布。
- 参考节点尚未确定，或用户口中的“这个角色”指代不清。
- 用户要的是产品图或电商场景——那是电商产品图方向，本技能不覆盖。

## 必需输入与缺失处理

必需输入：`character reference`、`target scene prompt`。

缺失时按顺序提问，一次只问阻塞项：
1. “Which node is the character reference?”
2. “What new scene should keep the character consistent?”

用户说“你决定”时：参考节点取画布当前选择中的单张人物图，场景提示词由用户原话扩写但不得新增用户没提的角色设定；把选择写进交付说明。

## 风险与确认

- `risk-level` 为 `confirm`：`generation.run` 是 `confirm` 级，执行前说明参考节点、场景提示词、参数与将消耗一次生成，并取得确认。
- `node.create`、`graph.connect`、`node.setPrompt`、`node.setParams` 为 `safe`，可直接执行。
- 这是实验特性：目标软件可能未在当前版本启用该能力，若用户环境中不可用，如实说明并不假装运行成功；白名单内无 `danger` 命令。

## 执行步骤

1. 锁定参考：确认单张角色参考图节点的 `nodeId`；参考不唯一时先让用户指名，不要自行多图混用。
2. `node.create`：`type` 填 `ai-image`（或按目标产物填 `ai-video`）；可带 `model` 或 `modelId`、`provider`；`placement` 默认 `viewport-center-sequence`。返回 `nodeId`、`node`。
3. `graph.connect`：`sourceId` 填参考节点、`targetId` 填第 2 步 `nodeId`（两者必填），可用 `refSlot` 指定参考插槽。返回 `edgeId`、`edge`；没有 `edgeId` 就不要继续。
4. `node.setPrompt`：写目标场景，并明确写出“保持与参考图同一角色的面部、发型与服装”（作用：设置生成节点提示词）；契约未声明该命令参数属性，字段名由应用内部工厂补齐，不要臆造。
5. `node.setParams`：`nodeId` 必填，`params` 传对象或用 `field`、`param`、`modelId` 单项设置；本技能 `defaultParams` 为空，可用参数取决于模型清单，不要使用清单外参数名。返回 `nodeId`、`modelId`、`params`、`changedParamIds`。
6. 复述“参考节点 + 场景 + 参数 + 将消耗一次生成”，取得确认。
7. `generation.run`：`nodeId` 必填，`options` 默认空对象。返回 `nodeId`、`targetNodeId`、`status`、`taskId`、`value`。

## 失败与回退

- 本技能各命令在契约中均未声明失败码，不要编造错误码，用返回字段判断。
- `graph.connect` 未返回 `edgeId`：参考关系没建立，先核对参考节点与新节点 id，再重连；此时不要运行生成。
- `status` 为 `failed`、`fail`、`error`、`cancelled`、`canceled`：告知失败，说明一致性依赖参考连线与提示词，不声称已出图。
- 结果角色长相走样：属提示词与参考槽位问题，先调整 `node.setPrompt`（`safe`）或换更清晰的参考图，重新确认后再运行，禁止连续盲跑。
- 用户要断开错误参考：本技能白名单不含断连命令，如实说明超出范围，不要声称已断开。

## 完成判据

- `graph.connect` 返回 `edgeId`；`generation.run` 返回 `taskId`，且 `status` 不在失败值集合内。
- 画布上参考图节点与新结果节点之间有连线，结果图可查看。
- 不得声称成功：缺少 `edgeId`；只有 `nodeId` 没有 `taskId`；`status` 为失败值；一致性未经用户目视确认就宣称“角色一致”。

## 证据

- 来源：canonical/character-consistency.skill.json（origin：实验特性）。
- 命令契约：`node.create`、`graph.connect`、`node.setPrompt`、`node.setParams`、`generation.run`——已对照 tools/commands.json 校验。
- 局限：`node.setPrompt` 无 `properties`，参数工厂内部实现未取证；`refSlot` 合法取值、角色一致性的实际实现（是否走专门模型或参考图机制）未取证；实验特性在目标版本的启用状态未取证。
