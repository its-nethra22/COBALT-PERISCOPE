// Level definitions for G0865: COBALT PERISCOPE
window.COBALT_LEVELS = [
  {
    id: 1,
    name: "SECTOR 01 — BEGINNER MINE",
    brief: "Align P1 and P2 to power the hazard corridor, collect a sync pad if needed, and reach the exit.",
    visibility: 1.0,
    torpedoes: 6,
    moves: 32,
    playerStart: { col: 1, row: 5, dir: "RIGHT" },
    grid: [
      "#########",
      "#P..P...#",
      "#...~~~.#",
      "#..S....#",
      "#...~...#",
      "#......E#",
      "#########"
    ],
    nodes: [
      { id: "P1", col: 1, row: 1, dir: "DOWN" },
      { id: "P2", col: 4, row: 1, dir: "RIGHT" }
    ],
    sentries: [
      { route: [{ col: 2, row: 3 }, { col: 2, row: 4 }], interval: 1.8 },
      { route: [{ col: 6, row: 3 }, { col: 6, row: 4 }], interval: 1.8 }
    ],
    ships: [
      { type: "freighter", bearing: 35, distance: 0.72, speed: 4.5, hp: 1 },
      { type: "freighter", bearing: 210, distance: 0.78, speed: -3.8, hp: 1 }
    ]
  },
  {
    id: 2,
    name: "SECTOR 02 — MAGNETIC MINE",
    brief: "3 periscope nodes, 1 crystal reflector, and magnetic tremors every 14s. Realign prisms to keep routes powered.",
    visibility: 0.92,
    torpedoes: 7,
    moves: 26,
    playerStart: { col: 1, row: 6, dir: "RIGHT" },
    grid: [
      "###########",
      "#P..P.../##",
      "#...~...~.#",
      "#..S#P..~.#",
      "#...#...~.#",
      "#..~~~..S.#",
      "#........E#",
      "###########"
    ],
    nodes: [
      { id: "P1", col: 1, row: 1, dir: "DOWN" },
      { id: "P2", col: 4, row: 1, dir: "RIGHT" },
      { id: "P3", col: 5, row: 3, dir: "DOWN" }
    ],
    sentries: [
      { route: [{ col: 2, row: 2 }, { col: 2, row: 3 }], interval: 1.45 },
      { route: [{ col: 6, row: 2 }, { col: 7, row: 2 }], interval: 1.45 },
      { route: [{ col: 3, row: 6 }, { col: 4, row: 6 }], interval: 1.45 },
      { route: [{ col: 7, row: 4 }, { col: 7, row: 5 }], interval: 1.45 }
    ],
    ships: [
      { type: "freighter", bearing: 80, distance: 0.7, speed: 5.0, hp: 1 },
      { type: "destroyer", bearing: 115, distance: 0.62, speed: 7.5, hp: 2 },
      { type: "freighter", bearing: 300, distance: 0.82, speed: -4.2, hp: 1 }
    ]
  },
  {
    id: 3,
    name: "SECTOR 03 — COBALT CORE",
    brief: "4 nodes, 4 crystal reflectors, 5 sentries, tremors every 10s, and surges every 12s. Power receptor R before exiting.",
    visibility: 0.55,
    torpedoes: 8,
    moves: 22,
    playerStart: { col: 1, row: 7, dir: "RIGHT" },
    grid: [
      "############",
      "#P..P.../..#",
      "#...~...~..#",
      "#..S#P..~\\.#",
      "#..B#...#..#",
      "#...#P../..#",
      "#..~~~..S\\R#",
      "#.........E#",
      "############"
    ],
    nodes: [
      { id: "P1", col: 1, row: 1, dir: "DOWN" },
      { id: "P2", col: 4, row: 1, dir: "RIGHT" },
      { id: "P3", col: 5, row: 3, dir: "DOWN" },
      { id: "P4", col: 5, row: 5, dir: "RIGHT" }
    ],
    sentries: [
      { route: [{ col: 2, row: 2 }, { col: 2, row: 3 }], interval: 1.25 },
      { route: [{ col: 6, row: 2 }, { col: 7, row: 2 }], interval: 1.25 },
      { route: [{ col: 3, row: 4 }, { col: 3, row: 5 }], interval: 1.25 },
      { route: [{ col: 7, row: 4 }, { col: 7, row: 5 }], interval: 1.25 },
      { route: [{ col: 5, row: 7 }, { col: 6, row: 7 }], interval: 1.25 }
    ],
    ships: [
      { type: "destroyer", bearing: 45, distance: 0.65, speed: 8.2, hp: 2 },
      { type: "destroyer", bearing: 185, distance: 0.68, speed: -7.8, hp: 2 },
      { type: "freighter", bearing: 270, distance: 0.76, speed: 5.5, hp: 1 }
    ]
  },
  {
    id: 4,
    name: "SECTOR 04 — WOLF PACK",
    brief: "Three fast destroyers patrolling tight lanes. Time your torpedo lead carefully.",
    visibility: 0.8,
    torpedoes: 9,
    ships: [
      { type: "destroyer", bearing: 20, distance: 0.6, speed: 9.5, hp: 2 },
      { type: "destroyer", bearing: 140, distance: 0.58, speed: -9.0, hp: 2 },
      { type: "destroyer", bearing: 255, distance: 0.64, speed: 8.8, hp: 2 }
    ]
  },
  {
    id: 5,
    name: "SECTOR 05 — TITAN DREADNOUGHT",
    brief: "Eliminate the flagship Dreadnought and its destroyer escorts to secure the Cobalt Trench.",
    visibility: 0.72,
    torpedoes: 10,
    ships: [
      { type: "dreadnought", bearing: 0, distance: 0.75, speed: 5.2, hp: 3 },
      { type: "destroyer", bearing: 65, distance: 0.6, speed: 10.0, hp: 2 },
      { type: "destroyer", bearing: 295, distance: 0.6, speed: -10.0, hp: 2 }
    ]
  }
];
