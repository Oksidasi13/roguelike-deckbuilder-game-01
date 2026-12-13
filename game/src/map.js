// map.js — the climb up the Ashen Spire.
// Nine floors of branching rooms: fights, elites, rest sites, a merchant,
// strange events and treasure, ending at the Cinder King's throne.
// Death ends the run wherever it finds you; the boss ends it in triumph.

export const NODE_META = {
  fight:    { icon: "⚔", label: "Fight",    color: "#e2543e" },
  elite:    { icon: "♞", label: "Elite",    color: "#ff9f2e" },
  rest:     { icon: "☾", label: "Rest",     color: "#7fd4c1" },
  shop:     { icon: "⚖", label: "Merchant", color: "#ffc857" },
  event:    { icon: "?", label: "Event",    color: "#b48be8" },
  treasure: { icon: "✦", label: "Treasure", color: "#ffd97a" },
  boss:     { icon: "♛", label: "The Cinder King", color: "#ff5a3c" },
};

export const FLOORS = 9; // floors 0..7 are rooms, floor 8 is the boss

function nodeType(rng, floor) {
  if (floor === 0) return "fight";
  if (floor === FLOORS - 2) return rng.weighted([["rest", 55], ["elite", 25], ["fight", 20]]);
  return rng.weighted([
    ["fight", 46], ["elite", 13], ["rest", 13],
    ["shop", 10], ["event", 12], ["treasure", 6],
  ]);
}

// Build the branching map. Each floor has 2-3 rooms; every room links
// upward to the nearest one or two rooms on the next floor, and the
// whole spire funnels into the single boss node at the top.
export function generateMap(rng) {
  const floors = [];
  for (let floor = 0; floor < FLOORS - 1; floor++) {
    const count = floor === 0 ? 3 : rng.int(2, 3);
    const cols = count === 3 ? [0, 1, 2] : rng.pick([[0, 2], [0, 1], [1, 2]]);
    const row = cols.map((col, i) => ({
      id: `${floor}-${i}`,
      floor,
      col,
      x: 0.2 + col * 0.3 + (rng.next() - 0.5) * 0.05,
      type: nodeType(rng, floor),
      next: [],
      done: false,
    }));
    floors.push(row);
  }
  const boss = {
    id: "boss", floor: FLOORS - 1, col: 1, x: 0.5,
    type: "boss", next: [], done: false,
  };
  floors.push([boss]);

  for (let floor = 0; floor < FLOORS - 1; floor++) {
    const here = floors[floor];
    const above = floors[floor + 1];
    for (const node of here) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.next.push(sorted[0].id);
      if (sorted[1] && Math.abs(sorted[1].col - node.col) <= 1 && rng.chance(0.55)) {
        node.next.push(sorted[1].id);
      }
    }
    // No orphan rooms: every room above must be reachable from below.
    for (const up of above) {
      if (!here.some((n) => n.next.includes(up.id))) {
        const nearest = here.slice().sort((a, b) => Math.abs(a.col - up.col) - Math.abs(b.col - up.col))[0];
        nearest.next.push(up.id);
      }
    }
  }

  // Guarantee the climb offers at least one rest and one merchant.
  const all = floors.flat();
  for (const wanted of ["rest", "shop"]) {
    if (!all.some((n) => n.type === wanted)) {
      const candidates = all.filter((n) => n.floor >= 2 && n.floor <= 5 && n.type === "fight");
      if (candidates.length) rng.pick(candidates).type = wanted;
    }
  }
  return floors;
}

export function findNode(floors, id) {
  for (const row of floors) {
    for (const node of row) if (node.id === id) return node;
  }
  return null;
}

// Which rooms the player may enter next: floor 0 at the start, then
// whatever the current room links to.
export function reachableNodes(floors, currentId) {
  if (!currentId) return floors[0].slice();
  const current = findNode(floors, currentId);
  if (!current) return [];
  return current.next.map((id) => findNode(floors, id)).filter(Boolean);
}
