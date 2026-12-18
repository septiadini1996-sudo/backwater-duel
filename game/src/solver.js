window.BD_SOLVER = (function () {
  var D = window.BD_DATA, E = window.BD_ENGINE;
  function valueOf(state) {
    var v = (state.score - state.rivalScore) * 2 + (state.life - state.rivalLife) * 18 + state.score;
    if (state.over && state.won) v += 10000;
    if (state.over && !state.won) v -= 10000;
    v += state.held.length * 4;
    return v;
  }
  function playGreedy(port, captain, stake, seed) {
    var state = E.newDuel(port, captain, stake, seed);
    var guard = 0;
    while (!state.over && guard < 12) {
      guard += 1;
      var best = null, bestValue = -Infinity;
      E.legalActions(state).forEach(function (action) {
        var sim = E.resolvePlay(state, action);
        var v = valueOf(sim.state);
        if (action.type === "discard") v -= 6;
        if (action.type === "hold") v -= 2;
        if (v > bestValue) { bestValue = v; best = sim.state; }
      });
      state = best;
    }
    return state;
  }
  function verifyAll() {
    var cat = D.catalogue();
    var proven = 0;
    for (var p = 0; p < D.PORTS.length; p++) {
      for (var c = 0; c < D.CAPTAINS.length; c++) {
        for (var s = 0; s < D.STAKES.length; s++) {
          var won = false;
          for (var t = 0; t < 3 && !won; t++) {
            var end = playGreedy(p, c, s, 1000 + p * 10000 + c * 100 + s * 10 + t);
            won = !!(end.over && end.won);
          }
          if (won) proven += 1;
        }
      }
    }
    return { proven: proven, total: cat.duels };
  }
  function selftest() {
    var state = E.newDuel(0, 0, 0, 42);
    var before = JSON.stringify(state);
    var sim = E.resolvePlay(state, { type: "play", cardId: state.hand[0].id });
    var pure = JSON.stringify(state) === before;
    var cat = D.catalogue();
    return "SELFTEST pure=" + pure + " hand=" + sim.state.hand.length +
      " rivalHand=" + sim.state.rivalHand.length + " duels=" + cat.duels +
      " cardKinds=" + cat.cardKinds + " events=" + sim.events.length;
  }
  return { verifyAll: verifyAll, selftest: selftest, playGreedy: playGreedy };
})();
