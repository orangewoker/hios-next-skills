---
name: hios-drama-scene-director
description: HIOS-在三维舞台中安排人物站位、姿势和场景资产，用相机关键帧和时间线规划运镜。
metadata:
  title: HIOS-短剧三维舞台调度
  category: 影视分镜
  risk-level: safe
  origin: 短剧技能包
  applies-when:
  - user asks to build, arrange, or edit a 3D Stage scene
  - user describes people, poses, buildings, furniture, props, or camera motion in
    a scene
  - user asks for dancing characters or camera keyframes
  required-inputs:
  - a selected 3D Stage node or permission to create one
  - scene subject and approximate character count
  missing-input-questions:
  - Should the Agent replace the current 3D Stage contents or add to them?
  canvas-commands:
  - node.create
  - scene.catalog.search
  - scene.pose.list
  - scene.compose
  - scene.mannequin.setPose
  - scene.camera.addKeyframe
  - scene.camera.updateTimeline
  - viewport.focusNodes
  version: 1.0.0
  source: SHUO Canvas 技能复刻包：scene-director
---

本文的画布命令来自原始工作流。先核对当前宿主是否提供相应工具；缺少接口时只交付可用的方案或说明缺项，不报告已执行。

在已选中或新建的 3D Stage 节点上，先检索程序化资产目录、挑选人偶姿势，再用 `scene.compose` 一次合成整场（资产、人偶、环境模式、镜头），随后按需微调单个姿势与相机关键帧、改时间线，最后用 `viewport.focusNodes` 把舞台推到视野中央；产出是画布上一个能直接看到场景、人偶与镜头时间线的 3D Stage 节点。

## 何时使用

- 用户要搭建、增删或重排 3D 舞台场景，且画布上有 `panorama-scene` 类型节点被选中，或用户明说"新建一个 3D 舞台"。
- 用户描述场景里的人物、姿势、建筑、家具、道具或相机运动。
- 用户要跳舞角色、多人站位、镜头环绕/推拉/摇移等镜头关键帧。
- 用户要改已有舞台：换白天或夜晚、换资产、换人偶姿势、改时间线时长与帧率。

## 何时不要使用

- 只要一段文字分镜、剧情或提示词：交给文本创作类技能，不要动 3D 舞台。
- 只要一张图或一段视频成品：交给图像或视频生成类技能。
- 目标节点不是 3D Stage（例如普通图片节点），或用户没说任何场景主体：先问清，不要盲建。
- 用户要的是全景图或漫游图，不是可编辑舞台：不在本技能范围。

## 必需输入与缺失处理

必需输入：一个选中的 3D Stage 节点，或明确允许新建一个；场景主体与大致人物数量。
缺失时按顺序提问，先问这一句：`Should the Agent replace the current 3D Stage contents or add to them?`
- 没有舞台节点：问是否允许新建；允许则用 `node.create`，`type` 取 `panorama-scene`（该值在 `SUPPORTED_CREATE_TYPES` 内）。
- 没有主体或人数：问"这个舞台里有什么、几个人"，一条问清。
- 用户说"你决定"：`replaceExisting` 取 `false`（追加），`environmentMode` 取 `night`，直接执行。

## 风险与确认

`risk-level: safe`：本技能八个命令的契约风险级别都是 `safe`，不删节点、不改其他节点内容。
唯一需要先确认的是 `scene.compose` 的 `replaceExisting: true`——它会替换当前舞台的资产、人偶与镜头（写 `nodes` 与 `history`），撤销只能靠用户自己的撤销操作。执行前复述"将清空当前舞台内容并重建"，取得确认后一次执行完毕。
`scene.mannequin.setPose`、`scene.camera.addKeyframe` 属于就地修改，同一姿势或同一关键帧不要来回改多次；一次给准参数。

## 执行步骤

1. 定位或新建舞台：`node.create`，必填 `type: "panorama-scene"`，可选 `name`、`x`、`y`（`placement` 默认 `viewport-center-sequence`）→ 返回 `nodeId`、`node`。已有舞台则用当前选择，记下 `nodeId`。
2. 检索资产：`scene.catalog.search`，`query` 写主体（如 street lamp），`category` 默认 `all`，`limit` 默认 30 → 契约未声明返回字段，从实际候选里记下要用的 `assetId`。
3. 挑姿势：`scene.pose.list`，`query`（如 dance）与 `category` 过滤 → 从候选里记下 `poseId`；只要站姿可跳过。
4. 合成整场：`scene.compose`，`nodeId` 指向舞台；资产侧给 `assets` 或 `assetId`、`query`、`category`，加 `variantIndex`、`scale`、`colorKey`；人群侧给 `mannequins`、`gender`、`genderPattern`、`count`、`poseId` 或 `poseQuery`、`spacing`、`colorKeys`；环境 `environmentMode` 默认 `night`；`replaceExisting` 默认 `false`。
5. 同一调用可带镜头：`cameraMotion` 或 `preset`（`orbit`/`dolly-in`/`pan-left`/`pan-right`/`crane-up`/`static`）、`distance`、`height`、`duration`、`fps`、`loop`、`keyframes`（`easing` 取 `linear`/`ease-in`/`ease-out`/`ease-in-out`）。
6. 微调单人：`scene.mannequin.setPose`，必填 `mannequinId`，配 `nodeId` 与 `poseId`，或给 `bonePose`/`customPose`。
7. 补镜头：`scene.camera.addKeyframe`，`nodeId` 加 `keyframe` 对象（契约里出现的字段是 `id`、`time`、`fov`、`easing`）；整体改时长、帧率、循环或当前时间用 `scene.camera.updateTimeline` 的 `timeline` / `patch`。
8. 聚焦：`viewport.focusNodes`，`ids` 取舞台 `nodeId`，`padding` 默认 80，`durationMs` 默认 800 → 返回 `ids`、`focused`。

## 失败与回退

- 六个 `scene.*` 命令的 returnFields 与 `errorCodes` 在契约里都为空：没有结构化回执。每步之后以画布可见状态（资产是否出现、人偶数量、时间线是否有关键帧）判断成败；看不到变化就停手，把已执行参数回报用户，不要连续重放 `scene.compose`。
- 资产检索无结果：换同义 `query` 或放宽 `category`；仍无则用 `scene.compose` 的 `query` 直接合成，或告知用户目录里没有该资产。
- 姿势清单为空或 `poseId` 不被接受：退回 `scene.pose.list` 的候选，或改用 `bonePose` 自定义骨骼角度。
- `node.create` 失败（`type` 不在 `SUPPORTED_CREATE_TYPES`）：报出实际 `type`，改回 `panorama-scene` 后重试一次。
- `replaceExisting: true` 已执行且结果不对：只报告，不再执行替换；是否重建由用户决定。
- 目标环境缺少某个场景命令（未装 panorama 场景模块）：此环境不支持，需明确告知用户，不要用别的节点伪造 3D 舞台外观。

## 完成判据

- `node.create` 返回 `nodeId`；`viewport.focusNodes` 返回的 `ids` 含该节点且 `focused` 为真。
- 画布上可直接看到：指定资产在场、人偶数量与姿势符合要求、环境模式为 day 或 night、时间线有关键帧且时长大于零。
- `scene.mannequin.setPose` 后指定 `mannequinId` 的姿态可见改变。
- 不得声称成功：`scene.compose` 调用后舞台无可视变化；只检索到候选却没合成；`replaceExisting: true` 未经确认；目标环境缺命令却声称已搭建。

## 证据

1. 来源：canonical/scene-director.skill（origin `内置`，对应 builtin）。
2. 命令契约：`node.create`、`scene.catalog.search`、`scene.pose.list`、`scene.compose`、`scene.mannequin.setPose`、`scene.camera.addKeyframe`、`scene.camera.updateTimeline`、`viewport.focusNodes`；已对照 tools/commands.json 校验，8 个 id 全部命中，参数名均取自各命令的 properties / required。
3. 局限：六个 `scene.*` 命令的返回字段与失败码在契约中为空；`keyframe`、`timeline`、`patch`、`bonePose`、`customPose` 是自由对象，内部字段只写了契约中出现的 `id`/`time`/`fov`/`easing`；`panorama-scene` 作为 3D 舞台的新建类型来自 `SUPPORTED_CREATE_TYPES` 枚举集推断，未逐项验证其构造行为。
