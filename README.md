# 帧刻 FrameCut

一款为 Windows 打造的本地 **视频 → GIF** 桌面工具。把视频拖进窗口，松手后自动生成循环播放的 GIF 动图，不需要上传，也不需要手动调色。**v1.1.0 新增慢放倍率：原速、1.5×、2×、3×、4× 五档可选，让 GIF 比原视频播放得更慢。**

GitHub 仓库：<https://github.com/gaoshouvsgaoshou-a11y/FrameCut>

![帧刻：视频生成 GIF 后的预览界面](docs/screenshots/result.png)

## 立即使用

普通用户可以直接到 [GitHub Releases](https://github.com/gaoshouvsgaoshou-a11y/FrameCut/releases/latest) 下载成品（Windows 10/11 · x64）。从源码本地构建后，发行文件位于 `dist/`：

| 发行文件 | 用途 |
| --- | --- |
| [FrameCut-Setup-1.1.0.exe](https://github.com/gaoshouvsgaoshou-a11y/FrameCut/releases/download/v1.1.0/FrameCut-Setup-1.1.0.exe) | **推荐。** 安装向导，可选择安装目录，自动创建桌面和开始菜单快捷方式「帧刻」，支持慢放功能 |
| [FrameCut-1.1.0-Portable.exe](https://github.com/gaoshouvsgaoshou-a11y/FrameCut/releases/download/v1.1.0/FrameCut-1.1.0-Portable.exe) | 免安装便携版，双击即可使用，首次启动需解压约 15–20 秒，适合放在 U 盘或临时使用 |

应用已经内置完整运行环境和 FFmpeg，不需要另外安装 Node.js、Python 或 FFmpeg。

> 当前构建未做商业代码签名，Windows SmartScreen 可能会提示“未知发布者”。点击「更多信息 → 仍要运行」即可。

> 为什么仓库里没有 `.exe` 和 FFmpeg 二进制？GitHub 对单个 Git 文件有 100 MB 硬限制，而安装包约 183 MB、内置的两个 FFmpeg 可执行文件各约 105 MB。因此源码和构建配置放在 Git 仓库中，成品放在 **Releases**；克隆后运行一次 `npm run setup:ffmpeg` 即可自动从 Release 的 `FrameCut-FFmpeg-9.1-essentials.zip` 运行时包下载并放好 FFmpeg，不需要把大文件提交进 Git。

## 怎么用

1. **发视频给帧刻**：把视频文件拖到窗口任意位置，或者点击「添加视频」/「选择视频」（快捷键 `Ctrl+O`）。一次可以拖入多个视频。
2. **自动生成**：不需要点“开始”。视频读取完成后，帧刻会按当前配方自动开始转换，并实时显示色板分析与逐帧绘制的进度。
3. **查看成品**：完成后界面会直接播放生成的 GIF。点击「打开文件夹」可在资源管理器中定位成品，点击「打开 GIF」可用系统默认程序打开。

![拖拽文件到窗口时出现的提示](docs/screenshots/drag.png)

### 你可以调整什么

左侧「生成配方」决定 GIF 的画质、体积、时长与播放速度：

| 配方 | 宽度 | 帧率 | 颜色 | 适合 |
| --- | --- | --- | --- | --- |
| 轻巧 | 320 px | 8 fps | 128 色 | 聊天表情、体积优先 |
| 均衡（默认） | 480 px | 12 fps | 256 色 | 日常分享 |
| 高清 | 720 px | 18 fps | 256 色 | 保留更多细节与动感 |

三条滑杆可以进一步自由调节：

- **画面宽度**：160–960 px。始终等比例缩放；原视频比目标更窄时不会放大，避免变糊。宽度是影响 GIF 体积最明显的因素。
- **流畅度**：5–30 帧/秒。越高越顺滑，体积也越大。GIF 以 1/100 秒存储帧间隔，实际播放节奏与标称帧率可能有极小舍入差异。
- **颜色数量**：32–256 色。帧刻会针对当前视频生成专属调色板并做抖动处理；颜色越少越轻巧。
- **截取片段**：开始、结束时间支持 `分:秒.十分之一秒` 写法（例如 `00:03.5`），也可以直接输入秒数（例如 `3.5`）。结束时间不能超过原片时长，片段至少保留 0.05 秒。点击「用完整片」可一键复原。

#### 慢放倍率（v1.1.0 新增）

「慢放倍率」是独立于轻巧 / 均衡 / 高清的档位，切换预设不会改变它。点击不同档位即可让**成片里的动作变慢**，而不是只改变文件体积：

| 档位 | 界面标记 | GIF 播放速度 | GIF 时长（设所选片段为 D 秒） | 示例：原片 8 秒 |
| --- | --- | --- | --- | --- |
| 1× | 原速 | 与原视频相同 | D | 8 秒（不变） |
| 1.5× | 时长×1.5 | 变为原速的 2/3 | D × 1.5 | 12 秒 |
| 2× | 时长×2 | 变为原速的 1/2 | D × 2 | 16 秒 |
| 3× | 时长×3 | 变为原速的 1/3 | D × 3 | 24 秒 |
| 4× | 时长×4 | 变为原速的 1/4 | D × 4 | 32 秒 |

- **慢放不丢内容**：档位只拉伸时间轴，画面仍是完整片段。例如 2× 会把同样 4 秒的内容放进 8 秒 GIF 中慢慢播放。
- **和截取一起计算**：GIF 时长 = 截取片段时长 × 慢放倍率。原片 10 秒，只截取 `00:01.0 → 00:04.0` 的 3 秒片段：1× 生成 3 秒 GIF，2× 生成 6 秒 GIF；0–1 秒和 4–10 秒仍然不会出现。
- **慢放的流畅度**：转换顺序是 `setpts=倍率*PTS → fps=目标帧率 → 缩放/调色`。先拉伸时间轴再按目标帧率采样，所以 24 fps 或更高帧率的源视频在 2× 慢放时能把更多真实原始帧保留到 12 fps 的 GIF 中，而不是把已经抽稀的帧单纯播两遍。低帧率源视频会被保持/补齐帧，不会凭空生成不存在的动作。这是帧保持式慢放，不做 AI/光流插帧。
- **成片时长实时可见**：选中视频后，慢放区提示会显示转换后的 GIF 时长（如 `GIF 时长为 00:16.0，是所选片段的 2 倍`）；成片预览标题栏也会显示 `慢放 2× · 00:16.0`。
- **体积与耗时**：慢放会增加输出帧数与编码时间，GIF 文件通常也会更大。2× 的演示短片（480×270、12 fps、256 色）约为 8.93 MB，原速版约为 4.37 MB。想要更轻，可同时选「轻巧」或降低帧率。
- **精度**：GIF 以 1/100 秒保存每帧延迟，极少数帧率/倍率组合会有约 0.0x 秒的量化误差；总时长仍按上表近似成立（例如 4 秒 clip 的 2× 成片实测为 8.00 秒）。

修改配方或慢放档位后，如果当前任务已经生成过 GIF，主按钮会变成「**应用新配方并重新生成**」；点击后会更新该视频当前的成品。**新拖入的视频始终使用你最近一次设定的宽度、帧率、颜色与慢放倍率，并从完整片长开始。** 想把已经生成的 GIF 改回原速，只需选回 `1×` 再点击重新生成。

按 `Ctrl+Enter` 可快速重新生成当前选中的视频。

### 成品存在哪里

默认保存在**源视频旁边的同一文件夹**，文件名沿用原视频并改为 `.gif`，例如 `旅行.mp4 → 旅行.gif`。

- 如果同名 GIF 已存在，帧刻不会覆盖它，会自动编号为 `旅行 (1).gif`、`旅行 (2).gif`……
- 对同一个任务调整配方后重新生成，会更新该任务上一次生成的 GIF，不会不断产生重复副本。
- 在右上角「保存到」里可以改为**指定文件夹**，并可以选择「生成后自动打开所在文件夹」。批量生成时只会在整批完成后打开一次。

![保存位置与偏好设置](docs/screenshots/preferences.png)

### 队列、批量与取消

- 多个视频会按添加顺序自动排队、逐个转换。转换期间仍可点击队列里其他已完成的视频查看成品或调整配方；后台任务不会被中断。
- 正在生成的视频可以点「取消生成」。帧刻会立即停止转码并清理未完成的临时文件，之后可点「重新开始生成」再次转换。
- 转换失败时会给出中文原因（例如文件损坏、编码不支持、没有写入权限、磁盘空间不足），并保留原视频不受影响。
- 队列采用横向胶片条，滚轮可横向浏览，最多保留最近 60 条记录。「清空列表」只清除应用内的记录，**不会删除已经生成的 GIF 文件**。
- 列表、当前配方、保存偏好和已完成的结果会在下次打开时恢复；上次没有完成的任务会保留为“已取消”或“已中断”，点击即可重试。关闭应用时会先停止正在运行的转码并清理临时文件。

![2× 慢放转换过程中的实时进度](docs/screenshots/progress.png)

## 支持的输入

MP4、M4V、MOV、MKV、WebM、AVI、WMV、FLV、F4V、MPG、MPEG、MTS、M2TS、TS、3GP、3G2、OGV、VOB、ASF、DivX、RM、RMVB、MXF、GIFV 等常见容器。实际能否解码取决于 FFmpeg 是否支持其中的编码；遇到无法识别或损坏的文件会给出提示，而不会加入一个注定失败的任务。

GIF 是无损动画的常见格式，**只保留画面，不保留声音**。默认转换完整视频；超过 30 秒时会提示建议截短，因为 GIF 体积和编码耗时都会随宽度、帧率、时长快速增长。对于很长的视频，建议先截取最精彩的几秒到十几秒。

## 隐私设计

- 所有解码、调色、抖动与 GIF 编码都在本机完成，应用不发起任何网络请求，也不包含统计或遥测。
- Electron 渲染进程开启 `contextIsolation` 与沙箱，关闭 `nodeIntegration`；页面只能通过受限的 preload API 调用主进程能力，并设置了严格的内容安全策略（CSP）。
- 仅读取你主动拖入/选择的视频并在目标文件夹写入输出，不上传任何文件。

## 开发与验证

```powershell
git clone https://github.com/gaoshouvsgaoshou-a11y/FrameCut.git
cd FrameCut

npm ci                   # 按 package-lock.json 安装开发依赖
npm run setup:ffmpeg     # 首次必须运行：下载精简版 FFmpeg/FFprobe 到 vendor/ffmpeg/
npm start                # 从源码启动桌面应用
npm test                 # 17 项转换引擎单元/集成测试（含慢放时长、倍率、裁剪组合）
npm run test:e2e         # 真实 Electron 窗口的完整验收流程（含 2× 慢放与切回原速）
npm run test:drag        # 真实拖拽事件 → 自动生成 → 预览
npm run dist             # 重新构建 NSIS 安装包和便携版（会自动确保 FFmpeg 就绪）
```

需要 **Windows x64、Node.js 22.12+（推荐 24）**。`setup:ffmpeg` 通过 Windows 自带的 `curl.exe`（支持断点续传与重试）从本仓库 Release 下载经测试的 FFmpeg 9.1 essentials 运行时包，再用 `tar.exe` 解压出 FFmpeg、FFprobe 及其许可证，并校验两个可执行文件已就位。运行时包原始来源为 [gyan.dev](https://www.gyan.dev/ffmpeg/builds/)，可通过环境变量 `FFMPEG_ESSENTIALS_URL` 指向本地镜像或原始 gyan.dev essentials 压缩包。已就绪时脚本会直接跳过，不会重复下载。

`tests/fixtures/golden-hour.mp4` 是用 `scripts/make-demo-clip.py` 程序化绘制的原创演示短片（1280×720，8 秒），依赖 Python + Pillow + numpy 才能重新生成。`examples/golden-hour.gif` 是帧刻用“均衡、1× 原速”配方把它转换成 GIF 的成品（480×270、8 秒循环、4.37 MB）；`examples/golden-hour-slow-2x.gif` 是同一段的“均衡、2× 慢放”成品（480×270、16 秒循环、8.93 MB）。两个 GIF 都可以直接打开对比，或拖入应用再试一次。

### 持续集成与发布

`.github/workflows/windows.yml` 会在推送到 `main`、提交 Pull Request 或手动触发时，在 `windows-latest` 上安装依赖、拉取 FFmpeg、运行引擎测试、Electron 端到端验收与拖拽测试，并构建安装版和便携版，作为 Actions Artifact 上传保留 14 天。

推送形如 `v1.0.1` 的版本标签时，同一工作流还会把两个 `.exe` 自动附加到对应的 GitHub Release。发布新版本前请同步更新 `package.json` 的版本号、本文档和发行文件名。

### 目录结构

```text
src/
  main.js                 主进程：窗口、IPC、安全边界、任务退出清理
  preload.js              最小权限的 contextBridge API
  backend/
    converter.js          FFmpeg 探测、双遍调色板转换、进度、取消、清理
    config.js             配方与默认设置
    store.js              用户数据的原子持久化
  renderer/
    index.html            窗口骨架
    styles.css            界面、动效、响应式与无障碍适配
    app.js                状态、配方编辑、队列、偏好设置、拖拽交互
    assets/fonts/         随应用分发的字体资源
vendor/ffmpeg/            内置的 FFmpeg / FFprobe 与许可证
build/                    图标源文件与生成的 ICO/PNG
scripts/                  图标生成、演示短片绘制、FFmpeg 一键拉取脚本
tests/                    单元、端到端、拖拽测试与截图
.github/workflows/        Windows CI：测试、打包、Artifact 与标签发布
```

### 转换管线

1. `ffprobe` 读取时长、宽高、旋转元数据、帧率与编码；`ffmpeg` 生成 JPEG 缩略图。
2. **第一遍**：若慢放倍率大于 1×，先用 `setpts=倍率*PTS` 拉伸时间轴；再按目标帧率采样、按目标宽度等比缩放，分析片段并生成最多 N 色的专属调色板。进度按拉伸后的成片时间计算。
3. **第二遍**：用 `paletteuse` + Sierra 2-4A 抖动和帧间差分矩形逐帧映射到调色板，输出 `GIF89a` 并写入 `NETSCAPE2.0` 无限循环扩展。
4. 进度来自 FFmpeg 的 `-progress` 流：配色板 1–40%，绘制动画 42–97%，收尾 98–100%。
5. 成品先写入目标目录的临时文件，成功后再原子替换为最终名称；取消或失败会清理临时文件。应用正常退出时会先终止子进程并等待清理结束。

## 第三方组件与许可

- 应用代码：MIT（见 `LICENSE`）。
- [Electron](https://www.electronjs.org/)：MIT。
- [FFmpeg](https://ffmpeg.org/)：内置 `ffmpeg.exe` / `ffprobe.exe` 来自 [gyan.dev 的 FFmpeg 9.1 essentials 构建](https://www.gyan.dev/ffmpeg/builds/)，该构建以 GPL v3 发布。许可证全文与构建说明随二进制放在 `vendor/ffmpeg/FFMPEG-LICENSE.txt` 和 `FFMPEG-README.txt`，并会一起复制到发行包的 `resources/bin/`。
- [Noto Sans SC](https://fonts.google.com/noto/specimen/Noto+Sans+SC)：SIL Open Font License 1.1，随应用分发的可变字体原样保留。
- [ZCOOL QingKe HuangYou / 站酷庆科黄油体](https://fonts.google.com/specimen/ZCOOL+QingKe+HuangYou)：SIL Open Font License 1.1；本项目只内嵌了用于品牌标题和主视觉文案的字符子集。

更完整的第三方说明见 `THIRD_PARTY_NOTICES.md`。
