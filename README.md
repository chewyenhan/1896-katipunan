# 1896：选择与革命（1896: Revolution of Choice）

菲律宾独立运动网页历史游戏，配合马来西亚华文独中教科书——初中历史第二册"西班牙殖民统治下的菲律宾"。

- 网址：https://chewyenhan.github.io/1896-katipunan/
- 版本：v2.0.0（2026-12-03），修改记录见 [CHANGELOG.md](CHANGELOG.md)
- 课堂模式（不显示排行榜）：在网址后加 `?leaderboard=off`

## 玩法

学生扮演 1892 年的一名菲律宾青年，经历宣传运动、卡地普南成立、普加德劳因呐喊、黎萨遇害、革命党分裂、边那巴多和约和美西战争。

- **星星只来自 8 个课文任务**（单选、多选、排序、配对、史实／误解判断），每题最多 3 颗，共 24 颗。
- **个人选择不计分**，只决定四种人物结局之一；每个结局都附"真实历史中像你这样的人"。
- 每章"历史档案"三行：课文原句、为什么、想一想。
- 游戏运行时不调用任何 AI。

## 教师资料

配套教学资源在 [docs/dongzong/](docs/dongzong/)（Markdown）；可打印的 Word 版在 [docs/dongzong/word/](docs/dongzong/word/)：

| 文件 | 内容 |
|---|---|
| 01_作品设计大纲 | 设计理念、章节与结局 |
| 02_考纲与教材对照 | 每章对应考纲 JY06 节点和课本原句 |
| 03_完整教案 | 35 分钟教案 |
| 03c_教学活动设计表（董总格式） | 按董总《教学活动设计表》栏目填写的同一份教案 |
| 04／04b 学习单 | 课前课后小测、游戏记录、作业及答案 |
| 05_教师操作说明 | 开启方法、三种课堂用法、常见问题 |
| 06_史实与图像审校表 | 史实勘误与图像来源 |
| 07_课堂试用与回馈 | 试教记录 |
| 08_AI安全及第三方服务说明 | 资料收集与第三方服务 |
| 09_版本变更与授权说明 | 版本与授权 |

## 技术

- 纯 HTML／CSS／JavaScript，无需安装或建构；直接用网页服务器开启 `index.html`。
- 剧情数据：`data/story.json`；判分：`js/scoring.js`；任务卡：`js/task.js`。
- 配音：`assets/audio/voices/`（edge-tts 预先生成）；读取失败时改用浏览器朗读。
- 存档：浏览器本机＋ Cloudflare Worker KV 云端（90 天）；排行榜只存昵称、星星和结局。
- 测试：`node --test tests/scoring.test.js`

## 授权

- 程序码：MIT（见 [LICENSE](LICENSE)）
- 素材来源：[assets/CREDITS.md](assets/CREDITS.md)；背景音乐 Kevin MacLeod（incompetech.com），CC BY 4.0
- 教学文件授权见 `docs/dongzong/09_版本变更与授权说明.md`

© 2026 华联中学 · Hua Lian High School · CHEW YEN HAN 制作
