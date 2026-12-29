// Main application and Canvas 2D rendering loop for G0865: COBALT PERISCOPE
(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayDesc = document.getElementById("overlay-desc");
  const btnStart = document.getElementById("btn-start");
  const btnMute = document.getElementById("btn-mute");
  const btnRestart = document.getElementById("btn-restart");
  const btnPause = document.getElementById("btn-pause");
  const btnSelectLevel = document.getElementById("btn-select-level");
  const btnInstructions = document.getElementById("btn-instructions");
  const btnSettings = document.getElementById("btn-settings");
  const btnMenuSound = document.getElementById("btn-menu-sound");
  const btnSubpanelBack = document.getElementById("btn-subpanel-back");
  const menuMain = document.getElementById("menu-main");
  const menuStats = document.getElementById("menu-stats");
  const menuSubpanel = document.getElementById("menu-subpanel");
  const subpanelBody = document.getElementById("subpanel-body");
  const statCompleted = document.getElementById("stat-completed");
  const statUnlocked = document.getElementById("stat-unlocked");

  const hudLevel = document.getElementById("hud-level");
  const hudCoords = document.getElementById("hud-coords");
  const hudMoves = document.getElementById("hud-moves");
  const hudMoveBar = document.getElementById("hud-move-bar");
  const hudPrismCount = document.getElementById("hud-prism-count");
  const hudPrismDir = document.getElementById("hud-prism-dir");
  const hudMagnetic = document.getElementById("hud-magnetic");
  const touchControls = document.getElementById("touch-controls");

  const audio = new window.CobaltAudio();
  const levels = window.COBALT_LEVELS;
  const gridEngine = new window.CobaltGridEngine();
  const gridPlayer = new window.CobaltPlayer(1, 1, "RIGHT");
  const periscopeNodes = new window.CobaltPeriscopeNodes([
    { id: "P1", col: 1, row: 1, dir: "RIGHT" },
    { id: "P2", col: 5, row: 1, dir: "DOWN" },
    { id: "P3", col: 5, row: 4, dir: "LEFT" },
    { id: "P4", col: 2, row: 4, dir: "UP" }
  ]);
  const sentryManager = new window.CobaltSentryManager();
  let moveCooldown = 0;
  const MOVE_COOLDOWN_TIME = 0.14;
  let maxMoves = 24;
  let movesRemaining = 24;
  let floatingFeedbacks = [];
  let tremorTimer = 0;
  let tremorWarningTimer = 0;
  let shakeTimer = 0;
  let surgeTimer = 0;
  let surgeActiveTimer = 0;
  const SURGE_INTERVAL = 18;
  const SURGE_DURATION = 2.0;

  const SCREEN = {
    TITLE: "TITLE",
    GAMEPLAY: "GAMEPLAY",
    LEVEL_SELECT: "LEVEL_SELECT",
    INSTRUCTIONS: "INSTRUCTIONS",
    SETTINGS: "SETTINGS",
    PAUSE: "PAUSE",
    VICTORY: "VICTORY",
    FAILURE: "FAILURE"
  };

  const keys = {};
  let currentScreen = SCREEN.TITLE;
  let currentLevelIndex = 0;
  let lastTime = 0;
  let turnSensitivity = 1.0;

  const STORAGE_KEY = "cobalt_periscope_progress";
  const SETTINGS_KEY = "cobalt_periscope_settings";
  let progress = {
    highestUnlocked: 0,
    completed: [],
    bestMoves: {}
  };
  let settings = {
    muted: false,
    tremorShake: true,
    onScreenControls: false,
    turnSensitivity: 1.0
  };

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && typeof saved.highestUnlocked === "number" && Array.isArray(saved.completed)) {
      progress = { bestMoves: {}, ...saved };
    }
    const savedSettings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
    if (savedSettings && typeof savedSettings === "object") {
      settings = { ...settings, ...savedSettings };
      audio.muted = !!settings.muted;
      turnSensitivity = settings.turnSensitivity || 1.0;
    }
  } catch {
    // Ignore storage errors
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage errors
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }

  function updateMenuStats() {
    statCompleted.textContent = `${progress.completed.length} / ${levels.length}`;
    const unlockedNum = Math.min(levels.length, progress.highestUnlocked + 1);
    statUnlocked.textContent = `SECTOR ${String(unlockedNum).padStart(2, "0")}`;
  }

  const player = {
    bearing: 0, // 0..360 degrees
    depth: 12,  // 12m = periscope, 35m = deep dive
    targetDepth: 12,
    hull: 100,
    torpedoes: 6,
    sonarTimer: 0,
    sonarCooldown: 0,
    detection: 0, // 0..100
    reloadTimer: 0
  };

  let ships = [];
  let torpedoes = [];
  let depthCharges = [];
  let particles = [];
  let waveOffset = 0;

  // Ambient floating sci-fi particles for dark navy atmosphere
  const ambientParticles = Array.from({ length: 48 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: 0.8 + Math.random() * 1.8,
    vx: (Math.random() - 0.5) * 14,
    vy: -6 - Math.random() * 14,
    alpha: 0.15 + Math.random() * 0.45,
    cyan: Math.random() > 0.4
  }));

  function normAngle(deg) {
    return ((deg % 360) + 360) % 360;
  }

  function angleDiff(a, b) {
    let d = normAngle(a - b);
    if (d > 180) d -= 360;
    return d;
  }

  function loadLevel(index) {
    const lvl = levels[index];
    currentLevelIndex = index;
    player.bearing = 0;
    player.depth = 12;
    player.targetDepth = 12;
    player.torpedoes = lvl.torpedoes;
    player.sonarTimer = 0;
    player.sonarCooldown = 0;
    player.detection = 0;
    player.reloadTimer = 0;
    maxMoves = lvl.moves || 24;
    movesRemaining = maxMoves;

    if (lvl.grid) {
      gridEngine.load(lvl.grid);
      gridEngine.computeLayout(canvas.width, canvas.height, 32);
    }
    if (lvl.playerStart) {
      gridPlayer.reset(lvl.playerStart.col, lvl.playerStart.row, lvl.playerStart.dir || "RIGHT");
    }
    if (lvl.nodes) {
      periscopeNodes.load(lvl.nodes);
    }
    if (lvl.sentries) {
      sentryManager.load(lvl.sentries);
    } else {
      sentryManager.load([]);
    }

    ships = lvl.ships.map((s, i) => ({
      id: i,
      type: s.type,
      bearing: normAngle(s.bearing),
      distance: s.distance, // 0.35..0.9
      speed: s.speed,
      hp: s.hp,
      maxHp: s.hp,
      alertTimer: 0,
      attackCooldown: 2.5 + Math.random() * 2
    }));

    torpedoes = [];
    depthCharges = [];
    particles = [];
    floatingFeedbacks = [];
    tremorTimer = currentLevelIndex === 1 ? 22 : currentLevelIndex >= 2 ? 18 : 0;
    tremorWarningTimer = 0;
    shakeTimer = 0;
    surgeTimer = currentLevelIndex >= 2 ? SURGE_INTERVAL : 0;
    surgeActiveTimer = 0;
    updateHUD();
  }

  const ScreenManager = {
    go(screen, opts = {}) {
      currentScreen = screen;
      if (screen === SCREEN.GAMEPLAY) {
        overlay.classList.add("hidden");
        return;
      }

      overlay.classList.remove("hidden");
      if (screen === SCREEN.TITLE) {
        overlayTitle.textContent = "G0865: COBALT PERISCOPE";
        overlayDesc.textContent = "Sweep the 360° horizon, sink hostile surface vessels, and dive beneath the waves before enemy destroyers lock onto your periscope.";
        btnStart.textContent = "START MISSION";
        menuMain.classList.remove("hidden");
        menuStats.classList.remove("hidden");
        menuSubpanel.classList.add("hidden");
        updateMenuStats();
      } else if (screen === SCREEN.LEVEL_SELECT || screen === SCREEN.INSTRUCTIONS || screen === SCREEN.SETTINGS) {
        menuMain.classList.add("hidden");
        menuSubpanel.classList.remove("hidden");
        subpanelBody.innerHTML = opts.html || "";
      } else if (screen === SCREEN.PAUSE) {
        overlayTitle.textContent = "PAUSED";
        overlayDesc.textContent = "Periscope locked. Resume mission or return to the main menu.";
        menuMain.classList.add("hidden");
        menuStats.classList.add("hidden");
        menuSubpanel.classList.remove("hidden");
        subpanelBody.innerHTML = `<button id="btn-resume-now" class="primary-btn" type="button" style="width:100%">RESUME MISSION</button>`;
        document.getElementById("btn-resume-now").addEventListener("click", () => ScreenManager.go(SCREEN.GAMEPLAY));
      } else if (screen === SCREEN.VICTORY) {
        overlayTitle.textContent = opts.title || "MISSION ACCOMPLISHED";
        overlayDesc.textContent = opts.desc || "All hostile fleets neutralized.";
        menuMain.classList.add("hidden");
        menuStats.classList.remove("hidden");
        menuSubpanel.classList.remove("hidden");
        updateMenuStats();
        const nextLabel = opts.hasNext ? "NEXT SECTOR" : "PLAY AGAIN";
        subpanelBody.innerHTML = `<button id="btn-victory-next" class="primary-btn" type="button" style="width:100%">${nextLabel}</button>`;
        document.getElementById("btn-victory-next").addEventListener("click", () => {
          startGame(opts.hasNext ? currentLevelIndex + 1 : 0);
        });
      } else if (screen === SCREEN.FAILURE) {
        overlayTitle.textContent = opts.title || "MISSION FAILED";
        overlayDesc.textContent = opts.desc || "G0865 was lost.";
        menuMain.classList.add("hidden");
        menuStats.classList.remove("hidden");
        menuSubpanel.classList.remove("hidden");
        updateMenuStats();
        subpanelBody.innerHTML = `<button id="btn-retry-now" class="primary-btn" type="button" style="width:100%">RETRY SECTOR</button>`;
        document.getElementById("btn-retry-now").addEventListener("click", () => startGame(currentLevelIndex));
      }
    }
  };

  function startGame(levelIdx = null) {
    audio.ensureContext();
    const targetIdx = levelIdx !== null ? levelIdx : progress.highestUnlocked;
    player.hull = 100;
    loadLevel(targetIdx);
    ScreenManager.go(SCREEN.GAMEPLAY);
  }

  function togglePause() {
    if (currentScreen === SCREEN.GAMEPLAY) {
      ScreenManager.go(SCREEN.PAUSE);
    } else if (currentScreen === SCREEN.PAUSE) {
      ScreenManager.go(SCREEN.GAMEPLAY);
    }
  }

  function fireTorpedo() {
    if (currentScreen !== SCREEN.GAMEPLAY) return;
    if (player.torpedoes <= 0 || player.reloadTimer > 0) return;

    player.torpedoes -= 1;
    player.reloadTimer = 0.65;
    torpedoes.push({
      bearing: player.bearing,
      distance: 0.12,
      speed: 0.42
    });
    audio.playTorpedoLaunch();
    updateHUD();
  }

  function triggerSonar() {
    if (currentScreen !== SCREEN.GAMEPLAY) return;
    if (player.sonarCooldown > 0) return;
    player.sonarTimer = 3.5;
    player.sonarCooldown = 5.0;
    player.detection = Math.min(100, player.detection + 22);
    audio.playSonarPing();
  }

  function spawnExplosion(bearing, distance, count = 18) {
    for (let i = 0; i < count; i++) {
      particles.push({
        bearing: bearing + (Math.random() - 0.5) * 6,
        distance: distance + (Math.random() - 0.5) * 0.04,
        vx: (Math.random() - 0.5) * 18,
        vy: -Math.random() * 45 - 10,
        life: 0.6 + Math.random() * 0.5,
        maxLife: 1.1,
        color: Math.random() > 0.35 ? "#ffb020" : "#38e8ff"
      });
    }
  }

  function update(dt) {
    waveOffset += dt * 1.8;

    for (const ap of ambientParticles) {
      ap.x += ap.vx * dt;
      ap.y += ap.vy * dt;
      if (ap.y < -10) {
        ap.y = canvas.height + 10;
        ap.x = Math.random() * canvas.width;
      }
      if (ap.x < -10) ap.x = canvas.width + 10;
      if (ap.x > canvas.width + 10) ap.x = -10;
    }

    if (currentScreen !== SCREEN.GAMEPLAY) return;

    // Grid movement with input cooldown (one tile per valid step)
    if (moveCooldown > 0) moveCooldown -= dt;
    if (moveCooldown <= 0 && gridEngine.rows > 0) {
      let dx = 0;
      let dy = 0;
      if (keys["KeyW"] || keys["ArrowUp"]) dy = -1;
      else if (keys["KeyS"] || keys["ArrowDown"]) dy = 1;
      else if (keys["KeyA"] || keys["ArrowLeft"]) dx = -1;
      else if (keys["KeyD"] || keys["ArrowRight"]) dx = 1;

      if (dx !== 0 || dy !== 0) {
        if (gridPlayer.move(dx, dy, gridEngine)) {
          movesRemaining = Math.max(0, movesRemaining - 1);
          updateHUD();
          const steppedTile = gridEngine.getTile(gridPlayer.col, gridPlayer.row);
          if (steppedTile && steppedTile.type === window.COBALT_TILE.SYNC && !steppedTile.spent && periscopeNodes.isIlluminated(gridPlayer.col, gridPlayer.row)) {
            steppedTile.spent = true;
            movesRemaining = Math.min(maxMoves, movesRemaining + 1);
            const pos = gridEngine.gridToScreen(gridPlayer.col, gridPlayer.row);
            floatingFeedbacks.push({
              text: "+1 MOVE",
              x: pos.cx,
              y: pos.cy - 12,
              life: 1.0
            });
            updateHUD();
          }
          if (steppedTile && steppedTile.type === window.COBALT_TILE.EXIT) {
            let allReceptorsPowered = true;
            for (let r = 0; r < gridEngine.rows; r++) {
              for (let c = 0; c < gridEngine.cols; c++) {
                const t = gridEngine.getTile(c, r);
                if (t && t.type === window.COBALT_TILE.RECEPTOR && !periscopeNodes.isIlluminated(c, r)) {
                  allReceptorsPowered = false;
                }
              }
            }
            if (!allReceptorsPowered) {
              const pos = gridEngine.gridToScreen(gridPlayer.col, gridPlayer.row);
              floatingFeedbacks.push({
                text: "POWER RECEPTOR R FIRST!",
                x: pos.cx,
                y: pos.cy - 14,
                life: 1.3
              });
            } else {
              if (!progress.completed.includes(currentLevelIndex)) {
                progress.completed.push(currentLevelIndex);
              }
              const movesUsed = Math.max(0, maxMoves - movesRemaining);
              const prevBest = progress.bestMoves[currentLevelIndex];
              if (prevBest === undefined || movesUsed < prevBest) {
                progress.bestMoves[currentLevelIndex] = movesUsed;
              }
              if (currentLevelIndex + 1 < levels.length && currentLevelIndex + 1 > progress.highestUnlocked) {
                progress.highestUnlocked = currentLevelIndex + 1;
              }
              saveProgress();
              if (currentLevelIndex + 1 < levels.length) {
                const nextLvl = levels[currentLevelIndex + 1];
                ScreenManager.go(SCREEN.VICTORY, {
                  title: "SECTOR CLEARED",
                  desc: `${nextLvl.name}: ${nextLvl.brief}`,
                  hasNext: true
                });
              } else {
                ScreenManager.go(SCREEN.VICTORY, {
                  title: "MISSION ACCOMPLISHED",
                  desc: "All sectors secured!",
                  hasNext: false
                });
              }
              return;
            }
          }
          if (steppedTile && steppedTile.type === window.COBALT_TILE.HAZARD && !periscopeNodes.isIlluminated(gridPlayer.col, gridPlayer.row)) {
            audio.playHit();
            ScreenManager.go(SCREEN.FAILURE, {
              title: "HAZARD CORRIDOR BREACH",
              desc: "Entered an unpowered volatile hazard corridor."
            });
            return;
          }
          if (sentryManager.checkCollision(gridPlayer.col, gridPlayer.row)) {
            audio.playHit();
            ScreenManager.go(SCREEN.FAILURE, {
              title: "SENTRY IMPACT",
              desc: "G0865 collided with a patrolling robotic mine sentry."
            });
            return;
          }
          if (movesRemaining <= 0 && ships.length > 0) {
            ScreenManager.go(SCREEN.FAILURE, {
              title: "OUT OF MOVES",
              desc: "Move budget exhausted before completing the sector."
            });
            return;
          }
        }
        moveCooldown = MOVE_COOLDOWN_TIME;
      }
    }
    gridPlayer.update(dt);
    periscopeNodes.update(dt);

    // Core surges (Level 3+: every 12s, disrupts beam power for SURGE_DURATION)
    if (currentLevelIndex >= 2) {
      if (surgeActiveTimer > 0) {
        surgeActiveTimer -= dt;
        periscopeNodes.beams = [];
        periscopeNodes.illuminatedTiles.clear();
      } else {
        periscopeNodes.computeBeams(gridEngine);
        surgeTimer -= dt;
        if (surgeTimer <= 0) {
          surgeTimer = SURGE_INTERVAL;
          surgeActiveTimer = SURGE_DURATION;
          audio.playHit();
          updateHUD();
        }
      }
    } else {
      periscopeNodes.computeBeams(gridEngine);
    }

    // Magnetic ore tremors (Level 2: every 14s, Level 3+: every 10s)
    if (currentLevelIndex >= 1) {
      tremorTimer -= dt;
      if (tremorTimer <= 0) {
        const interval = currentLevelIndex === 1 ? 22 : 18;
        tremorTimer = interval;
        tremorWarningTimer = 2.5;
        if (settings.tremorShake) shakeTimer = 0.45;
        const candidates = periscopeNodes.nodes.filter((n) => n.id !== "P1");
        if (candidates.length > 0) {
          const target = candidates[Math.floor(Math.random() * candidates.length)];
          periscopeNodes.rotateNode(target.id, 1);
        }
        audio.playHit();
        updateHUD();
      }
    }
    if (tremorWarningTimer > 0) tremorWarningTimer -= dt;
    if (shakeTimer > 0) shakeTimer -= dt;
    sentryManager.update(dt);
    if (sentryManager.checkCollision(gridPlayer.col, gridPlayer.row)) {
      audio.playHit();
      ScreenManager.go(SCREEN.FAILURE, {
        title: "SENTRY IMPACT",
        desc: "G0865 collided with a patrolling robotic mine sentry."
      });
      return;
    }

    // Controls
    const turnSpeed = 58 * turnSensitivity;
    if (keys["KeyA"] || keys["ArrowLeft"]) player.bearing = normAngle(player.bearing - turnSpeed * dt);
    if (keys["KeyD"] || keys["ArrowRight"]) player.bearing = normAngle(player.bearing + turnSpeed * dt);
    if (keys["KeyW"] || keys["ArrowUp"]) player.targetDepth = 12;
    if (keys["KeyS"] || keys["ArrowDown"]) player.targetDepth = 35;

    player.depth += (player.targetDepth - player.depth) * Math.min(1, dt * 4.5);
    if (player.reloadTimer > 0) player.reloadTimer -= dt;
    if (player.sonarTimer > 0) player.sonarTimer -= dt;
    if (player.sonarCooldown > 0) player.sonarCooldown -= dt;

    const isPeriscopeDepth = player.depth < 18;
    if (!isPeriscopeDepth) {
      player.detection = Math.max(0, player.detection - 18 * dt);
    } else {
      player.detection = Math.max(0, player.detection - 4 * dt);
    }

    // Update ships
    for (const ship of ships) {
      ship.bearing = normAngle(ship.bearing + ship.speed * dt);
      if (ship.type === "destroyer" || ship.type === "dreadnought") {
        const diff = Math.abs(angleDiff(ship.bearing, player.bearing));
        if (isPeriscopeDepth && diff < 28) {
          player.detection = Math.min(100, player.detection + 14 * dt);
        }
        if (player.detection > 60) {
          ship.attackCooldown -= dt;
          if (ship.attackCooldown <= 0) {
            ship.attackCooldown = 3.0;
            depthCharges.push({ timer: 1.8 });
          }
        }
      }
    }

    // Update torpedoes
    for (let i = torpedoes.length - 1; i >= 0; i--) {
      const t = torpedoes[i];
      t.distance += t.speed * dt;
      let hit = false;
      for (let j = ships.length - 1; j >= 0; j--) {
        const s = ships[j];
        if (Math.abs(t.distance - s.distance) < 0.06 && Math.abs(angleDiff(t.bearing, s.bearing)) < 6.5) {
          s.hp -= 1;
          hit = true;
          audio.playExplosion();
          spawnExplosion(s.bearing, s.distance, 24);
          if (s.hp <= 0) {
            ships.splice(j, 1);
          }
          break;
        }
      }
      if (hit || t.distance > 1.05) {
        torpedoes.splice(i, 1);
      }
    }

    // Update depth charges
    for (let i = depthCharges.length - 1; i >= 0; i--) {
      depthCharges[i].timer -= dt;
      if (depthCharges[i].timer <= 0) {
        depthCharges.splice(i, 1);
        const dmg = player.depth > 25 ? 8 : 22;
        player.hull = Math.max(0, player.hull - dmg);
        audio.playHit();
        if (player.hull <= 0) {
          ScreenManager.go(SCREEN.FAILURE, {
            title: "HULL BREACHED",
            desc: "G0865 was lost to enemy depth charges."
          });
          return;
        }
      }
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.bearing += p.vx * dt * 0.25;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = floatingFeedbacks.length - 1; i >= 0; i--) {
      const fb = floatingFeedbacks[i];
      fb.life -= dt;
      fb.y -= 28 * dt;
      if (fb.life <= 0) floatingFeedbacks.splice(i, 1);
    }

    // Check win/loss
    if (ships.length === 0) {
      if (!progress.completed.includes(currentLevelIndex)) {
        progress.completed.push(currentLevelIndex);
      }
      const movesUsed = Math.max(0, maxMoves - movesRemaining);
      const prevBest = progress.bestMoves[currentLevelIndex];
      if (prevBest === undefined || movesUsed < prevBest) {
        progress.bestMoves[currentLevelIndex] = movesUsed;
      }
      if (currentLevelIndex + 1 < levels.length && currentLevelIndex + 1 > progress.highestUnlocked) {
        progress.highestUnlocked = currentLevelIndex + 1;
      }
      saveProgress();

      if (currentLevelIndex + 1 < levels.length) {
        const nextLvl = levels[currentLevelIndex + 1];
        ScreenManager.go(SCREEN.VICTORY, {
          title: "SECTOR CLEARED",
          desc: `${nextLvl.name}: ${nextLvl.brief}`,
          hasNext: true
        });
      } else {
        ScreenManager.go(SCREEN.VICTORY, {
          title: "MISSION ACCOMPLISHED",
          desc: "All hostile fleets neutralized. The Cobalt Trench is secure.",
          hasNext: false
        });
      }
    } else if (player.torpedoes === 0 && torpedoes.length === 0) {
      ScreenManager.go(SCREEN.FAILURE, {
        title: "OUT OF TORPEDOES",
        desc: "No ordnance remaining to sink the remaining vessels."
      });
    }

    updateHUD();
  }

  function updateHUD() {
    hudLevel.textContent = `${currentLevelIndex + 1} / ${levels.length}`;
    hudCoords.textContent = `${String(Math.round(player.bearing)).padStart(3, "0")}°, ${Math.round(player.depth)}m`;
    hudMoves.textContent = `${movesRemaining} / ${maxMoves}`;
    const movePct = Math.max(0, Math.min(100, (movesRemaining / maxMoves) * 100));
    hudMoveBar.style.width = `${movePct}%`;
    hudMoveBar.classList.toggle("low", movesRemaining <= Math.max(5, Math.floor(maxMoves * 0.25)));
    hudPrismCount.textContent = String(ships.length);

    if (ships.length > 0) {
      const dirs = ships.slice(0, 2).map((s) => `${String(Math.round(s.bearing)).padStart(3, "0")}°`);
      hudPrismDir.textContent = dirs.join(" | ");
    } else {
      hudPrismDir.textContent = "CLEAR";
    }

    if (surgeActiveTimer > 0) {
      hudMagnetic.textContent = "SURGE!";
    } else if (tremorWarningTimer > 0) {
      hudMagnetic.textContent = "TREMOR!";
    } else if (player.detection >= 60) {
      hudMagnetic.textContent = "LOCKED";
    } else if (player.sonarTimer > 0 || player.detection >= 25) {
      hudMagnetic.textContent = "ACTIVE";
    } else {
      hudMagnetic.textContent = "NOMINAL";
    }
  }

  function draw() {
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) * 0.43;

    ctx.clearRect(0, 0, w, h);

    ctx.save();
    if (shakeTimer > 0) {
      const mag = 6 * (shakeTimer / 0.45);
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    // Outer dark navy sci-fi background with subtle grid lines
    const bgGrad = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, Math.max(w, h) * 0.75);
    bgGrad.addColorStop(0, "#081c38");
    bgGrad.addColorStop(1, "#020813");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(56, 232, 255, 0.06)";
    ctx.lineWidth = 1;
    const gridSize = 36;
    ctx.beginPath();
    for (let gx = 0; gx <= w; gx += gridSize) {
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
    }
    for (let gy = 0; gy <= h; gy += gridSize) {
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
    }
    ctx.stroke();

    // Floating ambient particles
    for (const ap of ambientParticles) {
      ctx.fillStyle = ap.cyan
        ? `rgba(56, 232, 255, ${ap.alpha})`
        : `rgba(77, 163, 255, ${ap.alpha})`;
      ctx.beginPath();
      ctx.arc(ap.x, ap.y, ap.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Render Grid Engine, Periscope Nodes, Sentries, and Player
    if (gridEngine.rows > 0) {
      gridEngine.render(ctx, waveOffset, periscopeNodes.illuminatedTiles);
      periscopeNodes.render(ctx, gridEngine, waveOffset);
      sentryManager.render(ctx, gridEngine, waveOffset);
      gridPlayer.render(ctx, gridEngine, waveOffset);
    }

    // Clip to circular periscope viewport
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    const lvl = levels[currentLevelIndex] || levels[0];
    const isSubmerged = player.depth > 20;

    // Sky & Sea gradient
    const skyGrad = ctx.createLinearGradient(0, cy - radius, 0, cy + radius);
    if (isSubmerged) {
      skyGrad.addColorStop(0, "#04182e");
      skyGrad.addColorStop(1, "#020a16");
    } else {
      skyGrad.addColorStop(0, "#081e3a");
      skyGrad.addColorStop(0.48, "#103a6b");
      skyGrad.addColorStop(0.5, "#07213f");
      skyGrad.addColorStop(1, "#030d1c");
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    // Horizon waves
    if (!isSubmerged) {
      ctx.strokeStyle = "rgba(77, 163, 255, 0.28)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = cx - radius; x <= cx + radius; x += 8) {
        const y = cy + Math.sin((x + waveOffset * 40) * 0.03) * 3;
        if (x === cx - radius) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Draw ships within 70-degree FOV
    const fov = 70;
    for (const ship of ships) {
      const diff = angleDiff(ship.bearing, player.bearing);
      if (Math.abs(diff) > fov / 2) continue;

      const screenX = cx + (diff / (fov / 2)) * radius;
      const scale = (1.15 - ship.distance) * 1.1;
      const shipY = cy - 4 * scale;

      const alpha = isSubmerged ? 0.15 : Math.min(1, lvl.visibility + (player.sonarTimer > 0 ? 0.5 : 0));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(screenX, shipY);
      ctx.scale(scale, scale);

      // Silhouette
      ctx.fillStyle = ship.type === "dreadnought" ? "#ff4757" : ship.type === "destroyer" ? "#ffb020" : "#7da0c4";
      ctx.beginPath();
      ctx.moveTo(-36, 6);
      ctx.lineTo(36, 6);
      ctx.lineTo(28, -6);
      ctx.lineTo(-28, -6);
      ctx.closePath();
      ctx.fill();

      // Superstructure
      ctx.fillRect(-10, -18, 20, 12);
      if (ship.type === "dreadnought") {
        ctx.fillRect(-22, -14, 10, 8);
        ctx.fillRect(12, -14, 10, 8);
      }
      ctx.restore();
    }

    // Draw torpedoes
    for (const t of torpedoes) {
      const diff = angleDiff(t.bearing, player.bearing);
      if (Math.abs(diff) > fov / 2) continue;
      const sx = cx + (diff / (fov / 2)) * radius;
      const sy = cy + (1 - t.distance) * radius * 0.65;
      ctx.fillStyle = "#38e8ff";
      ctx.beginPath();
      ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw particles
    for (const p of particles) {
      const diff = angleDiff(p.bearing, player.bearing);
      if (Math.abs(diff) > fov / 2) continue;
      const sx = cx + (diff / (fov / 2)) * radius;
      const sy = cy - 10 + p.vy * (1 - p.life / p.maxLife);
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(sx, sy, 4, 4);
      ctx.globalAlpha = 1;
    }

    // Periscope reticle
    ctx.strokeStyle = "rgba(56, 232, 255, 0.45)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - radius, cy);
    ctx.lineTo(cx + radius, cy);
    ctx.moveTo(cx, cy - radius);
    ctx.lineTo(cx, cy + radius);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 32, 0, Math.PI * 2);
    ctx.stroke();

    // Sonar ring effect
    if (player.sonarTimer > 0) {
      const p = 1 - player.sonarTimer / 3.5;
      ctx.strokeStyle = `rgba(56, 232, 255, ${1 - p})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * p, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // Periscope bezel with cyan glow and cobalt-blue highlight
    ctx.save();
    ctx.shadowColor = "rgba(56, 232, 255, 0.65)";
    ctx.shadowBlur = 18;
    ctx.strokeStyle = "#1d6fe8";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(56, 232, 255, 0.75)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Detection warning bar
    if (player.detection > 5) {
      ctx.fillStyle = "rgba(255, 71, 87, 0.85)";
      ctx.font = "bold 13px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(`DETECTION: ${Math.round(player.detection)}%`, cx, cy + radius + 28);
    }

    // Floating +1 MOVE feedback
    for (const fb of floatingFeedbacks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, fb.life);
      ctx.fillStyle = "#38e8ff";
      ctx.font = "bold 14px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(fb.text, fb.x, fb.y);
      ctx.restore();
    }

    if (surgeActiveTimer > 0) {
      ctx.fillStyle = "rgba(255, 71, 87, 0.94)";
      ctx.font = "bold 14px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(`CORE SURGE — BEAM POWER DISRUPTED (${surgeActiveTimer.toFixed(1)}s)`, cx, 54);
    }

    if (tremorWarningTimer > 0) {
      ctx.fillStyle = "rgba(255, 176, 32, 0.92)";
      ctx.font = "bold 14px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText("MAGNETIC TREMOR — REALIGN PRISMS", cx, 32);
    }

    ctx.restore();
  }

  function loop(timestamp) {
    const dt = Math.min(0.05, (timestamp - lastTime) / 1000 || 0);
    lastTime = timestamp;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  // Event listeners
  const PREVENT_SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"]);
  window.addEventListener("keydown", (e) => {
    if (PREVENT_SCROLL_KEYS.has(e.code) && currentScreen === SCREEN.GAMEPLAY) {
      e.preventDefault();
    }
    keys[e.code] = true;
    if (e.code === "Space") {
      fireTorpedo();
    } else if (e.code === "KeyE") {
      triggerSonar();
    } else if (e.code === "KeyP" || e.code === "Escape") {
      togglePause();
    } else if (e.code === "KeyR" && currentScreen === SCREEN.GAMEPLAY) {
      startGame(currentLevelIndex);
    } else if (e.code === "KeyM") {
      const muted = audio.toggleMute();
      btnMute.textContent = `AUDIO: ${muted ? "OFF" : "ON"}`;
    } else if (["Digit1", "Digit2", "Digit3", "Digit4"].includes(e.code) && currentScreen === SCREEN.GAMEPLAY) {
      const id = `P${e.code.slice(-1)}`;
      periscopeNodes.rotateNode(id, 1);
    }
  });

  window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
  });

  function getCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height
    };
  }

  function handleNodePointer(clientX, clientY, delta) {
    if (currentScreen !== SCREEN.GAMEPLAY) return false;
    const { x, y } = getCanvasCoords(clientX, clientY);
    const { col, row, inBounds } = gridEngine.screenToGrid(x, y);
    if (!inBounds) return false;
    const node = periscopeNodes.getNodeAt(col, row);
    if (!node) return false;
    periscopeNodes.rotateNode(node.id, delta);
    return true;
  }

  canvas.addEventListener("click", (e) => {
    if (!handleNodePointer(e.clientX, e.clientY, 1)) {
      fireTorpedo();
    }
  });

  canvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    handleNodePointer(e.clientX, e.clientY, -1);
  });

  canvas.addEventListener("touchstart", (e) => {
    if (e.touches.length > 0) {
      const t = e.touches[0];
      if (handleNodePointer(t.clientX, t.clientY, 1)) {
        e.preventDefault();
      }
    }
  }, { passive: false });

  function syncSoundButtons() {
    settings.muted = audio.muted;
    saveSettings();
    const label = audio.muted ? "OFF" : "ON";
    btnMute.textContent = `AUDIO: ${label}`;
    btnMenuSound.textContent = `SOUND: ${label}`;
  }

  btnStart.addEventListener("click", () => startGame());
  btnRestart.addEventListener("click", () => startGame(currentLevelIndex));
  btnPause.addEventListener("click", togglePause);
  btnMute.addEventListener("click", () => {
    audio.toggleMute();
    syncSoundButtons();
  });
  btnMenuSound.addEventListener("click", () => {
    audio.toggleMute();
    syncSoundButtons();
  });

  btnSelectLevel.addEventListener("click", () => {
    const items = levels.map((lvl, idx) => {
      const unlocked = idx <= progress.highestUnlocked;
      const done = progress.completed.includes(idx);
      const status = done ? "COMPLETED" : unlocked ? "UNLOCKED" : "LOCKED";
      const best = progress.bestMoves[idx];
      const bestText = best !== undefined ? ` • BEST: ${best} MOVES` : "";
      return `
        <div class="level-item ${unlocked ? "" : "locked"}">
          <div class="level-meta">
            <strong>${lvl.name}</strong>
            <span>${status} • ${lvl.ships.length} TARGETS${bestText}</span>
          </div>
          <button class="menu-btn" type="button" data-level="${idx}" ${unlocked ? "" : "disabled"}>
            ${unlocked ? "LAUNCH" : "LOCKED"}
          </button>
        </div>
      `;
    }).join("");
    ScreenManager.go(SCREEN.LEVEL_SELECT, { html: `<div class="level-list">${items}</div>` });
    subpanelBody.querySelectorAll("[data-level]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-level"));
        startGame(idx);
      });
    });
  });

  btnInstructions.addEventListener("click", () => {
    ScreenManager.go(SCREEN.INSTRUCTIONS, {
      html: `
        <div class="key-hints">
          <div><kbd>A</kbd> <kbd>D</kbd> / <kbd>←</kbd> <kbd>→</kbd> Rotate Periscope</div>
          <div><kbd>W</kbd> <kbd>S</kbd> / <kbd>↑</kbd> <kbd>↓</kbd> Raise / Dive</div>
          <div><kbd>SPACE</kbd> / <kbd>CLICK</kbd> Fire Torpedo</div>
          <div><kbd>E</kbd> Sonar Ping &nbsp;•&nbsp; <kbd>P</kbd> Pause</div>
        </div>
        <p style="font-size:0.84rem;color:var(--text-muted);margin:0;">
          Keep your periscope raised to spot targets, but dive below 20m when destroyers lock on to minimize depth-charge damage.
        </p>
      `
    });
  });

  btnSettings.addEventListener("click", () => {
    ScreenManager.go(SCREEN.SETTINGS, {
      html: `
        <div class="level-item">
          <div class="level-meta">
            <strong>SOUND EFFECTS</strong>
            <span>Synthesized Web Audio effects</span>
          </div>
          <button id="btn-set-sound" class="menu-btn" type="button">${audio.muted ? "OFF" : "ON"}</button>
        </div>
        <div class="level-item">
          <div class="level-meta">
            <strong>TREMOR SHAKE</strong>
            <span>Camera shake during magnetic tremors</span>
          </div>
          <button id="btn-set-shake" class="menu-btn" type="button">${settings.tremorShake ? "ON" : "OFF"}</button>
        </div>
        <div class="level-item">
          <div class="level-meta">
            <strong>ON-SCREEN CONTROLS</strong>
            <span>Touch &amp; pointer D-pad overlay</span>
          </div>
          <button id="btn-set-touch" class="menu-btn" type="button">${settings.onScreenControls ? "ON" : "OFF"}</button>
        </div>
        <div class="level-item">
          <div class="level-meta">
            <strong>PERISCOPE TURN SPEED</strong>
            <span>Adjust horizontal sweep sensitivity</span>
          </div>
          <button id="btn-sens" class="menu-btn" type="button">${turnSensitivity.toFixed(1)}x</button>
        </div>
        <div class="level-item">
          <div class="level-meta">
            <strong>RESET PROGRESS</strong>
            <span>Clear completed sectors, best moves &amp; unlocked levels</span>
          </div>
          <button id="btn-reset-prog" class="menu-btn" type="button">RESET</button>
        </div>
      `
    });
    document.getElementById("btn-set-sound").addEventListener("click", (e) => {
      audio.toggleMute();
      syncSoundButtons();
      e.target.textContent = audio.muted ? "OFF" : "ON";
    });
    document.getElementById("btn-set-shake").addEventListener("click", (e) => {
      settings.tremorShake = !settings.tremorShake;
      saveSettings();
      e.target.textContent = settings.tremorShake ? "ON" : "OFF";
    });
    document.getElementById("btn-set-touch").addEventListener("click", (e) => {
      settings.onScreenControls = !settings.onScreenControls;
      saveSettings();
      e.target.textContent = settings.onScreenControls ? "ON" : "OFF";
    });
    document.getElementById("btn-sens").addEventListener("click", (e) => {
      turnSensitivity = turnSensitivity >= 1.5 ? 0.75 : +(turnSensitivity + 0.25).toFixed(2);
      settings.turnSensitivity = turnSensitivity;
      saveSettings();
      e.target.textContent = `${turnSensitivity.toFixed(1)}x`;
    });
    document.getElementById("btn-reset-prog").addEventListener("click", () => {
      progress = { highestUnlocked: 0, completed: [], bestMoves: {} };
      saveProgress();
      updateMenuStats();
    });
  });

  btnSubpanelBack.addEventListener("click", () => {
    function syncTouchControls() {
    const isMobile = window.matchMedia("(max-width: 768px)").matches;
    touchControls.classList.toggle("hidden", !(settings.onScreenControls || isMobile));
  }

  touchControls.querySelectorAll(".pad-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (currentScreen !== SCREEN.GAMEPLAY) return;
      const dx = Number(btn.getAttribute("data-dx"));
      const dy = Number(btn.getAttribute("data-dy"));
      if (gridPlayer.move(dx, dy, gridEngine)) {
        movesRemaining = Math.max(0, movesRemaining - 1);
        updateHUD();
      }
    });
  });

  touchControls.querySelectorAll(".prism-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (currentScreen !== SCREEN.GAMEPLAY) return;
      periscopeNodes.rotateNode(btn.getAttribute("data-prism"), 1);
    });
  });

  window.addEventListener("resize", syncTouchControls);
  syncTouchControls();

  ScreenManager.go(SCREEN.TITLE);
  });

  function syncTouchControls() {
    const isMobile = window.matchMedia("(max-width: 768px)").matches;
    touchControls.classList.toggle("hidden", !(settings.onScreenControls || isMobile));
  }

  touchControls.querySelectorAll(".pad-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (currentScreen !== SCREEN.GAMEPLAY) return;
      const dx = Number(btn.getAttribute("data-dx"));
      const dy = Number(btn.getAttribute("data-dy"));
      if (gridPlayer.move(dx, dy, gridEngine)) {
        movesRemaining = Math.max(0, movesRemaining - 1);
        updateHUD();
      }
    });
  });

  touchControls.querySelectorAll(".prism-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (currentScreen !== SCREEN.GAMEPLAY) return;
      periscopeNodes.rotateNode(btn.getAttribute("data-prism"), 1);
    });
  });

  window.addEventListener("resize", syncTouchControls);
  syncTouchControls();

  ScreenManager.go(SCREEN.TITLE);
  syncSoundButtons();
  loadLevel(0);
  requestAnimationFrame(loop);
})();
