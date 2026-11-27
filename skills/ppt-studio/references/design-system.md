# PPT 视觉设计系统实战手册（Design System）

本手册定义 `ppt-studio` 的 5 套内置主题、品牌色覆写（`theme.overrides`）、页面明暗节奏（`slides[].variant`）、字体字数护栏与图表配色规范。所有键名与 HEX 色值均与 `src/shared/ppt/themes.ts` 及 `src/shared/ppt/types.ts` 严格一致。

---

## 一、5 套内置主题（`theme.preset`）速查表

| `preset` ID | 中文定位 | 基调 | 背景 `bg` / 暗底 `darkBg` | 主色 `primary` / 强调色 `accent` | 浅强调 `accentSoft` / 卡片 `surface` | 图表色板 `chartPalette` | 最佳适用场景 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `editorial-light` | 极简杂志白 | 浅色 | `#F8F7F4` / `#14161A` | `#14161A` / `#C84B31` | `#F7E4DF` / `#FFFFFF` | `C84B31, 1F3A5F, D99B26, 2E7D6B, 6B7280, 8B5CF6` | 品牌叙事、年度报告、研究洞察、设计提案、文化消费 |
| `keynote-obsidian` | 暗黑科技发布会 | 深色（`isDark`） | `#0B0F17` / `#06090F` | `#F8FAFC` / `#3B82F6` | `#172A4D` / `#131A26` | `3B82F6, 22D3EE, A855F7, F59E0B, 10B981, F43F5E` | AI/硬件发布会、技术架构、游戏/影视概念、高冲击 Keynote |
| `executive-navy` | 高端商务深蓝 | 浅色 | `#F4F6FA` / `#0F213E` | `#0F213E` / `#1D4ED8` | `#DBEAFE` / `#FFFFFF` | `0F213E, 1D4ED8, 0EA5E9, D97706, 0D9488, 64748B` | 融资路演、董事会汇报、B2B 解决方案、咨询交付、财报复盘 |
| `architectural-warm` | 暖灰画册风 | 浅色 | `#F4EFE6` / `#231F1C` | `#2B241E` / `#9A5B2F` | `#EEDCCE` / `#FBF9F5` | `9A5B2F, 3D5A58, C48F47, 6E4F3A, 8E7C6B, 4B5563` | 建筑/空间设计、高端制造、生活方式、精品零售、文旅画册 |
| `studio-vivid` | 创意撞色工坊 | 浅色 | `#FAFAFC` / `#151324` | `#1B1633` / `#6D28D9` | `#EDE9FE` / `#FFFFFF` | `6D28D9, EC4899, 06B6D4, F59E0B, 10B981, 4F46E5` | 营销策划、创意比稿、社交增长、教育课程、年轻化产品 |

### 各主题辅助色明细（供自定义对比度校验）

- **`editorial-light`**：`surfaceAlt #F1EFEA` · `border #E2DED5` · `text #181A1F` · `mutedText #5E6470` · `scrimColor #111317`
- **`keynote-obsidian`**：`surfaceAlt #1A2436` · `border #26334A` · `text #F1F5F9` · `mutedText #94A3B8` · `scrimColor #05080F`
- **`executive-navy`**：`surfaceAlt #E8EEF7` · `border #D3DCEB` · `text #0F172A` · `mutedText #475569` · `scrimColor #0B182E`
- **`architectural-warm`**：`surfaceAlt #EAE1D3` · `border #D8CCBC` · `text #241E1A` · `mutedText #6B5E53` · `scrimColor #1C1714`
- **`studio-vivid`**：`surfaceAlt #F0EEFA` · `border #DFDBF2` · `text #1A162E` · `mutedText #5B5576` · `scrimColor #120E24`

### 选主题的 3 条快速决策规则

1. **看场景亮度**：大屏发布会 / 暗室演讲 / 发光科技视觉 → `keynote-obsidian`；会议室投影 / 需打印阅读 / 重数据表格 → 4 套浅色主题之一。
2. **看品牌情绪**：冷静理性 → `executive-navy`；文艺克制 → `editorial-light`；温润实体材质 → `architectural-warm`；活力创意 → `studio-vivid`。
3. **看参考图色温**：画布参考图若是暖木/米白/陶土，优先 `architectural-warm` 或 `editorial-light`；冷蓝/金属/赛博霓虹优先 `keynote-obsidian` 或 `executive-navy`。

---

## 二、品牌色覆写（`theme.overrides`）实战规范

当用户提供品牌 VI、Logo 或经 `canvas_analyze` 提取到品牌色时，不要推翻全部 token，**优先微调 2–4 个关键字段**即可实现强品牌感：

```json
"theme": {
  "preset": "editorial-light",
  "overrides": {
    "primary": "#162A2C",
    "accent": "#0F766E",
    "accentSoft": "#CCFBF1",
    "headingFont": "Microsoft YaHei UI",
    "bodyFont": "Microsoft YaHei UI"
  }
}
```

### 允许覆写的全部精确字段（`PptThemeOverrides`）

- **表面与边界**：`bg`（页面底色）、`surface`（主卡片底色）、`surfaceAlt`（次级卡片/表头交替底色）、`border`（细分割线/边框色）
- **品牌与强调**：`primary`（主标题/核心强调块）、`accent`（强调色，会自动排入 `chartPalette[0]`）、`accentSoft`（标签胶囊/柔和底色，需与 `accent` 同色相但大幅提亮或压暗）
- **文字**：`text`（正文主字色）、`mutedText`（眉标/注释/坐标轴辅助字色）
- **字体**：`headingFont`、`bodyFont`（默认均为 `Microsoft YaHei UI`，纯英文稿可选 `Segoe UI` / `Arial` / `Georgia`，中文稿建议保持系统预装字体如 `Microsoft YaHei UI`、`Source Han Sans SC`、`PingFang SC` 以防跨机缺字回退）

### 覆写避坑清单

1. **HEX 格式**：传 6 位十六进制色值（带或不带 `#` 均可，推荐带 `#` 如 `#0F766E`）；不要传 `rgb()` 或颜色英文名。
2. **联动明暗**：覆写 `bg` 时，编译器按相对亮度 `< 0.28` 自动判定暗色模式，并把未指定的 `text`/`mutedText` 切为反白；若自定义深色 `bg`，记得同步提供深色 `surface` / `surfaceAlt` / `border`，避免深底上出现刺眼白卡。
3. **成对改 `accent` + `accentSoft`**：改了 `accent` 后务必配一个低饱和度的 `accentSoft`（浅色主题约 10–15% 浓度，暗色主题为深色混色），否则标签与高亮列会不协调。

---

## 三、页面明暗节奏（`slides[].variant`）编排法

DeckSpec v2 支持每页独立声明 `variant: "light" | "dark" | "accent"`，用于制造类似 Apple Keynote / 顶级咨询报告的呼吸感，避免 12 页全白或全黑的视觉疲劳。

| 页面角色 | 浅色预设推荐 `variant` | 暗色预设（`keynote-obsidian`）推荐 `variant` | 视觉目的 |
| --- | --- | --- | --- |
| `cover` 封面 | `dark`（或有暗调大图时 `dark`） | 默认暗底（可省略或 `dark`） | 第一眼压住场子、形成仪式感 |
| `section` 章节过渡 | `dark` 或 `accent` | `accent` 或 `dark` | 明确章节切换、重置听众注意力 |
| `hero-visual` 大图震撼页 | `dark` | `dark` | 配合 `overlayOpacity` 压暗背景，白色大标题可读性极佳 |
| `quote-spotlight` 金句页 | `dark` 或 `accent` | `accent` 或 `light`（反转提亮） | 制造全套情绪高点 |
| 正文数据/表格/卡片页 | 省略（默认浅底） | 默认暗底；密集表格可偶用 `light` 提亮 | 保证长时间阅读的清晰度与低疲劳 |
| `closing` 尾页 | `dark` | `dark` | 与封面首尾呼应，收束全套气场 |

> **黄金比例**：10–12 页的浅色系文稿中，安排 **3–4 页深色/强调色锚点页**（封面 + 1–2 个章节/Hero/金句 + 尾页），其余保持干净浅底，整体高级感瞬间拉满。

---

## 四、版式节奏、留白与字数密度护栏

### 1. 视觉节奏护栏（编译器自动检查）
- **禁止连续 3 页使用相同 `layout`**（会触发 `RHYTHM_REPEAT` 警告）。
- 推荐交替公式：**大图震撼 → 结构化卡片 → 数据证据 → 对比/路径 → 图文呼吸**。例如：
  `cover` → `agenda` → `hero-visual` → `kpi-metrics` → `split-media` → `chart-insight` → `bento-grid` → `comparison` → `timeline` → `gallery-moodboard` → `quote-spotlight` → `closing`。

### 2. 字数密度护栏（防 `TEXT_DENSE` 压缩）
编译器会对 `title + subtitle + bullets + cards` 总字符数 **> 360 字** 的页面触发 `TEXT_DENSE` 警告并压缩字号。高质量演示稿应主动控制在护栏以下：

| 元素 | 推荐中文长度 | 推荐英文长度 | 写作技巧 |
| --- | --- | --- | --- |
| `eyebrow` 眉标 | 4–12 字（如 `02 / 市场格局`） | 2–4 words | 章节号 + 模块定位，拉出杂志排版层次 |
| `title` 标题 | 10–22 字（结论先行） | 5–10 words | 写**观点结论**而非干瘪名词（如用“AI 提效让交付周期缩短 62%”代替“项目效率分析”） |
| `subtitle` 副标题 | 18–45 字 | 10–20 words | 补充背景边界或时间范围，一行内收口 |
| `takeaway` 底部洞察条 | 18–40 字 | 10–18 words | 给数据页/表格页/对比页做一句话“So What”总结 |
| `bullets` 单条要点 | 15–35 字，每页 3–5 条 | 8–18 words | 用“短标签：具体事实”结构，避免一整段长句 |
| `cards[].body` 卡片正文 | 25–55 字 | 12–28 words | 3 卡可稍丰满，4–6 卡务必精炼至 2 行以内 |
| `notes` 演讲者备注 | 80–250 字 | 60–180 words | **把详细论据、案例口播与过渡语放进 `notes`**，解放画布留白！ |

### 3. 图表与数据视觉规范
- **系列配色**：未指定 `series[].color` 时自动按 `chartPalette` 顺序取色；需突出“我方/目标组”时，仅将主系列设为主题 `accent`，其余对比系列用中性灰（如 `#94A3B8` / `#CBD5E1`）。
- **数值与图例**：单系列图表设 `showLegend: false`、`showValue: true`，减少视觉噪音；多系列（2–4 组）开启 `showLegend: true`；饼图/环形图分类不超过 5 项，多余项合并为“其他”。
- **表格高亮**：`data-table` 善用 `highlightColumn`（0 起始列索引）标出推荐方案列或我方产品列，行控制在 3–7 行、列控制在 3–5 列。
