/* Game 2: Pixel Memory Match — Arcade Pixel Skeleton */
(function () {
  "use strict";

  const BEST_KEY = "memory_best_moves";
  const MISMATCH_DELAY_MS = 650;

  // 8 crisp offline pixel-grid SVG icons (zero external assets)
  const SYMBOLS = [
    {
      name: "Heart",
      svg:
        '<svg viewBox="0 0 8 8" aria-hidden="true">' +
        '<path d="M1 2h2v1h2V2h2v2H6v1H5v1H4v1H3V6H2V5H1V4H0V2z" fill="#ff4d6d"/>' +
        "</svg>",
    },
    {
      name: "Star",
      svg:
        '<svg viewBox="0 0 8 8" aria-hidden="true">' +
        '<path d="M3 0h2v2h3v2H6v1h1v3H5V6H3v2H1V5h1V4H0V2h3z" fill="#f5b700"/>' +
        "</svg>",
    },
    {
      name: "Diamond",
      svg:
        '<svg viewBox="0 0 8 8" aria-hidden="true">' +
        '<path d="M3 0h2v1h1v1h1v1h1v2H7v1H6v1H5v1H3V7H2V6H1V5H0V3h1V2h1V1h1z" fill="#24e1ff"/>' +
        "</svg>",
    },
    {
      name: "Bolt",
      svg:
        '<svg viewBox="0 0 8 8" aria-hidden="true">' +
        '<path d="M4 0h3L5 3h2L2 8l1-4H1z" fill="#ffe66d"/>' +
        "</svg>",
    },
    {
      name: "Coin",
      svg:
        '<svg viewBox="0 0 8 8" aria-hidden="true">' +
        '<rect x="1" y="1" width="6" height="6" fill="#f5b700"/>' +
        '<rect x="2" y="2" width="4" height="4" fill="#0f1320"/>' +
        '<rect x="3" y="2" width="2" height="4" fill="#f5b700"/>' +
        "</svg>",
    },
    {
      name: "Slime",
      svg:
        '<svg viewBox="0 0 8 8" aria-hidden="true">' +
        '<path d="M2 2h4v1h1v2h1v2H0V5h1V3h1z" fill="#38ef7d"/>' +
        '<rect x="2" y="4" width="1" height="1" fill="#0f1320"/>' +
        '<rect x="5" y="4" width="1" height="1" fill="#0f1320"/>' +
        "</svg>",
    },
    {
      name: "Cross",
      svg:
        '<svg viewBox="0 0 8 8" aria-hidden="true">' +
        '<path d="M3 0h2v3h3v2H5v3H3V5H0V3h3z" fill="#f4f1de"/>' +
        "</svg>",
    },
    {
      name: "Key",
      svg:
        '<svg viewBox="0 0 8 8" aria-hidden="true">' +
        '<rect x="1" y="2" width="3" height="3" fill="#ff9f1c"/>' +
        '<rect x="2" y="3" width="1" height="1" fill="#0f1320"/>' +
        '<rect x="4" y="3" width="4" height="1" fill="#ff9f1c"/>' +
        '<rect x="6" y="4" width="1" height="2" fill="#ff9f1c"/>' +
        "</svg>",
    },
  ];

  let cleanupFn = null;

  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return m + ":" + s;
  }

  const game = {
    id: "memory",
    slot: "GAME 02",
    title: "Pixel Pairs",
    accent: "cyan",
    description: "Flip cards and match all 8 retro pixel icon pairs.",
    iconSvg:
      '<svg width="36" height="36" viewBox="0 0 12 12" aria-hidden="true">' +
      '<rect x="1" y="1" width="4" height="4" fill="#24e1ff"/>' +
      '<rect x="7" y="1" width="4" height="4" fill="#41507d"/>' +
      '<rect x="1" y="7" width="4" height="4" fill="#41507d"/>' +
      '<rect x="7" y="7" width="4" height="4" fill="#24e1ff"/>' +
      "</svg>",

    getStatLabel(api) {
      const best = api.getBest(BEST_KEY, 0);
      return best > 0 ? "BEST: " + best + " MOVES" : "BEST: --";
    },

    mount(stage, api) {
      let deck = [];
      let flipped = [];
      let matchedCount = 0;
      let moves = 0;
      let seconds = 0;
      let locked = false;
      let timerId = null;
      let mismatchTimer = null;
      let buttons = [];

      const toolbar = document.createElement("div");
      toolbar.className = "game-toolbar";

      const titleTag = document.createElement("span");
      titleTag.className = "muted";
      titleTag.textContent = "4x4 BOARD · 8 PAIRS";

      const btnReset = document.createElement("button");
      btnReset.type = "button";
      btnReset.className = "btn btn-accent-2 btn-sm";
      btnReset.textContent = "SHUFFLE";

      toolbar.append(titleTag, btnReset);

      const statusEl = document.createElement("div");
      statusEl.className = "status-banner";
      statusEl.setAttribute("role", "status");
      statusEl.setAttribute("aria-live", "polite");

      const gridEl = document.createElement("div");
      gridEl.className = "mem-grid";
      gridEl.setAttribute("role", "grid");
      gridEl.setAttribute("aria-label", "Memory Match Cards");

      const scoreboard = document.createElement("div");
      scoreboard.className = "scoreboard";
      const boxMoves = document.createElement("div");
      boxMoves.className = "score-box";
      const boxPairs = document.createElement("div");
      boxPairs.className = "score-box";
      const boxTime = document.createElement("div");
      boxTime.className = "score-box";
      scoreboard.append(boxMoves, boxPairs, boxTime);

      stage.append(toolbar, statusEl, gridEl, scoreboard);

      function clearTimers() {
        if (timerId !== null) {
          window.clearInterval(timerId);
          timerId = null;
        }
        if (mismatchTimer !== null) {
          window.clearTimeout(mismatchTimer);
          mismatchTimer = null;
        }
      }

      function syncHud() {
        const best = api.getBest(BEST_KEY, 0);
        api.updateHud(best > 0 ? "BEST: " + best + " MOVES" : "BEST: --");
        boxMoves.innerHTML = "<span>MOVES</span><strong>" + moves + "</strong>";
        boxPairs.innerHTML =
          "<span>PAIRS</span><strong>" + matchedCount + "/" + SYMBOLS.length + "</strong>";
        boxTime.innerHTML = "<span>TIME</span><strong>" + formatTime(seconds) + "</strong>";
      }

      function startClockIfNeeded() {
        if (timerId !== null) return;
        timerId = window.setInterval(() => {
          seconds += 1;
          syncHud();
        }, 1000);
      }

      function renderCard(idx) {
        const card = deck[idx];
        const btn = buttons[idx];
        btn.classList.toggle("is-open", card.open && !card.matched);
        btn.classList.toggle("is-matched", card.matched);
        btn.disabled = card.matched;
        if (card.open || card.matched) {
          btn.innerHTML = card.symbol.svg;
          btn.setAttribute(
            "aria-label",
            "Card " + (idx + 1) + ": " + card.symbol.name + (card.matched ? " matched" : "")
          );
        } else {
          btn.innerHTML = '<span class="mem-back-mark" aria-hidden="true">?</span>';
          btn.setAttribute("aria-label", "Card " + (idx + 1) + ": hidden");
        }
      }

      function onCardClick(idx) {
        const card = deck[idx];
        if (locked || card.open || card.matched) return;

        startClockIfNeeded();
        card.open = true;
        flipped.push(idx);
        renderCard(idx);

        if (flipped.length < 2) return;

        moves += 1;
        const [a, b] = flipped;
        if (deck[a].symbol.name === deck[b].symbol.name) {
          deck[a].matched = true;
          deck[b].matched = true;
          matchedCount += 1;
          flipped = [];
          renderCard(a);
          renderCard(b);
          syncHud();

          if (matchedCount === SYMBOLS.length) {
            clearTimers();
            const best = api.getBest(BEST_KEY, 0);
            if (best === 0 || moves < best) {
              api.setBest(BEST_KEY, moves);
            }
            statusEl.textContent = "STAGE CLEAR IN " + moves + " MOVES!";
            statusEl.className = "status-banner is-win";
            syncHud();
          } else {
            statusEl.textContent = "PAIR MATCHED!";
            statusEl.className = "status-banner is-win";
          }
        } else {
          locked = true;
          statusEl.textContent = "NO MATCH";
          statusEl.className = "status-banner";
          syncHud();
          mismatchTimer = window.setTimeout(() => {
            mismatchTimer = null;
            deck[a].open = false;
            deck[b].open = false;
            flipped = [];
            locked = false;
            renderCard(a);
            renderCard(b);
            statusEl.textContent = "FIND ALL PAIRS";
          }, MISMATCH_DELAY_MS);
        }
      }

      function initDeck() {
        clearTimers();
        const pairs = SYMBOLS.concat(SYMBOLS);
        deck = shuffle(pairs).map((symbol) => ({
          symbol,
          open: false,
          matched: false,
        }));
        flipped = [];
        matchedCount = 0;
        moves = 0;
        seconds = 0;
        locked = false;

        gridEl.innerHTML = "";
        buttons = [];
        for (let i = 0; i < deck.length; i++) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "mem-card";
          btn.addEventListener("click", () => onCardClick(i));
          buttons.push(btn);
          gridEl.appendChild(btn);
          renderCard(i);
        }

        statusEl.textContent = "FIND ALL PAIRS";
        statusEl.className = "status-banner";
        syncHud();
      }

      btnReset.addEventListener("click", initDeck);
      initDeck();

      cleanupFn = clearTimers;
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
