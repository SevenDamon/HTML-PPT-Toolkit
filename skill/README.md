# HTML PPT Author 使用说明

## 页面背景（0.18.3）

打开页面管理，单击缩略图选中目标页，再点“纯色背景”的色块或选择本地图片。选“填满画布”会铺满并可能裁边；选“完整显示”会保留整张图并可能留边。16:9 推荐 1920 × 1080 或 3840 × 2160。双击缩略图进入目标页，修改后保存/导出 HTML；只作用于选中页。

更换背景会覆盖原背景和检测到的整页伪元素背景层，不会移除页面里的内容图片或卡片。支持撤回/重做，“恢复原背景”回到首次自定义前的背景，导出重开仍可恢复。自定义背景会内嵌图片；文字颜色需按需要调整。

## 动画操作（0.18.0）

- 删除动画：选中元素，或开启“选择整个模块”后选中卡片，点击动画组 `⊘`“删除动画”。支持多选批量删除，所选模块内的逐项动画也会清除，内容直接显示；可撤回/重做。
- 同时出现：点击动画组 `⇉`，会开启模块多选；依次点击需要一起出现的模块，再点击 `⇉` 确认。也可以先用 Ctrl＋单击（macOS：Cmd）多选元素，再点 `⇉`。悬停提示“同时出现”，同组共用一个顺序，一次翻页一起出现。
- 前后步骤（0.18.1）：右/下/PageDown/空格/Enter 前进一步；左/上/PageUp 撤回一步，同步出现组整体撤回。仅在步骤到达边界后翻页，返回上一页时显示其最终状态，再按后退可逐项撤回。普通按住方向键产生的自动重复不会连续跳步。
- 拆开同步组：点击“拆为逐项出现”，再调整每项顺序。修改保存在导出的 HTML 中；PDF 和 PPTX 不包含网页动画。

`html-ppt-author` 是一套面向可编辑 HTML 演示稿的 Codex Skill。它不负责替代视觉设计，而是确保 HTML PPT 能够继续编辑、稳定翻页、保存草稿、导出新版 HTML，并按需接入 PDF/PPTX 工作台。

统一发布地址：<https://github.com/SevenDamon/HTML-PPT-Toolkit/tree/main/skill-package/html-ppt-author>

## 安装

克隆统一仓库，然后把生成包中整个 `html-ppt-author/` 目录复制到 Codex Skills 目录。不要只复制 `SKILL.md` 或 `skill/` 源文档，因为编辑器、检查器和兼容协议都在配套目录中。其他 Agent 平台请按平台的 Skill 安装方式导入完整目录。

```powershell
git clone https://github.com/SevenDamon/HTML-PPT-Toolkit.git
New-Item -ItemType Directory -Force "$env:USERPROFILE\.codex\skills" | Out-Null
Copy-Item -Recurse -Force ".\HTML-PPT-Toolkit\skill-package\html-ppt-author" "$env:USERPROFILE\.codex\skills\html-ppt-author"
```

安装后重启 Codex，或让客户端重新加载 Skills。完整工具包、Windows 启动器与本地导出工作台位于 <https://github.com/SevenDamon/HTML-PPT-Toolkit>。

## Skill 与工具箱的分工

Skill + Agent 负责新建 PPT 或适配旧 HTML，使用共享编辑器并验证结构。工具箱第一项“快速接入编辑器”只做规则自动接入，生成 Lite；第二项“打开课件 · 保存与导出”打开已有编辑器的 Lite/Full 文件，启用 Full 保存及导出服务，不重复注入工具栏。第三项“获取 Skill”打开 GitHub 安装说明。

Lite 可直接在浏览器编辑和导出新版 HTML；源文件写回、PDF/PPTX 通过工具箱第二项使用。覆盖源文件前自动备份。仅打开工作台不改变磁盘文件，保存后保留 Full 配置。没有编辑器的网页应先用第一项或由 Agent 适配。

编辑器核心只在 html-ppt-toolkit/editor 维护，Skill 分发包由构建脚本生成。构建并同步 Skill 属于开发维护，不是日常工具箱功能。

## 与视觉设计 Skill 的正确配合顺序

`frontend-design` 和 `html-ppt-author` 可以在同一个任务中使用，但执行有明确先后：

1. `html-ppt-author` 先规定兼容结构，包括幻灯片 DOM、可编辑元素、翻页接口和动画标记。
2. `frontend-design` 在这些约束内完成版式、字体、配色和页面视觉。
3. `html-ppt-author` 最后安装 Lite 或 Full 工具栏，并运行兼容性检查。

```text
PPT 大纲与逐字稿
        ↓
html-ppt-author：确定可编辑结构
        ↓
frontend-design：完成视觉设计和 HTML 页面
        ↓
html-ppt-author：安装工具栏、检查和验收
        ↓
浏览器人工微调并导出新版 HTML
```

不要先让设计 Skill 完全自由地生成最终 HTML，再临时要求增加编辑功能。整页 Canvas、文字转图片、复杂 SVG 或封闭 iframe 可能导致页面只能观看，无法真正编辑。

## 快速开始：先说清楚目标

不要只说“调用 `html-ppt-author` 修改这个文件”。“修改”可能指内容调整、版式重做、结构修复、兼容性检查或安装编辑器，Agent 无法安全推断，因而会继续追问。

初始提示词至少应说明：

1. 要检查、升级还是修改内容。
2. 使用 Lite 还是 Full；没有 PDF/PPTX 需求时选 Lite。
3. 哪些内容和视觉必须保持不变。
4. 是否覆盖原文件；建议始终输出新文件。
5. 是否要求兼容性检查和浏览器实测。

## 可直接复制的初始提示词

将示例中的 `文件路径` 替换为实际 HTML 路径。

### 1. 已有 HTML 升级为 Lite 可编辑版

这是最常用的调用方式：

> 调用 `html-ppt-author` Skill，把 `文件路径` 升级为 Lite 可编辑版。保持原有内容、页序、视觉和动画不变，不覆盖原文件，输出一份新的 HTML。支持文字编辑、添加文字、图片替换、拖动缩放、删除元素、动画顺序调整、撤回重做、浏览器草稿和导出新版 HTML。完成后运行兼容性检查并进行浏览器测试。除非发现无法安全处理的结构性问题，否则直接执行，不需要再次确认需求。

Lite 不包含工具栏中的“页面整理”分组，也不会提供修改网页标题、专注显示或点选隐藏页面元素等页面级工具。

### 2. 只检查，不修改文件

> 调用 `html-ppt-author` 检查 `文件路径` 的页面结构、翻页笔兼容性、动画结构和可编辑性。只输出检查报告，不修改任何文件。

### 3. 已有 HTML 升级为 Full 可编辑版

> 调用 `html-ppt-author` Skill，把 `文件路径` 升级为 Full 可编辑版。保持原有内容、页序和视觉不变，不覆盖原文件。除网页编辑能力外，接入保存源 HTML、导出 PDF 和可编辑 PPTX 功能。完成后运行兼容性检查，并通过本地 HTML PPT 工作台实际测试保存和导出。除非存在结构性阻碍，否则直接执行。

Full 依赖本地工作台。如果目标电脑没有工作台，只安装工具栏并不能凭空获得 PDF/PPTX 后端能力。

### 4. 修改指定内容后安装编辑器

必须列出具体修改项：

> 调用 `html-ppt-author` 修改 `文件路径`：第一，交换第4页和第5页；第二，把第8页标题改为“这里填写新标题”；第三，其他内容和视觉保持不变；第四，最后安装 Lite 编辑器。输出新文件，不覆盖原文件，并完成兼容性检查和浏览器测试。

### 5. 从 PPT 大纲制作新的 HTML

在同一个任务中指定 `html-ppt-author` 和 `frontend-design`：

> 请先读取 `html-ppt-author` 的兼容协议，确定可编辑的幻灯片结构，再使用 `frontend-design` 根据 PPT 大纲设计并制作 HTML PPT。制作时遵守文字、图片、拖动、保护元素、翻页和动画标记要求。页面完成后继续使用 `html-ppt-author` 安装 Lite 工具栏，运行兼容性检查并进行浏览器测试。

需要 Full 时，把最后一句改为：

> 页面完成后安装 Full 工具栏，并通过本地 HTML PPT 工作台测试保存源 HTML、导出 PDF 和可编辑 PPTX。

## Agent 的实际执行步骤

收到明确指令后，Agent 应依次完成：

1. 读取项目规则、兼容协议，以及需要时的 Lite/Full 配置说明。
2. 检查目标 HTML，识别标准幻灯片或 iframe 模板结构。
3. 确认稳定页 ID、16:9 画布、翻页接口和翻页笔按键。
4. 标记可编辑文字、可替换图片、可拖动元素、动画元素和保护元素。
5. 修复必要的兼容性问题，但不擅自改变未授权的内容和视觉。
6. 安装指定的 Lite 或 Full 工具栏，并输出新文件。
7. 运行兼容性检查。
8. 在浏览器中测试翻页、编辑、添加文字、拖动和动画顺序等基本操作。
9. Full 模式还要通过本地工作台实际测试写回、PDF 和 PPTX。
10. 返回输出文件、检查结果和仍存在的限制。

## Lite 与 Full

### Lite

适合大多数 HTML PPT：

- 编辑和添加文字
- 调整字号与颜色
- 替换图片
- 移动、缩放和删除元素
- 设置逐步出现及出现顺序
- 撤回与重做
- 保存浏览器草稿
- 导出仍可编辑的新版 HTML

Lite 不包含“页面整理”工具栏分组。

### Full

包含 Lite 的全部能力，另外提供：

- 页面整理工具
- 写回源 HTML
- 导出 PDF
- 导出可编辑 PPTX
- 在适用的 iframe 课件中导出保真图片版 PPTX

Full 的写回、PDF 和 PPTX 功能需要配套的本地工作台。直接以 `file://` 打开 HTML 时，浏览器不能自行完成这些操作。

## Wise PPT 页面

对于声明 `data-runtime="wise-ppt-deck"`、使用横向 `#track` 翻页的 HTML，Skill 会保留原有 Wise 运行时，并安装命名空间隔离的工具栏。工作台导出时会在临时快照中规范化页面结构，因此不要求源文件改成普通的 `.slide.active` 模型。复杂 SVG 在可编辑 PPTX 中仍可能栅格化；需要视觉一致时使用保真图片版 PPTX。

## 安装工具栏

```powershell
node scripts/install-editor.mjs input.html output.html --profile lite
node scripts/install-editor.mjs input.html output.html --profile full
```

如果没有指定配置档，默认使用 Lite。重复安装可以切换配置档，不需要重做 PPT 内容。

## 兼容性检查

```powershell
node scripts/check-deck.mjs output.html --profile lite
node scripts/check-deck.mjs output.html --profile full
```

检查通过只代表结构和配置符合要求。Full 模式的 PDF/PPTX 仍应在本地工作台中进行实际导出测试。

## 复制元素和模块

共享编辑器也支持复制元素及样式：先选中文字框、图片、图形或整个模块，再用工具栏的复制/粘贴，或 `Ctrl+C / Ctrl+V`；`Ctrl+D` 可直接复制出副本。多选可一起复制，并支持在同一课件内跨页粘贴。选中具体文字时保留普通文字复制。副本可继续编辑、撤回和导出。

## 迁移到其他 Agent

迁移时复制整个 `html-ppt-author` 目录，不要只复制 `SKILL.md`：

```text
html-ppt-author/
├─ SKILL.md
├─ README.md
├─ agents/
├─ assets/
├─ references/
└─ scripts/
```

其他支持 Codex Skill 规范的 Agent 可以直接加载。普通 Agent 即使不支持自动调用 Skill，也可以读取 `SKILL.md`、兼容协议和脚本后按相同流程执行。Lite 最容易迁移；Full 还需要目标电脑具备本地工作台。
