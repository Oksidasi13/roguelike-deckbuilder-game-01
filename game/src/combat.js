// combat.js — the turn engine of Ashen Spire.
// Your turn: energy refills, block falls away, you draw five. Play cards
// against the intents the enemies are showing, then end the turn and they
// act exactly as telegraphed. Vulnerable, Weak, Strength, Poison and
// Thorns bend the numbers; relics and powers bend the rules.

import { CARDS } from "./cards.js";
import { spawnEnemy, rollIntent, intentDamage } from "./enemies.js";
import { sfx } from "./audio.js";

export function startCombat(run, enemyIds) {
  const combat = {
    enemies: enemyIds.map((id) => spawnEnemy(run.rng, id)),
    drawPile: run.rng.shuffle(run.deck),
    hand: [],
    discard: [],
    exhaust: [],
    energy: 0,
    maxEnergy: 3 + (run.relics.includes("emberHeart") ? 1 : 0),
    turn: 0,
    playerBlock: 0,
    playerStatus: { vuln: 0, weak: 0, str: 0, poison: 0, thorns: 0 },
    powers: { kilnHeart: 0, phoenixRite: 0 },
    firstAttackUsed: false,
    over: false,
    won: false,
    events: [],
  };
  if (run.relics.includes("ashenCharm")) combat.playerStatus.str += 1;
  if (run.relics.includes("sootCloak")) combat.playerBlock += 8;
  if (run.relics.includes("warDrum")) {
    for (const e of combat.enemies) e.status.vuln += 1;
  }
  if (run.relics.includes("ironLantern")) run.hp = Math.min(run.maxHp, run.hp + 2);
  for (const e of combat.enemies) rollIntent(e);
  beginPlayerTurn(run, combat, true);
  return combat;
}

export function beginPlayerTurn(run, combat, first = false) {
  combat.turn++;
  combat.energy = combat.maxEnergy;
  combat.firstAttackUsed = false;
  if (!first) combat.playerBlock = 0;
  if (combat.powers.kilnHeart) combat.playerBlock += combat.powers.kilnHeart;
  if (combat.powers.phoenixRite) {
    combat.playerStatus.str += combat.powers.phoenixRite;
    drawCards(run, combat, 1);
  }
  let draw = 5;
  if (first && run.relics.includes("cinderBoots")) draw += 2;
  drawCards(run, combat, draw);
  sfx.draw();
}

export function drawCards(run, combat, n) {
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= 10) return;
    if (!combat.drawPile.length) {
      if (!combat.discard.length) return;
      combat.drawPile = run.rng.shuffle(combat.discard);
      combat.discard = [];
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

// Damage one enemy from a card: Strength and Weak shape it, Vulnerable
// amplifies it, Block absorbs what it can.
function hitEnemy(run, combat, enemy, base, events) {
  let dmg = base + combat.playerStatus.str;
  if (combat.playerStatus.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (enemy.status.vuln > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  events.push({ kind: "dmg", target: combat.enemies.indexOf(enemy), amount: dealt, blocked });
  if (enemy.hp <= 0) events.push({ kind: "kill", target: combat.enemies.indexOf(enemy) });
  return dealt;
}

function hurtPlayer(run, combat, base, attacker, events) {
  let dmg = base;
  if (combat.playerStatus.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(combat.playerBlock, dmg);
  combat.playerBlock -= blocked;
  const dealt = dmg - blocked;
  run.hp -= dealt;
  events.push({ kind: "hurt", amount: dealt, blocked });
  if (attacker && combat.playerStatus.thorns > 0 && attacker.hp > 0) {
    attacker.hp -= combat.playerStatus.thorns;
    events.push({ kind: "dmg", target: combat.enemies.indexOf(attacker), amount: combat.playerStatus.thorns, blocked: 0, thorns: true });
    if (attacker.hp <= 0) events.push({ kind: "kill", target: combat.enemies.indexOf(attacker) });
  }
  checkPlayerDeath(run, combat, events);
}

function checkPlayerDeath(run, combat, events) {
  if (run.hp > 0) return;
  if (run.relics.includes("phoenixFeather") && !run.featherUsed) {
    run.featherUsed = true;
    run.hp = Math.floor(run.maxHp / 2);
    events.push({ kind: "revive" });
    return;
  }
  run.hp = 0;
  combat.over = true;
  combat.won = false;
}

function checkVictory(combat, events) {
  if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.over = true;
    combat.won = true;
    events.push({ kind: "victory" });
  }
}

// The verbs a card definition may call while it resolves.
function cardContext(run, combat, events, cardDef) {
  const fangBonus = () => {
    if (cardDef.type === "attack" && run.relics.includes("obsidianFang") && !combat.firstAttackUsed) {
      combat.firstAttackUsed = true;
      return 4;
    }
    if (cardDef.type === "attack") combat.firstAttackUsed = true;
    return 0;
  };
  let bonus = null;
  return {
    damage(enemy, base, hits = 1) {
      if (bonus === null) bonus = fangBonus();
      for (let h = 0; h < hits && enemy.hp > 0; h++) {
        hitEnemy(run, combat, enemy, base + (h === 0 ? bonus : 0), events);
      }
      sfx.hit();
    },
    damageAll(base) {
      if (bonus === null) bonus = fangBonus();
      for (const e of combat.enemies) if (e.hp > 0) hitEnemy(run, combat, e, base + bonus, events);
      sfx.bigHit();
    },
    block(n) { combat.playerBlock += n; events.push({ kind: "block", amount: n }); sfx.block(); },
    draw(n) { drawCards(run, combat, n); sfx.draw(); },
    energy(n) { combat.energy += n; events.push({ kind: "energy", amount: n }); },
    heal(n) { run.hp = Math.min(run.maxHp, run.hp + n); events.push({ kind: "heal", amount: n }); },
    apply(enemy, status, n) {
      enemy.status[status] += n;
      events.push({ kind: "status", target: combat.enemies.indexOf(enemy), status, amount: n });
      sfx.poison();
    },
    applyAll(status, n) {
      for (const e of combat.enemies) if (e.hp > 0) this.apply(e, status, n);
    },
    selfStatus(status, n) {
      combat.playerStatus[status] += n;
      events.push({ kind: "selfStatus", status, amount: n });
      sfx.buff();
    },
    power(id, n) {
      combat.powers[id] += n;
      events.push({ kind: "power", id, amount: n });
      sfx.buff();
    },
  };
}

export function canPlay(combat, inst) {
  return !combat.over && CARDS[inst.id].cost <= combat.energy;
}

// Play the card at handIndex. targetIndex is required for single-target
// cards. Returns the events the renderer should animate.
export function playCard(run, combat, handIndex, targetIndex = -1) {
  const events = [];
  const inst = combat.hand[handIndex];
  if (!inst || combat.over) return events;
  const def = CARDS[inst.id];
  if (def.cost > combat.energy) return events;
  let target = null;
  if (def.target === "enemy") {
    target = combat.enemies[targetIndex];
    if (!target || target.hp <= 0) return events;
  }
  combat.energy -= def.cost;
  combat.hand.splice(handIndex, 1);
  sfx.play();
  def.play(cardContext(run, combat, events, def), inst, target);
  if (def.exhaust || def.type === "power") combat.exhaust.push(inst);
  else combat.discard.push(inst);
  run.stats.cardsPlayed++;
  checkVictory(combat, events);
  return events;
}

export function usePotion(run, combat, slot) {
  const events = [];
  const id = run.potions[slot];
  if (!id || combat.over) return events;
  run.potions[slot] = null;
  if (id === "emberDraught") {
    run.hp = Math.min(run.maxHp, run.hp + 16);
    events.push({ kind: "heal", amount: 16 });
  } else if (id === "furyTonic") {
    combat.playerStatus.str += 2;
    events.push({ kind: "selfStatus", status: "str", amount: 2 });
  } else if (id === "stoneSkin") {
    combat.playerBlock += 14;
    events.push({ kind: "block", amount: 14 });
  } else if (id === "swiftSmoke") {
    drawCards(run, combat, 3);
    combat.energy += 1;
    events.push({ kind: "energy", amount: 1 });
  }
  sfx.buff();
  return events;
}

// End the player turn: hand is discarded, statuses tick, then every
// living enemy does exactly what its intent promised.
export function endTurn(run, combat) {
  const events = [];
  if (combat.over) return events;
  sfx.endTurn();
  combat.discard.push(...combat.hand);
  combat.hand = [];
  tickDown(combat.playerStatus);

  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0 || combat.over) continue;
    // Poison bites at the start of the afflicted turn, through Block.
    if (enemy.status.poison > 0) {
      enemy.hp -= enemy.status.poison;
      events.push({ kind: "dmg", target: combat.enemies.indexOf(enemy), amount: enemy.status.poison, blocked: 0, poison: true });
      enemy.status.poison--;
      sfx.poison();
      if (enemy.hp <= 0) {
        events.push({ kind: "kill", target: combat.enemies.indexOf(enemy) });
        continue;
      }
    }
    enemy.block = 0;
    const move = enemy.intent;
    if (move.kind === "attack") {
      const hits = move.hits || 1;
      for (let h = 0; h < hits && !combat.over; h++) {
        hurtPlayer(run, combat, intentDamage(enemy), enemy, events);
        sfx.hurt();
      }
    } else if (move.kind === "defend") {
      enemy.block += move.block;
      events.push({ kind: "enemyBlock", target: combat.enemies.indexOf(enemy), amount: move.block });
      sfx.block();
    } else if (move.kind === "buff") {
      enemy.status.str += move.str;
      events.push({ kind: "status", target: combat.enemies.indexOf(enemy), status: "str", amount: move.str });
      sfx.buff();
    } else if (move.kind === "debuff") {
      combat.playerStatus[move.status] += move.n;
      events.push({ kind: "selfStatus", status: move.status, amount: move.n });
      sfx.poison();
    }
    tickDown(enemy.status);
    rollIntent(enemy);
  }

  checkVictory(combat, events);
  if (!combat.over) beginPlayerTurn(run, combat);
  return events;
}

// Vulnerable and Weak fade at the end of the afflicted side's turn.
function tickDown(status) {
  if (status.vuln > 0) status.vuln--;
  if (status.weak > 0) status.weak--;
}

export function livingEnemies(combat) {
  return combat.enemies.filter((e) => e.hp > 0);
}
