# BACKWATER DUEL

**EVERY CARD YOU THROW AWAY SAILS TO YOUR RIVAL**

A river card duel. Play strong cards to win tricks, but every card you
play or throw away sails downstream into your rival's hand for the next
round. Hold pairs and runs for combos, read the rival's intent, and
reach 60 points before your three lanterns go out.

## Catalogue

8 ports x 12 captains x 3 stakes = **288 duels**, built from
**48 card kinds** (4 suits x values 1-12). Every duel is proven
winnable by the solver: 288/288.

Suits: Anchor (blue) beats Ember, Ember (red) beats Leaf,
Leaf (green) beats Bell, Bell (gold) beats Anchor.

## How to play

- Click a card (or press 1-5) to select it.
- **PLAY** (Enter): fight the rival's announced answer. Win the trick
  for points, then watch your card sail into the rival's hand.
- **DISCARD** (D): throw the card away and draw fresh - but it sails
  to your rival, replacing their weakest card.
- **HOLD COMBO** (H): keep the card for a pair (+12), a run of three
  (+18), or the Harbour Bell anchor+bell combo (+15, flips intent).
  The rival scores +3 while you wait.
- **P** opens the NEXT MOVE plan panel with exact score consequences.
- **A** atlas, **M** menu, **R** restart, **Esc** pause,
  arrow keys change port and captain.
- Win at 60 points or by putting out the rival's lanterns. Lose when
  your lanterns are out, or on points after 10 rounds.

## Verify

Open `game/index.html?verify=all` - the solver plays all 288 duels
greedily through the same pure `resolvePlay` core the game uses and
reports how many are proven winnable. `?selftest=1` runs a quick
purity and catalogue check. `?shot=1` to `?shot=4` stage the four
deterministic screenshots (duel, plan, atlas, result).

All art is drawn in code on a 1280x800 canvas. No external assets,
no network, no libraries. Runs from `file://` or any static host.

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/septiadini1996-sudo/backwater-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/septiadini1996-sudo/backwater-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
