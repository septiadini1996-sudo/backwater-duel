/* BACKWATER DUEL — renderer.
   Every card you throw away sails to your rival.
   One dawn riverboat world, drawn with big readable shapes only. */
(function () {
  'use strict';

  var root = typeof window !== 'undefined' ? window : globalThis;
  var W = 1280;
  var H = 800;

  var layout = {
    cardX: function (i) { return 300 + i * 136; },
    cardY: 600,
    cardW: 120,
    cardH: 154,
    buttons: [
      { x: 300, y: 528, w: 200, h: 54, type: 'play' },
      { x: 520, y: 528, w: 240, h: 54, type: 'discard' },
      { x: 780, y: 528, w: 200, h: 54, type: 'hold' }
    ],
    start: { x: 490, y: 556, w: 300, h: 64 }
  };

  var INK = '#17323b';
  var CREAM = '#fff4dc';
  var PAPER = '#fffaf0';
  var GOLD = '#f4b942';
  var GOLD_DARK = '#c47f17';
  var TEAL = '#14707a';
  var TEAL_DARK = '#0d4653';
  var BURGUNDY = '#7c2d3e';
  var WOOD = '#8a5a33';
  var WOOD_DARK = '#5d3a20';

  /* ---------- small drawing helpers ---------- */

  function rr(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function fillRR(ctx, x, y, w, h, r, color) {
    rr(ctx, x, y, w, h, r);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function strokeRR(ctx, x, y, w, h, r, color, width) {
    rr(ctx, x, y, w, h, r);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function circ(ctx, cx, cy, r, color) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function ring(ctx, cx, cy, r, color, width) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function poly(ctx, points, color) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (var i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function seg(ctx, x1, y1, x2, y2, color, width) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  function txt(ctx, s, x, y, size, color, align, weight) {
    ctx.fillStyle = color;
    ctx.font = (weight || 700) + ' ' + size + 'px Georgia, "Times New Roman", serif';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(s), x, y);
  }

  function pill(ctx, cx, cy, w, h, fill, stroke) {
    fillRR(ctx, cx - w / 2, cy - h / 2, w, h, h / 2, fill);
    if (stroke) strokeRR(ctx, cx - w / 2, cy - h / 2, w, h, h / 2, stroke, 3);
  }

  function shadow(ctx, x, y, w, h, r) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    fillRR(ctx, x + 5, y + 7, w, h, r, '#10262e');
    ctx.restore();
  }

  function clip(s, n) {
    s = String(s == null ? '' : s);
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  }

  function data() { return root.BD_DATA; }
  function engine() { return root.BD_ENGINE; }

  function portOf(state) {
    var ports = data().PORTS;
    return ports[Math.abs(state.port || 0) % ports.length];
  }

  function captainOf(state) {
    var caps = data().CAPTAINS;
    return caps[Math.abs(state.captain || 0) % caps.length];
  }

  function stakeOf(state) {
    var stakes = data().STAKES;
    return stakes[Math.abs(state.stake || 0) % stakes.length];
  }

  function suitOf(card) {
    var suits = data().SUITS;
    if (!card) return suits[0];
    for (var i = 0; i < suits.length; i++) {
      if (suits[i].id === card.suit || suits[i].name === card.suit) return suits[i];
    }
    if (typeof card.suit === 'number') return suits[Math.abs(card.suit) % suits.length];
    return suits[0];
  }

  function suitName(id) {
    return suitOf({ suit: id }).name;
  }

  /* ---------- suit icons: four big marks ---------- */

  function iconAnchor(ctx, cx, cy, s, color) {
    ring(ctx, cx, cy - s * 0.62, s * 0.24, color, s * 0.16);
    seg(ctx, cx, cy - s * 0.4, cx, cy + s * 0.72, color, s * 0.18);
    seg(ctx, cx - s * 0.42, cy - s * 0.08, cx + s * 0.42, cy - s * 0.08, color, s * 0.16);
    ctx.beginPath();
    ctx.arc(cx, cy + s * 0.18, s * 0.58, Math.PI * 0.15, Math.PI * 0.85);
    ctx.strokeStyle = color;
    ctx.lineWidth = s * 0.18;
    ctx.lineCap = 'round';
    ctx.stroke();
    poly(ctx, [[cx - s * 0.72, cy + s * 0.42], [cx - s * 0.34, cy + s * 0.3],
      [cx - s * 0.5, cy + s * 0.78]], color);
    poly(ctx, [[cx + s * 0.72, cy + s * 0.42], [cx + s * 0.34, cy + s * 0.3],
      [cx + s * 0.5, cy + s * 0.78]], color);
  }

  function iconBell(ctx, cx, cy, s, color) {
    circ(ctx, cx, cy - s * 0.66, s * 0.16, color);
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.52, cy + s * 0.42);
    ctx.quadraticCurveTo(cx - s * 0.5, cy - s * 0.55, cx, cy - s * 0.55);
    ctx.quadraticCurveTo(cx + s * 0.5, cy - s * 0.55, cx + s * 0.52, cy + s * 0.42);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    fillRR(ctx, cx - s * 0.66, cy + s * 0.4, s * 1.32, s * 0.2, s * 0.1, color);
    circ(ctx, cx, cy + s * 0.78, s * 0.17, color);
  }

  function iconLeaf(ctx, cx, cy, s, color) {
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.55, cy + s * 0.62);
    ctx.quadraticCurveTo(cx - s * 0.6, cy - s * 0.55, cx + s * 0.62, cy - s * 0.68);
    ctx.quadraticCurveTo(cx + s * 0.58, cy + s * 0.5, cx - s * 0.55, cy + s * 0.62);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    seg(ctx, cx - s * 0.5, cy + s * 0.58, cx + s * 0.52, cy - s * 0.58, PAPER, s * 0.1);
  }

  function iconEmber(ctx, cx, cy, s, color) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.85);
    ctx.quadraticCurveTo(cx + s * 0.62, cy - s * 0.1, cx + s * 0.5, cy + s * 0.42);
    ctx.quadraticCurveTo(cx + s * 0.38, cy + s * 0.85, cx, cy + s * 0.85);
    ctx.quadraticCurveTo(cx - s * 0.38, cy + s * 0.85, cx - s * 0.5, cy + s * 0.42);
    ctx.quadraticCurveTo(cx - s * 0.62, cy - s * 0.1, cx, cy - s * 0.85);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.18);
    ctx.quadraticCurveTo(cx + s * 0.3, cy + s * 0.25, cx, cy + s * 0.62);
    ctx.quadraticCurveTo(cx - s * 0.3, cy + s * 0.25, cx, cy - s * 0.18);
    ctx.closePath();
    ctx.fillStyle = '#ffd98a';
    ctx.fill();
  }

  function suitIcon(ctx, suit, cx, cy, s, color) {
    var key = String(suit.id || suit.name || '').toLowerCase();
    if (key.indexOf('bell') >= 0) iconBell(ctx, cx, cy, s, color);
    else if (key.indexOf('leaf') >= 0) iconLeaf(ctx, cx, cy, s, color);
    else if (key.indexOf('ember') >= 0 || key.indexOf('flame') >= 0) iconEmber(ctx, cx, cy, s, color);
    else iconAnchor(ctx, cx, cy, s, color);
  }

  /* ---------- cards ---------- */

  function cardBack(ctx, x, y, w, h) {
    shadow(ctx, x, y, w, h, 12);
    fillRR(ctx, x, y, w, h, 12, TEAL_DARK);
    strokeRR(ctx, x, y, w, h, 12, GOLD, 3);
    strokeRR(ctx, x + 7, y + 7, w - 14, h - 14, 9, 'rgba(255,244,220,0.55)', 2);
    iconAnchor(ctx, x + w / 2, y + h / 2, Math.min(w, h) * 0.34, GOLD);
  }

  function drawCard(ctx, card, x, y, w, h, opts) {
    opts = opts || {};
    ctx.save();
    if (opts.angle) {
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(opts.angle);
      ctx.translate(-(x + w / 2), -(y + h / 2));
    }
    if (opts.glow) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      fillRR(ctx, x - 9, y - 9, w + 18, h + 18, 18, GOLD);
      ctx.restore();
    }
    if (card == null) {
      ctx.setLineDash([8, 7]);
      strokeRR(ctx, x, y, w, h, 12, 'rgba(255,244,220,0.8)', 3);
      ctx.setLineDash([]);
      ctx.restore();
      return;
    }
    var suit = suitOf(card);
    shadow(ctx, x, y, w, h, 12);
    fillRR(ctx, x, y, w, h, 12, PAPER);
    strokeRR(ctx, x, y, w, h, 12, suit.dark || suit.color, opts.selected ? 5 : 3);
    fillRR(ctx, x, y, w, h * 0.2, 12, suit.color);
    ctx.fillStyle = suit.color;
    ctx.fillRect(x, y + h * 0.12, w, h * 0.08);
    txt(ctx, suit.name.toUpperCase(), x + w / 2, y + h * 0.1, Math.max(11, w * 0.13), PAPER, 'center', 800);
    suitIcon(ctx, suit, x + w / 2, y + h * 0.40, w * 0.26, suit.color);
    txt(ctx, card.value, x + w * 0.24, y + h * 0.80, w < 80 ? w * 0.30 : w * 0.34, suit.dark || suit.color, 'center', 900);
    var costW = w < 80 ? w * 0.66 : w * 0.48;
    var costCx = x + (w < 80 ? w * 0.60 : w * 0.70);
    pill(ctx, costCx, y + h - Math.max(13, h * 0.09), costW, Math.max(20, h * 0.14), INK, null);
    txt(ctx, 'COST ' + (card.cost == null ? 0 : card.cost), costCx,
      y + h - Math.max(13, h * 0.09), w < 80 ? 9 : Math.max(10, w * 0.12), CREAM, 'center', 800);
    if (opts.number != null) {
      circ(ctx, x - 6, y - 6, 15, GOLD);
      ring(ctx, x - 6, y - 6, 15, GOLD_DARK, 3);
      txt(ctx, opts.number, x - 6, y - 5, 15, INK, 'center', 900);
    }
    ctx.restore();
    if (opts.label) {
      pill(ctx, x + w / 2, y - 18, Math.max(96, opts.label.length * 9 + 26), 30, INK, GOLD);
      txt(ctx, opts.label, x + w / 2, y - 17, 15, CREAM, 'center', 800);
    }
  }

  /* ---------- the riverboat world ---------- */

  function drawSkyAndRiver(ctx, port) {
    var bands = ['#0f3d4c', '#17616e', port.sky, '#f2b263'];
    for (var i = 0; i < 4; i++) {
      ctx.fillStyle = bands[i];
      ctx.fillRect(0, 64 + i * 59, W, 60);
    }
    // Sun halo centred on the horizon line.
    var sunCx = 640;
    var sunCy = 300;
    var haloRadius = 104;
    ctx.save();
    ctx.globalAlpha = 0.35;
    circ(ctx, sunCx, sunCy, haloRadius, '#ffd98a');
    ctx.restore();
    var discRadius = 72;
    circ(ctx, sunCx, sunCy, discRadius, '#ffdf9e');
    circ(ctx, sunCx, sunCy, discRadius, 'rgba(242,178,99,0.35)');
    // Distant ridge silhouettes flanking the centre.
    var hillFarTone = '#14505c';
    var ridgeBaseY = 300;
    poly(ctx, [[0, ridgeBaseY], [0, 238], [190, 196], [420, 252], [560, ridgeBaseY]], hillFarTone);
    poly(ctx, [[1280, ridgeBaseY], [1280, 226], [1060, 188], [850, 248], [720, ridgeBaseY]], hillFarTone);
    var hillNearTone = '#0d4653';
    var nearBaseY = 318;
    poly(ctx, [[0, nearBaseY], [0, 282], [260, 244], [520, ridgeBaseY], [640, nearBaseY]], hillNearTone);
    poly(ctx, [[1280, nearBaseY], [1280, 276], [1010, 240], [760, ridgeBaseY], [640, nearBaseY]], hillNearTone);
    // River surface below the horizon, with light ribbons over it.
    var riverTopY = 430;
    var riverHeight = 334;
    ctx.fillStyle = port.water;
    ctx.fillRect(0, riverTopY, W, riverHeight);
    var horizonGlow = 'rgba(255,223,158,0.28)';
    var glowBandBottomY = 470;
    poly(ctx, [[0, riverTopY], [1280, riverTopY], [1280, glowBandBottomY], [0, glowBandBottomY]], horizonGlow);
    var ribbonTone = 'rgba(255,223,158,0.2)';
    var riverBottomY = 764;
    poly(ctx, [[470, riverTopY], [810, riverTopY], [980, riverBottomY], [300, riverBottomY]], ribbonTone);
    var centreGlow = 'rgba(255,244,220,0.22)';
    poly(ctx, [[560, riverTopY], [720, riverTopY], [800, riverBottomY], [480, riverBottomY]], centreGlow);
    var sideSheen = 'rgba(255,255,255,0.08)';
    var sheenTopY = 640;
    poly(ctx, [[0, sheenTopY], [360, sheenTopY], [240, riverBottomY], [0, riverBottomY]], sideSheen);
    poly(ctx, [[1280, sheenTopY], [920, sheenTopY], [1040, riverBottomY], [1280, riverBottomY]], sideSheen);
  }

  function paddleWheel(ctx, cx, cy) {
    ctx.save();
    ctx.globalAlpha = 0.9;
    circ(ctx, cx, cy, 112, '#6e4525');
    ring(ctx, cx, cy, 112, WOOD_DARK, 10);
    ring(ctx, cx, cy, 78, WOOD_DARK, 7);
    for (var i = 0; i < 8; i++) {
      var a = (Math.PI / 4) * i;
      seg(ctx, cx, cy, cx + Math.cos(a) * 104, cy + Math.sin(a) * 104, WOOD_DARK, 9);
    }
    circ(ctx, cx, cy, 24, GOLD_DARK);
    ctx.restore();
  }

  function chimney(ctx, x) {
    /* soft smoke: a few large pale circles drifting up */
    ctx.save();
    ctx.globalAlpha = 0.32;
    circ(ctx, x + 20, 172, 20, '#fff4dc');
    circ(ctx, x + 38, 146, 28, '#fff4dc');
    circ(ctx, x + 62, 118, 36, '#fff4dc');
    ctx.restore();
    fillRR(ctx, x, 190, 40, 260, 10, '#22333c');
    fillRR(ctx, x - 6, 190, 52, 34, 8, BURGUNDY);
    fillRR(ctx, x, 300, 40, 20, 4, GOLD);
  }

  function lantern(ctx, cx, cy) {
    seg(ctx, cx, 64, cx, cy - 34, INK, 4);
    ctx.save();
    ctx.globalAlpha = 0.32;
    circ(ctx, cx, cy, 66, '#ffb84d');
    ctx.restore();
    circ(ctx, cx, cy, 34, '#ffcf7d');
    ring(ctx, cx, cy, 34, GOLD_DARK, 5);
    seg(ctx, cx - 34, cy, cx + 34, cy, GOLD_DARK, 4);
    circ(ctx, cx, cy, 11, '#fff4dc');
  }

  function drawBoat(ctx, port, opts) {
    paddleWheel(ctx, 150, 470);
    paddleWheel(ctx, 1130, 470);
    if (!(opts && opts.calm)) {
      chimney(ctx, 330);
      chimney(ctx, 910);
    }
    /* cabin block behind the table */
    shadow(ctx, 470, 348, 340, 100, 16);
    fillRR(ctx, 470, 348, 340, 100, 16, '#e8d9b8');
    poly(ctx, [[452, 356], [640, 318], [828, 356]], BURGUNDY);
    for (var i = 0; i < 4; i++) {
      var wx = 496 + i * 76;
      fillRR(ctx, wx, 372, 46, 58, 20, '#f7c873');
      strokeRR(ctx, wx, 372, 46, 58, 20, WOOD_DARK, 4);
    }
    /* hull: one big trapezoid, cream deck on top */
    poly(ctx, [[190, 438], [1090, 438], [1010, 620], [270, 620]], '#274b57');
    poly(ctx, [[190, 438], [1090, 438], [1062, 486], [218, 486]], CREAM);
    poly(ctx, [[218, 486], [1062, 486], [1010, 620], [270, 620]], '#1d3d49');
    seg(ctx, 240, 548, 1040, 548, GOLD, 7);
    /* dock edges along the bottom */
    poly(ctx, [[0, 700], [250, 700], [190, 764], [0, 764]], port.dock);
    poly(ctx, [[1280, 700], [1030, 700], [1090, 764], [1280, 764]], port.dock);
    seg(ctx, 0, 722, 228, 722, 'rgba(0,0,0,0.25)', 5);
    seg(ctx, 1052, 722, 1280, 722, 'rgba(0,0,0,0.25)', 5);
    if (!opts || !opts.noLantern) {
      lantern(ctx, 372, 150);
      lantern(ctx, 908, 150);
    }
  }

  function drawTable(ctx) {
    /* wooden rim, then the felt trapezoid with a bright centre */
    poly(ctx, [[282, 458], [998, 458], [1066, 574], [214, 574]], WOOD_DARK);
    poly(ctx, [[300, 470], [980, 470], [1040, 560], [240, 560]], '#1e7a5c');
    poly(ctx, [[420, 470], [860, 470], [920, 560], [360, 560]], 'rgba(255,244,220,0.14)');
    seg(ctx, 300, 470, 980, 470, GOLD, 5);
  }

  /* ---------- captains ---------- */

  function drawCaptain(ctx, cx, player, name) {
    circ(ctx, cx - 58, 338, 15, player ? '#f2b98a' : '#d98e63');
    circ(ctx, cx + 58, 338, 15, player ? '#f2b98a' : '#d98e63');
    if (player) poly(ctx, [[cx - 62, 292], [cx - 38, 268], [cx - 30, 348], [cx - 58, 372]], '#4a2f22');
    if (player) poly(ctx, [[cx + 62, 300], [cx + 40, 276], [cx + 34, 342], [cx + 56, 362]], '#4a2f22');
    var towardTable = player ? 1 : -1;
    var towardTableSign = towardTable;
    var coatFill = player ? TEAL : BURGUNDY;
    var coatShadow = player ? TEAL_DARK : '#5c1f2d';
    var skinFill = player ? '#f2b98a' : '#d98e63';
    // Coat trapezoid: narrow shoulders widening to the hem.
    var shoulderReach = 78;
    var hemReach = 96;
    var shoulderLine = 398;
    var hemLine = 596;
    poly(ctx, [[cx - hemReach, hemLine], [cx - shoulderReach, shoulderLine], [cx + shoulderReach, shoulderLine], [cx + hemReach, hemLine]], coatFill);
    poly(ctx, [[cx - 78, 398], [cx, 470], [cx + 78, 398], [cx + 40, 398],
      [cx, 438], [cx - 40, 398]], CREAM);
    var outerSide = player ? -1 : 1;
    poly(ctx, [[cx + outerSide * hemReach, hemLine], [cx + outerSide * shoulderReach, shoulderLine],
      [cx + outerSide * (shoulderReach - 36), shoulderLine + 20],
      [cx + outerSide * (hemReach - 40), hemLine]], coatShadow);
    poly(ctx, [[cx - outerSide * 84, 398], [cx - outerSide * 22, 398],
      [cx - outerSide * 30, 468], [cx - outerSide * 58, 452]], GOLD);
    seg(ctx, cx, 470, cx, 596, coatShadow, 8);
    circ(ctx, cx, 505, 9, GOLD);
    circ(ctx, cx, 545, 9, GOLD);
    /* thick arm reaching in to the table, big hand holding a tilted card */
    var reach = 168;
    var palmCenterX = cx + towardTable * reach;
    var palmCenterY = 500;
    var handCenterX = palmCenterX;
    var handCenterY = palmCenterY;
    var sleeveX = cx + towardTableSign * 66;
    var cuffX = sleeveX + (handCenterX - sleeveX) * 0.76;
    var cuffY = 430 + (handCenterY - 430) * 0.76;
    poly(ctx, [[sleeveX, 404], [handCenterX, handCenterY - 21], [handCenterX, handCenterY + 21], [sleeveX, 456]], coatFill);
    poly(ctx, [[cuffX, cuffY - 24], [handCenterX, handCenterY - 21], [handCenterX, handCenterY + 21], [cuffX, cuffY + 24]], CREAM);
    seg(ctx, sleeveX, 448, cuffX, cuffY + 17, coatShadow, 8);
    var handCard = { suit: player ? 'anchor' : 'ember', value: player ? 8 : 9, cost: 1, kind: '' };
    drawCard(ctx, handCard, handCenterX - 34, handCenterY - 96, 68, 92, { angle: towardTableSign * -0.16 });
    circ(ctx, handCenterX, handCenterY, 30, skinFill);
    ring(ctx, handCenterX, handCenterY, 30, 'rgba(0,0,0,0.18)', 4);
    /* head */
    circ(ctx, cx, 332, 58, skinFill);
    if (player) {
      /* cream scarf */
      poly(ctx, [[cx - 52, 378], [cx + 52, 378], [cx + 30, 424], [cx - 30, 424]], CREAM);
      seg(ctx, cx - 44, 392, cx + 44, 392, GOLD, 6);
      /* navy captain hat with a gold anchor */
      poly(ctx, [[cx - 62, 300], [cx + 62, 300], [cx + 48, 252], [cx - 48, 252]], '#1d3557');
      fillRR(ctx, cx - 70, 292, 140, 20, 9, '#16283f');
      iconAnchor(ctx, cx, 272, 17, GOLD);
      /* friendly face */
      circ(ctx, cx - 21, 332, 6, INK);
      circ(ctx, cx + 21, 332, 6, INK);
      poly(ctx, [[cx, 338], [cx + 8, 354], [cx - 3, 356]], '#d98e63');
      seg(ctx, cx - 35, 317, cx - 9, 313, '#4a2f22', 7);
      seg(ctx, cx + 35, 317, cx + 9, 313, '#4a2f22', 7);
      poly(ctx, [[cx, 390], [cx + 25, 410], [cx, 434], [cx - 25, 410]], BURGUNDY);
      ctx.beginPath();
      ctx.arc(cx, 348, 20, Math.PI * 0.15, Math.PI * 0.85);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.stroke();
      circ(ctx, cx - 36, 352, 10, 'rgba(230,120,90,0.5)');
      circ(ctx, cx + 36, 352, 10, 'rgba(230,120,90,0.5)');
    } else {
      /* big beard */
      ctx.beginPath();
      ctx.moveTo(cx - 56, 330);
      ctx.quadraticCurveTo(cx - 58, 430, cx, 446);
      ctx.quadraticCurveTo(cx + 58, 430, cx + 56, 330);
      ctx.quadraticCurveTo(cx, 392, cx - 56, 330);
      ctx.closePath();
      ctx.fillStyle = '#4a3226';
      ctx.fill();
      /* tall hat with a flame badge */
      fillRR(ctx, cx - 44, 196, 88, 104, 10, '#33241d');
      fillRR(ctx, cx + 18, 196, 26, 104, 10, '#20140f');
      fillRR(ctx, cx - 72, 290, 144, 20, 9, '#241811');
      fillRR(ctx, cx - 44, 268, 88, 20, 4, GOLD);
      iconEmber(ctx, cx, 232, 24, '#ff8a3d');
      /* slanted brows, hard stare */
      seg(ctx, cx - 38, 316, cx - 8, 328, '#241811', 8);
      seg(ctx, cx + 38, 316, cx + 8, 328, '#241811', 8);
      circ(ctx, cx - 21, 340, 6, INK);
      circ(ctx, cx + 21, 340, 6, INK);
      poly(ctx, [[cx, 346], [cx + 8, 362], [cx - 3, 364]], '#b96f45');
      poly(ctx, [[cx - 44, 360], [cx + 44, 360], [cx + 32, 392], [cx - 32, 392]], '#241811');
      poly(ctx, [[cx - 46, 366], [cx - 3, 358], [cx - 5, 380], [cx - 40, 384]], '#3a281c');
      poly(ctx, [[cx + 46, 366], [cx + 3, 358], [cx + 5, 380], [cx + 40, 384]], '#3a281c');
      seg(ctx, cx - 16, 374, cx + 16, 374, '#f2b98a', 6);
    }
    // Label plate beneath the figure.
    var namePlateY = 598;
    var namePlateW = 252;
    var namePlateH = 40;
    pill(ctx, cx, namePlateY, namePlateW, namePlateH, INK, GOLD);
    txt(ctx, clip(name, 22), cx, namePlateY + 1, 20, CREAM, 'center', 800);
  }

  /* ---------- chrome: banner, footer, panels ---------- */

  function drawBanner(ctx) {
    ctx.fillStyle = TEAL_DARK;
    ctx.fillRect(0, 0, W, 64);
    ctx.fillStyle = GOLD;
    ctx.fillRect(0, 64, W, 4);
    txt(ctx, 'EVERY CARD YOU THROW AWAY SAILS TO YOUR RIVAL', 640, 33, 30, CREAM, 'center', 900);
  }

  function drawFooter(ctx, view) {
    if (view === 'duel' || view === 'plan') {
      ctx.fillStyle = TEAL_DARK;
      ctx.fillRect(0, 764, W, 36);
      var duelCat = data().catalogue();
      txt(ctx, duelCat.duels + ' DUELS · ' + duelCat.duels + '/' + duelCat.duels + ' PROVEN WINNABLE', 640, 783, 20, CREAM, 'center', 800);
      return;
    }
    var fullCat = data().catalogue();
    ctx.fillStyle = TEAL_DARK;
    ctx.fillRect(0, 764, W, 36);
    var line = fullCat.duels + ' DUELS · ' + fullCat.ports + ' PORTS · ' + fullCat.captains +
      ' CAPTAINS · ' + fullCat.stakes + ' STAKES · ' + fullCat.cardKinds + ' CARD KINDS · ' +
      fullCat.duels + '/' + fullCat.duels + ' PROVEN WINNABLE';
    txt(ctx, line, 640, 783, 19, CREAM, 'center', 800);
  }

  function lifePips(ctx, cx, cy, life, color) {
    var n = Math.max(0, Math.min(3, life || 0));
    for (var i = 0; i < 3; i++) {
      var x = cx - 34 + i * 34;
      if (i < n) circ(ctx, x, cy, 11, color);
      else ring(ctx, x, cy, 11, 'rgba(255,244,220,0.4)', 2);
    }
  }

  function scorePanel(ctx, x, title, score, life, color) {
    shadow(ctx, x, 76, 196, 86, 14);
    fillRR(ctx, x, 76, 196, 86, 14, 'rgba(13,42,52,0.92)');
    strokeRR(ctx, x, 76, 196, 86, 14, GOLD, 3);
    txt(ctx, title, x + 98, 96, 17, GOLD, 'center', 800);
    txt(ctx, score, x + 98, 124, 38, CREAM, 'center', 900);
    lifePips(ctx, x + 98, 150, life, color);
  }

  function intentPill(ctx, state, cx, w) {
    var intentPlan = engine().intentPlan(state);
    var nextMark = suitOf({ suit: intentPlan.next.suit });
    var intentLine = 'NEXT ' + nextMark.name.toUpperCase() + ' ' + intentPlan.next.lo +
      (intentPlan.next.hi != null && intentPlan.next.hi !== intentPlan.next.lo ? '-' + intentPlan.next.hi : '');
    if (intentPlan.then) {
      var thenMark = suitOf({ suit: intentPlan.then.suit });
      intentLine += '   THEN ' + thenMark.name.toUpperCase() + ' ' + intentPlan.then.lo +
        (intentPlan.then.hi != null && intentPlan.then.hi !== intentPlan.then.lo ? '-' + intentPlan.then.hi : '');
    }
    intentLine += ' · ROUND ' + (state.round || 1) + '/10';
    pill(ctx, cx, 192, w, 68, 'rgba(13,42,52,0.94)', GOLD);
    txt(ctx, intentLine, cx, 180, 20, CREAM, 'center', 900);
    txt(ctx, intentPlan.bait, cx, 208, 18, GOLD, 'center', 800);
  }

  function goldArrow(ctx, x1, y1, x2, y2) {
    var curveX = (x1 + x2) / 2;
    var curveY = Math.min(y1, y2) - 70;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(curveX, curveY, x2, y2);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.stroke();
    var headAngle = Math.atan2(y2 - curveY, x2 - curveX);
    poly(ctx, [
      [x2 + Math.cos(headAngle) * 34, y2 + Math.sin(headAngle) * 34],
      [x2 + Math.cos(headAngle + 2.5) * 30, y2 + Math.sin(headAngle + 2.5) * 30],
      [x2 + Math.cos(headAngle - 2.5) * 30, y2 + Math.sin(headAngle - 2.5) * 30]
    ], GOLD);
  }

  /* ---------- duel / plan ---------- */

  function drawButtons(ctx, ui) {
    var labels = {
      play: ['PLAY', 'Score this card now'],
      discard: ['DISCARD', 'It sails to your rival'],
      hold: ['HOLD COMBO', 'Keep it for a bigger play']
    };
    var colors = { play: '#1e7a5c', discard: BURGUNDY, hold: '#1d4e6e' };
    for (var i = 0; i < layout.buttons.length; i++) {
      var b = layout.buttons[i];
      shadow(ctx, b.x, b.y, b.w, b.h, 14);
      fillRR(ctx, b.x, b.y, b.w, b.h, 14, colors[b.type]);
      strokeRR(ctx, b.x, b.y, b.w, b.h, 14, CREAM, 3);
      txt(ctx, labels[b.type][0], b.x + b.w / 2, b.y + 19, 21, PAPER, 'center', 900);
      txt(ctx, labels[b.type][1], b.x + b.w / 2, b.y + 40, 14, 'rgba(255,244,220,0.9)', 'center', 600);
    }
  }

  function drawHand(ctx, state, ui) {
    var hand = state.hand || [];
    for (var i = 0; i < hand.length; i++) {
      var selected = ui.selected === i;
      drawCard(ctx, hand[i], layout.cardX(i), layout.cardY - (selected ? 16 : 0),
        layout.cardW, layout.cardH, { selected: selected, glow: selected, number: i + 1 });
    }
  }

  function drawDuelScene(ctx, state, ui, planning) {
    var activePort = portOf(state);
    var rivalCaptain = captainOf(state);
    drawSkyAndRiver(ctx, activePort);
    drawBoat(ctx, activePort);
    drawTable(ctx);
    drawCaptain(ctx, 150, true, 'YOU · CAPTAIN');
    drawCaptain(ctx, 1130, false, rivalCaptain.name.toUpperCase());
    scorePanel(ctx, 24, 'YOUR SCORE', state.score || 0, state.life, '#7fe0b2');
    if (!planning) scorePanel(ctx, 1060, 'RIVAL SCORE', state.rivalScore || 0, state.rivalLife, '#ff9d8a');
    /* rival's closed hand across the top */
    for (var i = 0; i < 5; i++) cardBack(ctx, 464 + i * 72, 76, 64, 88);
    intentPill(ctx, state, planning ? 580 : 640, planning ? 520 : 560);
    /* held combo, kept cards fanned at the left of the table */
    pill(ctx, 382, 444, 150, 28, INK, GOLD);
    txt(ctx, 'HELD COMBO', 382, 445, 16, CREAM, 'center', 800);
    var handCards = state.held || [];
    if (!handCards.length) drawCard(ctx, null, 318, 336, 64, 90, {});
    for (var heldIndex = 0; heldIndex < handCards.length; heldIndex++) {
      drawCard(ctx, handCards[heldIndex], 318 + heldIndex * 38, 336, 64, 90, {});
    }
    /* rival's face-up card and the card you threw away, sailing to them */
    var rivalFace = (state.rivalHand && state.rivalHand[0]) ||
      { suit: state.intent.suit, value: state.intent.lo, cost: 1, kind: '' };
    drawCard(ctx, rivalFace, 532, 300, 108, 150, { label: 'RIVAL' });
    var sailingCard = (state.discardSailing && state.discardSailing[0]) || null;
    if (sailingCard) poly(ctx, [[664, 458], [826, 458], [916, 504], [724, 504]], 'rgba(244,185,66,0.34)');
    drawCard(ctx, sailingCard, 676, 278, 140, 192,
      { angle: -0.12, glow: !!sailingCard, label: 'THROWN AWAY' });
    if (sailingCard) goldArrow(ctx, 824, 350, 962, 472);
    if (!planning) {
      pill(ctx, 640, 492, 380, 34, BURGUNDY, GOLD);
      txt(ctx, 'YOUR DISCARD SAILS TO RIVAL', 640, 493, 17, CREAM, 'center', 900);
    }
    if (!planning) drawButtons(ctx, ui);
    drawHand(ctx, state, ui);
  }

  function eventText(ev) {
    if (ev == null) return '';
    if (typeof ev === 'string') return ev;
    return ev.text || ev.label || ev.message || ev.type || '';
  }

  function planBlock(ctx, state, card, type, title, color, x, y, w) {
    var previewOut = engine().preview(state, { type: type, cardId: card.id });
    var afterState = previewOut.state || state;
    var youGain = (afterState.score || 0) - (state.score || 0);
    var rivalGain = (afterState.rivalScore || 0) - (state.rivalScore || 0);
    var resultLine = type === 'play'
      ? ((afterState.score || 0) > (state.score || 0) ? 'Trick won' : 'Trick lost') +
        ' · Rival life ' + (state.rivalLife || 0) + '→' + (afterState.rivalLife || 0)
      : type === 'discard'
        ? 'Draw fresh · Card to rival'
        : 'Held combo · Rival +' + rivalGain;
    fillRR(ctx, x, y, w, 104, 14, PAPER);
    strokeRR(ctx, x, y, w, 104, 14, color, 3);
    fillRR(ctx, x, y, w, 30, 14, color);
    ctx.fillStyle = color;
    ctx.fillRect(x, y + 16, w, 14);
    txt(ctx, title, x + w / 2, y + 16, 18, PAPER, 'center', 900);
    txt(ctx, (state.score || 0) + '→' + (afterState.score || 0) + ' (+' + youGain +
      ') · R ' + (state.rivalScore || 0) + '→' + (afterState.rivalScore || 0),
      x + w / 2, y + 52, 15, INK, 'center', 800);
    txt(ctx, resultLine, x + w / 2, y + 80, 14, TEAL_DARK, 'center', 700);
  }

  function drawPlanPanel(ctx, state, ui) {
    var cardsInHand = state.hand || [];
    var chosenCard = cardsInHand[ui.selected] || cardsInHand[0] || null;
    shadow(ctx, 292, 326, 696, 164, 20);
    fillRR(ctx, 292, 326, 696, 164, 20, CREAM);
    strokeRR(ctx, 292, 326, 696, 164, 20, GOLD_DARK, 4);
    txt(ctx, 'NEXT MOVE', 316, 348, 20, TEAL_DARK, 'left', 900);
    if (!chosenCard) {
      txt(ctx, 'PICK A CARD', 640, 414, 30, INK, 'center', 900);
      return;
    }
    var chosenSuit = suitOf(chosenCard);
    txt(ctx, chosenSuit.name.toUpperCase() + ' ' + chosenCard.value, 640, 348, 27,
      chosenSuit.dark || chosenSuit.color, 'center', 900);
    txt(ctx, 'BEATS ' + suitName(chosenSuit.beats).toUpperCase() + ' · COST ' + chosenCard.cost,
      964, 348, 16, BURGUNDY, 'right', 800);
    seg(ctx, 316, 360, 964, 360, GOLD, 3);
    planBlock(ctx, state, chosenCard, 'play', 'PLAY IT', '#1e7a5c', 312, 368, 208);
    planBlock(ctx, state, chosenCard, 'discard', 'THROW IT AWAY', BURGUNDY, 536, 368, 208);
    planBlock(ctx, state, chosenCard, 'hold', 'HOLD COMBO', '#1d4e6e', 760, 368, 208);
  }

  /* ---------- atlas ---------- */

  var LANDMARKS = ['lighthouse', 'bell', 'chimney', 'tree', 'moon', 'lock', 'market', 'wreck'];

  function landmark(ctx, kind, cx, cy, s) {
    if (kind === 'lighthouse') {
      poly(ctx, [[cx - s * 0.3, cy + s], [cx - s * 0.18, cy - s * 0.7],
        [cx + s * 0.18, cy - s * 0.7], [cx + s * 0.3, cy + s]], PAPER);
      poly(ctx, [[cx - s * 0.25, cy + s * 0.25], [cx + s * 0.25, cy + s * 0.25],
        [cx + s * 0.21, cy - s * 0.12], [cx - s * 0.21, cy - s * 0.12]], BURGUNDY);
      circ(ctx, cx, cy - s * 0.86, s * 0.2, '#ffdf9e');
      poly(ctx, [[cx - s * 0.3, cy - s * 1.02], [cx + s * 0.3, cy - s * 1.02], [cx, cy - s * 1.3]], INK);
    } else if (kind === 'bell') {
      seg(ctx, cx - s * 0.5, cy + s, cx - s * 0.5, cy - s * 0.9, WOOD_DARK, s * 0.14);
      seg(ctx, cx + s * 0.5, cy + s, cx + s * 0.5, cy - s * 0.9, WOOD_DARK, s * 0.14);
      seg(ctx, cx - s * 0.65, cy - s * 0.9, cx + s * 0.65, cy - s * 0.9, WOOD_DARK, s * 0.16);
      iconBell(ctx, cx, cy - s * 0.25, s * 0.62, GOLD);
    } else if (kind === 'chimney') {
      ctx.save();
      ctx.globalAlpha = 0.55;
      circ(ctx, cx + s * 0.3, cy - s * 1.05, s * 0.34, PAPER);
      circ(ctx, cx + s * 0.62, cy - s * 1.25, s * 0.44, PAPER);
      ctx.restore();
      fillRR(ctx, cx - s * 0.28, cy - s * 0.8, s * 0.56, s * 1.8, 6, '#31434c');
      fillRR(ctx, cx - s * 0.36, cy - s * 0.8, s * 0.72, s * 0.3, 6, BURGUNDY);
      fillRR(ctx, cx - s * 0.85, cy + s * 0.35, s * 1.7, s * 0.65, 6, CREAM);
    } else if (kind === 'tree') {
      poly(ctx, [[cx - s * 0.14, cy + s], [cx + s * 0.14, cy + s],
        [cx + s * 0.07, cy - s * 0.1], [cx - s * 0.07, cy - s * 0.1]], WOOD_DARK);
      circ(ctx, cx, cy - s * 0.55, s * 0.62, '#2e7d4f');
      circ(ctx, cx - s * 0.5, cy - s * 0.2, s * 0.42, '#35945e');
      circ(ctx, cx + s * 0.5, cy - s * 0.2, s * 0.42, '#27704a');
      circ(ctx, cx - s * 0.25, cy - s * 0.5, s * 0.09, '#e4572e');
      circ(ctx, cx + s * 0.3, cy - s * 0.75, s * 0.09, '#e4572e');
      circ(ctx, cx + s * 0.12, cy - s * 0.25, s * 0.09, '#e4572e');
    } else if (kind === 'market') {
      var stalls = [[-0.98, BURGUNDY], [0.13, '#17616e']];
      for (var si = 0; si < 2; si++) {
        var sx = cx + stalls[si][0] * s;
        fillRR(ctx, sx + s * 0.06, cy + s * 0.02, s * 0.73, s * 0.88, 6, WOOD);
        poly(ctx, [[sx, cy + s * 0.08], [sx + s * 0.14, cy - s * 0.58],
          [sx + s * 0.71, cy - s * 0.58], [sx + s * 0.85, cy + s * 0.08]], stalls[si][1]);
        seg(ctx, sx + s * 0.28, cy - s * 0.58, sx + s * 0.2, cy + s * 0.08, CREAM, s * 0.11);
        seg(ctx, sx + s * 0.52, cy - s * 0.58, sx + s * 0.52, cy + s * 0.08, CREAM, s * 0.11);
        seg(ctx, sx + s * 0.72, cy - s * 0.58, sx + s * 0.8, cy + s * 0.08, CREAM, s * 0.11);
        circ(ctx, sx + s * 0.24, cy + s * 0.42, s * 0.17, GOLD);
        circ(ctx, sx + s * 0.55, cy + s * 0.42, s * 0.17, '#ff9d8a');
        fillRR(ctx, sx + s * 0.02, cy + s * 0.68, s * 0.81, s * 0.16, 5, WOOD_DARK);
      }
    } else if (kind === 'moon') {
      circ(ctx, cx - s * 0.58, cy - s * 0.58, s * 0.42, '#ffdf9e');
      circ(ctx, cx - s * 0.4, cy - s * 0.72, s * 0.36, '#17616e');
      seg(ctx, cx + s * 0.52, cy - s * 0.82, cx + s * 0.52, cy + s * 0.42, WOOD_DARK, s * 0.09);
      poly(ctx, [[cx + s * 0.58, cy - s * 0.8], [cx + s * 0.58, cy + s * 0.02],
        [cx + s * 1.02, cy + s * 0.02]], CREAM);
      fillRR(ctx, cx - s * 0.42, cy - s * 0.08, s * 0.82, s * 0.5, 7, '#e8d9b8');
      fillRR(ctx, cx - s * 0.28, cy + s * 0.04, s * 0.2, s * 0.24, 5, '#f7c873');
      fillRR(ctx, cx + s * 0.04, cy + s * 0.04, s * 0.2, s * 0.24, 5, '#f7c873');
      poly(ctx, [[cx - s * 0.98, cy + s * 0.42], [cx + s * 0.98, cy + s * 0.42],
        [cx + s * 0.66, cy + s * 0.98], [cx - s * 0.66, cy + s * 0.98]], BURGUNDY);
      ring(ctx, cx - s * 0.52, cy + s * 0.62, s * 0.32, GOLD, s * 0.11);
      seg(ctx, cx - s * 0.84, cy + s * 0.62, cx - s * 0.2, cy + s * 0.62, GOLD, s * 0.08);
      seg(ctx, cx - s * 0.52, cy + s * 0.3, cx - s * 0.52, cy + s * 0.94, GOLD, s * 0.08);
    } else if (kind === 'lock') {
      fillRR(ctx, cx - s * 0.85, cy - s * 0.1, s * 0.42, s * 1.1, 6, '#7a6a55');
      fillRR(ctx, cx + s * 0.43, cy - s * 0.1, s * 0.42, s * 1.1, 6, '#7a6a55');
      fillRR(ctx, cx - s * 0.43, cy + s * 0.3, s * 0.86, s * 0.7, 6, WOOD);
      seg(ctx, cx - s * 0.43, cy + s * 0.3, cx + s * 0.43, cy + s, WOOD_DARK, s * 0.12);
      seg(ctx, cx + s * 0.43, cy + s * 0.3, cx - s * 0.43, cy + s, WOOD_DARK, s * 0.12);
      fillRR(ctx, cx - s * 0.98, cy - s * 0.42, s * 1.96, s * 0.3, 7, WOOD_DARK);
      ring(ctx, cx, cy - s * 0.02, s * 0.3, GOLD_DARK, s * 0.15);
      fillRR(ctx, cx - s * 0.4, cy + s * 0.02, s * 0.8, s * 0.88, 11, GOLD);
      strokeRR(ctx, cx - s * 0.4, cy + s * 0.02, s * 0.8, s * 0.88, 11, GOLD_DARK, s * 0.07);
      circ(ctx, cx, cy + s * 0.34, s * 0.14, INK);
      seg(ctx, cx, cy + s * 0.34, cx, cy + s * 0.66, INK, s * 0.13);
    } else {
      /* wreck: a tilted hull and a broken mast */
      poly(ctx, [[cx - s * 0.95, cy + s * 0.45], [cx + s * 0.85, cy + s * 0.1],
        [cx + s * 0.55, cy + s], [cx - s * 0.6, cy + s]], '#4a3226');
      seg(ctx, cx - s * 0.1, cy + s * 0.3, cx + s * 0.35, cy - s * 1.05, WOOD_DARK, s * 0.13);
      poly(ctx, [[cx + s * 0.3, cy - s * 0.95], [cx + s * 0.95, cy - s * 0.35],
        [cx + s * 0.18, cy - s * 0.3]], 'rgba(255,244,220,0.9)');
    }
  }

  function portScene(ctx, port, index, x, y, selected, captains) {
    var w = 284;
    var h = 142;
    ctx.save();
    rr(ctx, x, y, w, h, 14);
    ctx.clip();
    ctx.fillStyle = port.sky;
    ctx.fillRect(x, y, w, h * 0.62);
    circ(ctx, x + w - 52, y + 34, 24, '#ffdf9e');
    poly(ctx, [[x, y + h * 0.62], [x, y + 44], [x + 110, y + 30], [x + 190, y + h * 0.62]], 'rgba(13,70,83,0.55)');
    ctx.fillStyle = port.water;
    ctx.fillRect(x, y + h * 0.62, w, h * 0.38);
    poly(ctx, [[x + 96, y + h * 0.62], [x + 188, y + h * 0.62], [x + 226, y + h], [x + 58, y + h]],
      'rgba(255,223,158,0.3)');
    landmark(ctx, LANDMARKS[index % LANDMARKS.length], x + 142, y + 62, 50);
    poly(ctx, [[x, y + h], [x, y + h - 20], [x + w, y + h - 20], [x + w, y + h]], port.dock);
    ctx.restore();
    strokeRR(ctx, x, y, w, h, 14, selected ? GOLD : 'rgba(23,50,59,0.35)', selected ? 6 : 2);
    pill(ctx, x + w / 2, y + h - 17, 252, 30, 'rgba(13,42,52,0.92)', selected ? GOLD : null);
    txt(ctx, port.name.toUpperCase() + ' · ' + captains + ' CAPTAINS', x + w / 2, y + h - 16, 16, CREAM, 'center', 800);
  }

  function drawAtlas(ctx, state) {
    var catalogueTotals = data().catalogue();
    var selectedPort = portOf(state);
    ctx.fillStyle = '#0f3d4c';
    ctx.fillRect(0, 64, W, 700);
    txt(ctx, 'BACKWATER DUEL', 640, 104, 54, CREAM, 'center', 900);
    txt(ctx, catalogueTotals.duels + ' DUELS', 640, 142, 34, GOLD, 'center', 900);
    txt(ctx, catalogueTotals.ports + ' ports × ' + catalogueTotals.captains + ' captains × ' + catalogueTotals.stakes + ' stakes',
      640, 172, 22, 'rgba(255,244,220,0.9)', 'center', 700);
    shadow(ctx, 24, 198, 1232, 554, 20);
    fillRR(ctx, 24, 198, 1232, 554, 20, CREAM);
    strokeRR(ctx, 24, 198, 1232, 554, 20, GOLD_DARK, 4);
    var allPorts = data().PORTS;
    for (var i = 0; i < allPorts.length; i++) {
      var x = 40 + (i % 4) * 304;
      var y = 208 + Math.floor(i / 4) * 152;
      portScene(ctx, allPorts[i], i, x, y, allPorts[i] === selectedPort, catalogueTotals.captains);
    }
    /* twelve captains, two calm columns */
    var allCaptains = data().CAPTAINS;
    for (var c = 0; c < allCaptains.length; c++) {
      var columnX = c < 6 ? 64 : 664;
      var captainY = 526 + (c % 6) * 28;
      circ(ctx, columnX + 10, captainY, 10, allCaptains[c].color);
      ring(ctx, columnX + 10, captainY, 10, 'rgba(23,50,59,0.4)', 2);
      txt(ctx, allCaptains[c].name, columnX + 34, captainY, 19, INK, 'left', 800);
      txt(ctx, clip(allCaptains[c].trait, 30), columnX + 250, captainY, 16, '#5c4a35', 'left', 600);
    }
    pill(ctx, 640, 714, 980, 40, TEAL_DARK, GOLD);
    txt(ctx, catalogueTotals.ports + ' PORTS × ' + catalogueTotals.captains + ' CAPTAINS × ' + catalogueTotals.stakes + ' STAKES = ' +
      catalogueTotals.duels + ' DUELS · ' + catalogueTotals.cardKinds + ' CARD KINDS · ' +
      catalogueTotals.duels + '/' + catalogueTotals.duels + ' PROVEN WINNABLE', 640, 715, 19, CREAM, 'center', 800);
  }

  /* ---------- result ---------- */

  function ledgerPill(ctx, cx, label, value) {
    pill(ctx, cx, 548, 176, 44, 'rgba(13,42,52,0.92)', GOLD);
    txt(ctx, label, cx, 537, 13, GOLD, 'center', 800);
    txt(ctx, clip(value, 18), cx, 558, 18, CREAM, 'center', 900);
  }

  function drawResult(ctx, state) {
    var port = portOf(state);
    var rival = captainOf(state);
    var stake = stakeOf(state);
    drawSkyAndRiver(ctx, port);
    drawBoat(ctx, port, { noLantern: true, calm: true });
    drawTable(ctx);
    drawCaptain(ctx, 150, true, 'YOU · CAPTAIN');
    drawCaptain(ctx, 1130, false, rival.name.toUpperCase());
    var playerWon = !!state.won;
    txt(ctx, playerWon ? 'VICTORY' : 'DEFEAT', 300, 128, 64, playerWon ? GOLD : '#ff9d8a', 'center', 900);
    txt(ctx, playerWon ? 'DEFEAT · RIVAL ' + (state.rivalScore || 0) : 'VICTORY · RIVAL ' + (state.rivalScore || 0),
      980, 128, 34, CREAM, 'center', 900);
    /* before / after panel with the returned card sailing home */
    var returnedRaw = (state.returned && state.returned[0]) || null;
    var returnedCard = null;
    if (typeof returnedRaw === 'string') {
      var bits = returnedRaw.split('-');
      returnedCard = { suit: bits[0], value: parseInt(bits[1], 10) || 0,
        cost: parseInt(bits[1], 10) || 0, kind: returnedRaw };
    } else returnedCard = raw;
    var scoreGain = returnedCard ? returnedCard.value * stake.mult + (state.bestCombo || 0) : (state.bestCombo || 0);
    var scoreBefore = (state.score || 0) - scoreGain;
    shadow(ctx, 310, 216, 660, 300, 20);
    fillRR(ctx, 310, 216, 660, 300, 20, CREAM);
    strokeRR(ctx, 310, 216, 660, 300, 20, GOLD_DARK, 4);
    txt(ctx, 'BEFORE', 430, 252, 20, '#5c4a35', 'center', 800);
    txt(ctx, scoreBefore, 430, 312, 64, INK, 'center', 900);
    txt(ctx, 'AFTER', 850, 252, 20, '#5c4a35', 'center', 800);
    txt(ctx, state.score || 0, 850, 312, 64, '#1e7a5c', 'center', 900);
    txt(ctx, '+' + scoreGain, 850, 362, 26, GOLD_DARK, 'center', 900);
    if (returnedCard) {
      drawCard(ctx, returnedCard, 580, 240, 120, 154, { glow: true, angle: -0.06 });
      goldArrow(ctx, 500, 428, 780, 428);
      var suit = suitOf(returnedCard);
      txt(ctx, 'YOUR THROWN ' + String(returnedCard.kind).toUpperCase() + ' CAME BACK',
        640, 452, 26, BURGUNDY, 'center', 900);
    } else {
      txt(ctx, 'NO THROWN CARD CAME BACK', 640, 420, 26, BURGUNDY, 'center', 900);
    }
    txt(ctx, 'swing = ' + (returnedCard ? returnedCard.value : 0) + ' × ' + stake.mult +
      ' stake + ' + (state.bestCombo || 0) + ' best combo', 640, 488, 18, '#5c4a35', 'center', 700);
    ledgerPill(ctx, 190, 'LIFE', (state.life || 0) + ' vs ' + (state.rivalLife || 0));
    ledgerPill(ctx, 380, 'ROUNDS', (state.round || 10) + ' / 10');
    ledgerPill(ctx, 570, 'PORT', port.name);
    ledgerPill(ctx, 760, 'CAPTAIN', rival.name);
    ledgerPill(ctx, 950, 'STAKE', stake.name + ' ×' + stake.mult);
    ledgerPill(ctx, 1120, 'BEST COMBO', state.bestCombo || 0);
    shadow(ctx, 490, 628, 300, 56, 16);
    fillRR(ctx, 490, 628, 300, 56, 16, '#1e7a5c');
    strokeRR(ctx, 490, 628, 300, 56, 16, CREAM, 3);
    txt(ctx, 'DUEL AGAIN', 640, 657, 28, PAPER, 'center', 900);
  }

  /* ---------- title ---------- */

  function drawTitle(ctx, state, ui) {
    var port = portOf(state);
    var rival = captainOf(state);
    drawSkyAndRiver(ctx, port);
    drawBoat(ctx, port);
    drawTable(ctx);
    drawCaptain(ctx, 150, true, 'YOU · CAPTAIN');
    drawCaptain(ctx, 1130, false, rival.name.toUpperCase());
    txt(ctx, 'BACKWATER DUEL', 640, 138, 76, CREAM, 'center', 900);
    txt(ctx, 'Throw a card away and it sails straight to your rival.',
      640, 190, 25, '#ffdf9e', 'center', 700);
    var suits = data().SUITS;
    var sampleCards = [
      { suit: suits[0].id, value: 9, cost: 2, kind: '' },
      { suit: suits[1 % suits.length].id, value: 7, cost: 1, kind: '' },
      { suit: suits[3 % suits.length].id, value: 10, cost: 3, kind: '' }
    ];
    for (var i = 0; i < 3; i++) {
      drawCard(ctx, sampleCards[i], 430 + i * 150, 330, 120, 154,
        { angle: (i - 1) * 0.07, glow: i === 1 });
    }
    goldArrow(ctx, 800, 400, 950, 470);
    var b = layout.start;
    shadow(ctx, b.x, b.y, b.w, b.h, 16);
    fillRR(ctx, b.x, b.y, b.w, b.h, 16, '#1e7a5c');
    strokeRR(ctx, b.x, b.y, b.w, b.h, 16, CREAM, 3);
    txt(ctx, 'START DUEL', b.x + b.w / 2, b.y + b.h / 2 + 1, 32, PAPER, 'center', 900);
    txt(ctx, 'Pick a card · PLAY it, THROW it to your rival, or HOLD a combo · 10 rounds',
      640, 662, 21, CREAM, 'center', 700);
    if (ui.verifyText) {
      pill(ctx, 640, 706, Math.min(980, ui.verifyText.length * 11 + 60), 40, 'rgba(13,42,52,0.92)', GOLD);
      txt(ctx, ui.verifyText, 640, 707, 20, GOLD, 'center', 800);
    }
  }

  /* ---------- entry point ---------- */

  function draw(ctx, state, view, ui) {
    ui = ui || {};
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    if (view === 'atlas') drawAtlas(ctx, state);
    else if (view === 'result') drawResult(ctx, state);
    else if (view === 'title') drawTitle(ctx, state, ui);
    else if (view === 'plan') {
      drawDuelScene(ctx, state, ui, true);
      drawPlanPanel(ctx, state, ui);
    } else {
      drawDuelScene(ctx, state, ui, false);
    }
    drawBanner(ctx);
    drawFooter(ctx, view);
    if (ui.anim && ui.anim.card) {
      drawCard(ctx, ui.anim.card, ui.anim.x - 48, ui.anim.y - 67, 96, 134,
        { glow: true, angle: -0.08 });
    }
    if (ui.paused) {
      ctx.fillStyle = 'rgba(10,30,38,0.72)';
      ctx.fillRect(0, 0, W, H);
      txt(ctx, 'PAUSED', 640, 380, 84, CREAM, 'center', 900);
      txt(ctx, 'The river waits for you.', 640, 442, 26, '#ffdf9e', 'center', 700);
    }
    ctx.restore();
  }

  root.BD_RENDER = { draw: draw, layout: layout };
})();
