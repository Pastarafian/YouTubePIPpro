# YouTube PiP Pro

A zero-dependency Firefox WebExtension that launches YouTube videos into an always-on-top Picture-in-Picture control surface with full YouTube-style playback controls and a local conversational video discovery assistant.

## Features

### Picture-in-Picture Control Deck
- **One-click PiP** — Hover over any YouTube video for the floating PiP trigger button
- **Keyboard shortcut** — Press `Alt+P` to toggle Picture-in-Picture mode
- **Always on top** — Built on Firefox's native Picture-in-Picture API
- **Draggable & resizable** — Position the companion control bar anywhere on screen
- **Full transport controls** — Play/Pause, 10s Seek, Next/Previous, Volume & Mute, Scrubbable Buffer Progress Bar, and Playback Speed (`0.25x` to `2x`)

### Local Conversational Discovery Overlay (`Alt+A`)
- **Zero external telemetry** — Scoped strictly to `*://*.youtube.com/*` and `*://youtu.be/*` with zero external servers or data collection
- **Context-aware recommendations** — Surfaces suggestions from YouTube's active page context and local watch history (`localStorage`)
- **Quick action chips** — Similar, Trending, From History, and Surprise Me

## Installation (Firefox Developer / Temporary Add-on)

1. Open Firefox and navigate to `about:debugging#/runtime/this-firefox`
2. Click **Load Temporary Add-on...**
3. Select `manifest.json` from this repository
4. Open any YouTube video and press `Alt+P` (PiP) or `Alt+A` (Assistant)

## File Structure

```text
YouTubePIPpro/
├── manifest.json             # Firefox WebExtension manifest (YouTube-scoped)
├── background/
│   └── background.js         # Keyboard command & toolbar action router
├── content/
│   ├── content.js            # Core PiP transport deck & local discovery assistant
│   └── content.css           # Scoped dark-theme overlay styles
├── icons/
│   ├── icon-48.png           # 48px toolbar icon
│   └── icon-96.png           # 96px extension icon
├── LICENSE                   # Apache License 2.0
└── README.md
```

## License

Licensed under the Apache License, Version 2.0. See [LICENSE](LICENSE) for details.
