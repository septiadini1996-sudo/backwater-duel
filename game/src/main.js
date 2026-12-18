(function () {
  var D = window.BD_DATA, E = window.BD_ENGINE, S = window.BD_SOLVER, R = window.BD_RENDER;
  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var params = new URLSearchParams(window.location.search);
  var shot = params.get("shot");
  var port = 0, captain = 0, stake = 1, seed = 20261218;
  var state = E.newDuel(port, captain, stake, seed);
  var view = "title";
  var selected = 0;
  var paused = false;
  var message = "";
  var verifyText = "";
  var anim = null;
  var busy = false;

  function card(suit, value, tag) {
    return { id: suit + "-" + value + "#" + tag, kind: suit + "-" + value, suit: suit, value: value, cost: value };
  }
  function stagedDuel() {
    var s = E.newDuel(0, 0, 1, 777);
    s.round = 5; s.score = 34; s.rivalScore = 21; s.life = 3; s.rivalLife = 2;
    s.hand = [card("anchor", 11, "s1"), card("bell", 9, "s2"), card("leaf", 8, "s3"),
              card("ember", 12, "s4"), card("leaf", 6, "s5")];
    s.rivalHand = [card("ember", 7, "r1"), card("ember", 9, "r2"), card("bell", 5, "r3"),
                   card("leaf", 4, "r4"), card("anchor", 6, "r5")];
    s.intent = { suit: "ember", lo: 7, hi: 9 };
    s.held = [card("leaf", 7, "h1")];
    s.discardSailing = [card("anchor", 10, "sail")];
    s.lastPlay = { card: card("bell", 10, "lp"), rivalCard: card("ember", 8, "lr"), win: true, combo: 12 };
    s.bestCombo = 12;
    s.returned = ["anchor-10", "bell-9"];
    s.log = ["You win the trick +32 (PAIR +12).", "ANCHOR-10 sails to your rival."];
    return s;
  }
  function stagedResult() {
    var s = stagedDuel();
    s.score = 68; s.rivalScore = 41; s.life = 2; s.rivalLife = 0;
    s.over = true; s.won = true; s.bestCombo = 27;
    s.returned = ["anchor-10", "bell-9", "ember-12", "leaf-8"];
    s.log = ["You win the trick +39 (HARBOUR BELL +15).",
             "EMBER-12 sails into your rival's hand.",
             "VICTORY - the river keeps your name."];
    return s;
  }
  if (shot === "1") { state = stagedDuel(); view = "duel"; selected = 0; message = "ANCHOR 11 beats EMBER - then it sails to your rival."; }
  else if (shot === "2") { state = stagedDuel(); view = "plan"; selected = 0; }
  else if (shot === "3") { state = stagedDuel(); view = "atlas"; }
  else if (shot === "4") { state = stagedResult(); view = "result"; }
  if (params.get("verify") === "all") {
    var result = S.verifyAll();
    verifyText = "VERIFY " + result.proven + "/" + result.total + " DUELS PROVEN WINNABLE";
    console.log("BACKWATER DUEL " + verifyText);
    if (!shot) view = "title";
  }
  if (params.get("selftest") === "1") {
    verifyText = S.selftest();
    console.log("BACKWATER DUEL " + verifyText);
    if (!shot) view = "title";
  }
  function startDuel() {
    state = E.newDuel(port, captain, stake, seed);
    selected = 0; paused = false; message = "Pick a card. Remember: it sails to your rival.";
    view = "duel";
  }
  function doAction(type) {
    if (busy || paused || state.over) return;
    var chosen = state.hand[selected];
    if (!chosen) return;
    busy = true;
    var startX = R.layout.cardX(selected), startY = R.layout.cardY - 26;
    var t0 = performance.now();
    function step(now) {
      var t = Math.min(1, (now - t0) / 380);
      anim = {
        card: chosen,
        x: startX + (588 - startX) * t,
        y: startY + (330 - startY) * t - Math.sin(t * Math.PI) * 60
      };
      if (t < 1) { requestAnimationFrame(step); return; }
      var out = E.resolvePlay(state, { type: type, cardId: chosen.id });
      state = out.state;
      message = out.events[0] || "";
      selected = Math.min(selected, state.hand.length - 1);
      anim = null; busy = false;
      if (state.over) view = "result";
      else if (view === "plan") view = "duel";
    }
    requestAnimationFrame(step);
  }
  function draw() {
    R.draw(ctx, state, view, {
      selected: selected, paused: paused, message: message,
      verifyText: verifyText, anim: anim
    });
    requestAnimationFrame(draw);
  }
  function canvasPos(ev) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * 1280 / rect.width,
      y: (ev.clientY - rect.top) * 800 / rect.height
    };
  }
  function inside(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }
  canvas.addEventListener("click", function (ev) {
    var p = canvasPos(ev);
    if (view === "title") {
      if (inside(p, R.layout.start)) startDuel();
      return;
    }
    if (view === "result") {
      if (inside(p, { x: R.layout.start.x, y: 656, w: R.layout.start.w, h: 64 })) {
        seed += 1; startDuel();
      }
      return;
    }
    if (view === "atlas") { view = "duel"; return; }
    for (var i = 0; i < state.hand.length; i++) {
      var r = { x: R.layout.cardX(i), y: R.layout.cardY - 26, w: R.layout.cardW, h: R.layout.cardH + 26 };
      if (inside(p, r)) { selected = i; return; }
    }
    for (var b = 0; b < R.layout.buttons.length; b++) {
      if (inside(p, R.layout.buttons[b])) { doAction(R.layout.buttons[b].type); return; }
    }
  });
  document.addEventListener("keydown", function (ev) {
    var k = ev.key.toLowerCase();
    if (k === "escape") { paused = !paused; return; }
    if (paused) return;
    if (k >= "1" && k <= "5") selected = Math.min(4, parseInt(k, 10) - 1);
    else if (k === "enter") { if (view === "title" || view === "result") startDuel(); else doAction("play"); }
    else if (k === "d") doAction("discard");
    else if (k === "h") doAction("hold");
    else if (k === "p") view = view === "plan" ? "duel" : "plan";
    else if (k === "a") view = view === "atlas" ? "duel" : "atlas";
    else if (k === "m") view = "title";
    else if (k === "r") { seed += 1; startDuel(); }
    else if (k === "arrowright") { port = (port + 1) % D.PORTS.length; captain = (captain + 1) % D.CAPTAINS.length; startDuel(); }
    else if (k === "arrowleft") {
      port = (port + D.PORTS.length - 1) % D.PORTS.length;
      captain = (captain + D.CAPTAINS.length - 1) % D.CAPTAINS.length;
      startDuel();
    }
  });
  window.BD_GAME = {
    getState: function () { return state; },
    getView: function () { return view; },
    startDuel: startDuel,
    doAction: doAction
  };
  draw();
})();
