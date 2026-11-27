# PPT 配图视觉导演与提示词手册（Visual Prompting）

高级演示文稿与“AI 贴图感 PPT”的本质区别只有三点：**全套画风统一、精准留白让位给排版、预算克制只打关键帧**。本手册规范 `artDirection.styleAnchor` 编写、各版式构图比例、无文字负向约束与画布批处理调用范式。

---

## 一、预算克制原则：哪些页该生图，哪些页不该生图

一份 10–12 页的专业 PPT，**不要每页都配 AI 图**。整套文稿通常只需 **3–5 张** 高质量配图（若画布已有高质产品图/实拍图，应优先复用并进一步削减新生成数量）：

- **高优先级（必配或强推荐）**：
  1. `cover` 封面主视觉（`16:9`）—— 决定整套文稿第一眼质感，亦可复用至 `closing` 尾页（调高 `overlayOpacity`）节省一张配图。
  2. `hero-visual` 声明震撼页（`16:9`）—— 整套文稿的情绪高潮与视觉锚点。
  3. `split-media` 核心产品/场景分栏页（`4:3` 或 `3:4`）—— 1–2 页即可，与纯数据页交错呼吸。
  4. `gallery-moodboard` 情绪板/案例墙（`4:3` 或 `16:9`）—— 优先复用画布已有素材，缺口再补生。
- **不建议生图**：`agenda`、`kpi-metrics`、`chart-insight`、`comparison`、`timeline`、`data-table`（原生排版、数字和图表本身就是视觉主角，强加插画反而显廉价）。

---

## 二、统一画风锚点（`artDirection.styleAnchor`）

在调用生图工具前，必须先为整套文稿锁定唯一一段 `styleAnchor`（英文描述稳定性最高），包含 **媒介质感 + 光影方向 + 色彩情绪 + 镜头景别 + 清洁留白约束** 五要素。

### 与 5 套预设主题匹配的 `styleAnchor` 黄金模板

1. **配 `editorial-light`（极简杂志白）**
   > `editorial architectural photography, soft diffused morning daylight, warm alabaster stone and matte paper texture, subtle terracotta accent, Leica medium format clean composition, generous negative space, ultra-minimalist, no text, no letters, no watermark, no UI`
2. **配 `keynote-obsidian`（暗黑科技发布会）**
   > `cinematic dark-mode keynote product render, deep obsidian void background, sculpted volumetric rim lighting in electric cobalt blue and cyan glow, anodized matte aluminum and smoked glass surfaces, sleek futuristic minimalism, wide dark negative space for typography, no text, no logos, no HUD numbers`
3. **配 `executive-navy`（高端商务深蓝）**
   > `refined corporate editorial photography, cool architectural daylight, deep midnight navy and crisp silver-glass tones, clean geometric reflections, shallow depth of field, composed executive aesthetic, calm open negative space, no text, no charts, no watermark`
4. **配 `architectural-warm`（暖灰画册风）**
   > `tactile Kinfolk-style interior and object photography, golden late-afternoon window shadows, travertine stone, brushed bronze and raw linen palette, muted warm sand and espresso tones, calm gallery composition with open blank area, no text, no typography, no watermark`
5. **配 `studio-vivid`（创意撞色工坊）**
   > `modern tactile 3D studio art direction, matte clay and frosted acrylic forms, soft global illumination, clean pearl-white backdrop with controlled electric violet and coral accents, playful geometric minimalism, clean uncluttered margins, no text, no letters, no symbols`

---

## 三、按版式定制画幅比例与构图留白（防文字压主体）

AI 配图如果把主体塞满正中央，放到 PPT 里一定会与标题打架。编写单张配图提示词时，必须按目标版式指定**比例**与**负空间方向**：

| 目标版式 | 推荐 `ratio` | 构图与负空间指令（写入单图 `variant.request`） | `fit` 与 `overlayOpacity` |
| --- | --- | --- | --- |
| `cover` 封面（暗底压字） | `16:9` | `subject anchored on the right third, left 55% clean dark shadowed negative space for headline typography, calm atmospheric gradient` | `fit: "cover"`, `overlayOpacity: 0.45` |
| `hero-visual` 大图声明 | `16:9` | `dramatic wide cinematic framing, focal subject in lower-right or upper-right third, uncluttered low-contrast dark area on the left for title overlay` | `fit: "cover"`, `overlayOpacity: 0.50` |
| `section` 章节页（可选） | `16:9` | `ultra-minimal abstract macro texture, subtle light beam across dark matte surface, zero busy details, calm background` | `fit: "cover"`, `overlayOpacity: 0.55` |
| `split-media`（`mediaSide: "right"`） | `4:3` 或 `3:4` | `balanced vertical-friendly framing, focal subject centered with breathing margin around edges, clean neutral background` | `fit: "cover"`（产品白底图用 `contain`） |
| `split-media`（`mediaSide: "left"`） | `4:3` 或 `3:4` | `clean editorial framing facing slightly toward the right to lead the eye into the copy column, uncluttered edges` | `fit: "cover"` |
| `gallery-moodboard` 画廊墙 | `4:3`（3–4 张同比例） | `consistent camera distance and lighting across all frames, clean focal detail, cohesive color grading` | `fit: "cover"` |
| `bento-grid` 卡片插图 | `16:9` 或 `4:3` | `simple iconic single object centered on clean tonal studio surface, zero background clutter` | `fit: "cover"` |

---

## 四、画布批处理调用范式（防触碰 16 步上限）

在画布右侧模式下，**禁止每生成 1 张图调 1 次 `canvas_create_image_workflow`**。应当按 `ratio` 分组，把同比例的配图合并为 **1–2 次批处理调用**：

### 示例 A：一次生成 2 张 `16:9` 大图（封面 + Hero）

```json
{
  "request": "cinematic dark-mode keynote product render, deep obsidian background, volumetric cobalt blue rim light, smoked glass and brushed aluminum, wide dark negative space on the left for typography, strictly no text, no letters, no logos, no UI overlays, no watermark",
  "ratio": "16:9",
  "quality": "2K",
  "count": 2,
  "variants": [
    {
      "title": "PPT封面-空间协作工作台主视觉",
      "request": "minimalist floating translucent glass canvas layers hovering on the right third of frame, subtle cobalt light rays connecting abstract modular cards, left 55% pure quiet obsidian darkness"
    },
    {
      "title": "PPT第4页-全链路工作流概念Hero",
      "request": "sculptural dark metallic bridge formed by three glowing light streams converging into a luminous prism on the right side, sleek dramatic angle, open dark left area"
    }
  ]
}
```

### 示例 B：一次生成 2 张 `4:3` 配图并绑定画布参考图（主体一致）

当用户画布中已有产品图/角色图（如 `node_prod_01`），必须传 `referenceNodeIds` + `useReferences: true` 走图生图/编辑链路，禁止丢掉参考图退化为纯文生图：

```json
{
  "request": "keep the exact product silhouette, material finish and brand color from the reference image; tactile architectural studio photography, warm daylight, travertine stone surface, calm negative space, strictly no text, no watermark",
  "ratio": "4:3",
  "quality": "2K",
  "count": 2,
  "referenceNodeIds": ["node_prod_01"],
  "useReferences": true,
  "variants": [
    {
      "title": "PPT第5页-产品桌面使用场景",
      "request": "product placed naturally on a minimalist travertine studio desk beside soft afternoon window shadows, three-quarter editorial angle, clean uncluttered edges"
    },
    {
      "title": "PPT第10页-产品工艺微距特写",
      "request": "macro close-up highlighting the brushed metal edge and matte surface finish of the exact same product, shallow depth of field, warm gallery lighting"
    }
  ]
}
```

---

## 五、质量避坑与无文字铁律

1. **绝不让生图模型画文字或数据图**：任何需要文字、数字、坐标轴、流程框的内容，一律交由 DeckSpec v2 的原生 `title` / `bullets` / `kpi-metrics` / `chart-insight` / `timeline` / `data-table` 渲染；生图提示词末尾固定追加 `no text, no letters, no numbers, no watermark, no UI`。
2. **明确区分“画中内容”与“生成数量”**：`count` 是输出图片张数，必须与 `variants.length` 完全一致；绝不把画面里的物体数写成 `count`。
3. **画布指定节点优先复用**：如果用户已 @ 或选中画布上的 `generate` / `workflow` 节点，必须通过 `canvas_apply_operations` 更新该节点提示词并 `run_node`，不要另起 `canvas_create_image_workflow`。
4. **独立 DSH 模式一致性技巧**：独立模式下调用 `generate_image` 逐张生成时，把同一段 `styleAnchor` 原样拼在每张 prompt 头部，再拼接单页构图描述；每成功一张立刻 `save_artifact` 并记录 `artifactId` 与目标页码映射表，便于 `ppt_build` 精准绑定。
