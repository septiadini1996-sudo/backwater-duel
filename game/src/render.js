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

  function drawCaptain(ctx, cx, label, rival, scale) {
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

  function background(ctx, withTable) {
    ctx.fillStyle = '#12333d';
    ctx.fillRect(0, 0, W, H);
    /* big blue river oval */
    ellipse(ctx, 640, 436, 566, 302, '#1b5a74');
    ellipse(ctx, 640, 436, 520, 268, '#226b87');
    ctx.save();
    ctx.strokeStyle = 'rgba(190,230,240,0.35)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    [[250, 300, 90], [930, 268, 110], [330, 620, 120], [900, 640, 90], [640, 210, 130]]
      .forEach(function (wv) {
        ctx.beginPath();
        ctx.moveTo(wv[0] - wv[2] / 2, wv[1]);
        ctx.quadraticCurveTo(wv[0] - wv[2] / 4, wv[1] - 12, wv[0], wv[1]);
        ctx.quadraticCurveTo(wv[0] + wv[2] / 4, wv[1] + 12, wv[0] + wv[2] / 2, wv[1]);
        ctx.stroke();
      });
    ctx.restore();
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
    /* intent pill */
    pill(ctx, 640, 214, 430, 38, 'rgba(10,35,45,0.92)', intent.suit.color);
    fitText(ctx, 'RIVAL WILL ANSWER ' + intent.suit.name + ' ' + intent.lo + '-' + intent.hi,
      640, 222, 21, CREAM, 'center', 410);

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
  function previewLines(state, type, sel, card) {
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
  function drawAtlas(ctx, state) {
    background(ctx, false);
    banner(ctx);
    text(ctx, 'THE RIVER ATLAS', 640, 130, 56, CREAM);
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

  root.BD_RENDER = { draw: draw };
})();
