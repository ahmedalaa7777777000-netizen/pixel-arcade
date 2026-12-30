/* Game 3: Pixel Snake — Arcade Pixel Skeleton (HTML5 Canvas) */
(function () {
  "use strict";

  const GRID_SIZE = 16;
  const CELL_SIZE = 24;
  const BOARD_PX = GRID_SIZE * CELL_SIZE; // 384x384 logical pixel canvas
  const BASE_TICK_MS = 145;
  const MIN_TICK_MS = 70;
  const SPEED_STEP_MS = 5;
  const BEST_KEY = "snake_high_score";

  const DIRS = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    w: { x: 0, y: -1 },
    s: { x: 0, y: 1 },
    a: { x: -1, y: 0 },
    d: { x: 1, y: 0 },
  };

  let cleanupFn = null;

  const game = {
    id: "snake",
    slot: "GAME 03",
    title: "Pixel Snake",
    accent: "green",
    description: "Retro grid snake. Eat apples, grow longer, beat your score.",
    iconSvg:
      '<svg width="36" height="36" viewBox="0 0 12 12" aria-hidden="true">' +
      '<rect x="2" y="7" width="2" height="2" fill="#22c55e"/>' +
      '<rect x="4" y="7" width="2" height="2" fill="#38ef7d"/>' +
      '<rect x="4" y="5" width="2" height="2" fill="#38ef7d"/>' +
      '<rect x="6" y="5" width="2" height="2" fill="#38ef7d"/>' +
      '<rect x="9" y="2" width="2" height="2" fill="#ff4d6d"/>' +
      "</svg>",

    getStatLabel(api) {
      const best = api.getBest(BEST_KEY, 0);
      return "HIGH SCORE: " + best;
    },

    mount(stage, api) {
      let snake = [];
      let dir = { x: 1, y: 0 };
      let nextDir = { x: 1, y: 0 };
      let food = { x: 10, y: 8 };
      let score = 0;
      let state = "ready"; // ready | playing | paused | gameover
      let rafId = null;
      let lastTime = 0;
      let accumulator = 0;

      const toolbar = document.createElement("div");
      toolbar.className = "game-toolbar";

      const btnGroup = document.createElement("div");
      btnGroup.className = "controls-row";

      const btnStart = document.createElement("button");
      btnStart.type = "button";
      btnStart.className = "btn btn-accent-1 btn-sm";
      btnStart.textContent = "START";

      const btnPause = document.createElement("button");
      btnPause.type = "button";
      btnPause.className = "btn btn-secondary btn-sm";
      btnPause.textContent = "PAUSE";

      btnGroup.append(btnStart, btnPause);

      const btnRestart = document.createElement("button");
      btnRestart.type = "button";
      btnRestart.className = "btn btn-secondary btn-sm";
      btnRestart.textContent = "RESTART";

      toolbar.append(btnGroup, btnRestart);

      const statusEl = document.createElement("div");
      statusEl.className = "status-banner";
      statusEl.setAttribute("role", "status");
      statusEl.setAttribute("aria-live", "polite");

      const canvasWrap = document.createElement("div");
      canvasWrap.className = "snake-canvas-wrap";

      const canvas = document.createElement("canvas");
      canvas.className = "snake-canvas";
      canvas.width = BOARD_PX;
      canvas.height = BOARD_PX;
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", "Pixel Snake game board");
      canvasWrap.appendChild(canvas);

      const ctx = canvas.getContext("2d");

      const scoreboard = document.createElement("div");
      scoreboard.className = "scoreboard";
      const boxScore = document.createElement("div");
      boxScore.className = "score-box";
      const boxBest = document.createElement("div");
      boxBest.className = "score-box";
      const boxLen = document.createElement("div");
      boxLen.className = "score-box";
      scoreboard.append(boxScore, boxBest, boxLen);

      // Accessible on-screen D-pad (great for touch / mouse testing)
      const dpad = document.createElement("div");
      dpad.className = "dpad";
      dpad.setAttribute("aria-label", "Direction controls");

      function makeDirBtn(cls, label, arrowKey, aria) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "dpad-btn " + cls;
        b.textContent = label;
        b.setAttribute("aria-label", aria);
        b.addEventListener("click", () => queueDirection(DIRS[arrowKey], true));
        return b;
      }

      dpad.append(
        makeDirBtn("dpad-up", "▲", "ArrowUp", "Move up"),
        makeDirBtn("dpad-left", "◄", "ArrowLeft", "Move left"),
        makeDirBtn("dpad-down", "▼", "ArrowDown", "Move down"),
        makeDirBtn("dpad-right", "►", "ArrowRight", "Move right")
      );

      const note = document.createElement("p");
      note.className = "helper-note";
      note.textContent = "ARROWS / WASD to move · SPACE / P to pause";

      stage.append(toolbar, statusEl, canvasWrap, scoreboard, dpad, note);

      function getTickMs() {
        return Math.max(MIN_TICK_MS, BASE_TICK_MS - score * SPEED_STEP_MS);
      }

      function spawnFood() {
        const free = [];
        const occupied = new Set(snake.map((s) => s.x + "," + s.y));
        for (let y = 0; y < GRID_SIZE; y++) {
          for (let x = 0; x < GRID_SIZE; x++) {
            if (!occupied.has(x + "," + y)) free.push({ x, y });
          }
        }
        if (free.length === 0) return;
        food = free[Math.floor(Math.random() * free.length)];
      }

      function syncHud() {
        const best = api.getBest(BEST_KEY, 0);
        api.updateHud("SCORE: " + score + " · BEST: " + best);
        boxScore.innerHTML = "<span>SCORE</span><strong>" + score + "</strong>";
        boxBest.innerHTML = "<span>BEST</span><strong>" + best + "</strong>";
        boxLen.innerHTML = "<span>LENGTH</span><strong>" + snake.length + "</strong>";
        btnPause.disabled = state === "ready" || state === "gameover";
        btnPause.textContent = state === "paused" ? "RESUME" : "PAUSE";
        btnStart.textContent = state === "gameover" ? "PLAY AGAIN" : "START";
      }

      function draw() {
        // Checkerboard dark arcade grid
        for (let y = 0; y < GRID_SIZE; y++) {
          for (let x = 0; x < GRID_SIZE; x++) {
            ctx.fillStyle = (x + y) % 2 === 0 ? "#0c101b" : "#111726";
            ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
          }
        }

        // Apple (pixel block + highlight)
        const fx = food.x * CELL_SIZE;
        const fy = food.y * CELL_SIZE;
        ctx.fillStyle = "#ff4d6d";
        ctx.fillRect(fx + 3, fy + 3, CELL_SIZE - 6, CELL_SIZE - 6);
        ctx.fillStyle = "#ffe66d";
        ctx.fillRect(fx + 6, fy + 6, 4, 4);

        // Snake segments
        for (let i = snake.length - 1; i >= 0; i--) {
          const seg = snake[i];
          const sx = seg.x * CELL_SIZE;
          const sy = seg.y * CELL_SIZE;
          if (i === 0) {
            ctx.fillStyle = "#5cf293";
            ctx.fillRect(sx + 1, sy + 1, CELL_SIZE - 2, CELL_SIZE - 2);
            // Crisp pixel eyes
            ctx.fillStyle = "#070910";
            ctx.fillRect(sx + 6, sy + 6, 4, 4);
            ctx.fillRect(sx + 14, sy + 6, 4, 4);
          } else {
            ctx.fillStyle = i % 2 === 0 ? "#38ef7d" : "#22b862";
            ctx.fillRect(sx + 2, sy + 2, CELL_SIZE - 4, CELL_SIZE - 4);
          }
        }
      }

      function step() {
        dir = nextDir;
        const head = snake[0];
        const nx = head.x + dir.x;
        const ny = head.y + dir.y;

        // Wall collision
        if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) {
          endGame();
          return;
        }
        // Self collision
        for (let i = 0; i < snake.length; i++) {
          if (snake[i].x === nx && snake[i].y === ny) {
            endGame();
            return;
          }
        }

        snake.unshift({ x: nx, y: ny });

        if (nx === food.x && ny === food.y) {
          score += 1;
          if (score > api.getBest(BEST_KEY, 0)) {
            api.setBest(BEST_KEY, score);
          }
          spawnFood();
          syncHud();
        } else {
          snake.pop();
        }
        draw();
      }

      function endGame() {
        state = "gameover";
        stopLoop();
        statusEl.textContent = "GAME OVER · SCORE " + score;
        statusEl.className = "status-banner is-over";
        syncHud();
        draw();
      }

      function loop(now) {
        if (state !== "playing") {
          rafId = null;
          return;
        }
        if (lastTime === 0) lastTime = now;
        const dt = Math.min(now - lastTime, 100);
        lastTime = now;
        accumulator += dt;

        const tickMs = getTickMs();
        if (accumulator >= tickMs) {
          accumulator -= tickMs;
          step();
        }
        if (state === "playing") {
          rafId = window.requestAnimationFrame(loop);
        } else {
          rafId = null;
        }
      }

      function startLoop() {
        if (rafId !== null) return;
        lastTime = 0;
        accumulator = 0;
        rafId = window.requestAnimationFrame(loop);
      }

      function stopLoop() {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      }

      function resetGame(autoStart) {
        stopLoop();
        snake = [
          { x: 6, y: 8 },
          { x: 5, y: 8 },
          { x: 4, y: 8 },
        ];
        dir = { x: 1, y: 0 };
        nextDir = { x: 1, y: 0 };
        score = 0;
        spawnFood();

        if (autoStart) {
          state = "playing";
          statusEl.textContent = "PLAYING";
          statusEl.className = "status-banner is-win";
          syncHud();
          draw();
          startLoop();
        } else {
          state = "ready";
          statusEl.textContent = "PRESS START OR ARROW KEY";
          statusEl.className = "status-banner";
          syncHud();
          draw();
        }
      }

      function togglePause() {
        if (state === "playing") {
          state = "paused";
          stopLoop();
          statusEl.textContent = "PAUSED";
          statusEl.className = "status-banner";
          syncHud();
        } else if (state === "paused") {
          state = "playing";
          statusEl.textContent = "PLAYING";
          statusEl.className = "status-banner is-win";
          syncHud();
          startLoop();
        }
      }

      function queueDirection(vec, startIfReady) {
        if (!vec) return;
        // Prevent 180-degree reversal into self
        if (vec.x === -dir.x && vec.y === -dir.y) return;
        nextDir = vec;
        if (startIfReady && state === "ready") {
          state = "playing";
          statusEl.textContent = "PLAYING";
          statusEl.className = "status-banner is-win";
          syncHud();
          startLoop();
        }
      }

      function onKeyDown(e) {
        const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        if (DIRS[key]) {
          e.preventDefault();
          queueDirection(DIRS[key], true);
          return;
        }
        if (key === " " || key === "p") {
          if (e.repeat) return;
          if (state === "ready" || state === "gameover") {
            e.preventDefault();
            resetGame(true);
          } else {
            e.preventDefault();
            togglePause();
          }
        }
      }

      btnStart.addEventListener("click", () => {
        if (state === "ready" || state === "gameover") {
          resetGame(true);
        } else if (state === "paused") {
          togglePause();
        }
      });
      btnPause.addEventListener("click", togglePause);
      btnRestart.addEventListener("click", () => resetGame(true));

      window.addEventListener("keydown", onKeyDown);
      resetGame(false);

      cleanupFn = () => {
        stopLoop();
        window.removeEventListener("keydown", onKeyDown);
      };
    },

    unmount() {
      if (cleanupFn) {
        cleanupFn();
        cleanupFn = null;
      }
    },
  };

  window.GameHub = window.GameHub || { games: [] };
  window.GameHub.games.push(game);
})();
