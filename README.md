# KPlayer TV v3.0.0 — Android TV Box Media Center

**KPlayer TV** is a dedicated media center built for **Android TV Box**, **Google TV**, and **Android TV** devices — featuring a 10-foot 16:9 interface engineered for remote control **D-Pad** navigation (Arrow keys, OK/Enter, Back/Escape, Play/Pause).

## Highlights

- **10-Foot TV Box Interface:** Full-bleed 16:9 widescreen navigation rail, crisp D-Pad focus highlights, TV ambient screensaver mode, and 14 cinema & high-contrast themes in 3 languages (PT-BR, EN, ES).
- **Live IPTV + EPG, Movies & Series:** On-demand categories, Live EPG progress, instant search, custom `.m3u` / `.m3u8` URL and file playlists, and fullscreen HLS/MP4 playback.
- **Online Radio:** Public Radio-Browser directory + local `.pls` / `.m3u` user stations and favorites.
- **Hi-Fi Music & Visualizers:** Local/USB music playback, synced `.LRC` lyrics, 10 real-time audio visualizers, equalizer presets, and sleep timer.
- **Local Videos, Live Football (Placar da Bola), News, Weather & USB Storage Explorer.**

## Running the Web TV Interface

```bash
npm install
npm run dev
```

## Building the Native Android TV Box APK

```bash
cd android
gradle assembleRelease --no-daemon
```
