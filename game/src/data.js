window.BD_DATA = (function () {
  var SUITS = [
    { id: "anchor", name: "Anchor", color: "#2f7fd0", dark: "#174a7d", beats: "ember" },
    { id: "bell", name: "Bell", color: "#e0a92e", dark: "#8a5d08", beats: "anchor" },
    { id: "leaf", name: "Leaf", color: "#3fae6a", dark: "#1d653c", beats: "bell" },
    { id: "ember", name: "Ember", color: "#e0523d", dark: "#86251a", beats: "leaf" }
  ];
  var VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  var PORTS = [
    { name: "Siltmouth", water: "#1d6f8e", sky: "#f6c177", dock: "#8a5a33", landmark: "lighthouse" },
    { name: "Bellwater", water: "#276b7a", sky: "#f2d492", dock: "#7a4b2a", landmark: "bell" },
    { name: "Ember Bend", water: "#31556e", sky: "#f08a5d", dock: "#6e3f27", landmark: "chimney" },
    { name: "Leafhaven", water: "#1f7a6d", sky: "#cde7a3", dock: "#7c5a36", landmark: "tree" },
    { name: "Moonferry", water: "#24456e", sky: "#d9e6ff", dock: "#5d4630", landmark: "moon" },
    { name: "Copper Lock", water: "#2b6a7f", sky: "#f4b183", dock: "#845231", landmark: "lock" },
    { name: "Gullmarket", water: "#1d7f9e", sky: "#ffe3a3", dock: "#8a5a33", landmark: "market" },
    { name: "Deadwater", water: "#274b5c", sky: "#b8c9c2", dock: "#54402e", landmark: "wreck" }
  ];
  var CAPTAINS = [
    { name: "Captain Vale", trait: "Never wastes an anchor", color: "#7d2235" },
    { name: "Captain Moss", trait: "Hoards leaf pairs", color: "#2e6b45" },
    { name: "Captain Pyre", trait: "Answers fire with fire", color: "#a63a22" },
    { name: "Captain Bellamy", trait: "Rings before striking", color: "#8a5d08" },
    { name: "Captain Silt", trait: "Patient as low water", color: "#4d5d6b" },
    { name: "Captain Rowan", trait: "Sails on held combos", color: "#6b3f7d" },
    { name: "Captain Brine", trait: "Salt in every bluff", color: "#1d5f7a" },
    { name: "Captain Emberly", trait: "Burns bright, burns fast", color: "#b04a1f" },
    { name: "Captain Tern", trait: "Quick hands, quicker exits", color: "#38618c" },
    { name: "Captain Hollow", trait: "Quiet cards, loud endings", color: "#3d3d5c" },
    { name: "Captain Marigold", trait: "Golden bell, iron nerve", color: "#9c6b12" },
    { name: "Captain Drift", trait: "Lets the river decide", color: "#2f6f6a" }
  ];
  var STAKES = [
    { name: "Low Water", mult: 1, note: "Steady points" },
    { name: "Full Moon", mult: 2, note: "Double score" },
    { name: "Dead Calm", mult: 3, note: "Triple score" }
  ];
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function cardKinds() {
    var out = [];
    SUITS.forEach(function (s) {
      VALUES.forEach(function (v) {
        out.push({ id: s.id + "-" + v, suit: s.id, value: v, cost: v });
      });
    });
    return out;
  }
  function suitById(id) {
    for (var i = 0; i < SUITS.length; i++) if (SUITS[i].id === id) return SUITS[i];
    return SUITS[0];
  }
  function catalogue() {
    return {
      ports: PORTS.length,
      captains: CAPTAINS.length,
      stakes: STAKES.length,
      duels: PORTS.length * CAPTAINS.length * STAKES.length,
      cardKinds: cardKinds().length
    };
  }
  return {
    SUITS: SUITS, VALUES: VALUES, PORTS: PORTS, CAPTAINS: CAPTAINS, STAKES: STAKES,
    mulberry32: mulberry32, cardKinds: cardKinds, suitById: suitById, catalogue: catalogue
  };
})();
