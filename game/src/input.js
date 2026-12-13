// input.js — mouse and keyboard for Ashen Spire.
// Click a card to raise it, click an enemy to strike it, click a raised
// self-card again to play it. Keys 1-9 raise cards, Enter plays, E ends
// the turn, D opens the deck, M mutes, Esc lowers a raised card.

export function bindInput(act) {
  document.addEventListener("click", (event) => {
    const el = event.target.closest("[data-action]");
    if (!el) return;
    const action = el.dataset.action;
    const arg = el.dataset.arg;
    switch (action) {
      case "new-run": act.newRun(); break;
      case "node": act.chooseNode(arg); break;
      case "card": act.clickCard(Number(arg)); break;
      case "target": act.targetEnemy(Number(arg)); break;
      case "end-turn": act.endTurn(); break;
      case "draft": act.draftPick(Number(arg)); break;
      case "draft-skip": act.draftPick(-1); break;
      case "rest-heal": act.restHeal(); break;
      case "rest-upgrade": act.restUpgradeMode(); break;
      case "rest-back": act.restBack(); break;
      case "upgrade": act.upgradeCard(Number(arg)); break;
      case "buy-card": act.buyCard(Number(arg)); break;
      case "buy-relic": act.buyRelic(); break;
      case "buy-potion": act.buyPotion(); break;
      case "shop-remove": act.shopRemoveMode(); break;
      case "shop-back": act.shopBack(); break;
      case "remove-card": act.removeCard(Number(arg)); break;
      case "shop-heal": act.shopHeal(); break;
      case "leave": act.leaveNode(); break;
      case "event": act.eventChoice(Number(arg)); break;
      case "potion": act.usePotion(Number(arg)); break;
      case "deck": act.toggleDeck(); break;
      case "deck-close":
        if (event.target === el || el.tagName === "BUTTON") act.toggleDeck(false);
        break;
      case "mute": act.toggleMute(); break;
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.target.tagName === "INPUT") {
      if (event.key === "Enter") act.newRun();
      return;
    }
    const key = event.key.toLowerCase();
    if (key >= "1" && key <= "9") act.clickCard(Number(key) - 1);
    else if (key === "enter") act.confirmCard();
    else if (key === "e" || key === " ") { event.preventDefault(); act.endTurn(); }
    else if (key === "escape") act.deselect();
    else if (key === "d") act.toggleDeck();
    else if (key === "m") act.toggleMute();
  });
}
