# Playz TV for Windows

A modern, dark-mode IPTV & Streaming Player desktop application built with **Electron**, **React**, **TypeScript**, **Tailwind CSS**, and **HLS.js**.

## Features

- **M3U / M3U8 Playlists**: Load playlists from remote URLs or local `.m3u` / `.m3u8` files.
- **Xtream Codes API**: Sign in with your Xtream server URL, username, and password to load Live TV, Movies/VOD, and EPG automatically.
- **Live TV Program Guide (EPG)**: XMLTV parser with current & upcoming program progress bars and 12h/24h time format support.
- **Adaptive HLS Video Player**: Powered by `hls.js` with live resolution badges, Picture-in-Picture, fullscreen, channel zapping, and automatic stream recovery.
- **Favorites, Search & Watch History**: Instant search across channels and categories, one-click favorites, and automatic watch history persistence.
- **Custom Windows Frame**: Frameless dark titlebar with native minimize, maximize/restore, and close controls.

## Development

```bash
npm install
npm run dev
```

## Testing

```bash
npm test
npm run typecheck
```

## Building the Windows `.exe` Installer

On Windows (or via the included GitHub Actions workflow `.github/workflows/build-windows.yml`):

```bash
npm run build:win
```

This outputs both an NSIS installer (`Playz-TV-1.0.0-x64.exe`) and a portable executable in `release/`.
