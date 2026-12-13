// main.js — the run itself: title, map, fights, drafts, rests, the
// merchant, strange landings, and the Cinder King at the top.
// One seed drives the whole climb; death ends it, the boss crowns it.

import { Rng, randomSeedText } from "./rng.js";
import { CARDS, makeCard, starterDeck, draftChoices } from "./cards.js";
import { encounterFor, relicChoices, randomPotion } from "./enemies.js";
import { generateMap, findNode } from "./map.js";
import { startCombat, playCard, endTurn, usePotion, canPlay } from "./combat.js";
import { render, fx } from "./render.js";
import { bindInput } from "./input.js";
import { sfx, setMuted, isMuted } from "./audio.js";

const G = {
  screen: "title",
  run: null,
  combat: null,
  selected: null,
  reward: null,
  shop: null,
  shopMode: null,
  restMode: null,
  event: null,
  banner: "",
  toast: "",
  deckOpen: false,
  muted: false,
  busy: false,
};

function newRun(seedText) {
  const seed = (seedText || "").trim().toUpperCase() || randomSeedText();
  const rng = new Rng(seed);
  G.run = {
    seed,
    rng,
    hp: 80,
    maxHp: 80,
    gold: 40,
    deck: starterDeck(),
    relics: [],
    potions: [null, null],
    map: generateMap(rng.fork("map")),
    nodeId: null,
    floor: 0,
    featherUsed: false,
    stats: { kills: 0, cardsPlayed: 0, fights: 0 },
  };
  G.combat = null;
  G.selected = null;
  G.screen = "map";
  showBanner("The Ashen Spire");
  render(G);
}

function showBanner(text, ms = 1400) {
  G.banner = text;
  setTimeout(() => { if (G.banner === text) { G.banner = ""; render(G); } }, ms);
}

function showToast(text, ms = 2600) {
  G.toast = text;
  render(G);
  setTimeout(() => { if (G.toast === text) { G.toast = ""; render(G); } }, ms);
}

function gainGold(base) {
  const mult = G.run.relics.includes("coalPurse") ? 1.3 : 1;
  const amount = Math.round(base * mult);
  G.run.gold += amount;
  return amount;
}

function gainPotion(id) {
  const slot = G.run.potions.indexOf(null);
  if (slot === -1) return false;
  G.run.potions[slot] = id;
  return true;
}

// ---- entering rooms ---------------------------------------------------------
function chooseNode(id) {
  const run = G.run;
  const node = findNode(run.map, id);
  if (!node || G.busy) return;
  run.nodeId = id;
  run.floor = node.floor;
  node.done = true;
  G.selected = null;
  sfx.select();
  if (node.type === "fight" || node.type === "elite" || node.type === "boss") {
    startFight(node.type);
  } else if (node.type === "rest") {
    G.restMode = null;
    G.screen = "rest";
    render(G);
  } else if (node.type === "shop") {
    openShop();
  } else if (node.type === "event") {
    openEvent();
  } else if (node.type === "treasure") {
    openTreasure();
  }
}

function startFight(kind) {
  const run = G.run;
  run.stats.fights++;
  G.combatKind = kind;
  G.combat = startCombat(run, encounterFor(run.rng, run.floor, kind));
  G.screen = "combat";
  if (kind === "boss") { sfx.boss(); showBanner("The Cinder King"); }
  else if (kind === "elite") showBanner("Elite");
  render(G);
}

function finishFight() {
  const run = G.run;
  const kind = G.combatKind;
  run.stats.kills += G.combat.enemies.filter((e) => e.hp <= 0).length;
  if (run.relics.includes("pyreIdol")) run.hp = Math.min(run.maxHp, run.hp + 5);
  if (kind === "boss") {
    G.screen = "victory";
    sfx.victory();
    render(G);
    return;
  }
  const gold = gainGold(kind === "elite" ? run.rng.int(30, 45) : run.rng.int(12, 22));
  let potion = null;
  let potionFull = false;
  if (run.rng.chance(0.35)) {
    potion = randomPotion(run.rng);
    potionFull = !gainPotion(potion);
  }
  let relic = null;
  if (kind === "elite") {
    const options = relicChoices(run.rng, run.relics, 1);
    if (options.length) {
      relic = options[0];
      run.relics.push(relic);
    }
  }
  G.reward = {
    title: kind === "elite" ? "Elite felled" : "Victory",
    gold, potion, potionFull, relic,
    choices: draftChoices(run.rng, kind === "elite"),
  };
  G.combat = null;
  G.screen = "reward";
  sfx.gold();
  render(G);
}

function openTreasure() {
  const run = G.run;
  const gold = gainGold(run.rng.int(25, 40));
  const options = relicChoices(run.rng, run.relics, 1);
  let relic = null;
  if (options.length) {
    relic = options[0];
    run.relics.push(relic);
  }
  G.reward = {
    title: "A cache in the ash",
    gold, potion: null, potionFull: false, relic,
    choices: draftChoices(run.rng, true),
  };
  G.screen = "reward";
  sfx.gold();
  render(G);
}

// ---- merchant ---------------------------------------------------------------
function openShop() {
  const run = G.run;
  const price = { common: 45, uncommon: 75, rare: 150 };
  G.shop = {
    cards: draftChoices(run.rng, true).map((card) => ({
      card, price: price[CARDS[card.id].rarity] + run.rng.int(-5, 10), sold: false,
    })),
    relic: null,
    potion: { id: randomPotion(run.rng), price: 50, sold: false },
    removePrice: 50,
    healPrice: 35,
  };
  const relics = relicChoices(run.rng, run.relics, 1);
  if (relics.length) G.shop.relic = { id: relics[0], price: 160, sold: false };
  G.shopMode = null;
  G.screen = "shop";
  render(G);
}

// ---- events -----------------------------------------------------------------
const EVENTS = [
  {
    title: "The Weeping Statue",
    text: "A stone warden weeps liquid ember into a basin. Its plaque reads: “Take, and be warmed. Give, and be remembered.”",
    choices: [
      { label: "Drink the ember", hint: "Heal 14 HP", apply(run) { run.hp = Math.min(run.maxHp, run.hp + 14); return "Warmth floods your limbs. +14 HP."; } },
      { label: "Offer 40 gold", hint: "Gain a relic", apply(run) {
          if (run.gold < 40) return "You have nothing to give. The statue weeps on.";
          run.gold -= 40;
          const [relic] = relicChoices(run.rng, run.relics, 1);
          if (relic) run.relics.push(relic);
          return relic ? "The basin hardens into a gift." : "The ember accepts your gold, and gives silence.";
        } },
      { label: "Walk on", hint: "Nothing happens", apply() { return "Ash settles over your footprints."; } },
    ],
  },
  {
    title: "A Gambler's Ghost",
    text: "A translucent figure shuffles a deck of burning cards. “One draw, friend. The spire loves a wager.”",
    choices: [
      { label: "Draw a card", hint: "50%: +70 gold · 50%: lose 10 HP", apply(run) {
          if (run.rng.chance(0.5)) { run.gold += 70; return "A king of embers! +70 gold."; }
          run.hp -= 10; return "The card bites. -10 HP.";
        } },
      { label: "Refuse the game", hint: "Gain a potion", apply(run) {
          const got = gainPotion(randomPotion(run.rng));
          return got ? "The ghost shrugs and leaves a bottle behind." : "Your potion slots are full; the bottle fades.";
        } },
    ],
  },
  {
    title: "The Kiln of Names",
    text: "Names are carved into a great kiln, each glowing faintly. There is space for one more — yours, or a card's.",
    choices: [
      { label: "Carve a card's name", hint: "Upgrade a random card", apply(run) {
          const plain = run.deck.filter((c) => !c.up);
          if (!plain.length) return "Every card already burns bright.";
          run.rng.pick(plain).up = true;
          return "One of your cards glows with a new name. Upgraded!";
        } },
      { label: "Carve your own", hint: "+8 max HP, lose 6 HP", apply(run) {
          run.maxHp += 8; run.hp -= 6;
          return "It hurts. It lasts. +8 max HP.";
        } },
    ],
  },
  {
    title: "Soot-Fall",
    text: "A shaft of falling soot blocks the stairs, whispering in a voice like your own. Something glints inside it.",
    choices: [
      { label: "Reach in", hint: "Lose 8 HP, gain a rare card", apply(run) {
          run.hp -= 8;
          const rares = draftChoices(run.rng, true).filter((c) => CARDS[c.id].rarity === "rare");
          run.deck.push(rares[0] || makeCard("executioner"));
          return "Your hand comes back scorched — and holding power.";
        } },
      { label: "Wait it out", hint: "Heal 6 HP", apply(run) {
          run.hp = Math.min(run.maxHp, run.hp + 6);
          return "You rest while the soot whispers itself hoarse. +6 HP.";
        } },
    ],
  },
];

function openEvent() {
  G.event = G.run.rng.pick(EVENTS);
  G.screen = "event";
  render(G);
}

// ---- combat actions ---------------------------------------------------------
function afterCombatAction(events) {
  render(G);
  fx(events);
  if (G.combat && G.combat.over) {
    G.busy = true;
    setTimeout(() => {
      G.busy = false;
      if (G.combat.won) finishFight();
      else {
        G.screen = "gameover";
        sfx.death();
        render(G);
      }
    }, 900);
  }
}

const act = {
  newRun() {
    const input = document.getElementById("seed-input");
    newRun(input ? input.value : "");
  },
  chooseNode,
  clickCard(index) {
    if (G.screen !== "combat" || G.busy || !G.combat) return;
    const inst = G.combat.hand[index];
    if (!inst) return;
    if (!canPlay(G.combat, inst)) { showToast("Not enough energy"); return; }
    const def = CARDS[inst.id];
    if (G.selected === index && def.target !== "enemy") {
      act.confirmCard();
      return;
    }
    G.selected = G.selected === index ? null : index;
    sfx.select();
    render(G);
  },
  confirmCard() {
    if (G.screen !== "combat" || G.selected === null || G.busy) return;
    const inst = G.combat.hand[G.selected];
    if (!inst || CARDS[inst.id].target === "enemy") return;
    const events = playCard(G.run, G.combat, G.selected);
    G.selected = null;
    afterCombatAction(events);
  },
  targetEnemy(index) {
    if (G.screen !== "combat" || G.selected === null || G.busy) return;
    const events = playCard(G.run, G.combat, G.selected, index);
    G.selected = null;
    afterCombatAction(events);
  },
  deselect() {
    if (G.selected !== null) { G.selected = null; render(G); }
  },
  endTurn() {
    if (G.screen !== "combat" || G.busy || !G.combat || G.combat.over) return;
    G.selected = null;
    G.busy = true;
    showBanner("Enemy turn", 700);
    render(G);
    setTimeout(() => {
      const events = endTurn(G.run, G.combat);
      G.busy = false;
      afterCombatAction(events);
    }, 650);
  },
  usePotion(slot) {
    if (G.screen !== "combat" || G.busy || !G.combat) return;
    const events = usePotion(G.run, G.combat, slot);
    if (events.length) afterCombatAction(events);
  },
  draftPick(index) {
    if (index >= 0 && G.reward.choices[index]) {
      G.run.deck.push(G.reward.choices[index]);
      sfx.gold();
    }
    G.reward = null;
    G.screen = "map";
    render(G);
  },
  restHeal() {
    const run = G.run;
    run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
    sfx.buff();
    G.screen = "map";
    render(G);
  },
  restUpgradeMode() { G.restMode = "upgrade"; render(G); },
  restBack() { G.restMode = null; render(G); },
  upgradeCard(index) {
    const inst = G.run.deck[index];
    if (!inst || inst.up) return;
    inst.up = true;
    sfx.buff();
    G.restMode = null;
    G.screen = "map";
    render(G);
  },
  buyCard(index) {
    const slot = G.shop.cards[index];
    if (!slot || slot.sold || G.run.gold < slot.price) return;
    G.run.gold -= slot.price;
    slot.sold = true;
    G.run.deck.push(slot.card);
    sfx.gold();
    render(G);
  },
  buyRelic() {
    const slot = G.shop.relic;
    if (!slot || slot.sold || G.run.gold < slot.price) return;
    G.run.gold -= slot.price;
    slot.sold = true;
    G.run.relics.push(slot.id);
    sfx.gold();
    render(G);
  },
  buyPotion() {
    const slot = G.shop.potion;
    if (!slot || slot.sold || G.run.gold < slot.price) return;
    if (!gainPotion(slot.id)) { showToast("Potion slots are full"); return; }
    G.run.gold -= slot.price;
    slot.sold = true;
    sfx.gold();
    render(G);
  },
  shopRemoveMode() { G.shopMode = "remove"; render(G); },
  shopBack() { G.shopMode = null; render(G); },
  removeCard(index) {
    if (G.run.gold < G.shop.removePrice) return;
    G.run.gold -= G.shop.removePrice;
    G.run.deck.splice(index, 1);
    G.shopMode = null;
    sfx.hit();
    render(G);
  },
  shopHeal() {
    if (G.run.gold < G.shop.healPrice) return;
    G.run.gold -= G.shop.healPrice;
    G.run.hp = Math.min(G.run.maxHp, G.run.hp + 18);
    sfx.buff();
    render(G);
  },
  leaveNode() {
    G.shop = null;
    G.screen = "map";
    render(G);
  },
  eventChoice(index) {
    const choice = G.event.choices[index];
    const result = choice.apply(G.run);
    if (G.run.hp <= 0) {
      G.run.hp = 0;
      G.screen = "gameover";
      sfx.death();
      render(G);
      return;
    }
    G.event = null;
    G.screen = "map";
    showToast(result, 3400);
  },
  toggleDeck(force) {
    G.deckOpen = force !== undefined ? force : !G.deckOpen;
    render(G);
  },
  toggleMute() {
    G.muted = !isMuted();
    setMuted(G.muted);
    render(G);
  },
};

// ---- ambient embers ---------------------------------------------------------
function startEmbers() {
  const canvas = document.getElementById("embers");
  const ctx = canvas.getContext("2d");
  let w, h;
  const resize = () => { w = canvas.width = innerWidth; h = canvas.height = innerHeight; };
  resize();
  addEventListener("resize", resize);
  const motes = Array.from({ length: 70 }, () => ({
    x: Math.random(), y: Math.random(),
    r: 0.8 + Math.random() * 2.2,
    vy: 0.0004 + Math.random() * 0.0012,
    vx: (Math.random() - 0.5) * 0.0004,
    hue: 18 + Math.random() * 26,
    tw: Math.random() * Math.PI * 2,
  }));
  (function frame(t) {
    ctx.clearRect(0, 0, w, h);
    for (const m of motes) {
      m.y -= m.vy;
      m.x += m.vx + Math.sin(t / 1600 + m.tw) * 0.0003;
      if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
      const glow = 0.35 + 0.3 * Math.sin(t / 500 + m.tw);
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${m.hue}, 95%, 62%, ${glow})`;
      ctx.fill();
    }
    requestAnimationFrame(frame);
  })(0);
}

// ---- screenshot setups: deterministic scenes via ?shot= ---------------------
function shotSetup(name) {
  document.body.classList.add("shot");
  newRun("EMBER-777");
  const run = G.run;
  G.banner = "";
  if (name === "map") {
    // A climb in progress: two floors done, path lit.
    run.floor = 2;
    run.hp = 54; run.gold = 118;
    run.relics = ["ashenCharm", "pyreIdol"];
    run.potions = ["emberDraught", null];
    run.deck.push(makeCard("twinSparks"), makeCard("expose"), makeCard("kilnHeart", true));
    const first = run.map[0][1];
    first.done = true;
    const secondId = first.next[0];
    const second = findNode(run.map, secondId);
    second.done = true;
    run.nodeId = secondId;
    run.floor = second.floor;
    G.screen = "map";
  } else if (name === "reward") {
    run.floor = 3; run.hp = 47; run.gold = 96;
    run.relics = ["sootCloak"];
    G.reward = {
      title: "Victory", gold: 18, potion: "furyTonic", potionFull: false, relic: null,
      choices: [makeCard("pyreBlade"), makeCard("kilnHeart"), makeCard("causticFumes")],
    };
    gainPotion("furyTonic");
    G.screen = "reward";
  } else if (name === "boss") {
    run.floor = 8; run.hp = 58; run.gold = 142;
    run.relics = ["ashenCharm", "cinderBoots", "pyreIdol", "obsidianFang"];
    run.potions = ["emberDraught", "swiftSmoke"];
    run.deck.push(
      makeCard("pyreBlade", true), makeCard("emberStorm"), makeCard("whetstone"),
      makeCard("deepBreath"), makeCard("ironAsh"), makeCard("expose"),
    );
    G.combatKind = "boss";
    G.combat = startCombat(run, ["cinderKing"]);
    G.combat.enemies[0].hp = 104;
    G.combat.enemies[0].status.vuln = 2;
    G.combat.enemies[0].intent = { kind: "attack", dmg: 15 };
    G.combat.playerBlock = 9;
    G.combat.hand = [makeCard("pyreBlade", true), makeCard("ashGuard"), makeCard("twinSparks"), makeCard("expose"), makeCard("secondWind")];
    G.combat.energy = 3;
    G.screen = "combat";
  } else {
    // cover: a mid-fight against the knight and an imp, intents showing.
    run.floor = 4; run.hp = 49; run.gold = 87;
    run.relics = ["ashenCharm", "sootCloak", "coalPurse"];
    run.potions = ["emberDraught", "furyTonic"];
    run.deck.push(
      makeCard("twinSparks"), makeCard("smolder"), makeCard("expose"),
      makeCard("kilnHeart"), makeCard("sweepingCoals"), makeCard("brace"),
    );
    G.combatKind = "fight";
    G.combat = startCombat(run, ["smolderKnight", "cinderImp"]);
    G.combat.enemies[0].hp = 34;
    G.combat.enemies[0].status.poison = 4;
    G.combat.enemies[1].hp = 17;
    G.combat.enemies[1].status.vuln = 2;
    G.combat.playerBlock = 8;
    G.combat.playerStatus.str = 1;
    G.combat.powers.kilnHeart = 3;
    G.combat.hand = [
      makeCard("emberSlash"), makeCard("twinSparks"), makeCard("ashGuard"),
      makeCard("smolder"), makeCard("flare"),
    ];
    G.combat.energy = 2;
    G.combat.turn = 3;
    G.selected = 4; // Flare raised, waiting for its target
    G.screen = "combat";
  }
  render(G);
}

bindInput(act);
startEmbers();
const params = new URLSearchParams(location.search);
if (params.has("shot")) shotSetup(params.get("shot"));
else if (params.has("seed")) newRun(params.get("seed"));
else render(G);
