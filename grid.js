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
            // Red hazard stripes
            ctx.save();
            ctx.beginPath();
            ctx.rect(x + 2, y + 2, s - 4, s - 4);
            ctx.clip();
            ctx.fillStyle = "rgba(255, 59, 82, 0.18)";
            ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
            ctx.strokeStyle = "rgba(255, 71, 87, 0.78)";
            ctx.lineWidth = Math.max(3, s * 0.1);
            for (let i = -s; i < s * 2; i += Math.max(8, s * 0.24)) {
              ctx.beginPath();
              ctx.moveTo(x + i, y + s);
              ctx.lineTo(x + i + s, y);
              ctx.stroke();
            }
            ctx.restore();
            ctx.strokeStyle = "#ff4757";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x + 2.5, y + 2.5, s - 5, s - 5);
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
            // Diamond sync pad
            const d = s * 0.32;
            ctx.save();
            ctx.shadowColor = "rgba(56, 232, 255, 0.5)";
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.moveTo(cx, cy - d);
            ctx.lineTo(cx + d, cy);
            ctx.lineTo(cx, cy + d);
            ctx.lineTo(cx - d, cy);
            ctx.closePath();
            ctx.fillStyle = "rgba(29, 111, 232, 0.35)";
            ctx.fill();
            ctx.strokeStyle = "#38e8ff";
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = "#38e8ff";
            ctx.beginPath();
            ctx.arc(cx, cy, s * 0.07, 0, Math.PI * 2);
            ctx.fill();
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

  window.COBALT_TILE = TILE;
  window.CobaltGridEngine = CobaltGridEngine;
})();
