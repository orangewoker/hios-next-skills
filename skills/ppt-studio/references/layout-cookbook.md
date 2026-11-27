# PPT 14 种版式与 DeckSpec v2 编排圣经（Layout Cookbook）

本手册与 `src/shared/ppt/types.ts` 和 `src/shared/ppt/validate.ts` 完全对齐，提供 DeckSpec v2 完整骨架、14 种版式的精准选型、字段边界、配图绑定与可直接套用的 JSON 样例。

---

## 一、DeckSpec v2 顶层结构

```json
{
  "version": 2,
  "title": "演示文稿总标题（1–200字）",
  "subtitle": "可选副标题（≤300字）",
  "author": "主讲人或团队（≤120字）",
  "date": "2026 Q4（≤80字）",
  "aspectRatio": "16:9",
  "theme": {
    "preset": "editorial-light",
    "overrides": { "accent": "#C84B31", "accentSoft": "#F7E4DF" }
  },
  "artDirection": {
    "styleAnchor": "editorial architectural photography, warm daylight, matte plaster and brushed brass, clean negative space, no text",
    "colorMood": "warm ivory, deep charcoal, terracotta accent"
  },
  "slides": [ ]
}
```

### 全局约束与图片引用结构（`PptImageRef`）
- `slides` 数量：**1–40 页**；每页必填 `id`（如 `slide-1`）、`layout`、`title`。
- **图片引用格式**（用于 `slides[].images[]` 最多 4 张，或 `cards[].image` 单张）：
  ```json
  {
    "source": { "kind": "canvas-node", "nodeId": "node_abc123" },
    "fit": "cover",
    "caption": "可选图注（用于画廊/分栏页）",
    "overlayOpacity": 0.45
  }
  ```
  - 画布模式只用 `{ "kind": "canvas-node", "nodeId": "<真实ID>" }`
  - 独立 DSH 模式用 `{ "kind": "dsh-artifact", "artifactId": "<真实ID>" }`（或已有素材库 `{ "kind": "asset", "assetId": "<真实ID>" }`）
  - **禁止**传编造 ID，**禁止**手写 `inline` base64 串。
  - `fit`：`cover`（裁切铺满，适合摄影/氛围图）或 `contain`（完整留边，适合产品白底图、UI 截图、架构图、Logo）。
  - `overlayOpacity`：`0`–`0.85`，用于 `cover` / `hero-visual` / `closing` 等满版背景图压暗，确保前景文字高对比度（深图用 `0.35–0.5`，亮图用 `0.55–0.7`）。

---

## 二、14 种版式速查矩阵

| 版式 `layout` | 视觉角色 | 核心必填/推荐字段 | 配图建议（比例） | 避坑提示 |
| --- | --- | --- | --- | --- |
| `cover` | 封面定调 | `eyebrow`, `title`, `subtitle`, `images[0]`, `variant` | 0 或 1 张（`16:9`） | 副标题收口一行；有全幅图时设 `overlayOpacity: 0.45` |
| `agenda` | 目录/议程 | `eyebrow`, `title`, `steps` 或 `bullets` 或 `cards` | 无 | 3–5 个大章为佳，用 `steps` 带编号最有设计感 |
| `section` | 章节过场 | `eyebrow`, `title`, `subtitle`, `variant` | 0 或 1 张（`16:9`） | `variant: "dark"` 或 `"accent"` 切节奏，文字极简 |
| `hero-visual` | 大图震撼声明 | `eyebrow`, `title`, `subtitle`, `takeaway`, `images[0]` | **必配 1 张**（`16:9`） | 无图会触发 `MISSING_VISUAL` 降级；提示词须留字区 |
| `split-media` | 左图右文/左文右图 | `title`, `bullets`（或 `subtitle`）, `images[0]`, `mediaSide` | 1 张（`4:3` 或 `3:4`） | 相邻分栏页交替 `mediaSide: "right"` / `"left"` |
| `bento-grid` | 模块化网格卡片 | `title`, `cards`（2–6 张，支持 `tag`/`metric`/`image`） | 可选（嵌在 `cards[].image`） | 3 张或 4 张视觉最稳；6 张时每卡正文 ≤ 30 字 |
| `kpi-metrics` | 核心指标大字报 | `title`, `metrics`（2–4 个）, `takeaway` | 无 | `value` 极短（如 `62%`、`3.4x`），解读放 `detail` |
| `chart-insight` | 原生可编辑图表 + 洞察 | `title`, `chart`, `bullets`（2–4 条）, `takeaway` | 无 | **强校验**：`series[].values.length === categories.length` |
| `comparison` | 方案/竞品/前后对比 | `title`, `columns`（2–3 列，支持 `accent: true`）, `takeaway` | 无 | 仅给推荐列设 `accent: true`，每列 3–5 条对齐维度 |
| `timeline` | 里程碑/方法论步骤 | `title`, `steps`（2–5 步：`step`/`title`/`detail`）, `takeaway` | 无 | 4 步最舒展；`step` 用 `01`/`Q1`/`PHASE 1` 等短标 |
| `data-table` | 结构化数据矩阵 | `title`, `table`（`headers`, `rows`, `highlightColumn`）, `takeaway` | 无 | **强校验**：须有 2–8 列 `headers` 与 ≥1 行 `rows` |
| `gallery-moodboard` | 视觉画廊/案例墙 | `title`, `images`（2–4 张，配 `caption`）, `takeaway` | **必配 2–4 张**（`4:3` 或 `16:9`） | 无图触发 `MISSING_VISUAL`；适合产品多角度/情绪板 |
| `quote-spotlight` | 金句/客户证言聚焦 | `eyebrow`, `title`, `quote`（`text`, `attribution`）, `variant` | 0 或 1 张氛围图 | `quote.text` 控制在 18–55 字，掷地有声 |
| `closing` | 尾页行动号召 | `eyebrow`, `title`, `subtitle`, `images[0]`, `variant` | 0 或 1 张（`16:9`） | 放明确 CTA、联系方式或下一步，与封面首尾呼应 |

---

## 三、核心版式精选 JSON 范例

### 1. `cover`（封面页）
```json
{
  "id": "slide-1",
  "layout": "cover",
  "eyebrow": "2026 PRODUCT STRATEGY",
  "title": "重构下一代空间协作工作台",
  "subtitle": "从多模态创意生成到团队资产闭环的年度演进蓝图",
  "images": [{ "source": { "kind": "canvas-node", "nodeId": "img_cover_01" }, "fit": "cover", "overlayOpacity": 0.48 }],
  "variant": "dark",
  "notes": "开场用 30 秒点出本次汇报的核心问题：团队创意资产碎片化，我们将用三步完成闭环。"
}
```

### 2. `agenda`（议程页）
```json
{
  "id": "slide-2",
  "layout": "agenda",
  "eyebrow": "AGENDA",
  "title": "四步走完从洞察到落地的完整路径",
  "steps": [
    { "step": "01", "title": "行业拐点与用户痛点", "detail": "拆解当前多工具割裂造成的 38% 返工损耗" },
    { "step": "02", "title": "新一代工作台产品架构", "detail": "统一画布、智能体编排与原生文档导出" },
    { "step": "03", "title": "商业化验证与增长数据", "detail": "过去两个季度的留存、付费与标杆案例" },
    { "step": "04", "title": "Q4 里程碑与资源诉求", "detail": "研发排期、生态合作与预算分配" }
  ]
}
```

### 3. `section`（章节分隔页）与 `hero-visual`（大图声明页）
```json
{
  "id": "slide-3",
  "layout": "section",
  "eyebrow": "CHAPTER 01",
  "title": "为什么现在是最佳窗口期",
  "subtitle": "多模态模型成本下降 70%，工作流编排成为新壁垒",
  "variant": "dark"
}
```
```json
{
  "id": "slide-4",
  "layout": "hero-visual",
  "eyebrow": "01 / CORE VISION",
  "title": "一张无限画布，承载从灵感到交付的全链路",
  "subtitle": "素材盘点、AI 生成、团队评审与 PPTX 导出无缝衔接",
  "takeaway": "把平均 2.5 天的方案制作压缩至 25 分钟。",
  "images": [{ "source": { "kind": "canvas-node", "nodeId": "img_hero_02" }, "fit": "cover", "overlayOpacity": 0.52 }],
  "variant": "dark"
}
```

### 4. `split-media`（图文分栏页）
```json
{
  "id": "slide-5",
  "layout": "split-media",
  "eyebrow": "02 / WORKFLOW",
  "title": "画布素材直连生图节点，拒绝风格漂移",
  "bullets": [
    "统一视觉锚点：单次定义光影、材质与留白，整套配图如出自同一摄影棚",
    "主体一致性：绑定画布参考图节点，确保产品外观与品牌色零偏差",
    "单页可逆精修：任意替换某页配图或文案，保留其余版面不变"
  ],
  "takeaway": "让 AI 配图从“抽盲盒”升级为可控的工业级视觉产线。",
  "images": [{ "source": { "kind": "canvas-node", "nodeId": "img_split_03" }, "fit": "cover", "caption": "画布节点与 PPT 版面实时映射示意" }],
  "mediaSide": "right"
}
```

### 5. `bento-grid`（便当盒卡片页）
```json
{
  "id": "slide-6",
  "layout": "bento-grid",
  "eyebrow": "02 / CAPABILITIES",
  "title": "四大核心能力构成差异化护城河",
  "cards": [
    { "tag": "01", "title": "原生可编辑排版", "metric": "14 版式", "body": "文字、形状、图表与表格均为 PPTX 原生对象，导出后可直接二次微调。" },
    { "tag": "02", "title": "品牌主题系统", "metric": "5 主题", "body": "预设 5 套高定设计体系，并支持按客户 VI 精准覆写主强调色与字体。" },
    { "tag": "03", "title": "智能生图协同", "metric": "3–5 图", "body": "克制预算聚焦关键视觉页，按画幅批处理生成，兼顾速度与质感。" },
    { "tag": "04", "title": "增量局部精修", "metric": "秒级重编", "body": "读取既有 PPT 结构摘要，支持单页换版式、改数据与局部换图。" }
  ]
}
```

### 6. `kpi-metrics`（大数字 KPI 页）
```json
{
  "id": "slide-7",
  "layout": "kpi-metrics",
  "eyebrow": "03 / TRACTION",
  "title": "试点团队上线 60 天即实现效率跃升",
  "metrics": [
    { "value": "62%", "label": "方案交付提速", "delta": "+18% QoQ", "detail": "单份商业提案平均耗时从 18h 降至 6.8h" },
    { "value": "3.4x", "label": "视觉复用率", "delta": "行业均值 1.2x", "detail": "画布资产一键跨项目复用，减少重复外包" },
    { "value": "94%", "label": "导出可用率", "delta": "+27 pts", "detail": "客户评审前几乎无需在 PowerPoint 重排版" },
    { "value": "4.8/5", "label": "内部 NPS 评分", "delta": "N=126", "detail": "最受好评功能为原生图表与单页换图" }
  ],
  "takeaway": "数据来源于 2026 Q2–Q3 内部 6 个设计与售前团队实测样本。"
}
```

### 7. `chart-insight`（原生图表 + 洞察页）
```json
{
  "id": "slide-8",
  "layout": "chart-insight",
  "eyebrow": "03 / GROWTH",
  "title": "企业版 ARR 连续四个季度保持高速复利增长",
  "chart": {
    "type": "bar",
    "title": "季度 ARR 与活跃团队数（万元）",
    "categories": ["25 Q4", "26 Q1", "26 Q2", "26 Q3"],
    "series": [
      { "name": "企业版 ARR", "values": [120, 195, 310, 480] },
      { "name": "专业版 ARR", "values": [85, 110, 145, 190], "color": "#94A3B8" }
    ],
    "showLegend": true,
    "showValue": true
  },
  "bullets": [
    "企业版占比由 58% 提升至 72%，成为核心增长引擎",
    "Q3 推出画布协同导出后，大客户增购周期缩短一半",
    "净收入留存率（NDR）稳定在 128% 以上"
  ],
  "takeaway": "高客单价企业团队的协同刚需已验证，Q4 重点放大标杆复制。"
}
```
> 支持的 `chart.type`：`bar`（柱状对比）、`line`（趋势变化）、`area`（累计增长）、`doughnut`（占比结构）、`pie`（简单份额）。

### 8. `comparison`（多列对比页）与 `data-table`（结构化表格页）
```json
{
  "id": "slide-9",
  "layout": "comparison",
  "eyebrow": "03 / BENCHMARK",
  "title": "从传统手工排版到工坊协同的代际差异",
  "columns": [
    { "heading": "传统手工流程", "items": ["文案、找图、排版分散在 4 个软件", "网络素材画风割裂，难以对齐品牌色", "改一处数据需重截图表，返工极重"] },
    { "heading": "PPT 视觉工坊（推荐）", "accent": true, "items": ["画布一站式读取素材并提案确认", "统一 styleAnchor 批量生图，自带留白", "原生 PPTX 图表与文字，支持单页精修"] }
  ],
  "takeaway": "不只是更快的排版器，而是可控、可迭代的视觉生产系统。"
}
```
```json
{
  "id": "slide-10",
  "layout": "data-table",
  "eyebrow": "04 / PRICING & TIERS",
  "title": "三大版本能力矩阵与目标客群定位",
  "table": {
    "headers": ["能力维度", "个人版", "团队协作版", "企业私有版"],
    "rows": [
      ["原生 14 版式 & 5 主题", "支持", "支持 + 品牌色", "支持 + 定制模板"],
      ["画布协同批量生图", "标准队列", "优先并发", "独享算力/ComfyUI"],
      ["单页增量精修", "支持", "支持 + 版本回溯", "支持 + 权限审计"],
      ["部署方式", "云端 SaaS", "云端 SaaS", "本地 / 专有云"]
    ],
    "highlightColumn": 2
  },
  "takeaway": "团队协作版性价比最高，覆盖 80% 创意与咨询团队的核心诉求。"
}
```

### 9. `timeline`（时间轴）、`gallery-moodboard`（画廊）、`quote-spotlight`（金句）、`closing`（尾页）
```json
{
  "id": "slide-11",
  "layout": "timeline",
  "eyebrow": "04 / ROADMAP",
  "title": "未来 12 周关键交付里程碑",
  "steps": [
    { "step": "W1–W3", "title": "品牌主题库上线", "detail": "沉淀 10+ 行业品牌色模板与字体包" },
    { "step": "W4–W6", "title": "画布双向同步", "detail": "支持从现有 PPTX 反向拆解结构到画布" },
    { "step": "W7–W9", "title": "企业知识库接入", "detail": "自动检索历史财报与合规图库入稿" },
    { "step": "W10–W12", "title": "全量商业发布", "detail": "完成 20 家种子客户迁移与案例传播" }
  ]
}
```
```json
{
  "id": "slide-12",
  "layout": "gallery-moodboard",
  "eyebrow": "04 / VISUAL DIRECTION",
  "title": "核心场景视觉样张与氛围定调",
  "images": [
    { "source": { "kind": "canvas-node", "nodeId": "img_gal_1" }, "fit": "cover", "caption": "品牌主视觉：自然光建筑质感" },
    { "source": { "kind": "canvas-node", "nodeId": "img_gal_2" }, "fit": "cover", "caption": "产品细节：微距工艺与材质特写" },
    { "source": { "kind": "canvas-node", "nodeId": "img_gal_3" }, "fit": "cover", "caption": "空间体验：极简低饱和展示环境" }
  ]
}
```
```json
{
  "id": "slide-13",
  "layout": "quote-spotlight",
  "eyebrow": "CUSTOMER VOICE",
  "title": "来自标杆设计团队的真实反馈",
  "quote": {
    "text": "过去我们花两天找图拼版，现在二十分钟就能带着风格完全统一的可编辑提案走进客户会议室。",
    "attribution": "林致远 · 某头部品牌咨询机构执行创意总监"
  },
  "variant": "accent"
}
```
```json
{
  "id": "slide-14",
  "layout": "closing",
  "eyebrow": "NEXT STEPS",
  "title": "开启下一次高定演示创作",
  "subtitle": "联系我们获取试点席位 · studio@example.com · 随时可对任意单页发起精修",
  "images": [{ "source": { "kind": "canvas-node", "nodeId": "img_cover_01" }, "fit": "cover", "overlayOpacity": 0.6 }],
  "variant": "dark"
}
```

---

## 四、按总页数推荐的经典骨架配方

- **6–8 页快速路演 / 方案汇报**：`cover` → `hero-visual` → `kpi-metrics` → `split-media` → `chart-insight` → `bento-grid` → `timeline` → `closing`（只需 2–3 张图）
- **10–12 页完整商业提案 / 发布会**：`cover` → `agenda` → `section` → `hero-visual` → `kpi-metrics` → `split-media(right)` → `chart-insight` → `bento-grid` → `comparison` → `split-media(left)` → `timeline` → `closing`（3–5 张图）
- **品牌画册 / 设计提案（视觉驱动）**：`cover` → `quote-spotlight` → `hero-visual` → `gallery-moodboard` → `split-media(right)` → `split-media(left)` → `bento-grid` → `data-table` → `closing`（5–6 张图，善用画布已有产品图）
