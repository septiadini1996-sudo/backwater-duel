window.BD_ENGINE = (function () {
  var D = window.BD_DATA;
  var instanceCounter = 0;
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function makeCard(suit, value, tag) {
    instanceCounter += 1;
    return { id: suit + "-" + value + "#" + tag + "-" + instanceCounter, kind: suit + "-" + value, suit: suit, value: value, cost: value };
  }
  function drawCard(state, strong) {
    state.drawCount = (state.drawCount || 0) + 1;
    var rng = D.mulberry32((state.seed ^ (state.round * 977) ^ (state.drawCount * 1315423911)) >>> 0);
    var suit = D.SUITS[Math.floor(rng() * 4)].id;
    var value = strong ? 6 + Math.floor(rng() * 7) : 3 + Math.floor(rng() * 7);
    return makeCard(suit, value, "d" + state.drawCount);
  }
  function intentPlan(state) {
    var empty = { suit: null, lo: 0, hi: 0 };
    if (!state || !state.rivalHand || state.rivalHand.length === 0) {
      return { next: state ? state.intent : empty, then: empty, bait: 'BAIT: THROW YOUR LOWEST CARD FIRST', nextCard: null, thenCard: null };
    }
    var nextCard = answerCard(state);
    var remaining = state.rivalHand.filter(function (c) { return c !== nextCard; });
    var thenIntent = remaining.length ? computeIntent(remaining) : empty;
    var thenCard = null;
    remaining.forEach(function (c) { if (!thenCard || c.value > thenCard.value) thenCard = c; });
    var bait = 'BAIT: THROW YOUR LOWEST CARD FIRST';
    if (thenCard && state.hand) {
      var counters = state.hand.filter(function (c) {
        var s = D.suitById(c.suit);
        return s && s.beats === thenCard.suit;
      });
      if (counters.length) {
        var enough = counters.filter(function (c) { return c.value >= thenCard.value; });
        var counter;
        if (enough.length) {
          counter = enough.reduce(function (a, b) { return b.value < a.value ? b : a; });
        } else {
          counter = counters.reduce(function (a, b) { return b.value > a.value ? b : a; });
        }
        bait = 'BAIT: KEEP ' + counter.kind.toUpperCase() + ' FOR HIS ' + thenCard.kind.toUpperCase();
      }
    }
    return { next: state.intent, then: thenIntent, bait: bait, nextCard: nextCard, thenCard: thenCard };
  }
  function computeIntent(rivalHand) {
    if (!rivalHand.length) return { suit: "ember", lo: 1, hi: 3 };
    var best = rivalHand.slice().sort(function (a, b) { return b.value - a.value; })[0];
    var same = rivalHand.filter(function (c) { return c.suit === best.suit; }).map(function (c) { return c.value; });
    return { suit: best.suit, lo: Math.max(1, Math.min.apply(null, same)), hi: Math.max.apply(null, same) };
  }
  function newDuel(portIdx, captainIdx, stakeIdx, seed) {
    portIdx = ((portIdx % 8) + 8) % 8;
    captainIdx = ((captainIdx % 12) + 12) % 12;
    stakeIdx = ((stakeIdx % 3) + 3) % 3;
    seed = (seed == null ? 12345 : seed) >>> 0;
    var rng = D.mulberry32((seed ^ (portIdx * 2654435761) ^ (captainIdx * 40503) ^ (stakeIdx * 65599)) >>> 0);
    var hand = [], rivalHand = [], i;
    for (i = 0; i < 5; i++) hand.push(makeCard(D.SUITS[Math.floor(rng() * 4)].id, 7 + Math.floor(rng() * 6), "p" + i));
    for (i = 0; i < 5; i++) rivalHand.push(makeCard(D.SUITS[Math.floor(rng() * 4)].id, 3 + Math.floor(rng() * 7), "r" + i));
    var state = {
      port: portIdx, captain: captainIdx, stake: stakeIdx, seed: seed,
      round: 1, score: 0, rivalScore: 0, life: 3, rivalLife: 3,
      hand: hand, rivalHand: rivalHand, discardSailing: [], held: [],
      intent: computeIntent(rivalHand), log: ["Duel begins at " + D.PORTS[portIdx].name + "."],
      over: false, won: false, drawCount: 0, lastPlay: null, bestCombo: 0, returned: []
    };
    return state;
  }
  function findCard(hand, cardId) {
    for (var i = 0; i < hand.length; i++) if (hand[i].id === cardId || hand[i].kind === cardId) return i;
    return -1;
  }
  function answerCard(state) {
    var intent = state.intent;
    var inRange = state.rivalHand.filter(function (c) {
      return c.suit === intent.suit && c.value >= intent.lo && c.value <= intent.hi;
    }).sort(function (a, b) { return a.value - b.value; });
    if (inRange.length) return inRange[0];
    return state.rivalHand.slice().sort(function (a, b) { return b.value - a.value; })[0] || null;
  }
  function comboBonus(state, card) {
    var bonus = 0, names = [];
    var heldSuits = state.held.map(function (c) { return c.suit; });
    var heldValues = state.held.map(function (c) { return c.value; });
    if (heldSuits.indexOf(card.suit) >= 0) { bonus += 12; names.push("PAIR +12"); }
    if (heldValues.indexOf(card.value - 1) >= 0 && heldValues.indexOf(card.value + 1) >= 0) { bonus += 18; names.push("RUN OF 3 +18"); }
    var allSuits = heldSuits.concat([card.suit]);
    if (allSuits.indexOf("anchor") >= 0 && allSuits.indexOf("bell") >= 0) { bonus += 15; names.push("HARBOUR BELL +15"); }
    return { bonus: bonus, names: names };
  }
  function sailToRival(state, card, events) {
    state.discardSailing = [clone(card)];
    state.returned.push(card.kind);
    if (state.rivalHand.length >= 5) {
      var weakest = 0;
      state.rivalHand.forEach(function (c, i) { if (c.value < state.rivalHand[weakest].value) weakest = i; });
      var replaced = state.rivalHand[weakest];
      state.rivalHand[weakest] = clone(card);
      events.push(card.kind.toUpperCase() + " sails to your rival, replacing " + replaced.kind.toUpperCase() + ".");
    } else {
      state.rivalHand.push(clone(card));
      events.push(card.kind.toUpperCase() + " sails into your rival's hand.");
    }
  }
  function finishRound(state, events) {
    state.round += 1;
    state.intent = computeIntent(state.rivalHand);
    if (state.score >= 60 || state.rivalLife <= 0) {
      state.over = true; state.won = true;
      events.push("VICTORY - the river keeps your name.");
    } else if (state.life <= 0) {
      state.over = true; state.won = false;
      events.push("DEFEAT - your lanterns are out.");
    } else if (state.round > 10) {
      state.over = true; state.won = state.score > state.rivalScore;
      events.push(state.won ? "VICTORY on points." : "DEFEAT on points.");
    }
  }
  function resolvePlay(input, action) {
    var state = clone(input);
    var events = [];
    if (state.over) return { state: state, events: ["The duel is already over."] };
    var idx = findCard(state.hand, action.cardId);
    if (idx < 0) return { state: state, events: ["That card is not in your hand."] };
    var card = state.hand[idx];
    var mult = D.STAKES[state.stake].mult;
    state.hand.splice(idx, 1);
    if (action.type === "play") {
      var rival = answerCard(state);
      var rivalIdx = rival ? findCard(state.rivalHand, rival.id) : -1;
      if (rivalIdx >= 0) state.rivalHand.splice(rivalIdx, 1);
      var combo = comboBonus(state, card);
      var suitWin = rival && D.suitById(card.suit).beats === rival.suit;
      var win = !rival || suitWin || card.value >= rival.value;
      state.lastPlay = { card: clone(card), rivalCard: rival ? clone(rival) : null, win: win, combo: combo.bonus };
      if (win) {
        var gained = card.value * mult + combo.bonus;
        state.score += gained;
        state.bestCombo = Math.max(state.bestCombo || 0, combo.bonus);
        if (rival && card.value - rival.value >= 5) state.rivalLife -= 1;
        events.push("You win the trick +" + gained + (combo.names.length ? " (" + combo.names.join(", ") + ")" : "") + ".");
        if (combo.names.indexOf("HARBOUR BELL +15") >= 0 && rival) {
          state.intent = { suit: D.suitById(rival.suit).beats, lo: 1, hi: 4 };
          events.push("Harbour Bell flips the rival's intent.");
        }
        state.held = [];
      } else {
        var lost = rival.value * mult;
        state.rivalScore += lost;
        state.life -= 1;
        events.push("Rival takes the trick +" + lost + ". You lose a lantern.");
      }
      sailToRival(state, card, events);
      state.hand.push(drawCard(state, true));
    } else if (action.type === "discard") {
      state.lastPlay = { card: clone(card), rivalCard: null, win: false, combo: 0, discarded: true };
      events.push("You throw away " + card.kind.toUpperCase() + " and draw fresh.");
      sailToRival(state, card, events);
      state.hand.push(drawCard(state, true));
    } else if (action.type === "hold") {
      state.held.push(clone(card));
      state.lastPlay = { card: clone(card), rivalCard: null, win: false, combo: 0, held: true };
      var pair = state.held.filter(function (c) { return c.suit === card.suit; }).length >= 2;
      state.rivalScore += 3;
      events.push(pair ? "COMBO READY - pair of " + card.suit.toUpperCase() + " held. Rival scores +3 while you wait."
                       : "You hold " + card.kind.toUpperCase() + " for a combo. Rival scores +3.");
      state.hand.push(drawCard(state, true));
    } else {
      return { state: clone(input), events: ["Unknown action."] };
    }
    state.log = state.log.concat(events).slice(-8);
    finishRound(state, events);
    return { state: state, events: events };
  }
  function preview(state, action) { return resolvePlay(state, action); }
  function legalActions(state) {
    var out = [];
    state.hand.forEach(function (c) {
      out.push({ type: "play", cardId: c.id });
      out.push({ type: "discard", cardId: c.id });
      out.push({ type: "hold", cardId: c.id });
    });
    return out;
  }
  function rivalChoose(state) {
    var threat = null, best = -Infinity;
    state.hand.forEach(function (c) {
      var sim = resolvePlay(state, { type: "play", cardId: c.id });
      var value = sim.state.score - sim.state.rivalScore;
      if (value > best) { best = value; threat = c; }
    });
    var answer = answerCard(state);
    return { card: answer, threat: threat };
  }
  return {
    newDuel: newDuel, resolvePlay: resolvePlay, preview: preview,
    legalActions: legalActions, rivalChoose: rivalChoose, computeIntent: computeIntent, intentPlan: intentPlan
  };
})();
