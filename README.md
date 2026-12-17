**English** · [简体中文](docs/README.zh-CN.md) · [日本語](docs/README.ja.md) · [한국어](docs/README.ko.md)

# Asuka Desktop Pet

Asuka from the NIKKE × Evangelion collaboration joins your desktop in her red plugsuit. Switch between standing, cover and aiming poses. Her eyes follow the pointer while standing or taking cover.

<p align="center"><img src="docs/preview.png" width="284" alt="Asuka Desktop Pet"></p>

**[Download for Apple Silicon · macOS arm64](https://github.com/TrombeCryB/Asuka-DesktopPet/releases/download/v1.0.0/Asuka-DesktopPet-v1.0.0-macOS-arm64.zip)** · [Release & SHA-256](https://github.com/TrombeCryB/Asuka-DesktopPet/releases/tag/v1.0.0)

The download and the source tree both include the artwork, Spine data, 84 Japanese recordings and Japanese and Simplified Chinese subtitles. The desktop pet works offline. The app interface is in Simplified Chinese.

Unzip the macOS arm64 package, move the app to Applications and open it. This build uses an ad hoc signature and has not been notarized by Apple. macOS may block the first launch. Windows x64 users can build from source.

## Desktop controls

Drag the character to move it. Right-click for settings or click the portrait in the menu bar or system tray. If clicks pass through the character, use the tray menu or the second shortcut below.

- `Cmd/Ctrl + Alt + Shift + 1` — Show or hide
- `Cmd/Ctrl + Alt + Shift + 2` — Toggle click-through

## Run from source

Git · Node.js 22 · pnpm 11

```sh
git clone https://github.com/TrombeCryB/Asuka-DesktopPet.git
cd Asuka-DesktopPet/07_Desktop_App
pnpm install --frozen-lockfile
pnpm start
```

The built-in character loads automatically. To run tests or build a package, use the commands below in the same directory.

- Tests · `pnpm test`
- macOS arm64 · `pnpm package:mac`
- Windows x64 · `pnpm package:win`

## Optional AI and speech

In **对话与 AI**, connect an OpenAI-compatible endpoint or a local llama-server. Screen analysis requires a vision model and is off by default. Once enabled, screenshots may be sent to the selected service. Keep the local settings file private because it may contain API keys.

For synthesized speech, connect GPT-SoVITS or Gradio, or run Qwen3-TTS CustomVoice locally with Python 3.10+, torch, soundfile and qwen-tts. AI and speech model weights are separate downloads.

- TTS · `127.0.0.1:38375`
- Agent API · `127.0.0.1:38374` · `GET /api/status` · WebSocket `/ws`
- Bearer token · `ASUKA_API_TOKEN` · `asukadesktoppet/api_token`

## Custom models and audio

Import extra models or a voice folder under **模型**. Keep each Spine skeleton with its matching atlas and texture files. For dialogue matching, put the following file in your audio folder.

- P2L `.p2lrt` · PNG · WebP · Spine 3.8 / 4.0 / 4.1
- MP3 · WAV · OGG · M4A · FLAC
- `custom_voices_manifest.json`

```json
{"voices":[{"id":"hello","file":"hello.wav","subtitle":"こんにちは。","subtitleCn":"你好。","expression":"Smile","situations":["greeting"]}]}
```

## Credits and licenses

- [Project CHRISTINA](https://github.com/TrombeCryB/Project-CHRISTINA) · [PSD2Live](https://github.com/TrombeCryB/Project-CHRISTINA/blob/main/THIRD_PARTY_LICENSES.md)
- [Spine](07_Desktop_App/public/SPINE-LICENSE)
- App icon · [NIKKE × Evangelion](https://nikke.gg/characters/asuka/)

Unofficial fan project. Characters, images, models and recordings belong to their respective rights holders. The code license does not cover these assets.
