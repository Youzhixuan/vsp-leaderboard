# VSP 视觉规划模型榜单

[打开在线榜单](https://youzhixuan.github.io/vsp-leaderboard/) · [编辑模型数据](https://github.com/Youzhixuan/vsp-leaderboard/edit/main/data.js) · [查看部署状态](https://github.com/Youzhixuan/vsp-leaderboard/actions)

GitHub Pages 从 `main` 分支的根目录发布网站。更新数据后提交到 `main`，Pages 会自动重新部署。可以在 GitHub 上直接编辑数据，也可以在本地修改后推送。若两种方式交替使用，请先运行 `git pull --ff-only` 同步远端。

用浏览器打开 `index.html` 即可预览当前数据。若需分享离线版，运行 `node build.cjs` 生成 `VSP-Leaderboard.html`。此文件只保存在本地。查阅外部论文、仓库和模型需联网。

## 更新数据

1. 在 `data.js` 的 `models` 中增改条目，并更新文件末尾的 `updated` 日期。一个模型配置占一行，相关基线可共用论文和训练集字段。
2. 复核原始来源。分类 `cat` 对应文件末尾 `types` 的 1 至 4，`size` 是以 B 计的数值，`date` 用首次公开的年和月。工作名跳到 `url`。可用 `scoreUrl`、`venueUrl`、`trainUrl` 和 `costUrl` 单独标注出处，`weight` 和 `repo` 分别对应权重和仓库。
3. 原作者逐级分数填入 `scores`，例如 `{3:94,4:92}`。没有逐级数据时填 `overall`，例如 `'75.83%'`。在 `scope` 写明测试样本、地图划分或计算口径。其他来源放在 `others` 数组，按 `title`、`url`、`scores` 或 `overall`、`note` 记录。只有主来源的逐级分数参加等级筛选与排序。
4. 刷新 `index.html` 即可查看更新。在本目录运行 `node build.cjs` 可校验必填字段、分数范围和链接格式，并重新生成单文件版。构建脚本使用 Node.js 内置模块，不检查链接可达性或文献事实。

## 筛选和导出

“评测来源”在同一榜单内切换论文。例如 [Scaffolding Minds](https://youzhixuan.github.io/vsp-leaderboard/?source=scaffolding-minds) 会选中表 1、10 的模型配置，并将表 11 的耗时匹配到相应行。表 10 的全量微调和 LoRA 配置不继承表 1 的延迟。每个来源的链接只保存论文选择。

用 `sources.js` 中的 `group` 定义各论文的展示名、链接、评测口径和条目。自有结果可通过 `original` 引入，须覆盖总榜上来自本地或其他论文的耗时。复评通过 `test` 或 `retest` 关联方法信息，在各来源分别填写训练和效率字段。表格中被引用的结果也可能出现，收录范围以每个来源的说明为准。新条目须同步检查总榜的 ⓘ 批注。

路线、参数规模各自支持多选，选中多个 L 时只保留当前来源同时报告这些等级的配置。单选 L 可按该级排序。导出的 CSV 保留当前来源、筛选后的行和该来源下的全部已知等级，便于复核不同来源。各论文的地图、训练集和评测协议可能不同，同等级成绩也应结合来源理解。
