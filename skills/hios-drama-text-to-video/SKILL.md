---
name: hios-drama-text-to-video
description: HIOS-没有首帧底稿时，根据场景、动作和运镜描述直接生成视频镜头。
metadata:
  title: HIOS-短剧文字生成视频
  category: 影视分镜
  risk-level: confirm
  recommended-model-kind: video
  origin: 短剧技能包
  applies-when:
  - user wants to create video from text
  required-inputs:
  - prompt
  missing-input-questions:
  - What should happen in the video?
  - What duration and aspect ratio do you want?
  canvas-commands:
  - node.create
  - node.setPrompt
  - node.setParams
  - generation.run
  version: 1.0.0
  source: SHUO Canvas 技能复刻包：text-to-video
---

本文的画布命令来自原始工作流。先核对当前宿主是否提供相应工具；缺少接口时只交付可用的方案或说明缺项，不报告已执行。

用文字描述在画布上生成视频：`node.create` 建 `ai-video` 节点 → `node.setPrompt` 写镜头与动作描述 → `node.setParams` 设时长等参数（canonical 默认 `duration` 为 5）→ `generation.run` 运行。返回 `nodeId`、`targetNodeId`、`status`、`taskId`、`value`，画布上出现该节点的视频结果。

## 何时使用

- 用户说“按这段描述生成一段视频”、“做 5 秒的动画”、“文生视频”。
- 画布上还没有视频素材，需要新建生成节点从文字起步。
- 用户要调整时长、画幅或镜头描述后重新出片。
- 用户给的是纯文字创意，没有指定参考图或参考视频。

## 何时不要使用

- 目标产物是静态图片——用文生图类技能。
- 用户已经给了图片或关键帧，要让它动起来——用图生视频类技能。
- 用户只想要分镜脚本或镜头提示词、暂不生成——用分镜类技能。
- 只问视频模型怎么选、参数含义，不要求在画布产出视频。

## 必需输入与缺失处理

必需输入：`prompt`。

缺失时按顺序提问，一次只问阻塞项：
1. “What should happen in the video?”
2. “What duration and aspect ratio do you want?”

用户说“你决定”时：按 canonical 默认参数继续（`duration` 取 5），画幅按所选模型支持项取默认，并在交付说明里写明所选项。

## 风险与确认

- `risk-level` 为 `confirm`：`generation.run` 是 `confirm` 级，视频生成耗时与消耗更高，执行前必须说明节点、描述、时长、画幅并取得确认。
- `node.create`、`node.setPrompt`、`node.setParams` 为 `safe`，可直接执行；本技能白名单内无 `danger` 命令。
- 确认后一次执行到底，中途不再插入确认点。
- 未确认不得调用 `generation.run`。

## 执行步骤

1. `node.create`：`type` 填 `ai-video`（必填）；可带 `prompt`、`model` 或 `modelId`、`provider`；`placement` 默认 `viewport-center-sequence`，`width`／`height` 默认取节点默认尺寸。返回 `nodeId`、`node`。
2. `node.setPrompt`：写入镜头描述（作用：设置生成节点提示词）；契约未声明该命令的参数属性，字段名由应用内部工厂补齐，不要臆造。
3. `node.setParams`：`nodeId` 必填；`params` 传对象整体设置，或用 `field`、`param`、`modelId` 单项设置。canonical 默认 `duration` 为 5；`aspectRatio` 取所选模型支持的枚举值。返回 `nodeId`、`modelId`、`params`、`changedParamIds`。
4. 向用户复述“节点 + 描述 + 时长 + 画幅 + 将消耗一次视频生成”，取得确认。
5. `generation.run`：`nodeId` 必填，`options` 默认空对象。返回 `nodeId`、`targetNodeId`、`status`、`taskId`、`value`；把 `taskId` 与 `status` 报给用户。

## 失败与回退

- 本技能四个命令在契约中都未声明失败码，不要编造错误码，用返回字段判断。
- `status` 为 `failed`、`fail`、`error`、`cancelled`、`canceled`：说明失败原因范围（描述、时长、画幅、模型能力），不声称已出片。
- 未返回 `taskId`：视为未提交，先核对 `nodeId` 与第 1 步返回值一致，再取得同意后重发一次。
- 模型不支持所设时长或画幅：改 `node.setParams`（`safe`）到支持值，重新确认后运行，不要重复盲跑。
- 用户要查询进度或取消生成：本技能白名单没有这类命令，说明需由对应命令或技能处理，不假装支持。

## 完成判据

- `generation.run` 返回 `taskId`，且 `status` 不在失败值集合内。
- 画布上该 `nodeId` 的视频节点出现可播放结果。
- 不得声称成功：只有 `nodeId` 没有 `taskId`；`status` 为失败值；未经确认未运行。

## 证据

- 来源：canonical/text-to-video.skill.json（origin：内置）。
- 命令契约：`node.create`、`node.setPrompt`、`node.setParams`、`generation.run`——已对照 tools/commands.json 校验。
- 局限：`node.setPrompt` 无 `properties`，参数工厂内部实现未取证；视频模型清单、`aspectRatio` 可用取值与时长上限由运行时注册表决定，本文件不列举；确认界面行为未取证。
