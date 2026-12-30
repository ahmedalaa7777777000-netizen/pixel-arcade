/* Local Pixel Arcade Hub Controller (No ES modules, works via file://) */
(function () {
  "use strict";

  const STORAGE_PREFIX = "pixel_arcade_v1_";
  const memoryFallback = {};

  function safeGet(key, fallback) {
    try {
      const raw = window.localStorage.getItem(STORAGE_PREFIX + key);
      if (raw === null) return fallback;
      const parsed = JSON.parse(raw);
      return typeof parsed === "number" ? parsed : fallback;
    } catch (_err) {
      return Object.prototype.hasOwnProperty.call(memoryFallback, key)
        ? memoryFallback[key]
        : fallback;
    }
  }

  function safeSet(key, value) {
    memoryFallback[key] = value;
    try {
      window.localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
    } catch (_err) {
      // Ignore storage failures in restricted offline contexts
    }
  }

  const registry = (window.GameHub = window.GameHub || { games: [] });
  const games = registry.games;

  const hubView = document.getElementById("hub-view");
  const gameView = document.getElementById("game-view");
  const gameList = document.getElementById("game-list");
  const gameStage = document.getElementById("game-stage");
  const activeTitle = document.getElementById("active-game-title");
  const activeHud = document.getElementById("active-game-hud");
  const btnHub = document.getElementById("btn-hub");
  const hubHeading = document.getElementById("hub-heading");

  let activeGame = null;

  const api = {
    getBest: safeGet,
    setBest: safeSet,
    updateHud(text) {
      activeHud.textContent = text;
    },
    onReturn: showHub,
  };

  function accentButtonClass(accent) {
    if (accent === "green") return "btn btn-accent-1 card-action";
    if (accent === "cyan") return "btn btn-accent-2 card-action";
    return "btn btn-accent-3 card-action";
  }

  function renderHub() {
    gameList.innerHTML = "";
    games.forEach((game) => {
      const card = document.createElement("article");
      card.className = "game-card";
      card.dataset.accent = game.accent || "red";
      card.setAttribute("role", "listitem");

      const top = document.createElement("div");
      top.className = "game-card-top";

      const slot = document.createElement("span");
      slot.className = "game-slot";
      slot.textContent = game.slot;

      const icon = document.createElement("div");
      icon.className = "game-icon";
      icon.innerHTML = game.iconSvg || "";

      const title = document.createElement("h3");
      title.textContent = game.title;

      const desc = document.createElement("p");
      desc.className = "game-desc";
      desc.textContent = game.description;

      top.append(slot, icon, title, desc);

      const meta = document.createElement("div");
      meta.className = "game-meta";

      const stat = document.createElement("span");
      stat.className = "game-stat";
      stat.textContent = game.getStatLabel ? game.getStatLabel(api) : "";

      const playBtn = document.createElement("button");
      playBtn.type = "button";
      playBtn.className = accentButtonClass(game.accent);
      playBtn.dataset.gameId = game.id;
      playBtn.textContent = "PLAY";
      playBtn.addEventListener("click", () => launchGame(game));

      meta.append(stat, playBtn);
      card.append(top, meta);
      gameList.appendChild(card);
    });
  }

  function unmountActive() {
    if (activeGame && typeof activeGame.unmount === "function") {
      activeGame.unmount();
    }
    activeGame = null;
    gameStage.innerHTML = "";
    activeHud.textContent = "";
  }

  function showHub() {
    unmountActive();
    gameView.hidden = true;
    btnHub.hidden = true;
    hubView.hidden = false;
    renderHub();
    hubHeading.setAttribute("tabindex", "-1");
    hubHeading.focus();
  }

  function launchGame(game) {
    unmountActive();
    activeGame = game;
    activeTitle.textContent = game.slot + " // " + game.title;
    hubView.hidden = true;
    gameView.hidden = false;
    btnHub.hidden = false;
    game.mount(gameStage, api);
    btnHub.focus();
  }

  btnHub.addEventListener("click", showHub);

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && activeGame) {
      e.preventDefault();
      showHub();
    }
  });

  renderHub();
})();
