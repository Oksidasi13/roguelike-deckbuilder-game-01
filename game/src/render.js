// render.js — everything the player sees, drawn as DOM.
// Cards fan along the bottom, enemies loom with their intents overhead,
// the map shows the road to the Cinder King. Screenshots of this game
// must read at a glance: deck, hand, energy, intents, map.

import { CARDS, cardName } from "./cards.js";
import { RELICS, POTIONS, intentDamage } from "./enemies.js";
import { NODE_META, reachableNodes } from "./map.js";
import { canPlay } from "./combat.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// ---- little SVG motifs -----------------------------------------------------
const CARD_ART = {
  slash: "M20 80 L75 20 L85 15 L30 85 Z M15 70 L30 85 L22 92 L8 78 Z",
  jab: "M50 10 L58 55 L85 60 L60 68 L64 95 L50 74 L36 95 L40 68 L15 60 L42 55 Z",
  sparks: "M35 15 L42 45 L70 40 L48 58 L55 88 L35 66 L18 85 L26 55 L8 45 L32 42 Z M72 12 L76 30 L92 32 L79 42 L83 58 L72 47 L62 58 L66 42 L54 32 L69 30 Z",
  shield: "M50 8 L85 20 L85 48 C85 72 68 86 50 94 C32 86 15 72 15 48 L15 20 Z",
  wall: "M12 30 H88 V88 H12 Z M12 50 H88 M12 70 H88 M38 30 V50 M64 50 V70 M38 70 V88",
  flare: "M50 5 C62 28 80 38 80 60 C80 80 66 94 50 94 C34 94 20 80 20 60 C20 44 32 34 38 20 C42 30 46 34 50 36 C47 24 47 14 50 5 Z",
  smoke: "M25 85 C15 65 30 58 26 42 C22 26 38 18 50 26 C58 12 78 16 80 32 C92 40 88 60 76 64 C84 78 70 92 56 86 C46 96 30 96 25 85 Z",
  wave: "M5 70 C20 45 35 85 50 60 C65 35 80 75 95 50 L95 88 L5 88 Z",
  wind: "M15 35 H60 C75 35 75 18 62 16 M10 55 H78 C95 55 95 74 80 76 M20 75 H48",
  veil: "M50 8 C75 25 82 55 78 92 L62 78 L50 92 L38 78 L22 92 C18 55 25 25 50 8 Z",
  eye: "M5 50 C25 22 75 22 95 50 C75 78 25 78 5 50 Z M50 32 a18 18 0 1 0 0.01 0",
  stoke: "M50 8 L60 38 L92 38 L66 58 L76 90 L50 70 L24 90 L34 58 L8 38 L40 38 Z",
  blade: "M68 6 L86 8 L80 26 L42 78 L28 88 L24 74 L60 34 Z M22 70 L36 84 L28 94 L14 80 Z",
  storm: "M55 4 L22 55 H44 L34 96 L78 40 H54 Z",
  rend: "M18 10 C30 40 28 70 14 92 M48 6 C60 38 58 70 44 94 M78 10 C90 40 88 70 74 92",
  heart: "M50 90 C20 66 12 46 20 30 C27 16 46 16 50 30 C54 16 73 16 80 30 C88 46 80 66 50 90 Z",
  stone: "M22 78 L34 30 L62 16 L84 40 L76 80 Z M34 30 L56 52 L76 80 M56 52 L84 40",
  breath: "M20 80 C14 55 34 44 34 28 C34 14 52 10 58 22 C72 14 88 26 84 42 C96 52 90 74 74 76 C70 90 48 94 40 84 C30 92 22 90 20 80 Z",
  iron: "M50 6 L88 26 V58 C88 78 70 90 50 96 C30 90 12 78 12 58 V26 Z M50 22 L72 34 V56 C72 68 62 76 50 80 C38 76 28 68 28 56 V34 Z",
  fumes: "M30 92 C22 70 38 62 32 44 C27 28 44 20 52 30 C58 14 80 18 80 36 C94 46 86 68 72 68 C80 84 62 96 50 88 C42 98 32 98 30 92 Z",
  dragon: "M14 78 C10 50 28 34 44 38 L38 20 L56 30 C66 16 86 18 90 32 L76 40 C88 52 84 74 66 80 L70 94 L50 84 L34 94 L36 80 Z",
  axe: "M58 8 C78 14 88 34 82 56 L62 44 L58 92 L44 92 L46 40 C30 44 18 34 16 18 C30 26 44 22 58 8 Z",
  phoenix: "M50 94 C34 74 30 52 42 36 C36 22 44 8 56 6 C54 18 60 26 70 30 C84 24 94 34 90 48 C98 62 88 80 72 80 C66 92 56 96 50 94 Z",
  skin: "M28 92 C20 60 26 30 50 10 C74 30 80 60 72 92 L58 78 L50 90 L42 78 Z",
  kindling: "M18 84 L82 30 M24 92 L88 38 M50 14 C58 30 72 36 72 52 C72 66 62 74 50 74 C38 74 28 66 28 52 C28 40 38 32 42 22 C45 30 48 33 50 34 C48 26 48 19 50 14 Z",
};

function artSvg(kind, cls) {
  const d = CARD_ART[kind] || CARD_ART.flare;
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="${d}"/></svg>`;
}

// Creature silhouettes: dark shapes with ember rims and glowing eyes.
const CREATURES = {
  warden: `<path d="M50 6 L64 22 L60 40 L78 52 L72 96 L56 96 L52 66 L48 66 L44 96 L28 96 L22 52 L40 40 L36 22 Z"/><circle cx="44" cy="30" r="3" class="eye"/><circle cx="56" cy="30" r="3" class="eye"/><path d="M74 44 L92 78 L84 82 L68 54 Z" class="weapon"/>`,
  imp: `<path d="M30 26 L14 6 L40 18 C46 12 54 12 60 18 L86 6 L70 26 C80 40 78 58 66 66 L70 94 L56 94 L50 76 L44 94 L30 94 L34 66 C22 58 20 40 30 26 Z"/><circle cx="42" cy="40" r="3.4" class="eye"/><circle cx="58" cy="40" r="3.4" class="eye"/><path d="M40 54 L46 60 L50 54 L54 60 L60 54" class="mouth"/>`,
  hound: `<path d="M12 62 L26 34 L40 40 L62 30 L84 40 L94 30 L92 52 L78 58 L82 92 L68 92 L62 70 L40 70 L34 92 L20 92 L24 68 Z"/><circle cx="82" cy="44" r="3" class="eye"/><path d="M88 52 L96 56 L86 60" class="mouth"/>`,
  acolyte: `<path d="M50 4 C68 16 74 34 72 52 L80 96 L20 96 L28 52 C26 34 32 16 50 4 Z"/><ellipse cx="50" cy="34" rx="13" ry="16" class="hood"/><circle cx="45" cy="34" r="2.6" class="eye"/><circle cx="55" cy="34" r="2.6" class="eye"/>`,
  knight: `<path d="M36 8 H64 L68 34 L82 44 L76 96 L58 96 L54 68 L46 68 L42 96 L24 96 L18 44 L32 34 Z"/><path d="M38 24 H62" class="slit"/><path d="M80 30 L94 84 L86 88 L74 44 Z" class="weapon"/>`,
  witch: `<path d="M50 2 L66 34 L92 40 L64 48 L74 96 L26 96 L36 48 L8 40 L34 34 Z"/><circle cx="44" cy="56" r="2.8" class="eye"/><circle cx="56" cy="56" r="2.8" class="eye"/>`,
  golem: `<path d="M30 14 H72 L84 34 L78 60 L86 96 L60 96 L56 72 L44 72 L40 96 L14 96 L22 60 L16 34 Z"/><circle cx="42" cy="30" r="3.2" class="eye"/><circle cx="60" cy="30" r="3.2" class="eye"/><path d="M38 46 H64" class="slit"/>`,
  duelist: `<path d="M50 8 L62 24 L58 42 L74 54 L68 96 L54 96 L50 68 L46 96 L32 96 L26 54 L42 42 L38 24 Z"/><circle cx="45" cy="30" r="2.8" class="eye"/><circle cx="55" cy="30" r="2.8" class="eye"/><path d="M72 40 L96 18 L98 26 L78 52 Z" class="weapon"/>`,
  mother: `<path d="M50 6 C72 14 84 36 80 58 L88 96 L12 96 L20 58 C16 36 28 14 50 6 Z"/><circle cx="40" cy="38" r="3" class="eye"/><circle cx="60" cy="38" r="3" class="eye"/><circle cx="50" cy="52" r="4" class="eye"/><path d="M24 70 C36 62 64 62 76 70" class="mouth"/>`,
  king: `<path d="M30 26 L24 6 L42 18 L50 4 L58 18 L76 6 L70 26 L82 40 L76 96 L58 96 L54 68 L46 68 L42 96 L24 96 L18 40 Z"/><circle cx="43" cy="36" r="3.4" class="eye"/><circle cx="57" cy="36" r="3.4" class="eye"/><path d="M84 34 L98 88 L89 92 L76 48 Z" class="weapon"/>`,
};

function creatureSvg(art) {
  return `<svg class="creature" viewBox="0 0 100 100" aria-hidden="true">${CREATURES[art] || CREATURES.imp}</svg>`;
}

// ---- shared pieces ---------------------------------------------------------
export function cardHtml(inst, opts = {}) {
  const def = CARDS[inst.id];
  const cls = ["card", `type-${def.type}`, `rarity-${def.rarity}`];
  if (opts.selected) cls.push("selected");
  if (opts.unplayable) cls.push("unplayable");
  if (opts.small) cls.push("small");
  const style = opts.style ? ` style="${opts.style}"` : "";
  const action = opts.action ? ` data-action="${opts.action}" data-arg="${opts.arg ?? ""}"` : "";
  return `<div class="${cls.join(" ")}"${style}${action} title="${esc(cardName(inst))}">
    <div class="cost">${def.cost}</div>
    <div class="card-name">${esc(cardName(inst))}</div>
    <div class="card-art">${artSvg(def.art, "card-motif")}</div>
    <div class="card-type">${def.type}${def.exhaust ? " · exhaust" : ""}</div>
    <div class="card-text">${esc(def.text(inst))}</div>
    <div class="rarity-gem"></div>
  </div>`;
}

function statusChips(status) {
  const chips = [];
  if (status.str) chips.push(`<span class="chip str" title="Strength: attacks deal more">▲ ${status.str}</span>`);
  if (status.vuln) chips.push(`<span class="chip vuln" title="Vulnerable: takes 50% more attack damage">✚ ${status.vuln}</span>`);
  if (status.weak) chips.push(`<span class="chip weak" title="Weak: deals 25% less attack damage">▼ ${status.weak}</span>`);
  if (status.poison) chips.push(`<span class="chip poison" title="Poison: loses HP each turn, through Block">☠ ${status.poison}</span>`);
  if (status.thorns) chips.push(`<span class="chip thorns" title="Thorns: attackers take damage">✿ ${status.thorns}</span>`);
  return chips.length ? `<div class="chips">${chips.join("")}</div>` : "";
}

function hpBar(hp, maxHp, block) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  const blockBadge = block > 0 ? `<span class="block-badge">⛨ ${block}</span>` : "";
  return `<div class="hpbar"><div class="hpfill" style="width:${pct}%"></div>
    <span class="hptext">${Math.max(0, hp)} / ${maxHp}</span>${blockBadge}</div>`;
}

function intentHtml(enemy) {
  const move = enemy.intent;
  if (!move || enemy.hp <= 0) return "";
  let icon, text, cls;
  if (move.kind === "attack") {
    const dmg = intentDamage(enemy);
    icon = "⚔"; cls = "intent-attack";
    text = move.hits > 1 ? `${dmg}×${move.hits}` : `${dmg}`;
  } else if (move.kind === "defend") {
    icon = "⛨"; cls = "intent-defend"; text = `${move.block}`;
  } else if (move.kind === "buff") {
    icon = "▲"; cls = "intent-buff"; text = move.label || "Buff";
  } else {
    icon = "☠"; cls = "intent-debuff"; text = move.label || "Hex";
  }
  return `<div class="intent ${cls}" title="Intent: ${esc(text)}"><span class="intent-icon">${icon}</span> ${esc(text)}</div>`;
}

function hudHtml(G) {
  const run = G.run;
  const relics = run.relics.map((id) =>
    `<span class="relic" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].icon}</span>`).join("");
  const potions = run.potions.map((id, i) => id
    ? `<button class="potion" data-action="potion" data-arg="${i}" title="${esc(POTIONS[id].name)} — ${esc(POTIONS[id].text)}" style="--pc:${POTIONS[id].color}">${POTIONS[id].icon}</button>`
    : `<span class="potion empty" title="Empty potion slot"></span>`).join("");
  return `<header id="hud">
    <div class="hud-left">
      <span class="hud-title">ASHEN SPIRE</span>
      <span class="hud-hp" title="Health">♥ ${Math.max(0, run.hp)} / ${run.maxHp}</span>
      <span class="hud-gold" title="Gold">● ${run.gold}</span>
      <span class="hud-floor" title="Floor">Floor ${Math.min(9, run.floor + 1)} / 9</span>
    </div>
    <div class="hud-mid"><div class="relics">${relics}</div><div class="potions">${potions}</div></div>
    <div class="hud-right">
      <button class="hud-btn" data-action="deck" title="View your deck (D)">Deck ${run.deck.length}</button>
      <span class="hud-seed" title="Run seed">Seed ${esc(run.seed)}</span>
      <button class="hud-btn" data-action="mute" title="Mute (M)">${G.muted ? "♪̸" : "♪"}</button>
    </div>
  </header>`;
}

// ---- screens ---------------------------------------------------------------
function titleHtml(G) {
  return `<div class="screen title-screen">
    <div class="spire-art">${creatureSvg("king")}</div>
    <h1>ASHEN&nbsp;SPIRE</h1>
    <p class="tagline">Climb nine floors of ash with a deck of ember arts.
    Read every enemy's intent, draft the cards that answer it,
    and take the Cinder King's crown — or die on the stairs.</p>
    <div class="title-actions">
      <button class="big-btn" data-action="new-run">Begin the climb</button>
      <label class="seed-label">Seed <input id="seed-input" type="text" placeholder="random" maxlength="24"></label>
    </div>
    <div class="howto">
      <div><b>⚔ Intents</b><span>Enemies show their next move. Block the big hits, race the buffs.</span></div>
      <div><b>◆ Draft</b><span>After each fight choose 1 of 3 cards. Elites guard relics.</span></div>
      <div><b>☾ Rest</b><span>Heal, or upgrade a card forever. Death ends the run.</span></div>
    </div>
    <p class="controls-line">Click a card, then its target · Keys 1–9 select · E ends turn · D deck · M mute</p>
  </div>`;
}

function mapHtml(G) {
  const run = G.run;
  const reachable = new Set(reachableNodes(run.map, run.nodeId).map((n) => n.id));
  // Path links between floors, drawn under the nodes. Geometry mirrors
  // the CSS: 14px board padding, 62px rows, nine rows.
  const rowY = (floor) => ((14 + (8 - floor) * 62 + 31) / (28 + 9 * 62)) * 100;
  const byId = {};
  for (const row of run.map) for (const n of row) byId[n.id] = n;
  const links = [];
  for (const row of run.map) {
    for (const node of row) {
      for (const nextId of node.next) {
        const up = byId[nextId];
        const cls = node.id === run.nodeId && reachable.has(nextId)
          ? "link-open"
          : node.done && (up.done || up.id === run.nodeId) ? "link-done" : "link";
        links.push(`<line class="${cls}" x1="${node.x * 100}" y1="${rowY(node.floor)}" x2="${up.x * 100}" y2="${rowY(up.floor)}"/>`);
      }
    }
  }
  const linkSvg = `<svg class="map-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${links.join("")}</svg>`;
  const rows = run.map.slice().reverse().map((row) => {
    const nodes = row.map((node) => {
      const meta = NODE_META[node.type];
      const state = node.id === run.nodeId ? "here" : node.done ? "done" : reachable.has(node.id) ? "open" : "locked";
      const action = state === "open" ? ` data-action="node" data-arg="${node.id}"` : "";
      return `<button class="map-node ${state} type-${node.type}" style="left:${node.x * 100}%"${action}
        title="${esc(meta.label)} — floor ${node.floor + 1}">
        <span class="node-icon">${meta.icon}</span><span class="node-label">${esc(meta.label)}</span>
      </button>`;
    }).join("");
    return `<div class="map-row">${nodes}</div>`;
  }).join("");
  return `<div class="screen map-screen">
    <h2>Choose your path</h2>
    <p class="screen-sub">Nine floors to the Cinder King. Elites guard relics; rest sites mend and sharpen.</p>
    <div class="map-board">${linkSvg}${rows}</div>
    <div class="map-legend">${Object.values(NODE_META).map((m) => `<span><i style="color:${m.color}">${m.icon}</i> ${esc(m.label)}</span>`).join("")}</div>
  </div>`;
}

function combatHtml(G) {
  const { run, combat } = G;
  const selected = G.selected !== null ? combat.hand[G.selected] : null;
  const targeting = selected && CARDS[selected.id].target === "enemy";
  const enemies = combat.enemies.map((enemy, i) => {
    const dead = enemy.hp <= 0;
    const cls = ["enemy", dead ? "dead" : "", targeting && !dead ? "targetable" : ""].join(" ");
    const action = targeting && !dead ? ` data-action="target" data-arg="${i}"` : "";
    return `<div class="${cls}" data-enemy="${i}"${action} style="--scale:${enemy.scale}">
      ${intentHtml(enemy)}
      <div class="enemy-art">${creatureSvg(enemy.art)}</div>
      <div class="enemy-name">${esc(enemy.name)}</div>
      ${hpBar(enemy.hp, enemy.maxHp, enemy.block)}
      ${statusChips(enemy.status)}
    </div>`;
  }).join("");

  const n = combat.hand.length;
  const hand = combat.hand.map((inst, i) => {
    const mid = (n - 1) / 2;
    const rot = (i - mid) * 4.5;
    const lift = Math.abs(i - mid) * 7;
    return cardHtml(inst, {
      selected: G.selected === i,
      unplayable: !canPlay(combat, inst),
      action: "card", arg: i,
      style: `transform: rotate(${rot}deg) translateY(${lift}px); z-index:${10 + i}`,
    });
  }).join("");

  const prompt = targeting
    ? `<div class="prompt">Choose a target for ${esc(cardName(selected))} — Esc to cancel</div>`
    : selected
      ? `<div class="prompt">Click ${esc(cardName(selected))} again (or press Enter) to play it</div>`
      : "";

  const powers = [];
  if (combat.powers.kilnHeart) powers.push(`<span class="chip power" title="Kiln Heart">♥ Block ${combat.powers.kilnHeart}/turn</span>`);
  if (combat.powers.phoenixRite) powers.push(`<span class="chip power" title="Phoenix Rite">✦ +${combat.powers.phoenixRite} Str/turn</span>`);

  return `<div class="screen combat-screen">
    <div class="battlefield">
      <div class="player-side" data-player>
        <div class="enemy-art player-art">${creatureSvg("warden")}</div>
        <div class="enemy-name">The Ember Warden</div>
        ${hpBar(run.hp, run.maxHp, combat.playerBlock)}
        ${statusChips(combat.playerStatus)}
        ${powers.length ? `<div class="chips">${powers.join("")}</div>` : ""}
      </div>
      <div class="enemy-side">${enemies}</div>
    </div>
    ${prompt}
    <div class="combat-bar">
      <div class="pile draw-pile" title="Draw pile"><div class="pile-card"></div><span>${combat.drawPile.length}</span><label>Draw</label></div>
      <div class="energy-orb" title="Energy"><span>${combat.energy}</span><small>/ ${combat.maxEnergy}</small></div>
      <div class="hand">${hand || `<div class="empty-hand">No cards in hand</div>`}</div>
      <div class="bar-right">
        <button class="end-turn" data-action="end-turn">End Turn<br><small>E</small></button>
        <div class="piles-mini">
          <span title="Discard pile">Discard ${combat.discard.length}</span>
          <span title="Exhausted cards">Exhaust ${combat.exhaust.length}</span>
          <span title="Turn">Turn ${combat.turn}</span>
        </div>
      </div>
    </div>
  </div>`;
}

function rewardHtml(G) {
  const r = G.reward;
  const cards = r.choices.map((inst, i) =>
    cardHtml(inst, { action: "draft", arg: i })).join("");
  const extras = [];
  if (r.gold) extras.push(`<span class="reward-chip gold">● +${r.gold} gold</span>`);
  if (r.potion) extras.push(`<span class="reward-chip">${POTIONS[r.potion].icon} ${esc(POTIONS[r.potion].name)}${r.potionFull ? " (slots full — left behind)" : ""}</span>`);
  if (r.relic) extras.push(`<span class="reward-chip relic-chip">${RELICS[r.relic].icon} ${esc(RELICS[r.relic].name)} — ${esc(RELICS[r.relic].text)}</span>`);
  return `<div class="screen reward-screen">
    <h2>${esc(r.title)}</h2>
    <div class="reward-chips">${extras.join("")}</div>
    <p class="screen-sub">Choose a card to add to your deck — or skip and keep it lean.</p>
    <div class="draft-row">${cards}</div>
    <button class="ghost-btn" data-action="draft-skip">Skip — take no card</button>
  </div>`;
}

function restHtml(G) {
  const run = G.run;
  const heal = Math.floor(run.maxHp * 0.3);
  if (G.restMode === "upgrade") {
    const cards = run.deck.map((inst, i) =>
      cardHtml(inst, { small: true, action: inst.up ? "" : "upgrade", arg: i, unplayable: inst.up })).join("");
    return `<div class="screen rest-screen">
      <h2>Sharpen at the embers</h2>
      <p class="screen-sub">Choose a card to upgrade forever.</p>
      <div class="deck-grid">${cards}</div>
      <button class="ghost-btn" data-action="rest-back">Back</button>
    </div>`;
  }
  return `<div class="screen rest-screen">
    <div class="rest-art">☾</div>
    <h2>A quiet landing</h2>
    <p class="screen-sub">Ash drifts like snow. The spire waits.</p>
    <div class="choice-row">
      <button class="choice-card" data-action="rest-heal"><b>Rest</b><span>Heal ${heal} HP (♥ ${run.hp} → ${Math.min(run.maxHp, run.hp + heal)})</span></button>
      <button class="choice-card" data-action="rest-upgrade"><b>Sharpen</b><span>Upgrade one card in your deck</span></button>
    </div>
  </div>`;
}

function shopHtml(G) {
  const s = G.shop;
  const run = G.run;
  const cardSlots = s.cards.map((slot, i) => slot.sold
    ? `<div class="shop-slot sold">Sold</div>`
    : `<div class="shop-slot">${cardHtml(slot.card, { action: "buy-card", arg: i, unplayable: run.gold < slot.price })}
       <div class="price ${run.gold < slot.price ? "cant" : ""}">● ${slot.price}</div></div>`).join("");
  const relicSlot = s.relic
    ? (s.relic.sold
      ? `<div class="shop-slot sold">Sold</div>`
      : `<button class="shop-item" data-action="buy-relic" ${run.gold < s.relic.price ? "disabled" : ""}>
           <span class="shop-icon">${RELICS[s.relic.id].icon}</span>
           <b>${esc(RELICS[s.relic.id].name)}</b><span>${esc(RELICS[s.relic.id].text)}</span>
           <span class="price">● ${s.relic.price}</span></button>`)
    : "";
  const potionSlot = s.potion
    ? (s.potion.sold
      ? `<div class="shop-slot sold">Sold</div>`
      : `<button class="shop-item" data-action="buy-potion" ${run.gold < s.potion.price ? "disabled" : ""}>
           <span class="shop-icon" style="color:${POTIONS[s.potion.id].color}">${POTIONS[s.potion.id].icon}</span>
           <b>${esc(POTIONS[s.potion.id].name)}</b><span>${esc(POTIONS[s.potion.id].text)}</span>
           <span class="price">● ${s.potion.price}</span></button>`)
    : "";
  const remove = G.shopMode === "remove"
    ? `<div class="deck-grid">${run.deck.map((inst, i) => cardHtml(inst, { small: true, action: "remove-card", arg: i })).join("")}</div>
       <button class="ghost-btn" data-action="shop-back">Back</button>`
    : `<div class="choice-row">
         <button class="choice-card" data-action="shop-remove" ${run.gold < s.removePrice ? "disabled" : ""}>
           <b>Burn a card</b><span>Remove one card from your deck — ● ${s.removePrice}</span></button>
         <button class="choice-card" data-action="shop-heal" ${run.gold < s.healPrice || run.hp >= run.maxHp ? "disabled" : ""}>
           <b>Ember tea</b><span>Heal 18 HP — ● ${s.healPrice}</span></button>
       </div>`;
  return `<div class="screen shop-screen">
    <h2>The Ash Merchant</h2>
    <p class="screen-sub">“Everything burns, friend. Spend it before it does.” &nbsp;● ${run.gold} gold</p>
    <div class="shop-row">${cardSlots}${relicSlot}${potionSlot}</div>
    ${remove}
    <button class="big-btn" data-action="leave">Leave the stall</button>
  </div>`;
}

function eventHtml(G) {
  const ev = G.event;
  const choices = ev.choices.map((c, i) =>
    `<button class="choice-card wide" data-action="event" data-arg="${i}"><b>${esc(c.label)}</b><span>${esc(c.hint)}</span></button>`).join("");
  return `<div class="screen event-screen">
    <div class="rest-art">?</div>
    <h2>${esc(ev.title)}</h2>
    <p class="event-text">${esc(ev.text)}</p>
    <div class="choice-col">${choices}</div>
  </div>`;
}

function endHtml(G) {
  const run = G.run;
  const won = G.screen === "victory";
  return `<div class="screen end-screen ${won ? "won" : "lost"}">
    <div class="spire-art">${creatureSvg(won ? "warden" : "king")}</div>
    <h1>${won ? "THE CROWN IS YOURS" : "THE ASH CLAIMS YOU"}</h1>
    <p class="tagline">${won
      ? "The Cinder King crumbles, and the spire exhales its first cool breath in a century."
      : `Your climb ends on floor ${Math.min(9, run.floor + 1)}. The deck scatters like sparks.`}</p>
    <div class="run-stats">
      <div><b>${Math.min(9, run.floor + 1)}</b><span>floor reached</span></div>
      <div><b>${run.deck.length}</b><span>cards in deck</span></div>
      <div><b>${run.relics.length}</b><span>relics</span></div>
      <div><b>${run.stats.kills}</b><span>enemies felled</span></div>
      <div><b>${run.stats.cardsPlayed}</b><span>cards played</span></div>
      <div><b>${esc(run.seed)}</b><span>seed</span></div>
    </div>
    <button class="big-btn" data-action="new-run">Climb again</button>
  </div>`;
}

function deckOverlayHtml(G) {
  const run = G.run;
  const sorted = run.deck.slice().sort((a, b) =>
    CARDS[a.id].cost - CARDS[b.id].cost || cardName(a).localeCompare(cardName(b)));
  return `<div class="overlay" data-action="deck-close">
    <div class="overlay-panel">
      <h2>Your deck — ${run.deck.length} cards</h2>
      <div class="deck-grid">${sorted.map((inst) => cardHtml(inst, { small: true })).join("")}</div>
      <button class="ghost-btn" data-action="deck-close">Close (D)</button>
    </div>
  </div>`;
}

export function render(G) {
  const stage = document.getElementById("stage");
  const hud = document.getElementById("hud-slot");
  hud.innerHTML = G.screen === "title" ? "" : hudHtml(G);
  let html;
  switch (G.screen) {
    case "title": html = titleHtml(G); break;
    case "map": html = mapHtml(G); break;
    case "combat": html = combatHtml(G); break;
    case "reward": html = rewardHtml(G); break;
    case "rest": html = restHtml(G); break;
    case "shop": html = shopHtml(G); break;
    case "event": html = eventHtml(G); break;
    case "victory": case "gameover": html = endHtml(G); break;
    default: html = titleHtml(G);
  }
  if (G.banner) html += `<div class="banner">${esc(G.banner)}</div>`;
  if (G.toast) html += `<div class="toast">${esc(G.toast)}</div>`;
  if (G.deckOpen) html += deckOverlayHtml(G);
  stage.innerHTML = html;
}

// Floating combat numbers and shakes, layered over the fresh render.
export function fx(events) {
  for (const ev of events) {
    let anchor = null;
    if (typeof ev.target === "number") anchor = document.querySelector(`[data-enemy="${ev.target}"]`);
    else if (["hurt", "heal", "block", "revive"].includes(ev.kind)) anchor = document.querySelector("[data-player]");
    if (!anchor) continue;
    const rect = anchor.getBoundingClientRect();
    const el = document.createElement("div");
    el.className = "floater";
    if (ev.kind === "dmg") {
      el.textContent = ev.blocked && !ev.amount ? "Blocked" : `-${ev.amount}`;
      el.classList.add(ev.poison ? "poison" : "dmg");
      anchor.classList.add("shake");
    } else if (ev.kind === "hurt") {
      el.textContent = ev.blocked && !ev.amount ? "Blocked" : `-${ev.amount}`;
      el.classList.add("hurt");
      anchor.classList.add("shake");
      document.body.classList.add("screen-shake");
      setTimeout(() => document.body.classList.remove("screen-shake"), 320);
    } else if (ev.kind === "heal") { el.textContent = `+${ev.amount} ♥`; el.classList.add("heal"); }
    else if (ev.kind === "block" || ev.kind === "enemyBlock") { el.textContent = `⛨ +${ev.amount}`; el.classList.add("block"); }
    else if (ev.kind === "revive") { el.textContent = "PHOENIX!"; el.classList.add("heal"); }
    else continue;
    el.style.left = `${rect.left + rect.width / 2 + (Math.random() * 40 - 20)}px`;
    el.style.top = `${rect.top + rect.height * 0.3}px`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1150);
  }
}
