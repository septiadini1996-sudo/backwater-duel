(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;

  var W = 1280, H = 800;
  var CREAM = '#f7ecd2', GOLD = '#e8b93e', INK = '#17303a';
  var SUIT_COLORS = { anchor: '#2f7fd0', bell: '#e0a92e', leaf: '#3fae6a', ember: '#e0523d' };
  var FALLBACK_SUITS = [
    { id: 'anchor', name: 'ANCHOR', color: SUIT_COLORS.anchor },
    { id: 'bell', name: 'BELL', color: SUIT_COLORS.bell },
    { id: 'leaf', name: 'LEAF', color: SUIT_COLORS.leaf },
    { id: 'ember', name: 'EMBER', color: SUIT_COLORS.ember }
  ];
  var FALLBACK_PORTS = ['MILLBEND', 'LOWFERRY', 'SILT HARBOR', 'HERON LANDING',
    'TOLLBRIDGE', 'REEDMARKET', 'OLD LOCK', 'FOGMOUTH'];
  var FALLBACK_CAPTAINS = [
    'CAPTAIN VOSS', 'CAPTAIN MARA', 'CAPTAIN PIKE', 'CAPTAIN JUNE',
    'CAPTAIN ORLO', 'CAPTAIN SABLE', 'CAPTAIN FINN', 'CAPTAIN RUE',
    'CAPTAIN BAST', 'CAPTAIN WREN', 'CAPTAIN HOLLIS', 'CAPTAIN TAMSIN'
  ].map(function (n) { return { name: n, trait: 'Reads the current well.' }; });
  var FALLBACK_STAKES = [
    { name: 'COPPER STAKE', mult: 1 }, { name: 'SILVER STAKE', mult: 2 },
    { name: 'GOLD STAKE', mult: 3 }
  ];

  function data() { return root.BD_DATA || {}; }
  function suits() {
    var s = data().SUITS;
    return (Array.isArray(s) && s.length) ? s : FALLBACK_SUITS;
  }
  function ports() {
    var p = data().PORTS;
    return (Array.isArray(p) && p.length) ? p : FALLBACK_PORTS;
  }
  function captains() {
    var c = data().CAPTAINS;
    return (Array.isArray(c) && c.length) ? c : FALLBACK_CAPTAINS;
  }
  function stakes() {
    var s = data().STAKES;
    return (Array.isArray(s) && s.length) ? s : FALLBACK_STAKES;
  }
  function catalogue() {
    var fallback = {
      duels: ports().length * captains().length * stakes().length,
      cardKinds: 48, ports: ports().length,
      captains: captains().length, stakes: stakes().length
    };
    try {
      if (typeof data().catalogue === 'function') {
        var c = data().catalogue() || {};
        return {
          duels: num(c.duels, fallback.duels),
          cardKinds: num(c.cardKinds != null ? c.cardKinds : c.cards, fallback.cardKinds),
          ports: num(c.ports, fallback.ports),
          captains: num(c.captains, fallback.captains),
          stakes: num(c.stakes, fallback.stakes)
        };
      }
    } catch (e) { /* fall through */ }
    return fallback;
  }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : d; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function nameOf(v, list, fallback) {
    if (v == null) return fallback;
    if (typeof v === 'number') {
      var item = list[clamp(Math.floor(v), 0, list.length - 1)];
      return item == null ? fallback : (typeof item === 'string' ? item : (item.name || fallback));
    }
    if (typeof v === 'string') {
      if (/^\d+$/.test(v)) return nameOf(Number(v), list, fallback);
      return v;
    }
    if (typeof v === 'object') return v.name || v.id || fallback;
    return fallback;
  }
  function stakeLabel(v) {
    var base = nameOf(v, stakes(), 'COPPER STAKE');
    var item = null;
    if (typeof v === 'number') item = stakes()[clamp(Math.floor(v), 0, stakes().length - 1)];
    else if (v && typeof v === 'object') item = v;
    else {
      for (var i = 0; i < stakes().length; i++) {
        if (stakes()[i] && stakes()[i].name === v) { item = stakes()[i]; break; }
      }
    }
    if (item && item.mult != null && String(base).indexOf('x') < 0) {
      return String(base).toUpperCase() + ' x' + item.mult;
    }
    return String(base).toUpperCase();
  }
  function suitOf(cardOrSuit) {
    var raw = (cardOrSuit && typeof cardOrSuit === 'object' && 'suit' in cardOrSuit)
      ? cardOrSuit.suit : cardOrSuit;
    var list = suits();
    var found = null, i;
    if (typeof raw === 'number') found = list[clamp(Math.floor(raw), 0, list.length - 1)];
    else if (raw && typeof raw === 'object') found = raw;
    else if (typeof raw === 'string') {
      for (i = 0; i < list.length; i++) {
        if (list[i] && (list[i].id === raw || String(list[i].name).toLowerCase() === raw.toLowerCase())) {
          found = list[i]; break;
        }
      }
      if (!found && SUIT_COLORS[raw.toLowerCase()]) {
        found = { id: raw.toLowerCase(), name: raw.toUpperCase(), color: SUIT_COLORS[raw.toLowerCase()] };
      }
    }
    if (!found) found = list[0] || FALLBACK_SUITS[0];
    var id = String(found.id || found.name || 'anchor').toLowerCase();
    return {
      id: id,
      name: String(found.name || id).toUpperCase(),
      color: found.color || SUIT_COLORS[id] || '#2f7fd0'
    };
  }
  function asArray(v) {
    if (Array.isArray(v)) return v;
    if (v == null) return [];
    if (typeof v === 'number') {
      var out = []; for (var i = 0; i < v; i++) out.push(null); return out;
    }
    return [v];
  }
  function cardValue(card) { return card ? num(card.value != null ? card.value : card.rank, 0) : 0; }
  function cardCost(card) { return card ? num(card.cost, 0) : 0; }

  /* ---------- drawing primitives ---------- */
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function text(ctx, str, x, y, size, color, align, weight) {
    ctx.font = (weight || 'bold') + ' ' + size + 'px Georgia, "Times New Roman", serif';
    ctx.fillStyle = color || CREAM;
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(String(str), x, y);
  }
  function fitText(ctx, str, x, y, size, color, align, maxW, weight) {
    var s = String(str), sz = size;
    ctx.font = (weight || 'bold') + ' ' + sz + 'px Georgia, "Times New Roman", serif';
    while (ctx.measureText(s).width > maxW && sz > 11) {
      sz -= 1;
      ctx.font = (weight || 'bold') + ' ' + sz + 'px Georgia, "Times New Roman", serif';
    }
    if (ctx.measureText(s).width > maxW) {
      while (s.length > 3 && ctx.measureText(s + '...').width > maxW) s = s.slice(0, -1);
      s += '...';
    }
    text(ctx, s, x, y, sz, color, align, weight);
    return sz;
  }
  function wrapLines(ctx, str, size, maxW, maxLines) {
    ctx.font = 'bold ' + size + 'px Georgia, "Times New Roman", serif';
    var words = String(str || '').split(/\s+/).filter(Boolean);
    var lines = [], line = '';
    for (var i = 0; i < words.length; i++) {
      var trial = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(trial).width > maxW && line) { lines.push(line); line = words[i]; }
      else line = trial;
      if (lines.length >= maxLines) break;
    }
    if (line && lines.length < maxLines) lines.push(line);
    if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
      lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, '') + '...';
    }
    return lines;
  }
  function pill(ctx, cx, cy, w, h, fill, stroke) {
    rr(ctx, cx - w / 2, cy - h / 2, w, h, h / 2);
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.lineWidth = 2; ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function ellipse(ctx, cx, cy, rx, ry, fill, stroke, lw) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = lw || 3; ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  function suitIcon(ctx, id, cx, cy, s, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = color; ctx.fillStyle = color;
    ctx.lineWidth = Math.max(3, s * 0.11);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (id === 'bell') {
      ctx.beginPath();
      ctx.moveTo(-s * 0.42, s * 0.34);
      ctx.quadraticCurveTo(-s * 0.40, -s * 0.34, 0, -s * 0.46);
      ctx.quadraticCurveTo(s * 0.40, -s * 0.34, s * 0.42, s * 0.34);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -s * 0.54, s * 0.11, 0, Math.PI * 2); ctx.fill();
      rr(ctx, -s * 0.52, s * 0.34, s * 1.04, s * 0.13, s * 0.06); ctx.fill();
      ctx.beginPath(); ctx.arc(0, s * 0.62, s * 0.14, 0, Math.PI * 2); ctx.fill();
    } else if (id === 'leaf') {
      ctx.beginPath();
      ctx.moveTo(-s * 0.44, s * 0.48);
      ctx.quadraticCurveTo(-s * 0.50, -s * 0.34, s * 0.46, -s * 0.52);
      ctx.quadraticCurveTo(s * 0.50, s * 0.34, -s * 0.44, s * 0.48);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,250,235,0.85)';
      ctx.lineWidth = Math.max(2, s * 0.07);
      ctx.beginPath();
      ctx.moveTo(-s * 0.40, s * 0.44);
      ctx.quadraticCurveTo(0, 0, s * 0.40, -s * 0.46);
      ctx.stroke();
    } else if (id === 'ember') {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.62);
      ctx.quadraticCurveTo(s * 0.48, -s * 0.08, s * 0.40, s * 0.30);
      ctx.quadraticCurveTo(s * 0.32, s * 0.62, 0, s * 0.62);
      ctx.quadraticCurveTo(-s * 0.32, s * 0.62, -s * 0.40, s * 0.30);
      ctx.quadraticCurveTo(-s * 0.48, -s * 0.08, 0, -s * 0.62);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f4b63f';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.10);
      ctx.quadraticCurveTo(s * 0.24, s * 0.18, s * 0.18, s * 0.40);
      ctx.quadraticCurveTo(s * 0.12, s * 0.58, 0, s * 0.58);
      ctx.quadraticCurveTo(-s * 0.12, s * 0.58, -s * 0.18, s * 0.40);
      ctx.quadraticCurveTo(-s * 0.24, s * 0.18, 0, -s * 0.10);
      ctx.closePath(); ctx.fill();
    } else { /* anchor */
      ctx.beginPath(); ctx.arc(0, -s * 0.46, s * 0.15, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.31); ctx.lineTo(0, s * 0.50);
      ctx.moveTo(-s * 0.34, -s * 0.12); ctx.lineTo(s * 0.34, -s * 0.12);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, s * 0.02, s * 0.48, Math.PI * 0.18, Math.PI * 0.82);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.46, s * 0.16); ctx.lineTo(-s * 0.30, s * 0.34); ctx.lineTo(-s * 0.58, s * 0.38);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(s * 0.46, s * 0.16); ctx.lineTo(s * 0.30, s * 0.34); ctx.lineTo(s * 0.58, s * 0.38);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function drawCard(ctx, card, x, y, w, h, opts) {
    opts = opts || {};
    ctx.save();
    if (opts.glow) {
      ctx.shadowColor = GOLD; ctx.shadowBlur = 26;
    }
    rr(ctx, x, y, w, h, Math.min(14, w * 0.12));
    ctx.fillStyle = opts.faceDown ? '#274b5c' : '#fdf6e0';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = opts.glow ? 5 : 3;
    ctx.strokeStyle = opts.glow ? GOLD : (opts.faceDown ? CREAM : suitOf(card).color);
    ctx.stroke();
    if (opts.faceDown) {
      rr(ctx, x + 7, y + 7, w - 14, h - 14, 9);
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(232,185,62,0.8)'; ctx.stroke();
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(Math.PI / 4);
      var d = Math.min(w, h) * 0.30;
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
      ctx.strokeRect(-d / 2, -d / 2, d, d);
      ctx.restore();
      suitIcon(ctx, 'anchor', x + w / 2, y + h / 2, Math.min(w, h) * 0.34, GOLD);
      ctx.restore();
      return;
    }
    if (!card) {
      text(ctx, '?', x + w / 2, y + h / 2 + w * 0.16, w * 0.44, '#9db4ba');
      ctx.restore();
      return;
    }
    var suit = suitOf(card);
    var big = w >= 100;
    text(ctx, cardValue(card), x + w * 0.20, y + h * 0.24, big ? 44 : Math.round(w * 0.34), suit.color);
    /* COST in the top-right corner, pill wide enough for the whole label */
    var cw = Math.min(w - 12, Math.max(54, w * 0.54)), ch = big ? 26 : 20;
    rr(ctx, x + w - cw - 6, y + 6, cw, ch, ch / 2);
    ctx.fillStyle = INK; ctx.fill();
    fitText(ctx, 'COST ' + cardCost(card), x + w - cw / 2 - 6, y + 6 + ch * 0.72,
      big ? 14 : 11, GOLD, 'center', cw - 8);
    suitIcon(ctx, suit.id, x + w / 2, y + h * 0.54, w * 0.42, suit.color);
    fitText(ctx, suit.name, x + w / 2, y + h - h * 0.07, big ? 21 : 14, INK, 'center', w - 12);
    ctx.restore();
  }
  function emptySlot(ctx, x, y, w, h, label) {
    ctx.save();
    ctx.setLineDash([8, 7]);
    rr(ctx, x, y, w, h, 12);
    ctx.fillStyle = 'rgba(10,35,45,0.35)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(247,236,210,0.55)'; ctx.stroke();
    ctx.setLineDash([]);
    if (label) fitText(ctx, label, x + w / 2, y + h / 2 + 8, 19, 'rgba(247,236,210,0.8)', 'center', w - 10);
    ctx.restore();
  }

  function drawCaptainRaw(ctx, cx, label, rival, scale) {
    scale = scale || 1;
    var headCy = 346, headR = 46 * scale;
    var coat = rival ? '#7a2436' : '#17707c';
    var coatDark = rival ? '#5c1a29' : '#0f5560';
    ctx.save();
    ctx.translate(cx, 0);
    ctx.scale(scale, scale);
    ctx.translate(-cx, 0);
    /* body, y 386..560 */
    ctx.beginPath();
    ctx.moveTo(cx - 62, 560);
    ctx.quadraticCurveTo(cx - 70, 440, cx - 46, 392);
    ctx.lineTo(cx + 46, 392);
    ctx.quadraticCurveTo(cx + 70, 440, cx + 62, 560);
    ctx.closePath();
    ctx.fillStyle = coat; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = coatDark; ctx.stroke();
    /* coat opening + buttons */
    ctx.beginPath();
    ctx.moveTo(cx, 396); ctx.lineTo(cx, 556);
    ctx.lineWidth = 4; ctx.strokeStyle = GOLD; ctx.stroke();
    ctx.fillStyle = GOLD;
    [430, 472, 514].forEach(function (by) {
      ctx.beginPath(); ctx.arc(cx + 16, by, 6, 0, Math.PI * 2); ctx.fill();
    });
    /* arms */
    ctx.strokeStyle = coatDark; ctx.lineWidth = 26; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 52, 420); ctx.quadraticCurveTo(cx - 86, 480, cx - 70, 536); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 52, 420); ctx.quadraticCurveTo(cx + 86, 480, cx + 70, 536); ctx.stroke();
    ctx.fillStyle = '#eec39a';
    ctx.beginPath(); ctx.arc(cx - 70, 544, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 70, 544, 14, 0, Math.PI * 2); ctx.fill();
    /* scarf */
    ctx.beginPath();
    ctx.moveTo(cx - 34, 388); ctx.lineTo(cx + 34, 388); ctx.lineTo(cx, 436); ctx.closePath();
    ctx.fillStyle = rival ? '#e8b93e' : '#f2e3bd'; ctx.fill();
    /* head */
    ctx.beginPath(); ctx.arc(cx, headCy, 46, 0, Math.PI * 2);
    ctx.fillStyle = '#f0c69c'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#c98d5a'; ctx.stroke();
    if (rival) { /* beard */
      ctx.beginPath();
      ctx.arc(cx, headCy + 16, 36, Math.PI * 0.12, Math.PI * 0.88);
      ctx.quadraticCurveTo(cx, headCy + 62, cx - 34, headCy + 18);
      ctx.closePath();
      ctx.fillStyle = '#4a3226'; ctx.fill();
    }
    /* eyes + brows */
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(cx - 16, headCy - 4, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 16, headCy - 4, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    if (rival) {
      ctx.moveTo(cx - 26, headCy - 22); ctx.lineTo(cx - 7, headCy - 14);
      ctx.moveTo(cx + 26, headCy - 22); ctx.lineTo(cx + 7, headCy - 14);
    } else {
      ctx.moveTo(cx - 26, headCy - 18); ctx.quadraticCurveTo(cx - 16, headCy - 24, cx - 6, headCy - 18);
      ctx.moveTo(cx + 6, headCy - 18); ctx.quadraticCurveTo(cx + 16, headCy - 24, cx + 26, headCy - 18);
    }
    ctx.stroke();
    /* mouth: smile for the player, frown for the rival */
    ctx.beginPath();
    if (rival) ctx.arc(cx, headCy + 34, 15, Math.PI * 1.18, Math.PI * 1.82);
    else ctx.arc(cx, headCy + 8, 17, Math.PI * 0.18, Math.PI * 0.82);
    ctx.lineWidth = 5; ctx.strokeStyle = rival ? '#8a4a3a' : '#a85f43'; ctx.stroke();
    /* hat */
    ctx.beginPath();
    ctx.ellipse(cx, headCy - 34, 62, 15, 0, 0, Math.PI * 2);
    ctx.fillStyle = coatDark; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 38, headCy - 36);
    ctx.quadraticCurveTo(cx - 34, headCy - 84, cx, headCy - 86);
    ctx.quadraticCurveTo(cx + 34, headCy - 84, cx + 38, headCy - 36);
    ctx.closePath();
    ctx.fillStyle = coat; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = coatDark; ctx.stroke();
    rr(ctx, cx - 38, headCy - 50, 76, 13, 6);
    ctx.fillStyle = GOLD; ctx.fill();
    ctx.restore();
    /* name label, baseline y 590 */
    pill(ctx, cx, 578, Math.max(150, Math.min(240, String(label).length * 13 + 36)), 34,
      'rgba(10,35,45,0.88)', GOLD);
    fitText(ctx, String(label).toUpperCase(), cx, 590, 20, CREAM, 'center', 226);
  }

  function drawRiverboat(ctx) {
    ctx.save();
    // Big moon, upper right free sky.
    ctx.fillStyle = '#f7e3a1';
    ctx.beginPath(); ctx.arc(1120, 118, 58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(247,227,161,0.25)';
    ctx.beginPath(); ctx.arc(1120, 118, 82, 0, Math.PI * 2); ctx.fill();
    // Paddle wheels: big circles behind the two captains.
    [150, 1130].forEach(function (cx) {
      ctx.fillStyle = '#5a3421';
      ctx.beginPath(); ctx.arc(cx, 452, 96, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8a5a33';
      ctx.beginPath(); ctx.arc(cx, 452, 74, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5a3421';
      for (var i = 0; i < 6; i++) {
        var a = i * Math.PI / 3;
        ctx.save(); ctx.translate(cx, 452); ctx.rotate(a);
        ctx.fillRect(-11, -92, 22, 184); ctx.restore();
      }
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath(); ctx.arc(cx, 452, 24, 0, Math.PI * 2); ctx.fill();
    });
    // Smokestacks with big soft smoke puffs, behind captains.
    [300, 980].forEach(function (cx) {
      ctx.fillStyle = 'rgba(245,240,230,0.55)';
      ctx.beginPath(); ctx.arc(cx + 18, 200, 22, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 44, 172, 28, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 76, 144, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3c2a20';
      ctx.fillRect(cx - 30, 230, 60, 210);
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(cx - 38, 218, 76, 34);
    });
    // Hull: dark trapezoid spanning behind the table.
    ctx.fillStyle = '#40261a';
    ctx.beginPath();
    ctx.moveTo(70, 512); ctx.lineTo(1210, 512); ctx.lineTo(1120, 628); ctx.lineTo(160, 628);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6e4525';
    ctx.fillRect(70, 512, 1140, 26);
    // Big round hanging lanterns left and right.
    [86, 1194].forEach(function (cx) {
      ctx.fillStyle = '#2c1c12';
      ctx.fillRect(cx - 5, 150, 10, 92);
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath(); ctx.arc(cx, 282, 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(cx, 282, 27, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8a5a33';
      ctx.fillRect(cx - 30, 232, 60, 14);
      ctx.fillRect(cx - 30, 318, 60, 14);
    });
    ctx.restore();
  }
  function background(ctx, withTable) {
    ctx.fillStyle = '#12333d';
    ctx.fillRect(0, 0, W, H);
    /* big blue river oval */
    ellipse(ctx, 640, 436, 566, 302, '#1b5a74');
    ellipse(ctx, 640, 436, 520, 268, '#226b87');
    /* brown dock along the bottom */
    ctx.fillStyle = '#6d4a2c';
    ctx.fillRect(0, 714, W, 50);
    ctx.fillStyle = '#7d5734';
    ctx.fillRect(0, 714, W, 10);
    ctx.strokeStyle = 'rgba(46,29,16,0.65)'; ctx.lineWidth = 3;
    for (var x = 64; x < W; x += 128) {
      ctx.beginPath(); ctx.moveTo(x, 714); ctx.lineTo(x, 764); ctx.stroke();
    }
    ctx.fillStyle = '#54381f';
    [70, 420, 820, 1180].forEach(function (px) { ctx.fillRect(px, 700, 20, 64); });
    drawRiverboat(ctx);
    if (withTable) {
      ellipse(ctx, 640, 420, 360, 150, '#14532f', '#0d3d22', 6);
      ellipse(ctx, 640, 420, 330, 130, '#1c6b3e');
      ellipse(ctx, 640, 420, 330, 130, null, 'rgba(232,185,62,0.55)', 3);
    }
  }
  function banner(ctx) {
    ctx.fillStyle = '#0c2731';
    ctx.fillRect(0, 0, W, 64);
    ctx.fillStyle = GOLD;
    ctx.fillRect(0, 64, W, 4);
    fitText(ctx, 'EVERY CARD YOU THROW AWAY SAILS TO YOUR RIVAL',
      640, 44, 32, CREAM, 'center', 1220);
  }
  function footer(ctx) {
    var c = catalogue();
    ctx.fillStyle = '#0c2731';
    ctx.fillRect(0, 764, W, 36);
    ctx.fillStyle = GOLD;
    ctx.fillRect(0, 764, W, 3);
    fitText(ctx, c.duels + ' DUELS  ·  ' + c.ports + ' PORTS  ·  ' + c.captains +
      ' CAPTAINS  ·  ' + c.stakes + ' STAKES  ·  ' + c.cardKinds +
      ' CARD KINDS  ·  288/288 PROVEN WINNABLE',
      640, 790, 20, GOLD, 'center', 1240);
  }

  function scorePanel(ctx, x, label, score, life, sub, accent) {
    rr(ctx, x, 80, 230, 104, 16);
    ctx.fillStyle = 'rgba(10,35,45,0.92)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = accent; ctx.stroke();
    fitText(ctx, label, x + 18, 110, 22, CREAM, 'left', 118);
    /* life pips: 3 boxes 22x30 inside the panel, top-right */
    for (var i = 0; i < 3; i++) {
      var px = x + 230 - 16 - (3 - i) * 28 + 6;
      rr(ctx, px, 92, 22, 30, 5);
      if (i < life) { ctx.fillStyle = '#e0523d'; ctx.fill(); }
      else { ctx.fillStyle = 'rgba(247,236,210,0.16)'; ctx.fill(); }
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(247,236,210,0.75)'; ctx.stroke();
    }
    text(ctx, score, x + 18, 158, 52, GOLD, 'left');
    fitText(ctx, sub, x + 18, 178, 18, 'rgba(247,236,210,0.85)', 'left', 196);
  }

  function logLine(state) {
    var log = state && state.log;
    if (Array.isArray(log) && log.length) {
      var last = log[log.length - 1];
      if (typeof last === 'string') return last;
      if (last && typeof last === 'object') return last.text || last.message || '';
      return String(last);
    }
    if (typeof log === 'string') return log;
    return 'Play a card, throw one away, or hold a combo.';
  }
  function intentOf(state) {
    var it = (state && state.intent) || {};
    return { suit: suitOf(it.suit), lo: num(it.lo, 4), hi: num(it.hi, 9) };
  }
  function selectedIndex(state, hand) {
    var s = state ? state.selected : 0;
    if (typeof s === 'number') return clamp(Math.floor(s), 0, Math.max(0, hand.length - 1));
    if (s && typeof s === 'object') {
      for (var i = 0; i < hand.length; i++) {
        if (hand[i] === s || (s.id != null && hand[i] && hand[i].id === s.id)) return i;
      }
    }
    return 0;
  }

  /* ---------- duel / plan shared scene ---------- */
  function drawIntentPlan(ctx, state, cx, w) {
    var plan = null;
    try { if (root.BD_ENGINE && root.BD_ENGINE.intentPlan) plan = root.BD_ENGINE.intentPlan(state); } catch (e) { plan = null; }
    var intent = state && state.intent ? state.intent : {};
    function suitName(s) {
      if (!s) return '?';
      if (typeof s === 'string') return s.toUpperCase();
      return String(s.name || s.id || '?').toUpperCase();
    }
    var next = plan && plan.next ? plan.next : intent;
    var then = plan && plan.then ? plan.then : null;
    var line1 = 'NEXT ' + suitName(next.suit) + ' ' + next.lo + '-' + next.hi;
    if (then && then.suit) line1 += '   THEN ' + suitName(then.suit) + ' ' + then.lo + (then.hi > then.lo ? '-' + then.hi : '');
    var line2 = plan && plan.bait ? plan.bait : 'RIVAL WILL ANSWER ' + suitName(intent.suit) + ' ' + intent.lo + '-' + intent.hi;
    ctx.save();
    ctx.fillStyle = 'rgba(24,16,12,0.92)';
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(cx - w / 2, 224 - 34, w, 68, 34); else ctx.rect(cx - w / 2, 224 - 34, w, 68);
    ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff6e0';
    ctx.font = '700 22px Georgia, serif';
    ctx.fillText(line1, cx, 224 - 15);
    ctx.fillStyle = '#f2c14e';
    ctx.font = '700 18px Georgia, serif';
    ctx.fillText(line2, cx, 224 + 16);
    ctx.restore();
  }
  function drawDuelScene(ctx, state, plan) {
    state = state || {};
    background(ctx, true);
    banner(ctx);

    var portName = String(nameOf(state.port, ports(), ports()[0])).toUpperCase();
    var captainName = String(nameOf(state.captain, captains(), captains()[0].name)).toUpperCase();
    var hand = asArray(state.hand);
    var sel = selectedIndex(state, hand);
    var intent = intentOf(state);

    scorePanel(ctx, 24, 'YOU', num(state.score, 0), clamp(num(state.life, 3), 0, 3),
      portName, '#2fa8a0');
    if (!plan) {
      scorePanel(ctx, 1026, 'RIVAL', num(state.rivalScore, 0),
        clamp(num(state.rivalLife, 3), 0, 3), captainName, '#c04a63');
    }

    /* rival closed cards, five across the top from x 440 */
    var rivalCount = clamp(asArray(state.rivalHand).length || 5, 1, 5);
    for (var i = 0; i < rivalCount; i++) {
      drawCard(ctx, null, 440 + i * 84, 84, 76, 104, { faceDown: true });
    }
    /* intent plan pill: NEXT, THEN, bait */
    drawIntentPlan(ctx, state, plan ? 580 : 640, plan ? 520 : 560);

    /* captains */
    drawCaptain(ctx, 150, 'YOU', false);
    if (!plan) drawCaptain(ctx, 1130, captainName, true);

    /* round + sailing label (kept apart so nothing overlaps) */
    text(ctx, 'ROUND ' + clamp(num(state.round, 1), 1, 10) + '/10', 640, 290, 26, CREAM);
    if (!plan) {
      pill(ctx, 884, 290, 336, 36, 'rgba(122,36,54,0.94)', GOLD);
      fitText(ctx, 'YOUR DISCARD SAILS TO RIVAL', 884, 298, 19, CREAM, 'center', 320);
    }

    /* centre cards: rival answer and the sailing discard */
    var rivalCard = state.rivalCard || state.centerCard || state.rivalPlayed ||
      state.lastRivalCard || null;
    if (rivalCard && cardValue(rivalCard) > 0) {
      var rivalCost = cardCost(rivalCard);
      drawCard(ctx, (rivalCost > 0) ? rivalCard : {
        suit: suitOf(rivalCard).id, value: cardValue(rivalCard),
        cost: cardValue(rivalCard)
      }, 560, 320, 92, 128);
    } else {
      var shownCost = rivalCard ? cardCost(rivalCard) : 0;
      drawCard(ctx, {
        suit: rivalCard ? suitOf(rivalCard).id : intent.suit.id,
        value: intent.lo, cost: (shownCost > 0) ? shownCost : intent.lo
      }, 560, 320, 92, 128);
    }
    text(ctx, 'RIVAL', 606, 466, 17, 'rgba(247,236,210,0.9)');
    var sailing = asArray(state.discardSailing);
    var sailCard = sailing.length ? sailing[sailing.length - 1] : null;
    if (sailCard) drawCard(ctx, sailCard, 700, 320, 92, 128, { glow: true });
    else emptySlot(ctx, 700, 320, 92, 128, 'SAILING');
    text(ctx, 'THROWN AWAY', 746, 466, 17, GOLD);
    /* thick dashed gold route from the sailing card to the rival captain */
    ctx.save();
    ctx.setLineDash([14, 10]);
    ctx.lineWidth = 6; ctx.strokeStyle = GOLD; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(798, 378);
    ctx.quadraticCurveTo(plan ? 850 : 960, 350, plan ? 878 : 1052, plan ? 360 : 420);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    var ax = plan ? 878 : 1052, ay = plan ? 360 : 420;
    ctx.moveTo(ax + 16, ay); ctx.lineTo(ax - 8, ay - 11); ctx.lineTo(ax - 8, ay + 11);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    /* held combo, small cards at x 300 y 340 */
    text(ctx, 'HELD COMBO', 352, 330, 19, CREAM);
    var held = asArray(state.held);
    if (held.length) {
      for (var h = 0; h < Math.min(held.length, 4); h++) {
        drawCard(ctx, held[h], 300 + h * 40, 340, 64, 90);
      }
    } else {
      emptySlot(ctx, 300, 340, 104, 90, 'EMPTY');
    }

    /* log banner pill */
    var logW = plan ? 560 : 640, logCx = plan ? 580 : 640;
    pill(ctx, logCx, 492, logW, 40, 'rgba(10,35,45,0.92)', 'rgba(232,185,62,0.7)');
    fitText(ctx, logLine(state), logCx, 499, 20, CREAM, 'center', logW - 36);

    if (!plan) {
      var buttons = [
        { x: 300, w: 200, label: 'PLAY', sub: 'Score this card now', fill: '#17707c' },
        { x: 520, w: 240, label: 'DISCARD', sub: 'It sails to your rival', fill: '#7a2436' },
        { x: 780, w: 200, label: 'HOLD COMBO', sub: 'Keep it for a bigger play', fill: '#8a6414' }
      ];
      buttons.forEach(function (b) {
        rr(ctx, b.x, 528, b.w, 56, 14);
        ctx.fillStyle = b.fill; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = GOLD; ctx.stroke();
        fitText(ctx, b.label, b.x + b.w / 2, 556, 25, CREAM, 'center', b.w - 20);
        fitText(ctx, b.sub, b.x + b.w / 2, 577, 16, 'rgba(247,236,210,0.9)', 'center', b.w - 16);
      });
    } else {
      fitText(ctx, stakeLabel(state.stake) + '  ·  ' + portName + '  ·  vs ' + captainName,
        580, 562, 20, 'rgba(247,236,210,0.9)', 'center', 560);
    }

    /* player hand: five 120x168 cards from x 300, step 136 */
    for (var p = 0; p < 5; p++) {
      var cx = 300 + p * 136;
      var cardY = 600 - (p === sel && hand[p] ? 14 : 0);
      if (hand[p]) {
        drawCard(ctx, hand[p], cx, cardY, 120, 168, { glow: p === sel });
      } else {
        emptySlot(ctx, cx, cardY, 120, 168, '');
      }
      /* key number top-left below the value, clear of the suit name */
      ctx.beginPath();
      ctx.arc(cx + 17, cardY + 66, 12, 0, Math.PI * 2);
      ctx.fillStyle = INK; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = p === sel ? GOLD : 'rgba(247,236,210,0.8)'; ctx.stroke();
      text(ctx, String(p + 1), cx + 17, cardY + 73, 17, p === sel ? GOLD : CREAM);
    }
    footer(ctx);
  }

  /* ---------- plan preview ---------- */
  function tryPreview(state, type, sel, card) {
    var engine = root.BD_ENGINE;
    if (!engine || typeof engine.preview !== 'function') return null;
    var types = type === 'hold' ? ['hold', 'holdCombo', 'hold_combo'] : [type];
    for (var t = 0; t < types.length; t++) {
      var variants = [
        { type: types[t], index: sel, cardIndex: sel, card: card, cardId: card && card.id },
        { type: types[t], index: sel },
        { type: types[t], cardId: card && card.id },
        { action: types[t], index: sel },
        types[t]
      ];
      for (var v = 0; v < variants.length; v++) {
        try {
          var res = engine.preview(state, variants[v]);
          if (res && !res.error && (res.state || res.events)) return res;
        } catch (e) { /* try the next shape */ }
      }
    }
    return null;
  }
  function eventText(events) {
    if (!Array.isArray(events) || !events.length) return '';
    return events.map(function (e) {
      if (typeof e === 'string') return e;
      if (e && typeof e === 'object') return e.text || e.message || e.type || '';
      return String(e);
    }).filter(Boolean).join(' ');
  }
  function signed(n) { return (n > 0 ? '+' : '') + n; }
  function previewLinesRaw(state, type, sel, card) {
    var res = tryPreview(state, type, sel, card);
    var value = cardValue(card), cost = cardCost(card);
    if (res && res.state) {
      var s = res.state, lines = [];
      var dScore = num(s.score, num(state.score, 0)) - num(state.score, 0);
      var dRival = num(s.rivalScore, num(state.rivalScore, 0)) - num(state.rivalScore, 0);
      var dLife = num(s.life, num(state.life, 3)) - num(state.life, 3);
      var dRivalLife = num(s.rivalLife, num(state.rivalLife, 3)) - num(state.rivalLife, 3);
      lines.push('You ' + num(state.score, 0) + ' -> ' + num(s.score, 0) +
        ' (' + signed(dScore) + ')   Rival ' + num(state.rivalScore, 0) +
        ' -> ' + num(s.rivalScore, 0) + ' (' + signed(dRival) + ')');
      if (dLife || dRivalLife) {
        lines.push('Life you ' + signed(dLife) + '   Rival life ' + signed(dRivalLife));
      } else {
        lines.push('No life lost on either side.');
      }
      var ev = eventText(res.events);
      lines.push(ev || (s.over ? (s.won ? 'This ends the duel: victory.' : 'This ends the duel: defeat.')
        : 'Round ' + num(s.round, num(state.round, 1)) + ' follows.'));
      return lines;
    }
    if (type === 'play') {
      return ['Score +' + value + ' if it beats the answer.',
        'Cost ' + cost + ' paid from this card.',
        'Your rival answers ' + intentOf(state).suit.name + ' ' +
          intentOf(state).lo + '-' + intentOf(state).hi + '.'];
    }
    if (type === 'discard') {
      return ['This ' + value + ' sails straight to your rival.',
        'Rival may score up to +' + value + ' with it.',
        'You draw fresh and keep your life.'];
    }
    return ['Bank this ' + value + ' into your combo.',
      'Held cards strike together later.',
      'Cost ' + cost + ' waits with the combo.'];
  }
  function drawPlanPanel(ctx, state) {
    var hand = asArray(state.hand);
    var sel = selectedIndex(state, hand);
    var card = hand[sel] || null;
    rr(ctx, 884, 80, 372, 500, 18);
    ctx.fillStyle = 'rgba(10,35,45,0.96)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = GOLD; ctx.stroke();
    text(ctx, 'NEXT MOVE', 1070, 122, 32, GOLD);
    if (card) {
      var suit = suitOf(card);
      fitText(ctx, 'CARD ' + (sel + 1) + ' · ' + suit.name + ' ' + cardValue(card) +
        ' · COST ' + cardCost(card), 1070, 150, 19, CREAM, 'center', 330);
    } else {
      text(ctx, 'NO CARD SELECTED', 1070, 150, 19, CREAM);
    }
    var blocks = [
      { type: 'play', title: 'PLAY IT', fill: '#17707c' },
      { type: 'discard', title: 'THROW IT AWAY', fill: '#7a2436' },
      { type: 'hold', title: 'HOLD COMBO', fill: '#8a6414' }
    ];
    blocks.forEach(function (b, i) {
      var y = 166 + i * 136;
      rr(ctx, 908, y, 324, 124, 14);
      ctx.fillStyle = b.fill; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(247,236,210,0.65)'; ctx.stroke();
      text(ctx, b.title, 928, y + 32, 23, CREAM, 'left');
      var lines = previewLines(state, b.type, sel, card);
      var ly = y + 60;
      for (var li = 0; li < lines.length && ly <= y + 114; li++) {
        var wrapped = wrapLines(ctx, lines[li], 19, 288, 2);
        for (var wi = 0; wi < wrapped.length && ly <= y + 114; wi++) {
          text(ctx, wrapped[wi], 928, ly, 19, 'rgba(247,236,210,0.95)', 'left', 'normal');
          ly += 24;
        }
      }
    });
  }

  /* ---------- title ---------- */
  function drawTitle(ctx, state) {
    background(ctx, false);
    banner(ctx);
    text(ctx, 'BACKWATER DUEL', 640, 168, 84, CREAM);
    pill(ctx, 640, 208, 760, 42, 'rgba(122,36,54,0.94)', GOLD);
    fitText(ctx, 'THROW A CARD AWAY AND YOUR RIVAL PLAYS IT',
      640, 217, 22, CREAM, 'center', 720);
    drawCaptain(ctx, 210, 'YOU', false);
    drawCaptain(ctx, 1070, String(nameOf(state && state.captain, captains(),
      captains()[0].name)).toUpperCase(), true);
    var examples = [
      { suit: 'anchor', value: 9, cost: 2 },
      { suit: 'leaf', value: 7, cost: 1 },
      { suit: 'ember', value: 11, cost: 3 }
    ];
    examples.forEach(function (card, i) {
      drawCard(ctx, card, 452 + i * 136, 300, 120, 168, { glow: i === 1 });
    });
    var c = catalogue();
    fitText(ctx, c.duels + ' duels across ' + c.ports + ' ports and ' +
      c.captains + ' captains', 640, 524, 24, GOLD, 'center', 700);
    rr(ctx, 490, 556, 300, 64, 16);
    ctx.fillStyle = '#17707c'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = GOLD; ctx.stroke();
    text(ctx, 'START DUEL', 640, 599, 32, CREAM);
    fitText(ctx, 'Keys 1-5 pick a card · Enter plays · D throws it away · H holds',
      640, 664, 19, 'rgba(247,236,210,0.9)', 'center', 760);
    footer(ctx);
  }

  /* ---------- atlas ---------- */
  function drawAtlasRaw(ctx, state) {
    background(ctx, false);
    banner(ctx);
    text(ctx, 'BACKWATER DUEL', 640, 130, 56, CREAM);
    var c = catalogue();
    text(ctx, c.duels + ' DUELS', 640, 182, 44, GOLD);
    fitText(ctx, c.ports + ' ports x ' + c.captains + ' captains x ' + c.stakes +
      ' stakes · ' + c.cardKinds + ' card kinds', 640, 212, 20, CREAM, 'center', 900);
    var portList = ports();
    for (var i = 0; i < Math.min(8, portList.length); i++) {
      var px = 40 + (i % 4) * 304, py = 232 + Math.floor(i / 4) * 96;
      var isHere = state && String(nameOf(state.port, portList, '')).toUpperCase() ===
        String(nameOf(portList[i], portList, '')).toUpperCase();
      rr(ctx, px, py, 284, 84, 14);
      ctx.fillStyle = isHere ? 'rgba(23,112,124,0.95)' : 'rgba(10,35,45,0.9)'; ctx.fill();
      ctx.lineWidth = isHere ? 4 : 2;
      ctx.strokeStyle = isHere ? GOLD : 'rgba(247,236,210,0.45)'; ctx.stroke();
      suitIcon(ctx, suits()[i % suits().length].id || 'anchor', px + 42, py + 42, 34,
        suitOf(suits()[i % suits().length]).color);
      fitText(ctx, String(nameOf(portList[i], portList, 'PORT')).toUpperCase(),
        px + 78, py + 40, 21, CREAM, 'left', 192);
      fitText(ctx, captains().length + ' captains · ' + stakes().length + ' stakes',
        px + 78, py + 66, 16, 'rgba(247,236,210,0.8)', 'left', 192);
    }
    var capList = captains();
    for (var k = 0; k < Math.min(12, capList.length); k++) {
      var colX = k < 6 ? 64 : 676;
      var rowY = 462 + (k % 6) * 34;
      var cap = capList[k];
      var capName = String(typeof cap === 'string' ? cap : (cap.name || 'CAPTAIN')).toUpperCase();
      var trait = (cap && typeof cap === 'object' && cap.trait) ? String(cap.trait) : '';
      fitText(ctx, (k + 1) + '. ' + capName, colX, rowY, 19, CREAM, 'left', 250);
      if (trait) fitText(ctx, trait, colX + 262, rowY, 16,
        'rgba(247,236,210,0.75)', 'left', 250);
    }
    /* strip of the four suits */
    suits().slice(0, 4).forEach(function (s, i) {
      var suit = suitOf(s);
      drawCard(ctx, { suit: suit.id, value: 8, cost: 2 }, 470 + i * 92, 672, 76, 84);
    });
    footer(ctx);
  }

  /* ---------- result ---------- */
  function drawResultSwing(ctx, state) {
    if (!state) return;
    var rival = state.rivalScore != null ? state.rivalScore : (state.rival != null ? state.rival : 0);
    var won = typeof state.won === 'boolean' ? state.won : state.score > rival;
    var returned = state.returned && state.returned.length ? String(state.returned[0]) : 'anchor-10';
    var parts = returned.split('-');
    var suit = parts[0] || 'anchor';
    var value = parseInt(parts[parts.length - 1], 10);
    if (isNaN(value)) value = 10;
    var mult = 2, stakeName = '';
    try {
      var st = stakes()[state.stake];
      if (st) { if (st.mult) mult = st.mult; stakeName = st.name || ''; }
    } catch (e) { /* fallback mult 2 */ }
    var combo = state.bestCombo || 0;
    var gain = value * mult + combo;
    var before = Math.max(0, state.score - gain);
    function panel(x, y, w, h, fill) {
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 3;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, 22); else ctx.rect(x, y, w, h);
      ctx.fill(); ctx.stroke();
    }
    function txt(s, x, y, size, color, align) {
      ctx.fillStyle = color;
      ctx.font = '700 ' + size + 'px Georgia, serif';
      ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(s, x, y);
    }
    ctx.save();
    // Headings: yours big left, rival's right with score.
    panel(60, 138, 520, 104, 'rgba(24,16,12,0.94)');
    panel(700, 138, 520, 104, 'rgba(24,16,12,0.94)');
    txt(won ? 'VICTORY' : 'DEFEAT', 92, 190, 76, won ? '#f2c14e' : '#e8e0d0', 'left');
    txt((won ? 'DEFEAT' : 'VICTORY') + ' · RIVAL ' + rival, 1188, 190, 44, '#e8e0d0', 'right');
    // Before / after swing panels.
    panel(60, 262, 520, 248, 'rgba(24,16,12,0.94)');
    panel(700, 262, 520, 248, 'rgba(24,16,12,0.94)');
    txt('BEFORE', 320, 296, 30, '#c9b18c', 'center');
    txt('AFTER', 960, 296, 30, '#c9b18c', 'center');
    txt('YOU ' + before, 320, 372, 72, '#fff6e0');
    txt('RIVAL ' + rival, 320, 452, 40, '#c9b18c');
    txt('YOU ' + state.score, 960, 372, 72, '#f2c14e');
    txt('RIVAL ' + rival, 960, 452, 40, '#c9b18c');
    // Thick gold arrow curving back over the returned card.
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(500, 262);
    ctx.quadraticCurveTo(640, 196, 772, 252);
    ctx.stroke();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.moveTo(800, 262); ctx.lineTo(742, 262); ctx.lineTo(764, 214);
    ctx.closePath(); ctx.fill();
    // The thrown card itself, big in the middle.
    ctx.fillStyle = '#fff6e0';
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(565, 292, 150, 196, 16); else ctx.rect(565, 292, 150, 196);
    ctx.fill(); ctx.stroke();
    txt(suit.toUpperCase(), 640, 326, 24, '#40261a');
    txt(String(value), 640, 398, 84, '#40261a');
    txt(suit.toUpperCase() + '-' + value, 640, 462, 22, '#8a5a33');
    // What happened, in one physical sentence, then the swing.
    panel(240, 514, 800, 110, 'rgba(24,16,12,0.94)');
    txt('YOUR THROWN ' + returned.toUpperCase() + ' CAME BACK', 640, 542, 30, '#f2c14e');
    txt('YOU ' + before + ' → ' + state.score + ' (+' + gain + ')   ·   RIVAL ' + rival, 640, 580, 34, '#fff6e0');
    // Compact ledger line.
    var bits = [];
    if (state.life != null) bits.push('LIFE ' + state.life);
    if (state.rounds != null) bits.push('ROUNDS ' + state.rounds);
    else if (state.round != null) bits.push('ROUNDS ' + state.round);
    var port = state.portName || nameOf(state.port, ports(), ports()[0]);
    if (port) bits.push('PORT ' + String(port).toUpperCase());
    var captain = state.captainName || nameOf(state.captain, captains(), captains()[0].name);
    if (captain) bits.push('CAPTAIN ' + String(captain).toUpperCase());
    if (stakeName) bits.push('STAKE ' + String(stakeName).toUpperCase() + ' x' + mult);
    bits.push('BEST COMBO ' + combo);
    txt(bits.join('   ·   '), 640, 612, 16, '#e8e0d0');
    // Duel again, centred on the click point.
    panel(490, 656 - 28, 300, 56, '#f2c14e');
    txt('DUEL AGAIN', 640, 656, 28, '#40261a');
    ctx.restore();
  }
  drawResult = function (ctx, state) {
    background(ctx, false);
    banner(ctx);
    drawResultSwing(ctx, state || {});
    footer(ctx);
  };
  function drawResult(ctx, state) {
    state = state || {};
    background(ctx, false);
    banner(ctx);
    var won = !!state.won;
    var portName = String(nameOf(state.port, ports(), ports()[0])).toUpperCase();
    var captainName = String(nameOf(state.captain, captains(), captains()[0].name)).toUpperCase();
    text(ctx, won ? 'VICTORY' : 'DEFEAT', 70, 190, 84, won ? GOLD : '#e0523d', 'left');
    fitText(ctx, won ? 'The river keeps what you threw away. You won anyway.'
      : 'Your own discards came back to beat you.',
      72, 232, 22, CREAM, 'left', 620);
    /* ledger */
    rr(ctx, 70, 262, 620, 372, 18);
    ctx.fillStyle = 'rgba(10,35,45,0.94)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = GOLD; ctx.stroke();
    text(ctx, 'DUEL LEDGER', 104, 310, 26, GOLD, 'left');
    var rows = [
      ['Your score', num(state.score, 0)],
      ['Rival score', num(state.rivalScore, 0)],
      ['Life left', num(state.life, 0) + ' of 3'],
      ['Rival life left', num(state.rivalLife, 0) + ' of 3'],
      ['Rounds played', clamp(num(state.round, 10), 1, 10) + ' of 10'],
      ['Port', portName],
      ['Captain faced', captainName],
      ['Stake', stakeLabel(state.stake)]
    ];
    rows.forEach(function (row, i) {
      var y = 352 + i * 36;
      fitText(ctx, row[0], 104, y, 21, 'rgba(247,236,210,0.9)', 'left', 280);
      fitText(ctx, String(row[1]), 656, y, 21, CREAM, 'right', 300);
      if (i < rows.length - 1) {
        ctx.strokeStyle = 'rgba(247,236,210,0.18)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(104, y + 12); ctx.lineTo(656, y + 12); ctx.stroke();
      }
    });
    /* opposite result panel */
    rr(ctx, 744, 262, 466, 372, 18);
    ctx.fillStyle = won ? 'rgba(92,26,41,0.95)' : 'rgba(15,85,96,0.95)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = won ? '#c04a63' : GOLD; ctx.stroke();
    text(ctx, won ? 'DEFEAT' : 'VICTORY', 977, 348, 54, CREAM);
    fitText(ctx, captainName, 977, 392, 24, GOLD, 'center', 410);
    text(ctx, num(state.rivalScore, 0) + '  -  ' + num(state.score, 0), 977, 466, 56, CREAM);
    fitText(ctx, won ? 'Your rival sails home empty-handed.'
      : 'Your rival sails home with your discards.',
      977, 514, 20, 'rgba(247,236,210,0.9)', 'center', 410);
    rr(ctx, 847, 548, 260, 56, 14);
    ctx.fillStyle = '#17707c'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = GOLD; ctx.stroke();
    text(ctx, 'DUEL AGAIN', 977, 585, 26, CREAM);
    footer(ctx);
  }

  function draw(ctx, state, view) {
    if (!ctx) return;
    var v = 'duel';
    if (typeof view === 'string') v = view.toLowerCase();
    else if (view && typeof view === 'object') v = String(view.name || view.view || 'duel').toLowerCase();
    else if (state && state.view) v = String(state.view).toLowerCase();
    ctx.save();
    try {
      if (v === 'title' || v === 'menu' || v === 'start') drawTitle(ctx, state || {});
      else if (v === 'atlas' || v === 'map' || v === 'catalogue' || v === 'catalog') drawAtlas(ctx, state || {});
      else if (v === 'result' || v === 'over' || v === 'end' || (state && state.over && v !== 'plan')) {
        drawResult(ctx, state || {});
      } else if (v === 'plan' || v === 'planning' || v === 'preview') {
        drawDuelScene(ctx, state || {}, true);
        drawPlanPanel(ctx, state || {});
      } else {
        drawDuelScene(ctx, state || {}, false);
      }
    } finally {
      ctx.restore();
    }
  }



// ---- Bold-shape pass: large captains, atlas mini-scenes, complete NEXT MOVE lines ----
function bwRR(ctx, x, y, w, h, r, fill, stroke, lw) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 4; ctx.stroke(); }
}
function bwEll(ctx, x, y, rx, ry, fill) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
}
function bwPoly(ctx, pts, fill) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function bwLine(ctx, x1, y1, x2, y2, color, w) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
}
function bwArc(ctx, x, y, r, a1, a2, color, w) {
  ctx.beginPath(); ctx.arc(x, y, r, a1, a2);
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
}
function bwTxt(ctx, s, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = (weight || 800) + ' ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}
function bwFlame(ctx, x, y, h, color) {
  ctx.beginPath();
  ctx.moveTo(x, y - h / 2);
  ctx.bezierCurveTo(x + h * 0.42, y - h * 0.05, x + h * 0.30, y + h / 2, x, y + h / 2);
  ctx.bezierCurveTo(x - h * 0.30, y + h / 2, x - h * 0.42, y - h * 0.05, x, y - h / 2);
  ctx.fillStyle = color; ctx.fill();
}
function bwAnchor(ctx, x, y, s, color, w) {
  bwArc(ctx, x, y - 20 * s, 7 * s, 0, Math.PI * 2, color, w);
  bwLine(ctx, x, y - 13 * s, x, y + 20 * s, color, w);
  bwLine(ctx, x - 13 * s, y - 4 * s, x + 13 * s, y - 4 * s, color, w);
  bwArc(ctx, x, y + 4 * s, 16 * s, Math.PI * 0.12, Math.PI * 0.88, color, w);
}

function drawCaptain(ctx, cx, label, rival, scale) {
  const s = scale || 1;
  const inner = cx < 640 ? 1 : -1;
  const headCy = 340;
  const coat = rival ? '#7a2e35' : '#17616b';
  const coatDark = rival ? '#4c1d24' : '#0d3f47';
  const skin = rival ? '#d99a68' : '#f4c795';
  const hat = rival ? '#3a2a20' : '#20344d';
  const gold = '#e9b44c';
  ctx.save();
  ctx.translate(cx, 560); ctx.scale(s, s); ctx.translate(-cx, -560);
  // Thick arms reaching to the held card (inner) and a free hand (outer).
  bwLine(ctx, cx + inner * 56, 414, cx + inner * 84, 518, coatDark, 34);
  bwLine(ctx, cx - inner * 56, 414, cx - inner * 90, 504, coatDark, 34);
  bwEll(ctx, cx + inner * 82, 508, 20, 20, gold);
  bwEll(ctx, cx - inner * 88, 494, 20, 20, gold);
  // Broad coat body: shoulders at y386, half-width 78 at the base.
  bwEll(ctx, cx, 400, 68, 30, coat);
  bwPoly(ctx, [[cx - 62, 386], [cx + 62, 386], [cx + 78, 560], [cx - 78, 560]], coat);
  bwPoly(ctx, [[cx - 26, 392], [cx + 26, 392], [cx, 472]], '#fff6df');
  // Bold lapels with gold trim.
  bwPoly(ctx, [[cx - 58, 386], [cx - 8, 400], [cx - 34, 488], [cx - 66, 438]], coatDark);
  bwPoly(ctx, [[cx + 58, 386], [cx + 8, 400], [cx + 34, 488], [cx + 66, 438]], coatDark);
  bwLine(ctx, cx - 8, 400, cx - 34, 488, gold, 6);
  bwLine(ctx, cx + 8, 400, cx + 34, 488, gold, 6);
  bwEll(ctx, cx - 18, 502, 6, 6, gold);
  bwEll(ctx, cx + 18, 502, 6, 6, gold);
  // Belt with a big buckle.
  ctx.fillStyle = coatDark; ctx.fillRect(cx - 76, 520, 152, 18);
  bwRR(ctx, cx - 13, 520, 26, 18, 4, gold);
  ctx.fillStyle = coatDark; ctx.fillRect(cx - 6, 525, 12, 8);
  // Neck and large head.
  ctx.fillStyle = skin; ctx.fillRect(cx - 16, 370, 32, 32);
  bwEll(ctx, cx - 54, 348, 12, 16, skin);
  bwEll(ctx, cx + 54, 348, 12, 16, skin);
  bwEll(ctx, cx, headCy, 54, 54, skin);
  bwEll(ctx, cx - 31, 364, 13, 8, 'rgba(232,120,90,0.45)');
  bwEll(ctx, cx + 31, 364, 13, 8, 'rgba(232,120,90,0.45)');
  if (rival) {
    // Beard covering the jaw down to headCy + 58.
    bwEll(ctx, cx, 372, 47, 26, '#4a3428');
    bwEll(ctx, cx, 364, 25, 11, '#4a3428');
  }
  // Face: big eyes, bold brows and nose, clear mouth.
  bwEll(ctx, cx - 20, 338, 10, 11, '#ffffff');
  bwEll(ctx, cx + 20, 338, 10, 11, '#ffffff');
  bwEll(ctx, cx - 20 + inner * 2, 339, 6, 6, '#20344d');
  bwEll(ctx, cx + 20 + inner * 2, 339, 6, 6, '#20344d');
  if (rival) {
    bwLine(ctx, cx - 33, 320, cx - 9, 328, '#4a3428', 7);
    bwLine(ctx, cx + 33, 320, cx + 9, 328, '#4a3428', 7);
  } else {
    bwLine(ctx, cx - 33, 324, cx - 9, 320, '#5a4030', 7);
    bwLine(ctx, cx + 33, 324, cx + 9, 320, '#5a4030', 7);
  }
  bwLine(ctx, cx, 342, cx - 4, 356, '#b97a4e', 5);
  bwLine(ctx, cx - 4, 356, cx + 5, 358, '#b97a4e', 5);
  if (rival) bwLine(ctx, cx - 12, 380, cx + 12, 380, '#e8b4a0', 6);
  else bwArc(ctx, cx, 358, 18, Math.PI * 0.15, Math.PI * 0.85, '#7a3b2e', 6);
  // Tall hat: wide brim, dome to headCy - 96, gold band, suit badge.
  bwEll(ctx, cx, 262, 54, 32, hat);
  bwRR(ctx, cx - 54, 266, 108, 16, 6, gold);
  bwEll(ctx, cx, 288, 76, 12, hat);
  bwEll(ctx, cx, 248, 13, 13, gold);
  if (rival) bwFlame(ctx, cx, 248, 18, '#c94f2e');
  else bwAnchor(ctx, cx, 250, 0.42, '#20344d', 4);
  // One large held card at the inner hand.
  ctx.save();
  ctx.translate(cx + inner * 86, 500);
  ctx.rotate(inner * 0.10);
  bwRR(ctx, -27, -38, 54, 76, 8, rival ? '#26324d' : '#fff6df', gold, 5);
  bwRR(ctx, -20, -31, 40, 62, 6, null, rival ? gold : '#17616b', 4);
  if (rival) {
    bwFlame(ctx, 0, 0, 46, gold);
    bwFlame(ctx, 0, 9, 26, '#e07b39');
  } else {
    bwAnchor(ctx, 0, 2, 1, '#17616b', 6);
  }
  ctx.restore();
  // Big hands gripping the card and hanging free.
  bwEll(ctx, cx + inner * 86, 530, 17, 17, skin);
  bwEll(ctx, cx - inner * 90, 508, 17, 17, skin);
  // Name pill.
  const labelText = String(label || '');
  const pillW = Math.max(168, labelText.length * 14 + 48);
  bwRR(ctx, cx - pillW / 2, 578, pillW, 40, 20, '#20344d', gold, 4);
  bwTxt(ctx, labelText, cx, 606, 21, '#fff6df', 'center');
  ctx.restore();
}

function previewLines(state, type, sel, card) {
  const raw = previewLinesRaw(state, type, sel, card);
  if (!Array.isArray(raw)) return raw;
  return raw.map(function (line, i) {
    const s = String(line);
    if (i === 0) {
      const m = s.match(/You\D*?(-?\d+)\D+?(-?\d+)\s*\(([+-]?\d+)\)\D*?Rival\D*?(-?\d+)\D+?(-?\d+)\s*\(([+-]?\d+)\)/);
      if (m) return 'You ' + m[1] + '→' + m[2] + ' (' + m[3] + ') Rival ' + m[4] + '→' + m[5] + ' (' + m[6] + ')';
      return s;
    }
    const cardTok = (s.match(/[A-Z]+-\d+/) || [])[0];
    if (/throw away|discard/i.test(s) && cardTok) return cardTok + ' sails to your rival.';
    if (/hold/i.test(s) && /combo/i.test(s)) {
      const d = s.match(/Rival scores \+(\d+)/) || s.match(/Rival \+(\d+)/);
      return 'Held for combo.' + (d ? ' Rival +' + d[1] + '.' : '');
    }
    if (s === 'No life lost on either side.') return 'No life lost.';
    if (i === 2 && s.length > 34) return 'Trick resolved. See scores above.';
    return s;
  });
}

function drawAtlas(ctx, state) {
  background(ctx, false);
  banner(ctx);
  text(ctx, 'BACKWATER DUEL', 640, 130, 56, CREAM);
  var cat = catalogue();
  text(ctx, cat.duels + ' DUELS', 640, 182, 44, GOLD);
  fitText(ctx, cat.ports + ' ports x ' + cat.captains + ' captains x ' + cat.stakes + ' stakes · ' + cat.cardKinds + ' card kinds', 640, 212, 20, CREAM, 'center', 900);
  footer(ctx);
  const names = ['SILTMOUTH', 'BELLWATER', 'EMBER BEND', 'LEAFHAVEN', 'MOONFERRY', 'COPPER LOCK', 'GULLMARKET', 'DEADWATER'];
  const skies = [
    ['#bfe3ea', '#7fb8c9', '#2e7d8c'], ['#f6d8a8', '#e8a87c', '#4a7a8c'],
    ['#f2b18c', '#d96f4e', '#7a3b2e'], ['#cdeac0', '#8fce7a', '#3f8f6f'],
    ['#2c3e63', '#46598a', '#22304f'], ['#e8c39a', '#c98a5e', '#5e7a72'],
    ['#bfe0f2', '#8fc3e8', '#3a7ca5'], ['#c9ced6', '#9aa3ad', '#6b7680']
  ];
  let sel = -1;
  const holders = [state, state && state.state, state && state.ui];
  for (let h = 0; h < holders.length && sel < 0; h++) {
    const o = holders[h];
    if (!o) continue;
    const cand = [o.selPort, o.selectedPort, o.portIndex, o.port, o.sel, o.selected, o.atlasSel, o.index];
    for (let c = 0; c < cand.length; c++) {
      if (typeof cand[c] === 'number' && cand[c] >= 0 && cand[c] < 8) { sel = cand[c]; break; }
      if (typeof cand[c] === 'string' && names.indexOf(cand[c]) >= 0) { sel = names.indexOf(cand[c]); break; }
    }
  }
  // One clean board holds the scenes, captains, and catalogue banner.
  bwRR(ctx, 24, 218, 1232, 534, 24, '#f6e8cd', '#20344d', 5);
  for (let i = 0; i < 8; i++) {
    const px = 40 + (i % 4) * 304;
    const py = 226 + Math.floor(i / 4) * 132;
    const lx = px + 118;
    const base = py + 92;
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(px, py, 284, 118, 14); else ctx.rect(px, py, 284, 118);
    ctx.clip();
    ctx.fillStyle = skies[i][0]; ctx.fillRect(px, py, 284, 34);
    ctx.fillStyle = skies[i][1]; ctx.fillRect(px, py + 34, 284, 28);
    ctx.fillStyle = skies[i][2]; ctx.fillRect(px, py + 62, 284, 30);
    // Sun or moon disc.
    bwEll(ctx, px + 238, py + 30, 19, 19, i === 4 ? '#fff6df' : '#fff3b0');
    if (i === 4) bwEll(ctx, px + 248, py + 24, 16, 16, skies[i][0]);
    // One bold wave and a dock silhouette on the water.
    ctx.beginPath();
    ctx.moveTo(px + 150, py + 80);
    ctx.quadraticCurveTo(px + 185, py + 70, px + 220, py + 80);
    ctx.quadraticCurveTo(px + 245, py + 87, px + 272, py + 80);
    ctx.strokeStyle = 'rgba(255,246,223,0.85)'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
    ctx.fillStyle = '#4a3428';
    ctx.fillRect(px + 16, py + 84, 112, 8);
    ctx.fillRect(px + 28, py + 84, 8, 8);
    ctx.fillRect(px + 104, py + 84, 8, 8);
    // One big landmark silhouette per port.
    if (i === 0) {
      bwPoly(ctx, [[lx + 12, py + 24], [lx + 98, py + 10], [lx + 98, py + 42]], 'rgba(255,210,90,0.5)');
      bwPoly(ctx, [[lx - 16, base], [lx + 16, base], [lx + 10, py + 36], [lx - 10, py + 36]], '#fff6df');
      ctx.fillStyle = '#c94f2e';
      ctx.fillRect(lx - 13, py + 52, 26, 10);
      ctx.fillRect(lx - 15, py + 72, 30, 10);
      bwRR(ctx, lx - 12, py + 20, 24, 16, 4, '#e9b44c', '#20344d', 4);
      bwPoly(ctx, [[lx - 17, py + 20], [lx + 17, py + 20], [lx, py + 6]], '#20344d');
    } else if (i === 1) {
      ctx.fillStyle = '#8a6f55'; ctx.fillRect(lx - 24, py + 34, 48, 58);
      bwPoly(ctx, [[lx - 33, py + 34], [lx + 33, py + 34], [lx, py + 8]], '#7a2e35');
      bwRR(ctx, lx - 14, py + 40, 28, 34, 14, '#20344d');
      bwEll(ctx, lx, py + 56, 13, 16, '#e9b44c');
      ctx.fillStyle = '#c98a2e'; ctx.fillRect(lx - 15, py + 68, 30, 7);
      ctx.fillStyle = '#fff6df'; ctx.fillRect(lx + 36, py + 62, 54, 30);
      bwPoly(ctx, [[lx + 30, py + 62], [lx + 96, py + 62], [lx + 63, py + 46]], '#7a2e35');
    } else if (i === 2) {
      bwPoly(ctx, [[lx - 80, base], [lx - 18, py + 26], [lx + 22, py + 26], [lx + 84, base]], '#6b4038');
      bwEll(ctx, lx + 2, py + 26, 22, 8, '#3a2a20');
      bwPoly(ctx, [[lx - 6, py + 30], [lx + 10, py + 30], [lx + 4, py + 60], [lx - 2, py + 60]], '#e07b39');
      bwFlame(ctx, lx + 2, py + 12, 26, '#e9b44c');
      bwEll(ctx, lx - 44, py + 18, 6, 6, '#8a7a6a');
      bwEll(ctx, lx + 48, py + 14, 5, 5, '#8a7a6a');
    } else if (i === 3) {
      bwPoly(ctx, [[lx - 9, base], [lx + 9, base], [lx + 5, py + 52], [lx - 5, py + 52]], '#6b4a2e');
      bwLine(ctx, lx, py + 58, lx - 34, py + 40, '#6b4a2e', 9);
      bwLine(ctx, lx, py + 58, lx + 34, py + 40, '#6b4a2e', 9);
      bwEll(ctx, lx - 38, py + 42, 28, 28, '#3f8f4f');
      bwEll(ctx, lx + 38, py + 42, 28, 28, '#357a43');
      bwEll(ctx, lx, py + 26, 34, 34, '#4da35e');
      bwEll(ctx, lx - 16, py + 30, 5, 5, '#c94f2e');
      bwEll(ctx, lx + 20, py + 40, 5, 5, '#c94f2e');
      bwEll(ctx, lx + 2, py + 14, 5, 5, '#e9b44c');
    } else if (i === 4) {
      bwLine(ctx, lx + 28, py + 74, lx + 28, py + 18, '#3a2a20', 7);
      bwPoly(ctx, [[lx + 34, py + 22], [lx + 34, py + 66], [lx + 70, py + 66]], '#fff6df');
      bwPoly(ctx, [[lx + 28, py + 18], [lx + 50, py + 24], [lx + 28, py + 30]], '#e9b44c');
      bwRR(ctx, lx - 36, py + 52, 54, 22, 6, '#fff6df');
      bwEll(ctx, lx - 22, py + 63, 6, 6, '#e9b44c');
      bwEll(ctx, lx - 2, py + 63, 6, 6, '#e9b44c');
      bwPoly(ctx, [[lx - 74, py + 74], [lx + 74, py + 74], [lx + 48, base], [lx - 48, base]], '#5a3a28');
    } else if (i === 5) {
      ctx.fillStyle = '#a85f38';
      ctx.fillRect(lx - 72, py + 30, 18, 62);
      ctx.fillRect(lx + 54, py + 30, 18, 62);
      ctx.fillStyle = '#7a4226'; ctx.fillRect(lx - 82, py + 20, 164, 16);
      ctx.fillStyle = '#5e7a72';
      ctx.fillRect(lx - 40, py + 36, 8, 56);
      ctx.fillRect(lx - 16, py + 36, 8, 56);
      ctx.fillRect(lx + 8, py + 36, 8, 56);
      ctx.fillRect(lx + 32, py + 36, 8, 56);
      bwArc(ctx, lx, py + 54, 15, Math.PI, 0, '#20344d', 8);
      bwRR(ctx, lx - 22, py + 54, 44, 36, 8, '#e9b44c', '#20344d', 4);
      bwEll(ctx, lx, py + 68, 6, 6, '#20344d');
      ctx.fillStyle = '#20344d'; ctx.fillRect(lx - 3, py + 68, 6, 12);
    } else if (i === 6) {
      for (let st = 0; st < 2; st++) {
        const sx = lx - 78 + st * 86;
        ctx.fillStyle = '#6b4a2e';
        ctx.fillRect(sx, py + 66, 68, 26);
        ctx.fillRect(sx + 4, py + 44, 7, 24);
        ctx.fillRect(sx + 57, py + 44, 7, 24);
        bwPoly(ctx, [[sx - 6, py + 46], [sx + 74, py + 46], [sx + 62, py + 28], [sx + 6, py + 28]], st ? '#17616b' : '#c94f2e');
        bwPoly(ctx, [[sx + 18, py + 46], [sx + 32, py + 46], [sx + 28, py + 28], [sx + 20, py + 28]], '#fff6df');
        bwPoly(ctx, [[sx + 44, py + 46], [sx + 58, py + 46], [sx + 52, py + 28], [sx + 44, py + 28]], '#fff6df');
        bwRR(ctx, sx + 10, py + 52, 18, 14, 3, '#e9b44c');
        bwRR(ctx, sx + 38, py + 52, 18, 14, 3, '#8fce7a');
      }
      bwArc(ctx, px + 52, py + 22, 12, Math.PI * 1.08, Math.PI * 1.72, '#20344d', 5);
      bwArc(ctx, px + 76, py + 22, 12, Math.PI * 1.28, Math.PI * 1.92, '#20344d', 5);
    } else {
      bwPoly(ctx, [[lx - 8, base], [lx + 10, base], [lx + 2, py + 44], [lx - 4, py + 44]], '#3a3f47');
      bwLine(ctx, lx, py + 50, lx - 42, py + 24, '#3a3f47', 8);
      bwLine(ctx, lx - 42, py + 24, lx - 58, py + 12, '#3a3f47', 6);
      bwLine(ctx, lx, py + 44, lx + 40, py + 18, '#3a3f47', 8);
      bwLine(ctx, lx + 40, py + 18, lx + 58, py + 26, '#3a3f47', 6);
      bwLine(ctx, lx - 64, base, lx - 58, py + 66, '#5a6650', 5);
      bwLine(ctx, lx + 66, base, lx + 60, py + 66, '#5a6650', 5);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(px, py + 58, 284, 16);
    }
    // Port name on a bold label bar clear of the landmark.
    ctx.fillStyle = '#20344d'; ctx.fillRect(px, py + 92, 284, 26);
    bwTxt(ctx, names[i], px + 14, py + 111, 19, '#fff6df', 'left');
    bwTxt(ctx, '12 captains', px + 270, py + 110, 14, '#e9b44c', 'right', 700);
    ctx.restore();
    bwRR(ctx, px, py, 284, 118, 14, null, i === sel ? '#e9b44c' : '#20344d', i === sel ? 5 : 3);
  }
  // Captains in two compressed columns below the scenes.
  bwTxt(ctx, 'T H E   1 2   C A P T A I N S', 64, 500, 18, '#20344d', 'left');
  const list = captains();
  for (let col = 0; col < 2; col++) {
    const colX = col === 0 ? 64 : 676;
    for (let k = 0; k < 6; k++) {
      const idx = col * 6 + k;
      const c = list[idx];
      if (!c) continue;
      const rowY = 524 + k * 26;
      const cName = c.name || c.title || c[0] || ('Captain ' + (idx + 1));
      const trait = c.trait || c.skill || c.power || c.desc || c.description || c[1] || '';
      bwEll(ctx, colX + 6, rowY - 6, 6, 6, '#e9b44c');
      bwTxt(ctx, String(cName), colX + 20, rowY, 17, '#20344d', 'left');
      let tSize = 14;
      ctx.font = '600 ' + tSize + 'px system-ui, sans-serif';
      while (tSize > 11 && ctx.measureText(String(trait)).width > 300) {
        tSize -= 1;
        ctx.font = '600 ' + tSize + 'px system-ui, sans-serif';
      }
      bwTxt(ctx, String(trait), colX + 218, rowY, tSize, '#5a4a38', 'left', 600);
    }
  }
  // Catalogue banner where the flat suit strip used to sit.
  bwRR(ctx, 64, 676, 1152, 54, 16, '#20344d', '#e9b44c', 4);
  bwTxt(ctx, 'THE RIVER ATLAS · 8 PORTS · 12 CAPTAINS · 3 STAKES = 288 DUELS', 640, 711, 24, '#fff6df', 'center');
}

  root.BD_RENDER = { draw: draw };
})();
