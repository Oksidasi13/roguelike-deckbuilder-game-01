// cards.js — the card pool of Ashen Spire.
// A card definition knows its cost, type, target and what it does; the
// combat engine hands it a context (ctx) with verbs like damage/block/draw.
// `up` on an instance means the card was upgraded at a rest site: numbers
// marked v(base, upgraded) grow, and the name gains a "+".

function v(inst, base, upgraded) {
  return inst && inst.up ? upgraded : base;
}

export const CARDS = {
  // ---- starter deck -------------------------------------------------------
  emberSlash: {
    name: "Ember Slash", type: "attack", cost: 1, rarity: "starter", target: "enemy", art: "slash",
    text: (i) => `Deal ${v(i, 6, 9)} damage.`,
    play: (ctx, i, target) => ctx.damage(target, v(i, 6, 9)),
  },
  ashGuard: {
    name: "Ash Guard", type: "skill", cost: 1, rarity: "starter", target: "self", art: "shield",
    text: (i) => `Gain ${v(i, 5, 8)} Block.`,
    play: (ctx, i) => ctx.block(v(i, 5, 8)),
  },
  flare: {
    name: "Flare", type: "attack", cost: 2, rarity: "starter", target: "enemy", art: "flare",
    text: (i) => `Deal ${v(i, 12, 17)} damage.`,
    play: (ctx, i, target) => ctx.damage(target, v(i, 12, 17)),
  },

  // ---- common -------------------------------------------------------------
  cinderJab: {
    name: "Cinder Jab", type: "attack", cost: 0, rarity: "common", target: "enemy", art: "jab",
    text: (i) => `Deal ${v(i, 4, 6)} damage.`,
    play: (ctx, i, target) => ctx.damage(target, v(i, 4, 6)),
  },
  twinSparks: {
    name: "Twin Sparks", type: "attack", cost: 1, rarity: "common", target: "enemy", art: "sparks",
    text: (i) => `Deal ${v(i, 4, 5)} damage twice.`,
    play: (ctx, i, target) => ctx.damage(target, v(i, 4, 5), 2),
  },
  smolder: {
    name: "Smolder", type: "attack", cost: 1, rarity: "common", target: "enemy", art: "smoke",
    text: (i) => `Apply ${v(i, 5, 8)} Poison.`,
    play: (ctx, i, target) => ctx.apply(target, "poison", v(i, 5, 8)),
  },
  sweepingCoals: {
    name: "Sweeping Coals", type: "attack", cost: 1, rarity: "common", target: "all", art: "wave",
    text: (i) => `Deal ${v(i, 5, 8)} damage to ALL enemies.`,
    play: (ctx, i) => ctx.damageAll(v(i, 5, 8)),
  },
  brace: {
    name: "Brace", type: "skill", cost: 1, rarity: "common", target: "self", art: "wall",
    text: (i) => `Gain ${v(i, 8, 11)} Block.`,
    play: (ctx, i) => ctx.block(v(i, 8, 11)),
  },
  secondWind: {
    name: "Second Wind", type: "skill", cost: 1, rarity: "common", target: "self", art: "wind",
    text: (i) => `Gain ${v(i, 5, 8)} Block. Draw ${v(i, 1, 2)} card${i && i.up ? "s" : ""}.`,
    play: (ctx, i) => { ctx.block(v(i, 5, 8)); ctx.draw(v(i, 1, 2)); },
  },
  ashVeil: {
    name: "Ash Veil", type: "skill", cost: 1, rarity: "common", target: "enemy", art: "veil",
    text: (i) => `Apply ${v(i, 2, 3)} Weak. Gain ${v(i, 4, 6)} Block.`,
    play: (ctx, i, target) => { ctx.apply(target, "weak", v(i, 2, 3)); ctx.block(v(i, 4, 6)); },
  },
  expose: {
    name: "Expose", type: "skill", cost: 1, rarity: "common", target: "enemy", art: "eye",
    text: (i) => `Apply ${v(i, 2, 3)} Vulnerable.`,
    play: (ctx, i, target) => ctx.apply(target, "vuln", v(i, 2, 3)),
  },
  stoke: {
    name: "Stoke", type: "skill", cost: 0, rarity: "common", target: "self", art: "stoke", exhaust: true,
    text: (i) => `Gain ${v(i, 1, 2)} Energy. Exhaust.`,
    play: (ctx, i) => ctx.energy(v(i, 1, 2)),
  },

  // ---- uncommon -----------------------------------------------------------
  pyreBlade: {
    name: "Pyre Blade", type: "attack", cost: 2, rarity: "uncommon", target: "enemy", art: "blade",
    text: (i) => `Deal ${v(i, 14, 20)} damage. Apply 1 Vulnerable.`,
    play: (ctx, i, target) => { ctx.damage(target, v(i, 14, 20)); ctx.apply(target, "vuln", 1); },
  },
  emberStorm: {
    name: "Ember Storm", type: "attack", cost: 2, rarity: "uncommon", target: "all", art: "storm",
    text: (i) => `Deal ${v(i, 9, 13)} damage to ALL enemies.`,
    play: (ctx, i) => ctx.damageAll(v(i, 9, 13)),
  },
  rendingHeat: {
    name: "Rending Heat", type: "attack", cost: 1, rarity: "uncommon", target: "enemy", art: "rend",
    text: (i) => `Deal ${v(i, 7, 10)} damage. If the enemy is Vulnerable, deal ${v(i, 7, 10)} again.`,
    play: (ctx, i, target) => {
      const again = target.status.vuln > 0;
      ctx.damage(target, v(i, 7, 10));
      if (again && target.hp > 0) ctx.damage(target, v(i, 7, 10));
    },
  },
  kilnHeart: {
    name: "Kiln Heart", type: "power", cost: 1, rarity: "uncommon", target: "self", art: "heart",
    text: (i) => `At the start of your turn, gain ${v(i, 3, 5)} Block.`,
    play: (ctx, i) => ctx.power("kilnHeart", v(i, 3, 5)),
  },
  whetstone: {
    name: "Whetstone", type: "power", cost: 1, rarity: "uncommon", target: "self", art: "stone",
    text: (i) => `Gain ${v(i, 2, 3)} Strength.`,
    play: (ctx, i) => ctx.selfStatus("str", v(i, 2, 3)),
  },
  deepBreath: {
    name: "Deep Breath", type: "skill", cost: 1, rarity: "uncommon", target: "self", art: "breath",
    text: (i) => `Draw ${v(i, 3, 4)} cards.`,
    play: (ctx, i) => ctx.draw(v(i, 3, 4)),
  },
  ironAsh: {
    name: "Iron Ash", type: "skill", cost: 2, rarity: "uncommon", target: "self", art: "iron",
    text: (i) => `Gain ${v(i, 14, 19)} Block.`,
    play: (ctx, i) => ctx.block(v(i, 14, 19)),
  },
  causticFumes: {
    name: "Caustic Fumes", type: "skill", cost: 1, rarity: "uncommon", target: "all", art: "fumes",
    text: (i) => `Apply ${v(i, 4, 6)} Poison to ALL enemies.`,
    play: (ctx, i) => ctx.applyAll("poison", v(i, 4, 6)),
  },

  // ---- rare ---------------------------------------------------------------
  dragonBreath: {
    name: "Dragon's Breath", type: "attack", cost: 3, rarity: "rare", target: "all", art: "dragon",
    text: (i) => `Deal ${v(i, 18, 26)} damage to ALL enemies. Apply 2 Vulnerable to ALL.`,
    play: (ctx, i) => { ctx.damageAll(v(i, 18, 26)); ctx.applyAll("vuln", 2); },
  },
  executioner: {
    name: "Executioner", type: "attack", cost: 2, rarity: "rare", target: "enemy", art: "axe",
    text: (i) => `Deal ${v(i, 10, 14)} damage. Deals double to enemies below half health.`,
    play: (ctx, i, target) => {
      const base = v(i, 10, 14);
      ctx.damage(target, target.hp * 2 <= target.maxHp ? base * 2 : base);
    },
  },
  phoenixRite: {
    name: "Phoenix Rite", type: "power", cost: 2, rarity: "rare", target: "self", art: "phoenix",
    text: (i) => `At the start of your turn, gain ${v(i, 1, 2)} Strength and draw 1 card.`,
    play: (ctx, i) => ctx.power("phoenixRite", v(i, 1, 2)),
  },
  moltenSkin: {
    name: "Molten Skin", type: "power", cost: 1, rarity: "rare", target: "self", art: "skin",
    text: (i) => `Gain ${v(i, 4, 6)} Thorns. Attackers take that much damage.`,
    play: (ctx, i) => ctx.selfStatus("thorns", v(i, 4, 6)),
  },
  grandKindling: {
    name: "Grand Kindling", type: "skill", cost: 0, rarity: "rare", target: "self", art: "kindling", exhaust: true,
    text: (i) => `Gain ${v(i, 2, 3)} Energy. Draw 2 cards. Exhaust.`,
    play: (ctx, i) => { ctx.energy(v(i, 2, 3)); ctx.draw(2); },
  },
};

export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== "starter");

let nextUid = 1;
export function makeCard(id, up = false) {
  return { uid: nextUid++, id, up };
}

export function starterDeck() {
  const deck = [];
  for (let n = 0; n < 5; n++) deck.push(makeCard("emberSlash"));
  for (let n = 0; n < 4; n++) deck.push(makeCard("ashGuard"));
  deck.push(makeCard("flare"));
  return deck;
}

export function cardName(inst) {
  return CARDS[inst.id].name + (inst.up ? "+" : "");
}

// Draft three distinct reward cards; elites and the boss skew rarer.
export function draftChoices(rng, rich = false) {
  const weights = rich
    ? [["common", 35], ["uncommon", 45], ["rare", 20]]
    : [["common", 62], ["uncommon", 30], ["rare", 8]];
  const chosen = [];
  let guard = 0;
  while (chosen.length < 3 && guard++ < 200) {
    const rarity = rng.weighted(weights);
    const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity && !chosen.includes(id));
    if (pool.length) chosen.push(rng.pick(pool));
  }
  return chosen.map((id) => makeCard(id));
}
