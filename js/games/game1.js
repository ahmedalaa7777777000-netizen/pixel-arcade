/* Game 1: Tic-Tac-Toe (X-O) — Arcade Pixel Skeleton */
(function () {
  "use strict";

  const WIN_LINES = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];
  const BEST_KEY = "ttt_x_wins";
  const CPU_DELAY_MS = 280;

  let cleanupFn = null;

  function findWinner(board) {
    for (let i = 0; i < WIN_LINES.length; i++) {
      const [a, b, c] = WIN_LINES[i];
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return { player: board[a], line: WIN_LINES[i] };
      }
    }
    return null;
  }

  function pickCpuMove(board) {
    const empty = [];
    for (let i = 0; i < 9; i++) {
      if (!board[i]) empty.push(i);
    }
    if (empty.length === 0) return -1;

    // 1. Win immediately
    for (const idx of empty) {
      board[idx] = "O";
      const won = findWinner(board);
      board[idx] = "";
      if (won) return idx;
    }
    // 2. Block X
    for (const idx of empty) {
      board[idx] = "X";
      const won = findWinner(board);
      board[idx] = "";
      if (won) return idx;
    }
    // 3. Center, corners, then remaining
    const priority = [4, 0, 2, 6, 8, 1, 3, 5, 7];
    for (const idx of priority) {
      if (!board[idx]) return idx;
    }
    return empty[0];
  }

  const game = {
    id: "tictactoe",
    slot: "GAME 01",
    title: "Tic-Tac-Toe",
    accent: "red",
    description: "Classic 3x3 pixel grid. Play 2-player local or vs CPU.",
    iconSvg:
      '<svg width="36" height="36" viewBox="0 0 12 12" aria-hidden="true">' +
      '<rect x="1" y="1" width="2" height="2" fill="#24e1ff"/>' +
      '<rect x="3" y="3" width="2" height="2" fill="#24e1ff"/>' +
      '<rect x="1" y="3" width="2" height="2" fill="#24e1ff"/>' +
      '<rect x="3" y="1" width="2" height="2" fill="#24e1ff"/>' +
      '<rect x="7" y="7" width="4" height="4" fill="none" stroke="#ff4d6d" stroke-width="1.5"/>' +
      '<rect x="0" y="5.5" width="12" height="1" fill="#41507d"/>' +
      '<rect x="5.5" y="0" width="1" height="12" fill="#41507d"/>' +
      "</svg>",

    getStatLabel(api) {
      const wins = api.getBest(BEST_KEY, 0);
      return "X WINS: " + wins;
    },

    mount(stage, api) {
      let board = Array(9).fill("");
      let turn = "X";
      let vsCpu = true;
      let gameOver = false;
      let cpuTimer = null;
      const score = { X: 0, O: 0, draw: 0 };

      const toolbar = document.createElement("div");
      toolbar.className = "game-toolbar";

      const modeGroup = document.createElement("div");
      modeGroup.className = "controls-row";

      const btnCpu = document.createElement("button");
      btnCpu.type = "button";
      btnCpu.className = "btn btn-secondary btn-sm";
      btnCpu.textContent = "VS CPU";

      const btn2p = document.createElement("button");
      btn2p.type = "button";
      btn2p.className = "btn btn-secondary btn-sm";
      btn2p.textContent = "2P LOCAL";

      modeGroup.append(btnCpu, btn2p);

      const btnReset = document.createElement("button");
      btnReset.type = "button";
      btnReset.className = "btn btn-accent-3 btn-sm";
      btnReset.textContent = "RESTART";

      toolbar.append(modeGroup, btnReset);

      const statusEl = document.createElement("div");
      statusEl.className = "status-banner";
      statusEl.setAttribute("role", "status");
      statusEl.setAttribute("aria-live", "polite");

      const boardEl = document.createElement("div");
      boardEl.className = "ttt-board";
      boardEl.setAttribute("role", "grid");
      boardEl.setAttribute("aria-label", "Tic-Tac-Toe Board");

      const cells = [];
      for (let i = 0; i < 9; i++) {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "ttt-cell";
        cell.dataset.index = String(i);
        cell.setAttribute("aria-label", "Cell " + (i + 1) + " empty");
        cell.addEventListener("click", () => handlePlayerClick(i));
        cells.push(cell);
        boardEl.appendChild(cell);
      }

      const scoreboard = document.createElement("div");
      scoreboard.className = "scoreboard";
      const boxX = document.createElement("div");
      boxX.className = "score-box";
      const boxDraw = document.createElement("div");
      boxDraw.className = "score-box";
      const boxO = document.createElement("div");
      boxO.className = "score-box";
      scoreboard.append(boxX, boxDraw, boxO);

      const note = document.createElement("p");
      note.className = "helper-note";
      note.textContent = "Click or press Enter/Space on any empty square.";

      stage.append(toolbar, statusEl, boardEl, scoreboard, note);

      function clearCpuTimer() {
        if (cpuTimer !== null) {
          window.clearTimeout(cpuTimer);
          cpuTimer = null;
        }
      }

      function syncHud() {
        const totalWins = api.getBest(BEST_KEY, 0);
        api.updateHud("TOTAL X WINS: " + totalWins);
        boxX.innerHTML = "<span>PLAYER X</span><strong>" + score.X + "</strong>";
        boxDraw.innerHTML = "<span>DRAWS</span><strong>" + score.draw + "</strong>";
        boxO.innerHTML =
          "<span>" + (vsCpu ? "CPU O" : "PLAYER O") + "</span><strong>" + score.O + "</strong>";
        btnCpu.setAttribute("aria-pressed", String(vsCpu));
        btn2p.setAttribute("aria-pressed", String(!vsCpu));
      }

      function renderBoard(winLine) {
        const winSet = new Set(winLine || []);
        for (let i = 0; i < 9; i++) {
          const val = board[i];
          const cell = cells[i];
          cell.textContent = val;
          cell.classList.toggle("is-x", val === "X");
          cell.classList.toggle("is-o", val === "O");
          cell.classList.toggle("is-win", winSet.has(i));
          cell.disabled = gameOver || val !== "" || (vsCpu && turn === "O");
          cell.setAttribute(
            "aria-label",
            "Cell " + (i + 1) + (val ? " " + val : " empty")
          );
        }
      }

      function finishOrContinue() {
        const win = findWinner(board);
        if (win) {
          gameOver = true;
          score[win.player] += 1;
          if (win.player === "X") {
            api.setBest(BEST_KEY, api.getBest(BEST_KEY, 0) + 1);
          }
          statusEl.textContent = "WINNER: " + win.player + "!";
          statusEl.className = "status-banner is-win";
          renderBoard(win.line);
          syncHud();
          return;
        }
        if (board.every(Boolean)) {
          gameOver = true;
          score.draw += 1;
          statusEl.textContent = "DRAW GAME";
          statusEl.className = "status-banner is-over";
          renderBoard();
          syncHud();
          return;
        }
        turn = turn === "X" ? "O" : "X";
        statusEl.textContent =
          vsCpu && turn === "O" ? "CPU THINKING..." : "TURN: " + turn;
        statusEl.className = "status-banner";
        renderBoard();
        syncHud();

        if (vsCpu && turn === "O") {
          cpuTimer = window.setTimeout(() => {
            cpuTimer = null;
            if (gameOver) return;
            const move = pickCpuMove(board);
            if (move >= 0) {
              board[move] = "O";
              finishOrContinue();
            }
          }, CPU_DELAY_MS);
        }
      }

      function handlePlayerClick(index) {
        if (gameOver || board[index] !== "" || (vsCpu && turn === "O")) return;
        board[index] = turn;
        finishOrContinue();
      }

      function resetRound() {
        clearCpuTimer();
        board = Array(9).fill("");
        turn = "X";
        gameOver = false;
        statusEl.textContent = "TURN: X";
        statusEl.className = "status-banner";
        renderBoard();
        syncHud();
      }

      btnCpu.addEventListener("click", () => {
        if (!vsCpu) {
          vsCpu = true;
          resetRound();
        }
      });
      btn2p.addEventListener("click", () => {
        if (vsCpu) {
          vsCpu = false;
          resetRound();
        }
      });
      btnReset.addEventListener("click", resetRound);

      resetRound();

      cleanupFn = () => {
        clearCpuTimer();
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
