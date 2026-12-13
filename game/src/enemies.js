// enemies.js — the things that live in the Ashen Spire, plus relics and potions.
// Each enemy telegraphs its next move as an intent: attack (sword + damage),
// defend (shield), buff (rising arrow) or hex (skull). Planning around the
// intent is the heart of every fight.

export const ENEMIES = {
  cinderImp: {
    name: "Cinder Imp", hp: [24, 30], art: "imp", scale: 0.85,
    moves: [
      { kind: "attack", dmg: 6 },
      { kind: "attack", dmg: 5, hits: 2 },
      { kind: "buff", str: 2, label: "Stokes itself" },
    ],
  },
  ashHound: {
    name: "Ash Hound", hp: [30, 38], art: "hound", scale: 0.95,
    moves: [
      { kind: "attack", dmg: 8 },
      { kind: "attack", dmg: 6 },
      { kind: "debuff", status: "weak", n: 1, label: "Snarling ash" },
    ],
  },
  sootAcolyte: {
    name: "Soot Acolyte", hp: [26, 34], art: "acolyte", scale: 1.0,
    moves: [
      { kind: "debuff", status: "vuln", n: 2, label: "Marks you" },
      { kind: "attack", dmg: 7 },
      { kind: "defend", block: 9 },
    ],
  },
  smolderKnight: {
    name: "Smolder Knight", hp: [48, 58], art: "knight", scale: 1.1,
    moves: [
      { kind: "attack", dmg: 11 },
      { kind: "defend", block: 12 },
      { kind: "attack", dmg: 7, hits: 2 },
      { kind: "buff", str: 2, label: "Kindles its blade" },
    ],
  },
  pyreWitch: {
    name: "Pyre Witch", hp: [40, 48], art: "witch", scale: 1.05,
    moves: [
      { kind: "attack", dmg: 9 },
      { kind: "debuff", status: "weak", n: 2, label: "Choking smoke" },
      { kind: "attack", dmg: 6, hits: 3 },
      { kind: "defend", block: 10 },
    ],
  },
  slagGolem: {
    name: "Slag Golem", hp: [62, 74], art: "golem", scale: 1.25,
    moves: [
      { kind: "attack", dmg: 14 },
      { kind: "defend", block: 16 },
      { kind: "attack", dmg: 10 },
      { kind: "buff", str: 3, label: "Hardens" },
    ],
  },
  // elites
  emberDuelist: {
    name: "Ember Duelist", hp: [78, 88], art: "duelist", scale: 1.15, elite: true,
    moves: [
      { kind: "attack", dmg: 8, hits: 2 },
      { kind: "buff", str: 2, label: "Finds the rhythm" },
      { kind: "attack", dmg: 16 },
      { kind: "defend", block: 14 },
    ],
  },
  motherOfSoot: {
    name: "Mother of Soot", hp: [92, 104], art: "mother", scale: 1.3, elite: true,
    moves: [
      { kind: "debuff", status: "vuln", n: 2, label: "Ashen curse" },
      { kind: "attack", dmg: 12 },
      { kind: "attack", dmg: 6, hits: 3 },
      { kind: "buff", str: 2, label: "Feeds the brood" },
    ],
  },
  // the boss at the top of the spire
  cinderKing: {
    name: "The Cinder King", hp: [148, 160], art: "king", scale: 1.55, boss: true,
    moves: [
      { kind: "attack", dmg: 15 },
      { kind: "debuff", status: "weak", n: 2, label: "Royal ashfall" },
      { kind: "attack", dmg: 7, hits: 3 },
      { kind: "buff", str: 3, label: "The crown flares" },
      { kind: "defend", block: 18 },
      { kind: "attack", dmg: 20 },
    ],
  },
};

// Encounter tables by depth: early floors are gentle, the top is not.
export function encounterFor(rng, floor, kind) {
  if (kind === "boss") return ["cinderKing"];
  if (kind === "elite") return [rng.pick(["emberDuelist", "motherOfSoot"])];
  const early = [["cinderImp"], ["ashHound"], ["cinderImp", "cinderImp"], ["sootAcolyte"]];
  const mid = [
    ["ashHound", "cinderImp"], ["smolderKnight"], ["pyreWitch"],
    ["sootAcolyte", "ashHound"], ["cinderImp", "cinderImp", "cinderImp"],
  ];
  const late = [
    ["slagGolem"], ["smolderKnight", "sootAcolyte"], ["pyreWitch", "ashHound"],
    ["slagGolem", "cinderImp"], ["smolderKnight", "pyreWitch"],
  ];
  const table = floor <= 1 ? early : floor <= 4 ? mid : late;
  return rng.pick(table).slice();
}

export function spawnEnemy(rng, id) {
  const def = ENEMIES[id];
  const hp = rng.int(def.hp[0], def.hp[1]);
  return {
    id, name: def.name, art: def.art, scale: def.scale,
    hp, maxHp: hp, block: 0,
    status: { vuln: 0, weak: 0, str: 0, poison: 0, thorns: 0 },
    intent: null, moveIndex: rng.int(0, def.moves.length - 1),
  };
}

// The intent an enemy shows during your turn: its next move, with the
// damage it will actually deal after Strength and Weak.
export function rollIntent(enemy) {
  const def = ENEMIES[enemy.id];
  const move = def.moves[enemy.moveIndex % def.moves.length];
  enemy.moveIndex++;
  enemy.intent = { ...move };
  return enemy.intent;
}

export function intentDamage(enemy) {
  const move = enemy.intent;
  if (!move || move.kind !== "attack") return 0;
  let dmg = move.dmg + enemy.status.str;
  if (enemy.status.weak > 0) dmg = Math.floor(dmg * 0.75);
  return Math.max(0, dmg);
}

// ---- relics: run-long passives, won from elites, treasure and shops ------
export const RELICS = {
  ashenCharm: { name: "Ashen Charm", icon: "◆", text: "Start each combat with 1 Strength." },
  cinderBoots: { name: "Cinder Boots", icon: "»", text: "Draw 2 extra cards on your first turn." },
  pyreIdol: { name: "Pyre Idol", icon: "♨", text: "Heal 5 HP after each fight." },
  sootCloak: { name: "Soot Cloak", icon: "☁", text: "Start each combat with 8 Block." },
  obsidianFang: { name: "Obsidian Fang", icon: "†", text: "The first Attack you play each turn deals 4 more damage." },
  coalPurse: { name: "Coal Purse", icon: "●", text: "Gain 30% more gold." },
  emberHeart: { name: "Ember Heart", icon: "♥", text: "Gain 1 extra Energy each turn." },
  phoenixFeather: { name: "Phoenix Feather", icon: "✦", text: "Once, when you would die, revive at half health instead." },
  warDrum: { name: "War Drum", icon: "◎", text: "Start each combat by applying 1 Vulnerable to ALL enemies." },
  ironLantern: { name: "Iron Lantern", icon: "☼", text: "Heal 2 HP at the start of each combat." },
};

export function relicChoices(rng, owned, n = 3) {
  const pool = Object.keys(RELICS).filter((id) => !owned.includes(id));
  return rng.shuffle(pool).slice(0, n);
}

// ---- potions: two slots, drunk with a click, never during the enemy turn --
export const POTIONS = {
  emberDraught: { name: "Ember Draught", icon: "♥", text: "Heal 16 HP.", color: "#e2543e" },
  furyTonic: { name: "Fury Tonic", icon: "▲", text: "Gain 2 Strength.", color: "#ff9f2e" },
  stoneSkin: { name: "Stone Skin", icon: "■", text: "Gain 14 Block.", color: "#8fa3b8" },
  swiftSmoke: { name: "Swift Smoke", icon: "≋", text: "Draw 3 cards and gain 1 Energy.", color: "#7fd4c1" },
};

export function randomPotion(rng) {
  return rng.pick(Object.keys(POTIONS));
}
