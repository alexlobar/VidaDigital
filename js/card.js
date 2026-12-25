/* ============================================================
   card.js — La tarjeta en imagen: una ficha limpia de un
   elemento para mandarla a alguien. Decide qué datos se ofrecen
   y dibuja el PNG en un <canvas>. No sabe nada del diálogo
   (ui.js) ni de compartir (app.js).

   Lo privado (usuario, nº de serie, importes, dónde está, notas…)
   se ofrece SIN marcar: solo sale si lo eliges para esa tarjeta, y
   la elección no se recuerda para la siguiente.
   ============================================================ */
window.VD = window.VD || {};

VD.card = (function () {
  'use strict';

  const U = VD.utils;

  // Marcados de serie: nada que comprometa si la imagen se reenvía.
  const SAFE = {
    subs: ['period', 'nextDate'],
    accounts: ['signin', 'url'],
    apps: ['login'],
    programs: ['source', 'url'],
    devices: ['model', 'status', 'accessories', 'purchaseDate', 'warrantyUntil'],
    licenses: ['seller', 'expires'],
    docs: ['expires', 'renew', 'url'],
    copies: ['method', 'frequency', 'lastDate'],
    webs: ['url', 'provider', 'expires']
  };

  // Lo que solo le sirve a la app: ni se ofrece.
  const NEVER = ['name', 'category', 'logo', 'tags', 'links', 'track', 'lastUsed', 'lastCharged', 'chargeEvery',
                 'important', 'active', 'autoRenew', 'cancelUrl', 'cancelAsked', 'lastCharge', 'cancelConfirmed',
                 'legacy', 'legacyNote', 'pwChanged', 'migration', 'storageUsed', 'storageTotal'];

  const fmtDate = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

  /** La fecha entera y sin «en 12 días»: la imagen se mira otro día. */
  function longDate(key) { return fmtDate.format(U.fromKey(key)); }

  function valueOf(f, it) {
    const v = it[f.key];
    if (v === null || v === undefined || v === '' || U.isBlank(f.key, v)) return '';
    switch (f.type) {
      case 'check': return v ? 'Sí' : '';
      case 'select': return U.optionName(f.options, v);
      case 'money': return U.money(v);
      case 'date': return U.isValidKey(v) ? longDate(v) : '';
      case 'url': return U.shortUrl(v);
      default: return String(v).trim();
    }
  }

  /** Lo que se puede poner en la tarjeta: [{ key, label, text, on, private }]. */
  function fields(kind, it) {
    const safe = SAFE[kind.id] || [];
    return kind.fields.filter(function (f) { return NEVER.indexOf(f.key) < 0; }).map(function (f) {
      const ok = f.key === 'owner' || safe.indexOf(f.key) >= 0;
      return { key: f.key, label: f.label.replace(/ \(€\)$/, '').split(':')[0], text: valueOf(f, it), on: ok, private: !ok };
    }).filter(function (x) { return x.text; });
  }

  /* ── Dibujo ───────────────────────────────────────────────
     Siempre clara, 1080 px de ancho y tan alta como haga falta: se lee
     igual en cualquier móvil y no depende del tema de la app. ── */

  const W = 1080;
  const PAD = 72;
  const FONT = '-apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  const INK = '#151a22';
  const SOFT = '#586174';
  const LINE = '#e3e8f0';

  function box(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /** Parte el texto en líneas que quepan; una palabra larguísima (una web) se corta. */
  function wrap(ctx, text, width, max) {
    const out = [];
    String(text).split(/\n+/).forEach(function (para) {
      let line = '';
      para.split(/\s+/).filter(Boolean).forEach(function (word) {
        if (line && ctx.measureText(line + ' ' + word).width <= width) { line += ' ' + word; return; }
        if (line) out.push(line);
        line = '';
        Array.from(word).forEach(function (ch) {
          if (line && ctx.measureText(line + ch).width > width) { out.push(line); line = ''; }
          line += ch;
        });
      });
      if (line) out.push(line);
    });
    if (out.length <= max) return out;
    let last = out[max - 1];
    while (last && ctx.measureText(last + '…').width > width) last = last.slice(0, -1);
    return out.slice(0, max - 1).concat(last + '…');
  }

  /**
   * Pinta la tarjeta y ajusta el alto del canvas.
   * o = { name, sub, logo: { bg, fg, path, text }, rows: [{ label, text }], date }
   */
  function draw(canvas, o) {
    const ctx = canvas.getContext('2d');
    const inner = W - PAD * 2;
    const logo = 148;
    const nameX = PAD + logo + 40;
    const nameFont = '700 60px ' + FONT;
    const valueFont = '600 42px ' + FONT;

    // Primero se mide: el alto depende de cuántas líneas salgan.
    ctx.font = nameFont;
    const name = wrap(ctx, o.name, W - PAD - nameX, 3);
    ctx.font = valueFont;
    const rows = o.rows.map(function (r) { return { label: r.label, lines: wrap(ctx, r.text, inner, 6) }; });
    const headH = Math.max(logo, name.length * 70 + 52);
    const bodyH = rows.reduce(function (h, r) { return h + 96 + r.lines.length * 54; }, 0);

    canvas.width = W;                                  // cambiar el tamaño también lo borra
    canvas.height = PAD + headH + 48 + bodyH + 36 + 34 + PAD;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = o.logo.bg;
    ctx.fillRect(0, 0, W, 14);
    ctx.textBaseline = 'alphabetic';

    // Logo
    const ly = PAD + (headH - logo) / 2;
    box(ctx, PAD, ly, logo, logo, 36);
    ctx.fillStyle = o.logo.bg;
    ctx.fill();
    ctx.fillStyle = o.logo.fg;
    if (o.logo.path) {
      const s = logo * 0.58 / 24;
      ctx.save();
      ctx.translate(PAD + logo * 0.21, ly + logo * 0.21);
      ctx.scale(s, s);
      ctx.fill(new Path2D(o.logo.path));
      ctx.restore();
    } else {
      ctx.font = '800 ' + (o.logo.text.length > 2 ? 40 : 58) + 'px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(o.logo.text, PAD + logo / 2, ly + logo / 2 + 3);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    }

    // Nombre y qué es
    let y = PAD + (headH - (name.length * 70 + 52)) / 2 + 56;
    ctx.fillStyle = INK;
    ctx.font = nameFont;
    name.forEach(function (l) { ctx.fillText(l, nameX, y); y += 70; });
    ctx.fillStyle = SOFT;
    ctx.font = '500 36px ' + FONT;
    ctx.fillText(wrap(ctx, o.sub, W - PAD - nameX, 1)[0] || '', nameX, y - 8);

    // Los datos elegidos, cada uno en su fila
    y = PAD + headH + 48;
    rows.forEach(function (r) {
      ctx.fillStyle = LINE;
      ctx.fillRect(PAD, y, inner, 2);
      ctx.fillStyle = SOFT;
      ctx.font = '600 30px ' + FONT;
      ctx.fillText(r.label, PAD, y + 48);
      ctx.fillStyle = INK;
      ctx.font = valueFont;
      r.lines.forEach(function (l, i) { ctx.fillText(l, PAD, y + 100 + i * 54); });
      y += 96 + r.lines.length * 54;
    });

    ctx.fillStyle = LINE;
    ctx.fillRect(PAD, y, inner, 2);
    ctx.fillStyle = SOFT;
    ctx.font = '500 28px ' + FONT;
    ctx.fillText('Datos del ' + longDate(o.date), PAD, y + 62);
  }

  /** Lo mismo en texto, para pegarlo en un chat. */
  function text(o) {
    return [o.name, o.sub].concat(o.rows.map(function (r) { return r.label + ': ' + r.text; })).join('\n');
  }

  /** PNG al momento, sin promesas: compartir tiene que salir del propio toque. */
  function png(canvas) {
    const bin = atob(canvas.toDataURL('image/png').split(',')[1]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: 'image/png' });
  }

  return { fields: fields, draw: draw, text: text, png: png };
})();
