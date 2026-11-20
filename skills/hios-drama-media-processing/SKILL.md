---
name: hios-drama-media-processing
description: HIOS-加工已有音视频和图片，支持抽关键帧、倒放、音画分离、人声分离和宫格拆图。
metadata:
  title: HIOS-短剧素材后期处理
  category: 影视分镜
  risk-level: confirm
  recommended-model-kind: ''
  origin: 短剧技能包
  applies-when:
  - user wants to process existing image, video, or audio nodes
  - user asks to reverse video, extract video keyframes, arrange frames into a storyboard,
    separate audio and video, split audio stems, split an image grid, or reset media
    node size
  required-inputs:
  - selected image, video, or audio node
  missing-input-questions:
  - Which media node should be processed?
  - For image grid splitting, how many columns and rows should be created?
  canvas-commands:
  - video.reverse
  - video.extractKeyframes
  - storyboard.createFromImages
  - video.separateAv
  - audio.separate
  - image.splitGrid
  - media.resetSize
  - layout.arrangeGrid
  - viewport.focusNodes
  version: 1.0.0
  source: SHUO Canvas 技能复刻包：media-processing
---

本文的画布命令来自原始工作流。先核对当前宿主是否提供相应工具；缺少接口时只交付可用的方案或说明缺项，不报告已执行。

对画布已有的媒体节点做加工，不重新生成内容：先确认目标媒体节点 id 与要做的动作，再按下表调用对应命令——倒放 `video.reverse`、抽关键帧 `video.extractKeyframes`、音视频分离 `video.separateAv`、人声分离 `audio.separate`、图片切宫格 `image.splitGrid`、重置尺寸 `media.resetSize`；需要看帧时接 `storyboard.createFromImages`，最后用 `layout.arrangeGrid` 排版、`viewport.focusNodes` 聚焦。

## 何时使用

- 用户说“把这段视频倒放”、“帮我抽几帧关键帧”、“把这个视频的音轨拆出来”。
- 用户说“分出人声和伴奏”、“把这张宫格图切成 2 乘 2”。
- 用户说“这些素材尺寸乱了，重置成原始比例”。
- 抽出的关键帧需要马上排成分镜看一眼。

## 何时不要使用

- 用户要从零生成图片或视频——用生成类技能，本技能只加工已有媒体。
- 用户只在问“怎么抽帧”“分离原理是什么”，不要求动画布。
- 目标节点不存在或用户还没选定素材——先让用户指定节点。
- 用户要断开连线、删除节点、复制节点——这些不在本技能命令白名单内。

## 必需输入与缺失处理

必需输入：`selected image，video，or audio node`（目标节点）。

缺失时按顺序提问，一次只问阻塞项：
1. “Which media node should be processed?”
2. “For image grid splitting, how many columns and rows should be created?”

用户说“你决定”时：切宫格按 canonical 默认 `cols` 2、`rows` 2；素材取画布当前选择；在交付说明里写明所用 `nodeId` 与参数。

## 风险与确认

- `risk-level` 为 `confirm`：`video.extractKeyframes` 与 `image.splitGrid` 契约风险级别是 `confirm`，调用前必须说明目标节点与将新增的节点数量并取得确认。
- `video.reverse`、`video.separateAv`、`audio.separate` 在契约中未声明风险级别与参数，按保守处理：先确认再执行，且不得猜参数名。
- `media.resetSize`、`layout.arrangeGrid`、`viewport.focusNodes`、`storyboard.createFromImages` 为 `safe`，可直接执行。
- 白名单内没有 `danger` 命令；确认后一次执行完毕，不做中途二次确认。

## 执行步骤

1. 锁定目标：拿到明确的媒体节点 `nodeId`；不确定时先用画布摘要或选择信息核对，不要凭空构造 id。
2. `video.reverse`：作用是把该视频节点倒放为新的源视频节点。契约未声明参数属性与返回字段，只能凭画布上新增节点确认结果。
3. `video.extractKeyframes`：`nodeId` 必填，`options` 默认空对象。返回 `nodeId`、`nodeIds`、`value`；`nodeIds` 即新生成的关键帧图节点。
4. `video.separateAv`：作用是把视频节点分离为静音视频与音频两个源节点；`audio.separate`：作用是把音频节点分离为人声与背景音节点。两者契约均未声明参数与返回字段，不要臆造。
5. `image.splitGrid`：`nodeId` 必填，`cols`／`rows` 默认 2。返回 `nodeId`、`nodeIds`、`cols`、`rows`、`value`。
6. `media.resetSize`：`ids` 或 `nodeId` 指定节点（不给则用当前选择）。返回 `nodeIds`、`sizes`。
7. 需要成板时：`storyboard.createFromImages` 传 `ids`（关键帧或图片节点）、`orderBy` 默认 `selection`，返回 `nodeId`、`sourceNodeIds`、`cols`、`rows`、`cellCount`。
8. 收尾：`layout.arrangeGrid` 按 `columns`、`gap` 或 `gapX`／`gapY`（默认 40）排版，返回 `ids`、`movedIds`、`columns`、`gapX`、`gapY`；`viewport.focusNodes` 传 `ids` 聚焦，`padding` 默认 80、`durationMs` 默认 800。

## 失败与回退

- 本技能各命令在契约中都未声明失败码，不要编造错误码，一律以返回字段与画布新增节点判断。
- 目标 `nodeId` 不存在或类型不符（例如对图片调用 `video.extractKeyframes`）：报出该 id 与期望类型，让用户重新指定，不重试破坏性动作。
- `nodeIds` 为空：说明没有产出新节点，如实告知并给出可核对的参数，不要声称已抽帧或已切分。
- `image.splitGrid` 的 `cols`／`rows` 与用户预期不符：按用户要求改参数后重新确认再执行，不要连点两次。
- `video.reverse`／`video.separateAv`／`audio.separate` 无返回字段可核对：以画布是否新增对应节点为准，缺失就说明失败原因未知，不重复调用超过一次。
- `media.resetSize` 的 `sizes` 为空：说明没有命中可重置的图片或视频节点，核对 `ids` 后重试。

## 完成判据

- 目标动作返回的 `nodeIds`（或画布上新增的源节点）确实存在，且类型与动作一致。
- `media.resetSize` 返回的 `sizes` 覆盖了要重置的节点；分镜装配时 `cellCount` 与纳入图片数一致。
- 不得声称成功：只发起调用但无新增节点；`nodeIds` 为空；未经确认就未执行。

## 证据

- 来源：canonical/media-processing.skill.json（origin：内置）。
- 命令契约：`video.reverse`、`video.extractKeyframes`、`storyboard.createFromImages`、`video.separateAv`、`audio.separate`、`image.splitGrid`、`media.resetSize`、`layout.arrangeGrid`、`viewport.focusNodes`——已对照 tools/commands.json 校验。
- 局限：`video.reverse`、`video.separateAv`、`audio.separate` 三个命令在契约中只有说明，无属性、无返回字段、无风险级别，参数与结果细节未取证；抽帧数量与质量策略由 `options` 内部决定，未取证。
