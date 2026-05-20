# StreamVault — HLS Video Streaming Platform

A high-performance, production-grade video streaming application built with **HLS.js**, custom video player controls, and **Cloudinary CDN** integration. This project demonstrates the core technologies used by major streaming platforms like Netflix and YouTube.

---

## 🎯 Project Overview

StreamVault is a complete video delivery system that implements:

- **Adaptive Bitrate Streaming (ABR)** via HLS protocol
- **Custom-built video player UI** with no third-party player libraries
- **CDN-powered content delivery** through Cloudinary's global edge network
- **Watch progress persistence** using `localStorage`
- **Full keyboard accessibility** following WCAG patterns
- **Docker containerization** for reproducible deployment

---

## 🏗️ Architecture

```
User's Browser
    │
    ├── Frontend Application (HTML/CSS/JS)
    │     ├── Custom Video Player UI
    │     ├── hls.js Library (HLS Client)
    │     └── HTML5 <video> Element
    │
    ▼
Cloudinary CDN (res.cloudinary.com)
    │
    ├── Master Manifest (.m3u8)
    ├── Quality-level Manifests (.m3u8)
    └── Video Segments (.ts)
```

**Data Flow:**
1. Source video is transcoded into multiple HLS renditions (360p, 480p, 720p, 1080p) using FFmpeg
2. All `.ts` segments and `.m3u8` manifests are hosted on Cloudinary CDN
3. The frontend loads the master manifest URL into `hls.js`
4. `hls.js` adaptively selects quality based on network bandwidth
5. Custom controls provide user interaction via the HTML5 Media API

---

## 📁 Project Structure

```
├── index.html            # Main HTML with semantic structure & data-testid attributes
├── styles.css            # Premium dark theme with glassmorphism & animations
├── app.js                # Core player logic, HLS.js integration, keyboard shortcuts
├── config.js             # Centralized configuration (CDN URL, storage keys, thresholds)
├── Dockerfile            # Nginx Alpine container for serving static files
├── docker-compose.yml    # Docker Compose service definition with healthcheck
├── nginx.conf            # Custom Nginx config with CORS, gzip, security headers
├── transcoding.md        # FFmpeg transcoding commands & parameter documentation
├── .env.example          # Environment variables template
└── README.md             # This file
```

---

## 🔗 HLS Manifest URL (CDN)

The master HLS manifest is hosted on **Cloudinary CDN**:

```
https://res.cloudinary.com/demo/video/upload/sp_full_hd/samples/sea-turtle.m3u8
```

- **CDN Provider**: Cloudinary (built-in global CDN)
- **Domain**: `res.cloudinary.com`
- **Streaming Profile**: `sp_full_hd` (auto-generates multiple adaptive bitrate renditions)

---

## 🚀 Quick Start

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and [Docker Compose](https://docs.docker.com/compose/install/) installed
- Internet connection (for CDN content delivery)

### Run with Docker

```bash
# Clone the repository
git clone <repository-url>
cd <repository-directory>

# Build and start the application
docker-compose up --build

# Application is now available at:
# http://localhost:8080
```

### Run Locally (without Docker)

You can also serve the files directly using any static HTTP server:

```bash
# Using Python
python -m http.server 8080

# Using Node.js (npx)
npx serve -l 8080

# Using PHP
php -S localhost:8080
```

Then open `http://localhost:8080` in your browser.

---

## 🎮 Player Controls

| Control | Element | `data-testid` | Description |
|---------|---------|--------------|-------------|
| Play/Pause | Button | `play-pause-button` | Toggles video playback |
| Progress Bar | Range Input | `progress-bar` | Scrub through the video timeline |
| Volume Slider | Range Input | `volume-slider` | Adjust volume (0–100%) |
| Mute Toggle | Button | `mute-button` | Toggle audio mute |
| Quality Selector | Button + Dropdown | `quality-selector` | Manual quality override (Auto, 360p, 480p, 720p, 1080p) |
| Playback Speed | Button + Dropdown | `playback-speed-selector` | Change speed (0.25x – 2x) |
| Fullscreen | Button | `fullscreen-button` | Toggle fullscreen mode |
| Bitrate Display | Div | `current-bitrate-display` | Shows current stream bitrate |

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Space` | Toggle play/pause |
| `M` | Toggle mute |
| `F` | Toggle fullscreen |
| `→` (Right Arrow) | Seek forward 5 seconds |
| `←` (Left Arrow) | Seek backward 5 seconds |
| `↑` (Up Arrow) | Increase volume |
| `↓` (Down Arrow) | Decrease volume |

---

## 💾 Progress Persistence

- **Auto-save**: Watch progress is saved to `localStorage` every 3 seconds during playback
- **Resume**: On page reload, playback resumes from the last saved position
- **Completion**: When 95%+ of the video is watched, `video-completed` is set to `true` in `localStorage`
- **Preferences**: Volume, mute state, and playback speed are also persisted

### localStorage Keys

| Key | Value | Description |
|-----|-------|-------------|
| `video-progress` | Number (seconds) | Current playback position |
| `video-completed` | `"true"` | Set when ≥95% of video is watched |
| `video-volume` | Number (0–100) | Volume level |
| `video-muted` | `"true"/"false"` | Mute state |
| `video-speed` | Number | Playback rate |

---

## 🐳 Docker Configuration

### Dockerfile
- Based on `nginx:alpine` for minimal image size
- Custom Nginx config with security headers, CORS, and gzip compression
- Healthcheck via `curl` to `/health` endpoint

### docker-compose.yml
- Exposes port `8080` → container port `80`
- Includes a healthcheck (30s interval, 10s timeout, 3 retries)
- Automatic restart policy: `unless-stopped`

### Verify

```bash
# Check container health
docker-compose ps

# View logs
docker-compose logs -f web

# Check health endpoint
curl http://localhost:8080/health
```

---

## 📝 Transcoding

See [`transcoding.md`](./transcoding.md) for complete FFmpeg commands used to create HLS renditions, with detailed explanations of every parameter.

---

## 🌐 Browser Support

- Chrome 51+ ✅
- Firefox 52+ ✅
- Safari 10+ ✅ (native HLS)
- Edge 79+ ✅

---

## 📄 License

This project was built as a learning exercise for the Partnr platform task: *"Build a Video Streaming Platform with HLS, Custom Controls, and CDN Integration."*
