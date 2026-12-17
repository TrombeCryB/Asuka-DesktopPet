# 明日香桌宠 · Asuka

新世纪福音战士 主题桌面伙伴，支持 macOS Apple Silicon 和 Windows x64。基于 [Project CHRISTINA](https://github.com/TrombeCryB/Project-CHRISTINA/tree/5582b5674769a5d19188a45165057fdc571d4001/07_Desktop_App) 的 Electron、React、P2L 和对话引擎。

### 本地角色包

默认以驾驶服站姿启动，可切换掩体与瞄准动作。支持 WILLE 和海之悲歌两套录音，共 84 条。使用站立骨骼自带的说话轨道，并由音量控制口型。

在项目根目录运行以下命令导入自己的资源。需要 Python 3.10+ 和 ffmpeg。解压目录应包含 art/Asuka、voice 下的两组 WILLE WAV 音频。本地可选字幕文件为 `08_Automation/wille.txt`，每行按录音顺序存放日文和中文，中间用 `|` 分隔。

```sh
python3 08_Automation/import_character.py "/path/to/明日香_NIKKE"
```

站立和掩体姿势下，双眼会跟随全屏鼠标位置。瞄准姿势背对屏幕。点击菜单栏头像可打开桌宠菜单。

### 运行

使用 Node.js 22 和 pnpm 11。进入项目目录后执行

```sh
cd 07_Desktop_App
pnpm install --frozen-lockfile
pnpm start
```

没有本地角色包时显示文字卡片。拖动角色或卡片标题可移动窗口，右键打开控制面板。快捷键 Cmd/Ctrl+Alt+Shift+1 切换显示，Cmd/Ctrl+Alt+Shift+2 切换点击穿透。可从系统托盘恢复。

### 模型与声音

Git 仓库不含角色模型、立绘、录音、字幕包或权重。请使用自己有权使用的本地文件。通过面板导入的模型按路径引用，移除条目不会删除原文件。

- 在「模型」中选择 .p2lrt、PNG、WebP 或 Spine 3.8 / 4.0 / 4.1 的 .skel、.skel.txt、.json。Spine 的同名 .atlas 或 .atlas.txt 和图集列出的纹理须在同一目录。每个骨骼独立导入。动画可在「动作道具」选择。
- P2L 的表情、视线、口型和手臂随模型参数生效。Spine 播放文件自带动画，静态图片只显示立绘。未集成 Cubism Core。
- 在「模型」导入音频目录，支持 MP3、WAV、OGG、M4A 和 FLAC。无清单时仅按文件名浏览试听。需要按台词匹配语音时，在目录中放置 custom_voices_manifest.json，例如

```json
{"voices":[{"id":"hello","file":"hello.wav","subtitle":"こんにちは。","subtitleCn":"你好。","expression":"Smile","situations":["greeting"]}]}
```

### 对话、看屏和 TTS

在「对话与 AI」配置 OpenAI 兼容接口或本地 llama-server。画面识别需要视觉模型，本地 GGUF 可搭配 mmproj。屏幕、系统状态、定时观察默认关闭。授权后，对话或观察时截图和已授权的状态会发给所选服务。匹配录音模式会把候选台词发给模型。配置含 API Key，保存在本机应用数据目录，请勿共享。历史可在面板管理和导出。

本地语音端口为 38375。可在 Python 3.10+ 环境安装 torch、soundfile、qwen-tts，选择 Qwen3-TTS CustomVoice 权重，填写它支持的说话人 ID 并启动服务。也可指定已配好参考音频的 GPT-SoVITS 服务，或填写自己的 Gradio 地址。未配音的新回复以文字显示。批处理入口为 08_Automation/batch_synthesize_corpus.py。

本地 Agent API 绑定 127.0.0.1:38374，支持 HTTP /api/status 和 WebSocket /ws。令牌在应用数据目录 asukadesktoppet/api_token，可通过 ASUKA_API_TOKEN 覆盖。测试用 pnpm test，构建用 pnpm build，打包用 pnpm package:mac 或 pnpm package:win。

### 第三方组件

PSD2Live WebGL Player 和 WASM 运行时沿用原项目，见 [上游说明](https://github.com/TrombeCryB/Project-CHRISTINA/blob/main/THIRD_PARTY_LICENSES.md)。使用 Spine 运行时前请查阅 [Spine 许可协议](07_Desktop_App/public/SPINE-LICENSE)。角色及作品名称属于各自权利人。

应用与菜单栏头像取自[《NIKKE》明日香角色图](https://nikke.gg/characters/asuka/)，原图权利归原权利人所有。
