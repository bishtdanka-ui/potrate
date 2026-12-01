# LIVING ASCII — Digital Portrait Engine

A futuristic, real-time creative coding web application that transforms live webcam feeds, uploaded portraits, or a procedural digital muse into a living, breathing, mouse-reactive ASCII composition on an HTML5 Canvas.

Inspired by [`mishratanya2311/Living-ASCII-Portrait`](https://github.com/mishratanya2311/Living-ASCII-Portrait), built with **React, Vite, HTML5 Canvas, and the Browser MediaDevices Webcam API**.

---

## Features

- **100% Client-Side Privacy**: All webcam frames and uploaded images stay strictly inside your browser. Zero uploads or external API calls.
- **3 Input Modes**:
  - **Demo Engine**: Procedural sculpted portrait with breathing cadence, flowing harmonic hair strands, cursor-tracking eyes, and periodic blinking.
  - **Live Webcam**: Real-time WebRTC `getUserMedia` conversion with mirror toggle, frame-delta motion displacement, permission error handling, and clean track shutdown when stopped.
  - **Image Upload**: Drag-and-drop or file picker support for PNG, JPG, and WEBP images.
- **Interactive Animation Engine**:
  - Radial & scanline **Cinematic Reveal** on source load or manual replay.
  - Travelling **Fluid Waves**, shimmer modulation, and organic breathing scale.
  - **Mouse-Reactive Field**: Cursor proximity swirls and displaces characters while boosting local luminance; clicking emits expanding wave ripples.
  - **Optical Motion Displacement**: Frame-to-frame luminance delta highlights active movement in webcam mode.
- **Real-Time ASCII Controls**:
  - Sliders for **Density**, **Resolution**, **Character Size**, **Brightness**, **Contrast**, **Animation Speed**, and **Motion Intensity**.
  - **Color Modes**: Neon Green, Pure White, Monochrome, and Full RGB.
  - **Character Sets**: Detailed (70), Classic (10), Matrix Code, Block Shade, Minimal, Binary 0/1, and Cyber Glyph.
  - Toggles for **Invert Luminance**, **Phosphor Glow**, **Mirror Webcam**, and **Reset**.
- **7 Built-In Visual Presets**:
  - `Matrix`, `Classic ASCII`, `Minimal`, `High Density`, `Neon`, `Ghost`, and `Cyberpunk`.
- **Export Suite**:
  - **Export PNG**: High-resolution snapshot of the current ASCII canvas.
  - **Export .TXT / Copy ASCII**: Plain-text ASCII frame download or clipboard copy.
  - **Record WebM**: Live canvas animation capture via `captureStream` + `MediaRecorder` (in supporting Chromium/Firefox browsers).

---

## Project Structure

```text
Living-ASCII-Portrait/
├── index.html
├── package.json
├── vite.config.js
├── README.md
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── styles.css
    ├── components/
    │   ├── AsciiCanvas.jsx
    │   ├── ControlPanel.jsx
    │   ├── ExportPanel.jsx
    │   ├── Header.jsx
    │   ├── PresetSelector.jsx
    │   └── SourceSelector.jsx
    └── engine/
        ├── animationEngine.js
        ├── asciiRenderer.js
        ├── demoPortrait.js
        └── presets.js
```

---

## Getting Started

### Prerequisites

- Node.js (v18+ recommended) and npm.

### Installation & Running Locally

```bash
cd Living-ASCII-Portrait
npm install
npm run dev
```

On Windows PowerShell if script execution policy blocks `npm`, use `npm.cmd`:

```powershell
cd Living-ASCII-Portrait
npm.cmd install
npm.cmd run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`) in a modern browser.

### Production Build

```bash
npm run build
npm run preview
```

---

## Usage Tips

- **Cursor Interaction**: Move your cursor over the portrait canvas to swirl characters and trigger eye tracking in Demo mode. Click anywhere on the canvas to emit a wave ripple.
- **Webcam Permissions**: Browsers require `localhost` or `https://` to access `navigator.mediaDevices.getUserMedia`. Stopping the webcam immediately stops all hardware camera tracks.
- **Performance**: If running on lower-power hardware, lower **Resolution** (e.g. `85–110` cols) or toggle **Phosphor Glow** off for smooth 60 FPS rendering.
