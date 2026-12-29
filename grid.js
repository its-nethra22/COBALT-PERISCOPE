// Data-driven 2D Grid Engine for G0865: COBALT PERISCOPE
(() => {
  const TILE = {
    FLOOR: "floor",
    WALL: "wall",
    HAZARD: "hazard",
    PERISCOPE: "periscope",
    SYNC: "sync",
    REFLECTOR: "reflector",
    RECEPTOR: "receptor",
    BRIDGE: "bridge",
    EXIT: "exit"
  };

  const CHAR_MAP = {
    ".": { type: TILE.FLOOR },
    "#": { type: TILE.WALL },
    "~": { type: TILE.HAZARD },
    "P": { type: TILE.PERISCOPE },
    "S": { type: TILE.SYNC },
    "/": { type: TILE.REFLECTOR, angle: 45 },
    "\\": { type: TILE.REFLECTOR, angle: -45 },
    "R": { type: TILE.RECEPTOR },
    "B": { type: TILE.BRIDGE, active: true },
    "E": { type: TILE.EXIT }
  };

  class CobaltGridEngine {
    constructor(rows = []) {
      this.tiles = [];
      this.rows = 0;
      this.cols = 0;
      this.tileSize = 48;
      this.offsetX = 0;
      this.offsetY = 0;
      if (rows.length > 0) this.load(rows);
    }

    load(rows) {
      this.rows = rows.length;
      this.cols = rows.reduce((max, r) => Math.max(max, r.length), 0);
      this.tiles = rows.map((rowStr, r) =>
        Array.from({ length: this.cols }, (_, c) => {
          const ch = rowStr[c] || ".";
          const def = CHAR_MAP[ch] || { type: TILE.FLOOR };
          return { row: r, col: c, ...def };
        })
      );
    }

    computeLayout(canvasWidth, canvasHeight, padding = 32) {
      if (this.cols === 0 || this.rows === 0) return;
      const availW = Math.max(100, canvasWidth - padding * 2);
      const availH = Math.max(100, canvasHeight - padding * 2);
      this.tileSize = Math.floor(Math.min(availW / this.cols, availH / this.rows));
      const gridW = this.tileSize * this.cols;
      const gridH = this.tileSize * this.rows;
      this.offsetX = Math.floor((canvasWidth - gridW) / 2);
      this.offsetY = Math.floor((canvasHeight - gridH) / 2);
    }

    gridToScreen(col, row) {
      const x = this.offsetX + col * this.tileSize;
      const y = this.offsetY + row * this.tileSize;
      return {
        x,
        y,
        cx: x + this.tileSize / 2,
        cy: y + this.tileSize / 2,
        size: this.tileSize
      };
    }

    screenToGrid(px, py) {
      const col = Math.floor((px - this.offsetX) / this.tileSize);
      const row = Math.floor((py - this.offsetY) / this.tileSize);
      const inBounds = col >= 0 && col < this.cols && row >= 0 && row < this.rows;
      return { col, row, inBounds };
    }

    getTile(col, row) {
      if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return null;
      return this.tiles[row][col];
    }

    render(ctx, time = 0, illuminatedTiles = null) {
      const s = this.tileSize;
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const tile = this.tiles[r][c];
          const { x, y, cx, cy } = this.gridToScreen(c, r);

          // Dark floor panels with subtle bevel
          ctx.fillStyle = (r + c) % 2 === 0 ? "#051224" : "#06162b";
          ctx.fillRect(x, y, s, s);
          ctx.fillStyle = "rgba(2, 8, 18, 0.55)";
          ctx.fillRect(x + 3, y + 3, s - 6, s - 6);
          ctx.strokeStyle = "rgba(56, 232, 255, 0.1)";
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);

          if (tile.type === TILE.WALL) {
            // Metallic wall with beveled gradient, rivets, and glowing cyan edges
            const wallGrad = ctx.createLinearGradient(x, y, x + s, y + s);
            wallGrad.addColorStop(0, "#1c3b66");
            wallGrad.addColorStop(0.5, "#0f2442");
            wallGrad.addColorStop(1, "#081529");
            ctx.fillStyle = wallGrad;
            ctx.fillRect(x + 2, y + 2, s - 4, s - 4);

            ctx.save();
            ctx.shadowColor = "rgba(56, 232, 255, 0.55)";
            ctx.shadowBlur = 8;
            ctx.strokeStyle = "#38e8ff";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x + 2.5, y + 2.5, s - 5, s - 5);
            ctx.restore();

            // Corner rivets
            ctx.fillStyle = "#7da0c4";
            const rOff = 6;
            ctx.fillRect(x + rOff, y + rOff, 2, 2);
            ctx.fillRect(x + s - rOff - 2, y + rOff, 2, 2);
            ctx.fillRect(x + rOff, y + s - rOff - 2, 2, 2);
            ctx.fillRect(x + s - rOff - 2, y + s - rOff - 2, 2, 2);
          } else if (tile.type === TILE.HAZARD) {
            const isSafe = illuminatedTiles && illuminatedTiles.has(`${c},${r}`);
            if (isSafe) {
              // Beam-lit hazard becomes glowing cobalt-blue safe corridor
              ctx.save();
              ctx.shadowColor = "rgba(56, 232, 255, 0.65)";
              ctx.shadowBlur = 10;
              ctx.fillStyle = "rgba(29, 111, 232, 0.35)";
              ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
              ctx.strokeStyle = "#38e8ff";
              ctx.lineWidth = 1.5;
              ctx.strokeRect(x + 2.5, y + 2.5, s - 5, s - 5);
              ctx.restore();
            } else {
              // Unpowered volatile hazard pulses red
              const pulse = 0.55 + 0.45 * Math.sin(time * 5);
              ctx.save();
              ctx.beginPath();
              ctx.rect(x + 2, y + 2, s - 4, s - 4);
              ctx.clip();
              ctx.fillStyle = `rgba(255, 59, 82, ${0.14 + 0.14 * pulse})`;
              ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
              ctx.strokeStyle = `rgba(255, 71, 87, ${0.5 + 0.45 * pulse})`;
              ctx.lineWidth = Math.max(3, s * 0.1);
              for (let i = -s; i < s * 2; i += Math.max(8, s * 0.24)) {
                ctx.beginPath();
                ctx.moveTo(x + i, y + s);
                ctx.lineTo(x + i + s, y);
                ctx.stroke();
              }
              ctx.restore();
              ctx.strokeStyle = `rgba(255, 71, 87, ${0.65 + 0.35 * pulse})`;
              ctx.lineWidth = 1.5;
              ctx.strokeRect(x + 2.5, y + 2.5, s - 5, s - 5);
            }
          } else if (tile.type === TILE.PERISCOPE) {
            const pulse = 0.75 + 0.25 * Math.sin(time * 3);
            ctx.save();
            ctx.shadowColor = "rgba(56, 232, 255, 0.7)";
            ctx.shadowBlur = 10;
            ctx.strokeStyle = `rgba(56, 232, 255, ${pulse})`;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, cy, s * 0.3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = "#38e8ff";
            ctx.beginPath();
            ctx.arc(cx, cy, s * 0.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else if (tile.type === TILE.SYNC) {
            // Diamond sync pad (active vs spent)
            const d = s * 0.32;
            ctx.save();
            if (!tile.spent) {
              ctx.shadowColor = "rgba(56, 232, 255, 0.5)";
              ctx.shadowBlur = 8;
            }
            ctx.beginPath();
            ctx.moveTo(cx, cy - d);
            ctx.lineTo(cx + d, cy);
            ctx.lineTo(cx, cy + d);
            ctx.lineTo(cx - d, cy);
            ctx.closePath();
            ctx.fillStyle = tile.spent ? "rgba(15, 32, 56, 0.45)" : "rgba(29, 111, 232, 0.35)";
            ctx.fill();
            if (tile.spent) ctx.setLineDash([3, 3]);
            ctx.strokeStyle = tile.spent ? "#4a6583" : "#38e8ff";
            ctx.lineWidth = tile.spent ? 1.5 : 2;
            ctx.stroke();
            ctx.setLineDash([]);
            if (!tile.spent) {
              ctx.fillStyle = "#38e8ff";
              ctx.beginPath();
              ctx.arc(cx, cy, s * 0.07, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          } else if (tile.type === TILE.REFLECTOR) {
            // Angled faceted crystal
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(((tile.angle || 45) * Math.PI) / 180);
            ctx.shadowColor = "rgba(56, 232, 255, 0.75)";
            ctx.shadowBlur = 10;
            ctx.fillStyle = "#38e8ff";
            ctx.beginPath();
            ctx.moveTo(-s * 0.34, 0);
            ctx.lineTo(-s * 0.16, -5);
            ctx.lineTo(s * 0.16, -5);
            ctx.lineTo(s * 0.34, 0);
            ctx.lineTo(s * 0.16, 5);
            ctx.lineTo(-s * 0.16, 5);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "#d9faff";
            ctx.fillRect(-s * 0.14, -2, s * 0.28, 2);
            ctx.restore();
          } else if (tile.type === TILE.RECEPTOR) {
            ctx.fillStyle = "#123b70";
            ctx.beginPath();
            ctx.arc(cx, cy, s * 0.28, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#ffb020";
            ctx.lineWidth = 2;
            ctx.stroke();
          } else if (tile.type === TILE.BRIDGE) {
            ctx.fillStyle = tile.active ? "rgba(56, 232, 255, 0.22)" : "rgba(125, 160, 196, 0.08)";
            ctx.fillRect(x + 3, y + s * 0.25, s - 6, s * 0.5);
            ctx.strokeStyle = tile.active ? "#38e8ff" : "#4a6583";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x + 3, y + s * 0.25, s - 6, s * 0.5);
          } else if (tile.type === TILE.EXIT) {
            // Green exit marker
            const pulse = 0.7 + 0.3 * Math.sin(time * 4);
            ctx.save();
            ctx.shadowColor = "rgba(46, 213, 115, 0.75)";
            ctx.shadowBlur = 12;
            ctx.strokeStyle = `rgba(46, 213, 115, ${pulse})`;
            ctx.lineWidth = 2.5;
            ctx.strokeRect(x + 5, y + 5, s - 10, s - 10);
            ctx.fillStyle = "rgba(46, 213, 115, 0.24)";
            ctx.fillRect(x + 9, y + 9, s - 18, s - 18);
            ctx.fillStyle = "#2ed573";
            ctx.beginPath();
            ctx.arc(cx, cy, s * 0.12, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }
    }
  }

  class CobaltPlayer {
    constructor(startCol = 0, startRow = 0, dir = "RIGHT") {
      this.startCol = startCol;
      this.startRow = startRow;
      this.col = startCol;
      this.row = startRow;
      this.renderCol = startCol;
      this.renderRow = startRow;
      this.dir = dir;
      this.moveSpeed = 12;
    }

    reset(col = this.startCol, row = this.startRow, dir = "RIGHT") {
      this.col = col;
      this.row = row;
      this.renderCol = col;
      this.renderRow = row;
      this.dir = dir;
    }

    canMoveTo(col, row, grid) {
      const tile = grid.getTile(col, row);
      if (!tile) return false;
      if (tile.type === TILE.WALL) return false;
      if (tile.type === TILE.BRIDGE && !tile.active) return false;
      return true;
    }

    move(dx, dy, grid) {
      if (dx === 1) this.dir = "RIGHT";
      else if (dx === -1) this.dir = "LEFT";
      else if (dy === -1) this.dir = "UP";
      else if (dy === 1) this.dir = "DOWN";

      const nextCol = this.col + dx;
      const nextRow = this.row + dy;
      if (!this.canMoveTo(nextCol, nextRow, grid)) return false;

      this.col = nextCol;
      this.row = nextRow;
      return true;
    }

    update(dt) {
      const t = Math.min(1, dt * this.moveSpeed);
      this.renderCol += (this.col - this.renderCol) * t;
      this.renderRow += (this.row - this.renderRow) * t;
    }

    render(ctx, grid, time = 0) {
      const { size } = grid.gridToScreen(0, 0);
      const cx = grid.offsetX + (this.renderCol + 0.5) * size;
      const cy = grid.offsetY + (this.renderRow + 0.5) * size;
      const radius = size * 0.3;
      const pulse = 0.85 + 0.15 * Math.sin(time * 5);

      ctx.save();
      ctx.shadowColor = "rgba(56, 232, 255, 0.85)";
      ctx.shadowBlur = 16 * pulse;

      // Outer glowing ring
      ctx.fillStyle = "#1d6fe8";
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#38e8ff";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Inner core
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#b8f4ff";
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.42, 0, Math.PI * 2);
      ctx.fill();

      // Facing direction indicator
      const angleMap = { RIGHT: 0, DOWN: Math.PI / 2, LEFT: Math.PI, UP: -Math.PI / 2 };
      ctx.translate(cx, cy);
      ctx.rotate(angleMap[this.dir] || 0);
      ctx.fillStyle = "#38e8ff";
      ctx.beginPath();
      ctx.moveTo(radius + 5, 0);
      ctx.lineTo(radius - 3, -5);
      ctx.lineTo(radius - 3, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  const DIR_VEC = {
    UP: { dx: 0, dy: -1, angle: -Math.PI / 2 },
    RIGHT: { dx: 1, dy: 0, angle: 0 },
    DOWN: { dx: 0, dy: 1, angle: Math.PI / 2 },
    LEFT: { dx: -1, dy: 0, angle: Math.PI }
  };
  const DIR_ORDER = ["UP", "RIGHT", "DOWN", "LEFT"];

  const REFLECT_SLASH = { RIGHT: "UP", UP: "RIGHT", LEFT: "DOWN", DOWN: "LEFT" };
  const REFLECT_BACKSLASH = { RIGHT: "DOWN", DOWN: "RIGHT", LEFT: "UP", UP: "LEFT" };

  class CobaltPeriscopeNodes {
    constructor(defs = []) {
      this.nodes = [];
      this.beams = [];
      this.illuminatedTiles = new Set();
      if (defs.length > 0) this.load(defs);
    }

    isIlluminated(col, row) {
      return this.illuminatedTiles.has(`${col},${row}`);
    }

    load(defs) {
      this.nodes = defs.map((d) => {
        const dir = d.dir || "RIGHT";
        const ang = DIR_VEC[dir].angle;
        return {
          id: d.id,
          col: d.col,
          row: d.row,
          dir,
          angle: ang,
          targetAngle: ang,
          active: d.id === "P1"
        };
      });
    }

    rotateNode(id, delta = 1) {
      const node = this.nodes.find((n) => n.id === id);
      if (!node) return false;
      const idx = DIR_ORDER.indexOf(node.dir);
      node.dir = DIR_ORDER[(idx + delta + DIR_ORDER.length) % DIR_ORDER.length];
      node.targetAngle += (Math.PI / 2) * delta;
      return true;
    }

    getNodeAt(col, row) {
      return this.nodes.find((n) => n.col === col && n.row === row) || null;
    }

    update(dt) {
      for (const n of this.nodes) {
        n.angle += (n.targetAngle - n.angle) * Math.min(1, dt * 12);
      }
    }

    computeBeams(grid) {
      this.beams = [];
      this.illuminatedTiles.clear();
      for (const n of this.nodes) n.active = n.id === "P1";

      const p1 = this.nodes.find((n) => n.id === "P1");
      if (!p1) return this.beams;

      this.illuminatedTiles.add(`${p1.col},${p1.row}`);
      const visited = new Set();
      let origin = { col: p1.col, row: p1.row, dir: p1.dir, id: p1.id };

      while (origin) {
        const key = `${origin.col},${origin.row}:${origin.dir}`;
        if (visited.has(key)) break;
        visited.add(key);

        const vec = DIR_VEC[origin.dir];
        let c = origin.col + vec.dx;
        let r = origin.row + vec.dy;
        let nextOrigin = null;

        while (true) {
          const tile = grid.getTile(c, r);
          if (!tile || tile.type === TILE.WALL) {
            this.beams.push({
              fromCol: origin.col,
              fromRow: origin.row,
              toCol: c - vec.dx,
              toRow: r - vec.dy
            });
            break;
          }

          this.illuminatedTiles.add(`${c},${r}`);

          if (tile.type === TILE.REFLECTOR) {
            const newDir = (tile.angle === -45 ? REFLECT_BACKSLASH : REFLECT_SLASH)[origin.dir];
            this.beams.push({
              fromCol: origin.col,
              fromRow: origin.row,
              toCol: c,
              toRow: r
            });
            nextOrigin = { col: c, row: r, dir: newDir, id: `REF:${c},${r}` };
            break;
          }

          const hitNode = this.nodes.find((n) => n.col === c && n.row === r && n.id !== origin.id);
          if (hitNode) {
            const hitVec = DIR_VEC[hitNode.dir];
            const isOpposite = hitVec.dx === -vec.dx && hitVec.dy === -vec.dy;
            this.beams.push({
              fromCol: origin.col,
              fromRow: origin.row,
              toCol: hitNode.col,
              toRow: hitNode.row
            });
            if (!isOpposite) {
              hitNode.active = true;
              nextOrigin = { col: hitNode.col, row: hitNode.row, dir: hitNode.dir, id: hitNode.id };
            }
            break;
          }

          c += vec.dx;
          r += vec.dy;
        }

        origin = nextOrigin;
      }

      return this.beams;
    }

    render(ctx, grid, time = 0) {
      // Highlight illuminated tiles
      ctx.save();
      ctx.fillStyle = "rgba(56, 232, 255, 0.12)";
      for (const key of this.illuminatedTiles) {
        const [col, row] = key.split(",").map(Number);
        const { x, y, size } = grid.gridToScreen(col, row);
        ctx.fillRect(x + 2, y + 2, size - 4, size - 4);
      }
      ctx.restore();

      // Draw multi-layered cobalt beams (cobalt outer -> cyan glow -> white core)
      for (const b of this.beams) {
        const from = grid.gridToScreen(b.fromCol, b.fromRow);
        const to = grid.gridToScreen(b.toCol, b.toRow);

        ctx.save();
        // 1. Cobalt outer lighting
        ctx.shadowColor = "rgba(29, 111, 232, 0.9)";
        ctx.shadowBlur = 18;
        ctx.strokeStyle = "rgba(29, 111, 232, 0.75)";
        ctx.lineWidth = 9;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(from.cx, from.cy);
        ctx.lineTo(to.cx, to.cy);
        ctx.stroke();

        // 2. Cyan glow
        ctx.shadowColor = "rgba(56, 232, 255, 0.95)";
        ctx.shadowBlur = 10;
        ctx.strokeStyle = "#38e8ff";
        ctx.lineWidth = 4.5;
        ctx.stroke();

        // 3. Bright white core
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Animated energy particles along beam
        for (let i = 0; i < 3; i++) {
          const t = ((time * 1.4 + i / 3) % 1);
          const px = from.cx + (to.cx - from.cx) * t;
          const py = from.cy + (to.cy - from.cy) * t;
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(px, py, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }

        // Glowing reflection / impact point
        ctx.shadowColor = "rgba(56, 232, 255, 0.95)";
        ctx.shadowBlur = 14;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(to.cx, to.cy, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw P1..P4 nodes (visually distinguish connected vs disconnected)
      for (const n of this.nodes) {
        const { cx, cy, size } = grid.gridToScreen(n.col, n.row);
        const r = size * 0.28;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(n.angle);

        if (n.active) {
          ctx.shadowColor = "rgba(56, 232, 255, 0.9)";
          ctx.shadowBlur = 16;
          ctx.fillStyle = "#1d6fe8";
        } else {
          ctx.shadowBlur = 0;
          ctx.fillStyle = "#08172b";
        }

        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        if (!n.active) ctx.setLineDash([4, 3]);
        ctx.strokeStyle = n.active ? "#38e8ff" : "#4a6583";
        ctx.lineWidth = n.active ? 2.5 : 1.5;
        ctx.stroke();
        ctx.setLineDash([]);

        // Emitter barrel
        ctx.fillStyle = n.active ? "#38e8ff" : "#4a6583";
        ctx.fillRect(0, -3, r + 6, 6);
        ctx.restore();

        // Node label
        ctx.fillStyle = n.active ? "#ffffff" : "#7da0c4";
        ctx.font = "bold 10px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText(n.id, cx, cy + size * 0.44);
      }
    }
  }

  class CobaltSentryManager {
    constructor(defs = []) {
      this.sentries = [];
      if (defs.length > 0) this.load(defs);
    }

    load(defs) {
      this.sentries = defs.map((d) => {
        const route = d.route && d.route.length > 0 ? d.route : [{ col: 0, row: 0 }];
        return {
          route,
          interval: d.interval || 0.9,
          timer: 0,
          index: 0,
          col: route[0].col,
          row: route[0].row,
          renderCol: route[0].col,
          renderRow: route[0].row
        };
      });
    }

    update(dt) {
      for (const s of this.sentries) {
        s.timer += dt;
        if (s.timer >= s.interval) {
          s.timer -= s.interval;
          s.index = (s.index + 1) % s.route.length;
          s.col = s.route[s.index].col;
          s.row = s.route[s.index].row;
        }
        const lerp = Math.min(1, dt * 10);
        s.renderCol += (s.col - s.renderCol) * lerp;
        s.renderRow += (s.row - s.renderRow) * lerp;
      }
    }

    checkCollision(col, row) {
      return this.sentries.some((s) => s.col === col && s.row === row);
    }

    render(ctx, grid, time = 0) {
      const { size } = grid.gridToScreen(0, 0);
      const pulse = 0.75 + 0.25 * Math.sin(time * 6);
      for (const s of this.sentries) {
        const cx = grid.offsetX + (s.renderCol + 0.5) * size;
        const cy = grid.offsetY + (s.renderRow + 0.5) * size;
        const r = size * 0.26;

        ctx.save();
        ctx.shadowColor = `rgba(255, 71, 87, ${pulse})`;
        ctx.shadowBlur = 16;
        ctx.fillStyle = "#3a0912";
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#ff4757";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ff6b81";
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  window.COBALT_TILE = TILE;
  window.CobaltGridEngine = CobaltGridEngine;
  window.CobaltPlayer = CobaltPlayer;
  window.CobaltPeriscopeNodes = CobaltPeriscopeNodes;
  window.CobaltSentryManager = CobaltSentryManager;
})();
