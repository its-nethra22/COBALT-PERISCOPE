// Level definitions for G0865: COBALT PERISCOPE
window.COBALT_LEVELS = [
  {
    id: 1,
    name: "SECTOR 01 — COBALT STRAIT",
    brief: "Two supply freighters are crossing the strait. Sink them before they clear the sector.",
    visibility: 1.0,
    torpedoes: 6,
    ships: [
      { type: "freighter", bearing: 35, distance: 0.72, speed: 4.5, hp: 1 },
      { type: "freighter", bearing: 210, distance: 0.78, speed: -3.8, hp: 1 }
    ]
  },
  {
    id: 2,
    name: "SECTOR 02 — IRON CONVOY",
    brief: "A destroyer escorting two freighters. Dive below 20m if the destroyer's searchlight locks on.",
    visibility: 0.92,
    torpedoes: 7,
    ships: [
      { type: "freighter", bearing: 80, distance: 0.7, speed: 5.0, hp: 1 },
      { type: "destroyer", bearing: 115, distance: 0.62, speed: 7.5, hp: 2 },
      { type: "freighter", bearing: 300, distance: 0.82, speed: -4.2, hp: 1 }
    ]
  },
  {
    id: 3,
    name: "SECTOR 03 — MIDNIGHT FOG",
    brief: "Dense fog reduces optical range. Use [E] Sonar Ping to reveal targets—but beware of detection.",
    visibility: 0.55,
    torpedoes: 8,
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
