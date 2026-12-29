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

[Scaffolding Minds 同设定对比](https://youzhixuan.github.io/vsp-leaderboard/?source=scaffolding-minds) 单列该文的九组 7B 结果。数据在 `data.js` 中由 `smRun` 定义。对于 Mirage 等已有原论文成绩的模型，总榜沿用原始成绩，通过 ⓘ 引用同一份重测记录。对比页的仓库属于方法原作者，复测权重另行核验。

路线、参数规模各自支持多选，选中多个 L 时只保留主来源同时报告这些等级的配置。单选 L 可按该级排序。导出的 CSV 保留筛选后的行和全部已知等级，便于复核不同来源。各论文的地图、训练集和评测协议可能不同，同等级成绩也应结合来源理解。
