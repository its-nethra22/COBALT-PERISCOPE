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

    render(ctx, time = 0) {
      const s = this.tileSize;
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          const tile = this.tiles[r][c];
          const { x, y, cx, cy } = this.gridToScreen(c, r);

          // Base floor
          ctx.fillStyle = (r + c) % 2 === 0 ? "#061528" : "#071930";
          ctx.fillRect(x, y, s, s);
          ctx.strokeStyle = "rgba(56, 232, 255, 0.08)";
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, s, s);

          if (tile.type === TILE.WALL) {
            ctx.fillStyle = "#0d284d";
            ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
            ctx.strokeStyle = "#1d6fe8";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x + 2, y + 2, s - 4, s - 4);
          } else if (tile.type === TILE.HAZARD) {
            ctx.fillStyle = "rgba(255, 71, 87, 0.16)";
            ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
            ctx.strokeStyle = "rgba(255, 176, 32, 0.7)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x + 6, y + s - 6);
            ctx.lineTo(x + s - 6, y + 6);
            ctx.stroke();
          } else if (tile.type === TILE.PERISCOPE) {
            const pulse = 0.75 + 0.25 * Math.sin(time * 3);
            ctx.strokeStyle = `rgba(56, 232, 255, ${pulse})`;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, cy, s * 0.3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = "#38e8ff";
            ctx.beginPath();
            ctx.arc(cx, cy, s * 0.1, 0, Math.PI * 2);
            ctx.fill();
          } else if (tile.type === TILE.SYNC) {
            ctx.fillStyle = "rgba(29, 111, 232, 0.25)";
            ctx.fillRect(x + 6, y + 6, s - 12, s - 12);
            ctx.strokeStyle = "#4da3ff";
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 6, y + 6, s - 12, s - 12);
          } else if (tile.type === TILE.REFLECTOR) {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(((tile.angle || 45) * Math.PI) / 180);
            ctx.fillStyle = "#38e8ff";
            ctx.fillRect(-s * 0.32, -3, s * 0.64, 6);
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
            ctx.strokeStyle = "#38e8ff";
            ctx.lineWidth = 2.5;
            ctx.strokeRect(x + 5, y + 5, s - 10, s - 10);
            ctx.fillStyle = "rgba(56, 232, 255, 0.28)";
            ctx.fillRect(x + 9, y + 9, s - 18, s - 18);
          }
        }
      }
    }
  }

  window.COBALT_TILE = TILE;
  window.CobaltGridEngine = CobaltGridEngine;
})();
