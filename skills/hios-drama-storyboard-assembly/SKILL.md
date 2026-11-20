---
name: hios-drama-storyboard-assembly
description: HIOS-将已有图片或关键帧按镜头顺序和指定列数排成分镜板，不生成新图。
metadata:
  title: HIOS-短剧分镜板编排
  category: 影视分镜
  risk-level: safe
  origin: 短剧技能包
  applies-when:
  - user wants to turn existing images or extracted keyframes into a storyboard
  - user asks to arrange frames, shots, thumbnails, or keyframes into a storyboard
    node
  required-inputs:
  - selected image nodes or keyframe node ids
  missing-input-questions:
  - Which image or keyframe nodes should be placed into the storyboard?
  - How many columns should the storyboard use?
  canvas-commands:
  - storyboard.createFromImages
  - layout.arrangeGrid
  - viewport.focusNodes
  version: 1.0.0
  source: SHUO Canvas 技能复刻包：storyboard-assembly
---

本文的画布命令来自原始工作流。先核对当前宿主是否提供相应工具；缺少接口时只交付可用的方案或说明缺项，不报告已执行。

把已有图片或关键帧装配成一个分镜节点：确认源图节点 id 与列数 → `storyboard.createFromImages` 按 `orderBy`（canonical 默认 `selection`）建分镜并返回 `nodeId`、`sourceNodeIds`、`cols`、`rows`、`cellCount` → `layout.arrangeGrid` 排版 → `viewport.focusNodes` 聚焦结果。不触发任何生成。

## 何时使用

- 用户说“把这些图排成分镜”、“做成一张分镜板/分镜网格”。
- 画布上已有若干 `source-image` 或 `ai-image` 节点，或刚抽出的关键帧节点，用户指定要装配。
- 用户要固定列数或行数，把镜头按顺序铺开供检视。
- 用户要把分镜结果统一排队后再看图。

## 何时不要使用

- 还没有图片素材、要先生成镜头图——先用文生图或图生视频流程产出素材。
- 用户要分镜脚本、镜头清单或批量镜头提示词——那属于分镜规划技能。
- 用户要从视频里抽关键帧——那是媒体处理方向，本技能只负责装配。
- 用户只选了一张图且只是想看放大图——不需要分镜节点。

## 必需输入与缺失处理

必需输入：`selected image nodes or keyframe node ids`。

缺失时按顺序提问，一次只问阻塞项：
1. “Which image or keyframe nodes should be placed into the storyboard?”
2. “How many columns should the storyboard use?”

用户说“你决定”时：源图取画布当前选择中的图片节点；列数取默认值（不传 `cols`／`columns` 交给节点默认），并在交付说明中写明所取范围。

## 风险与确认

- `risk-level` 为 `safe`：本技能三个命令（`storyboard.createFromImages`、`layout.arrangeGrid`、`viewport.focusNodes`）契约风险级别都是 `safe`，可在说明意图后直接执行。
- 白名单内没有 `confirm` 或 `danger` 命令；不会删除或覆盖已有图片，分镜节点是新增节点。
- 仍要在执行前一句话说明将纳入的节点数与列数，避免把不该进分镜的图卷进去。

## 执行步骤

1. 确认源图：需要 `source-image`／`ai-image` 类节点 id；如果用户只说“这些图”，先用画布摘要或选择信息核对实际 id，不要凭空构造 id。
2. `storyboard.createFromImages`：`ids` 传源图节点 id 数组（不给则用当前选择）；可选 `name`、`cols` 或 `columns`、`rows`、`orderBy`（默认 `selection`）、`x`／`y`。返回 `nodeId`、`node`、`sourceNodeIds`、`cols`、`rows`、`cellCount`。
3. 核对返回：`cellCount` 应等于纳入的图片数；`sourceNodeIds` 应覆盖用户点名的全部节点。不一致就先说明差异，不要继续排版掩盖问题。
4. `layout.arrangeGrid`：`ids` 传分镜节点与相关节点；`columns` 传列数，`gap` 或 `gapX`／`gapY` 默认 40。返回 `ids`、`movedIds`、`columns`、`gapX`、`gapY`。
5. `viewport.focusNodes`：`ids` 传分镜节点 `nodeId`，`padding` 默认 80、`durationMs` 默认 800。返回 `ids`、`focused`。
6. 向用户报告分镜节点 id、`cols`、`rows`、`cellCount` 与是否已聚焦。

## 失败与回退

- 三个命令在契约中均未声明失败码，不要编造错误码，用返回字段判断。
- `createFromImages` 返回的 `sourceNodeIds` 少于预期：说明有节点不是图片类型或 id 无效，报出缺失 id，让用户确认后重试创建；不要反复重建分镜。
- `cellCount` 与图片数不一致：先解释网格按 `cols`／`rows` 取整，再询问是否改 `cols`／`rows` 重建。
- `layout.arrangeGrid` 的 `movedIds` 为空：说明没有节点被移动，核对 `ids` 是否传对。
- `viewport.focusNodes` 的 `focused` 为假：告知视口未能聚焦，直接给出分镜节点 id 让用户手动查看，不要声称已定位。

## 完成判据

- `storyboard.createFromImages` 返回 `nodeId` 且 `sourceNodeIds` 覆盖用户点名的图片。
- 画布上出现分镜节点，格数与 `cellCount` 一致；`viewport.focusNodes` 返回 `focused` 为真时视口已居中。
- 不得声称成功：未拿到 `nodeId`；`sourceNodeIds` 与用户点名的节点不一致却未说明；`focused` 为假却声称已定位。

## 证据

- 来源：canonical/storyboard-assembly.skill.json（origin：内置）。
- 命令契约：`storyboard.createFromImages`、`layout.arrangeGrid`、`viewport.focusNodes`——已对照 tools/commands.json 校验。
- 局限：`cols` 与 `columns` 两个别名在内部如何归一未取证；`placement` 默认 `right-of-first-image` 的具体偏移未取证；分镜单元格内图序与 `orderBy` 的完整取值集合未取证。
