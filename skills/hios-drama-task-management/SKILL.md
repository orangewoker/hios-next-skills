---
name: hios-drama-task-management
description: HIOS-查询已有生成任务的状态、定位结果，按需确认重试或取消，避免重复提交。
metadata:
  title: HIOS-短剧生成任务管理
  category: 影视分镜
  risk-level: confirm
  origin: 短剧技能包
  applies-when:
  - user wants to focus a generation task result on the canvas
  - user asks to retry a failed generation task or continue from a task result
  required-inputs:
  - task id or target canvas node id
  missing-input-questions:
  - Which task or result node should be focused?
  - Which generation node should be retried?
  canvas-commands:
  - task.focusResult
  - task.retry
  - generation.getStatus
  - generation.cancel
  - viewport.focusNodes
  version: 1.0.0
  source: SHUO Canvas 技能复刻包：task-management
---

本文的画布命令来自原始工作流。先核对当前宿主是否提供相应工具；缺少接口时只交付可用的方案或说明缺项，不报告已执行。

用 `generation.getStatus` 先确认某个生成节点的真实状态，再用 `task.focusResult` 把该任务的结果节点聚焦到视口；确属失败且用户同意后用 `task.retry` 重试，要中止则用 `generation.cancel`；产出是视口焦点变化加上 `status`、`taskId`、`focused` 等回执，绝不并行重复提交同一任务。

## 何时使用

- 用户说"这次生成的结果在哪""把结果给我看""聚焦到这个结果"。
- 生成失败或状态不明，用户要求"重试""再跑一次""是不是还在生成"。
- 用户要给了一个任务 id 或结果节点 id 并要求定位。
- 用户要中止正在跑的生成。

## 何时不要使用

- 要新建生成节点、改提示词或模型参数、批量提交多个节点：属于生成类技能。
- 要删除节点或清理画布：本技能不含删除命令，不代劳。
- 要"恢复（resume）"已暂停的任务：该命令不在本技能白名单，此环境不支持，需明确告知用户。
- 用户只在问"哪个模型好用"这类概念问题，没有具体任务或节点。

## 必需输入与缺失处理

必需输入：task id 或目标画布节点 id，二者至少一个。
缺失时按顺序提问：先问 `Which task or result node should be focused?`，再问 `Which generation node should be retried?`。
- 用户只说"那个视频"：先在画布当前选择里确认唯一节点，取不到就请用户点选。
- 用户说"你决定"：以当前选择为目标（`task.focusResult` 与 `task.retry` 都支持选择回退），并在回复里报出实际使用的节点 id。
- 一次只问阻塞当前动作的那一项，不要同时抛出两个问题。

## 风险与确认

`risk-level: confirm`。三条命令必须分开对待：
- `task.retry` 契约风险 `confirm`：会在原节点上重新提交生成、写 `generationTasks`，可能产生费用并覆盖现有结果。执行前必须复述"将重新提交这个节点，可能覆盖当前结果"，得到肯定答复后只调用一次。
- `generation.cancel` 契约风险 `confirm`：会中止进行中的生成，未完成的部分不会保留。
- `task.focusResult`、`generation.getStatus`、`viewport.focusNodes` 契约风险 `safe`：可以先做，用来判断要不要重试。
确认前的任何写入动作都不得执行；确认后一次执行完毕，不重复提交、不链式重试。

## 执行步骤

1. `generation.getStatus`，必填 `nodeId` → 返回 `nodeId`、`status`、`source`。先拿状态再决策：`status` 命中 `GENERATION_FAILURE_STATUSES`（failed、fail、error、cancelled、canceled）才考虑重试。
2. 聚焦结果：`task.focusResult`，给 `taskId`，或给 `nodeId` / `targetNodeId` / `resultNodeId`，或给 `ids`；`padding` 默认 80、`durationMs` 默认 800 → 返回 `taskId`、`nodeIds`、`focused`。同时会写 `viewport`。
3. 只需要平移视野时用 `viewport.focusNodes`，给 `ids` 或 `nodeId`，`padding` 默认 80、`durationMs` 默认 800 → 返回 `ids`、`focused`。它不认任务 id，任务结果定位优先用步骤 2。
4. 重试（先确认）：`task.retry`，给 `taskId` 或 `nodeId` / `targetNodeId` / `resultNodeId`，可选 `options` → 返回 `nodeId`、`targetNodeId`、`status`、`taskId`、`value`。一次只提交一个目标节点。
5. 取消（先确认）：`generation.cancel`，必填 `nodeId`，可选 `options` → 返回 `nodeId`、`value`、`source`。
6. 动作完成后用第 1 步再查一次 `generation.getStatus`，把新 `status` 与新 `taskId` 报给用户。

## 失败与回退

- `task.retry` 返回 `AMBIGUOUS_TASK_TARGET`（提示 "task.retry requires exactly one target node."）：目标不唯一。立刻停手，列出候选让用户选定一个，再单独调一次；禁止循环重提。
- `task.focusResult` 返回 `VIEWPORT_FOCUS_UNAVAILABLE`（提示 "task.focusResult requires a viewport focus service."）：此环境没有视口聚焦服务。改用 `viewport.focusNodes`；仍不行则如实告知"结果已存在但无法自动聚焦"。
- `generation.getStatus` 报节点不存在或无运行时：说明该节点不是生成节点或任务已被清理，不要重试。
- `generation.cancel` 后 `value` 未变化：任务可能已结束，再查一次 `generation.getStatus` 确认后回报，不重复取消。
- 状态长时间停在运行中：只报告状态，建议等待或取消；不要用 `task.retry` 顶上去，会造成并行提交。
- 用户要求恢复已暂停任务：本技能白名单无对应命令，此环境不支持，需明确告知并建议在画布上手动恢复。

## 完成判据

- 聚焦：`task.focusResult` 或 `viewport.focusNodes` 的 `focused` 为真，`nodeIds` / `ids` 含目标节点。
- 重试：`task.retry` 返回新的 `taskId`，且随后 `generation.getStatus` 的 `status` 不再处于失败态。
- 取消：`generation.cancel` 返回目标 `nodeId`，随后 `generation.getStatus` 的 `status` 不再处于运行中。
- 不得声称成功：只拿到 `nodeId` 没拿到 `focused` 就说已聚焦；`status` 仍是失败态却说已修好；出现 `AMBIGUOUS_TASK_TARGET` 后说不清实际提交了几次。

## 证据

1. 来源：canonical/task-management.skill（origin `内置`，对应 builtin）。
2. 命令契约：`task.focusResult`、`task.retry`、`generation.getStatus`、`generation.cancel`、`viewport.focusNodes`；已对照 tools/commands.json 校验，5 个 id 全部命中，参数名与失败码 `AMBIGUOUS_TASK_TARGET`、`VIEWPORT_FOCUS_UNAVAILABLE` 均取自契约。
3. 局限：`options` 是自由对象，其字段、去重与计费语义未取证；`status` 的完整取值集合只取证到失败枚举 `GENERATION_FAILURE_STATUSES`；确认界面的实际交互未取证；恢复（resume）命令未列入本技能白名单，故按不支持处理。
