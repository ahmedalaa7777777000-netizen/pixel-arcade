# Pixel Arcade — Local Games Hub

Offline arcade-pixel website skeleton with 3 classic games. No hosting, domain, build step, or local server required.

## Run Locally
Double-click `index.html` to open directly in any modern browser (`file://`).

*(Optional)* Serve on loopback:
```powershell
python -m http.server 8000 --bind 127.0.0.1
```

## Structure
- `index.html` — Hub shell and active game stage (classic scripts, zero external assets).
- `css/base.css` — Retro pixel arcade theme, semantic tokens, responsive grid, accessible focus states.
- `js/app.js` — View switcher, game registry (`window.GameHub`), safe `localStorage` wrapper.
- `js/games/game1.js` — **Tic-Tac-Toe** (`VS CPU` / `2P LOCAL`, scoreboard).
- `js/games/game2.js` — **Pixel Pairs** (4x4 memory match with offline pixel SVGs).
- `js/games/game3.js` — **Pixel Snake** (HTML5 canvas, Arrows/WASD, pause, on-screen D-pad).

## Controls
- `Tab` / `Enter` / `Space`: Navigate & activate buttons.
- `Escape`: Return to Hub from any game.
- Snake: `Arrow Keys` or `WASD` to steer, `Space` or `P` to pause/resume.
