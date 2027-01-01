/* ============================================================
   home.js — La parte de arriba del Resumen: el inventario (una fila
   por sección: cuánto tienes y cómo está), el mosaico (los datos que
   tú eliges) y la ventana para elegirlos.

   Como ui.js, pinta pero no escribe: change() devuelve el mosaico
   nuevo y lo guarda app.js. Lo que necesita de ui.js (describe,
   relative…) le llega en init(), para no repetirlo aquí.
   ============================================================ */
window.VD = window.VD || {};

VD.home = (function () {
  'use strict';

  const U = VD.utils;
  const S = VD.store;
  const C = VD.calc;
  const el = U.createEl;

  let ui = null;         // { describe, relative, weekDate, trialLeft, icon, logoEl }
  const els = {};
  let today = '';

  function init(helpers) {
    ui = helpers;
    ['mosaic', 'mosaicModal', 'mosaicChosen', 'mosaicSearch', 'mosaicOptions', 'mosaicCount', 'btnMosaicClose', 'btnMosaicDone']
      .forEach(function (id) { els[id] = document.getElementById(id) || document.createElement('div'); });
    els.btnMosaicClose.addEventListener('click', close);
    els.btnMosaicDone.addEventListener('click', close);
    els.mosaicSearch.addEventListener('input', renderOptions);
    els.mosaicModal.addEventListener('click', function (e) { if (e.target === els.mosaicModal) close(); });
  }

  function many(n, one, more) { return n + ' ' + (n === 1 ? one : more); }

  function visible(id) {
    const card = document.getElementById(id);
    return !!card && !card.hidden && !VD.show.on();   // al enseñar, «Más detalles» no está
  }

  /** A su tarjeta de «Más detalles» si se ve; si no, a la sección. */
  function goTo(cardId, view) {
    return visible(cardId) ? { 'data-scroll-to': cardId } : { 'data-view': view };
  }

  /* ── Inventario ───────────────────────────────────────────── */

  function inventoryRow(row, name, glyph, go) {
    return el('button', Object.assign({ type: 'button', class: 'inv__row' + (row.count ? '' : ' inv__row--empty') }, go), [
      el('span', { class: 'inv__icon', 'aria-hidden': 'true' }, [ui.icon(glyph)]),
      el('span', { class: 'inv__body' }, [
        el('span', { class: 'inv__name', text: name }),
        el('span', { class: 'inv__state' + (row.tone ? ' tone-' + row.tone : '') + (row.money ? ' private' : ''), text: row.text })
      ]),
      el('span', { class: 'inv__count', text: String(row.count) }),
      el('span', { class: 'inv__chevron', 'aria-hidden': 'true', text: '›' })
    ]);
  }

  /** Pinta el inventario en `box` (el mismo <nav> que los recuadros). */
  function renderInventory(box, state, day) {
    const layout = S.getSettings().homeSections;
    const rows = C.inventory(state, day);
    const show = VD.show.on();
    const mails = show ? null : C.inventoryEmails(state);
    if (mails) box.appendChild(inventoryRow(mails, 'Correos', 'mail', goTo('emailsCard', 'accounts')));
    layout.order.forEach(function (id) {
      const kind = U.kindById(id);
      if (!kind || layout.hidden.indexOf(id) >= 0) return;
      // Modo enseñar: ni importes ni cuántas cuentas están sin proteger.
      const row = show && rows[id].count && (rows[id].money || id === 'accounts')
        ? { count: rows[id].count, text: many(rows[id].count, 'apuntada', 'apuntadas') } : rows[id];
      box.appendChild(inventoryRow(row, kind.name, id, { 'data-view': id }));
    });
  }

  /* ── Mosaico ──────────────────────────────────────────────
     Cada ficha es una clave: 'stat:month' (un dato calculado),
     'item:devices:abc' (algo tuyo) o 'mail:yo@correo.es'. ───── */

  /** { label, value, note, tone, meter, priv, go } de un dato calculado. */
  function statTile(id, state) {
    const rel = function (key) { return ui.relative(today, key); };
    const open = function (kind, item) { return { 'data-detail-kind': kind, 'data-detail-id': item.id }; };

    switch (id) {
      case 'month': {
        const t = C.totals(state);
        return { value: U.money(t.month), note: U.money(t.year) + ' al año', priv: true, big: true, go: goTo('spendCard', 'subs') };
      }
      case 'due':
        return { value: U.money(C.dueThisMonth(state, today)), note: 'Hasta fin de mes', priv: true, big: true, go: goTo('upcomingCard', 'subs') };
      case 'next': {
        const ev = C.upcoming(state, today, 60).filter(function (x) { return x.kind === 'subs' && !x.trial; })[0];
        if (!ev) return { value: 'Ninguno', note: 'En 60 días', go: { 'data-view': 'subs' } };
        const mine = C.myAmount(ev.item);
        return { value: ev.item.name, note: ui.weekDate(ev.date) + (mine ? ' · ' + U.money(mine) : ''), privNote: !!mine, go: open('subs', ev.item) };
      }
      case 'event': {
        const ev = C.upcoming(state, today, 30)[0];
        if (!ev) return { value: 'Nada a la vista', note: 'En 30 días', go: goTo('upcomingCard', 'subs') };
        return { value: ev.item.name, note: (ev.overdue ? 'Caducó ' : '') + rel(ev.date),
                 tone: ev.overdue ? 'danger' : ev.soon ? 'warn' : '', go: open(ev.kind, ev.item) };
      }
      case 'trial': {
        const x = C.trials(state, today).running[0];
        if (!x) return { value: 'Ninguna', note: 'Sin pruebas en curso', go: { 'data-view': 'subs' } };
        return { value: x.item.name, note: ui.trialLeft(x.days), tone: x.days <= 2 ? 'danger' : x.days <= 7 ? 'warn' : '', go: open('subs', x.item) };
      }
      case 'cloud': {
        const x = C.clouds(state, today).items.filter(function (c) { return c.st && c.st.pct !== null; })[0];
        if (!x) return { value: 'Sin apuntar', note: 'Pon los GB en tu nube', go: goTo('cloudCard', 'subs') };
        return { value: U.formatNum(x.st.used) + ' de ' + U.formatNum(x.st.total) + ' GB', note: x.item.name,
                 meter: x.st.pct, go: open(x.kind, x.item) };
      }
      case 'health': {
        const h = C.health(state, today, S.getSettings());
        if (!h) return { value: '—', note: 'Sin datos', go: goTo('healthCard', 'accounts') };
        return { value: h.score + ' de 100', note: h.tasks[0] ? many(h.tasks.length, 'cosa por hacer', 'cosas por hacer') : 'Todo en orden',
                 tone: h.score >= 80 ? 'ok' : h.score >= 50 ? 'warn' : 'danger', big: true, go: goTo('healthCard', 'accounts') };
      }
      case 'copies': {
        const cp = C.copies(state, today);
        const go = { 'data-view': 'copies' };
        if (!cp.total) return { value: 'Sin apuntar', note: 'Ninguna copia', go: go };
        const first = cp.pending[0];
        return cp.late ? { value: many(cp.late, 'atrasada', 'atrasadas'), note: first.item.name, tone: 'danger', go: go }
             : first ? { value: many(cp.pending.length, 'toca pronto', 'tocan pronto'), note: first.item.name, tone: 'warn', go: go }
             : { value: 'Al día', note: many(cp.total, 'copia', 'copias'), tone: 'ok', go: go };
      }
      case 'security': {
        const sec = C.security(state, today);
        const go = goTo('securityCard', 'accounts');
        if (!sec.total) return { value: '—', note: 'Sin cuentas', go: go };
        return sec.without
          ? { value: String(sec.without), note: sec.without === 1 ? 'Cuenta sin verificación' : 'Cuentas sin verificación',
              tone: sec.important.length ? 'danger' : 'warn', big: true, go: go }
          : { value: 'Todas', note: 'Con verificación', tone: 'ok', go: go };
      }
      case 'accounts': {
        const n = C.live(state).accounts.filter(function (a) { return a.status !== 'borrada'; });
        const imp = n.filter(function (a) { return a.important; }).length;
        return { value: String(n.length), note: many(imp, 'importante', 'importantes'), big: true, go: { 'data-view': 'accounts' } };
      }
      case 'devices': {
        const r = C.inventory(state, today).devices;
        return { value: String(r.count), note: r.text, tone: r.tone === 'ok' ? '' : r.tone, big: true, go: { 'data-view': 'devices' } };
      }
      case 'value': {
        const st = C.stored(state, today);
        return { value: U.money(st.all), note: 'Valor estimado', priv: true, big: true, go: { 'data-view': 'devices' } };
      }
      case 'doc': {
        const d = C.live(state).docs.filter(function (x) { return x.expires; })
          .sort(function (a, b) { return a.expires < b.expires ? -1 : 1; })[0];
        if (!d) return { value: 'Ninguno', note: 'Sin fechas apuntadas', go: { 'data-view': 'docs' } };
        const n = U.daysBetween(today, d.expires);
        return { value: d.name, note: (n < 0 ? 'Caducó ' : 'Caduca ') + rel(d.expires),
                 tone: n <= 30 ? 'danger' : n <= C.DOC_DAYS ? 'warn' : '', go: open('docs', d) };
      }
      case 'backup': {
        const last = S.getSettings().lastExport;
        const n = last ? U.daysBetween(last, today) : null;
        return { value: last ? rel(last).charAt(0).toUpperCase() + rel(last).slice(1) : 'Ninguna', note: 'Los datos de esta app',
                 tone: n === null ? 'danger' : n > 30 ? 'warn' : 'ok', go: { 'data-view': 'settings' } };
      }
      case 'life': {
        const x = C.lives(state, today)[0];
        if (!x) return { value: 'Sin apuntar', note: 'Pon cuándo los compraste', go: { 'data-view': 'devices' } };
        return { value: x.item.name, note: ui.lifeNote(x.life), tone: x.life.tone, go: open('devices', x.item) };
      }
      case 'missing': {
        const m = C.missing(state);
        return { value: String(m.pending.length), note: m.pending.length ? 'Toca para completarlos' : 'Todo apuntado',
                 tone: m.pending.length ? '' : 'ok', big: true, go: { 'data-complete-go': 'all' } };
      }
    }
    return null;
  }

  /** Lo mismo, para algo tuyo: su estado y lo que más importa de él. */
  function itemTile(kindId, it) {
    const d = ui.describe(kindId, it, today);
    const badge = d.badge || { text: '', tone: '' };
    const t = { label: it.name, value: badge.text, tone: badge.tone === 'muted' ? '' : badge.tone, note: '',
                logo: it, go: { 'data-detail-kind': kindId, 'data-detail-id': it.id } };
    if (VD.show.on()) {
      if (!t.value) t.value = U.kindById(kindId).one;
      return t;
    }

    if (kindId === 'subs') {
      const next = it.active ? C.nextCharge(it, today) : null;
      const left = C.trialDays(it, today);
      t.value = d.value || 'Sin precio';
      t.priv = !d.trial;
      t.tone = '';
      t.noteTone = badge.tone === 'muted' ? '' : badge.tone;
      t.note = left !== null ? ui.trialLeft(left) : badge.text || (next ? 'Se cobra ' + ui.weekDate(next) : '');
    } else if (kindId === 'webs') {
      const exp = C.nextExpiry(it, today);
      if (!badge.text) t.value = exp ? 'Hasta ' + U.formatDate(exp) : 'Sin caducidad';
      t.note = d.value;
      t.priv = false;
      t.privNote = true;
    } else if (kindId === 'devices') {
      // Una copia enlazada y atrasada pesa más que dónde está.
      const late = S.getLinked('devices', it.id).some(function (l) {
        return l.kind === 'copies' && !l.item.archived && ['late', 'never'].indexOf(C.copyStatus(l.item, today).state) >= 0;
      });
      const left = it.warrantyUntil ? U.daysBetween(today, it.warrantyUntil) : -1;
      if (late) { t.note = 'Copia atrasada'; t.noteTone = 'danger'; }
      else if (left >= 0 && left <= 30 && it.status !== 'vendido') {
        t.note = 'Garantía: ' + (left === 0 ? 'acaba hoy' : many(left, 'día', 'días'));
        t.noteTone = 'warn';
      } else t.note = it.location || it.model || '';
    } else if (kindId === 'copies') {
      t.note = it.lastDate ? 'Última ' + ui.relative(today, it.lastDate) : it.where || '';
    } else if (kindId === 'accounts') {
      t.note = it.user || '';
      t.privNote = true;
    } else if (kindId === 'docs') t.note = it.where || '';
    else if (kindId === 'licenses') t.note = it.keyWhere || '';
    else t.note = it.source || '';
    return t;
  }

  function mailTile(m) {
    const t = { label: m.email, privLabel: true, value: many(m.deps.length, 'cosa', 'cosas') + ' dependen', go: { 'data-email': m.email },
                logo: m.self || { name: m.email.split('@')[1], url: m.email.split('@')[1] } };
    if (m.deps.length === 1) t.value = '1 cosa depende';
    if (!m.self) { t.note = 'Apunta su cuenta'; t.noteTone = 'warn'; }
    else if (m.self.twofa === 'no') { t.note = 'Sin verificación'; t.noteTone = 'danger'; }
    else { t.note = 'Con verificación'; t.noteTone = 'ok'; }
    return t;
  }

  /** La clave → su ficha, o null si lo que enseñaba ya no existe. */
  function tileOf(key, state) {
    if (key.indexOf('stat:') === 0) {
      const def = U.byId(U.MOSAIC_STATS, key.slice(5));
      const t = def && statTile(def.id, state);
      if (t) { t.label = def.name; t.noteTone = t.tone; if (!t.big) t.tone = ''; }
      return t || null;
    }
    if (key.indexOf('mail:') === 0) {
      const m = C.emails(state).filter(function (x) { return 'mail:' + x.email === key; })[0];
      return m ? mailTile(m) : null;
    }
    const link = S.resolveLink(key.slice(5));
    return link && !link.item.archived ? itemTile(link.kind, link.item) : null;
  }

  /** El mosaico guardado, o el de serie si aún no has elegido nada. */
  function keys() { return S.getSettings().mosaic || U.MOSAIC_DEFAULT; }

  function tileEl(t) {
    return el('button', Object.assign({ type: 'button', class: 'mos__tile' }, t.go), [
      el('span', { class: 'mos__label' }, [
        t.logo ? ui.logoEl(t.logo, 'xs') : null,
        el('span', { class: 'mos__label-text' + (t.privLabel ? ' private' : ''), text: t.label })
      ]),
      el('span', { class: 'mos__value' + (t.big ? ' mos__value--big' : '') + (t.tone ? ' tone-' + t.tone : '') + (t.priv ? ' private' : ''), text: t.value }),
      typeof t.meter === 'number' ? ui.meter(t.meter) : null,
      t.note ? el('span', { class: 'mos__note' + (t.noteTone ? ' tone-' + t.noteTone : '') + (t.priv || t.privNote ? ' private' : ''), text: t.note }) : null
    ]);
  }

  function renderMosaic(state, day) {
    today = day;
    const empty = !U.KINDS.some(function (k) { return state[k.id].length; });
    els.mosaic.hidden = !S.getSettings().mosaicOn || empty;
    els.mosaic.textContent = '';
    if (!els.mosaic.hidden) {
      const show = VD.show.on();
      keys().filter(function (key) {
        return !show || key.indexOf('item:') === 0 || VD.show.STATS.indexOf(key.replace('stat:', '')) >= 0;
      }).forEach(function (key) {
        const t = tileOf(key, state);
        if (t) els.mosaic.appendChild(tileEl(t));
      });
      if (!show) els.mosaic.appendChild(el('button', { type: 'button', class: 'mos__tile mos__tile--add', 'data-mosaic': 'open' }, [
        ui.icon('plus'), el('span', { text: 'Elegir datos' })
      ]));
    }
    if (els.mosaicModal.open) renderPicker();
  }

  /* ── La ventana para elegir ───────────────────────────────── */

  function nameOf(key, state) {
    if (key.indexOf('stat:') === 0) return (U.byId(U.MOSAIC_STATS, key.slice(5)) || {}).name || '';
    if (key.indexOf('mail:') === 0) return tileOf(key, state) ? key.slice(5) : '';
    const link = S.resolveLink(key.slice(5));
    return link && !link.item.archived ? link.item.name : '';
  }

  function sectionOf(key) {
    if (key.indexOf('stat:') === 0) return 'Dato';
    if (key.indexOf('mail:') === 0) return 'Correo';
    const kind = U.kindById(key.split(':')[1]);
    return kind ? kind.name : '';
  }

  /** Lo elegido que aún existe: es lo que se enseña y lo que se guarda al cambiar algo. */
  function alive() {
    const state = S.getState();
    return keys().filter(function (k) { return nameOf(k, state); });
  }

  function renderPicker() {
    const state = S.getState();
    const chosen = alive();
    els.mosaicCount.textContent = chosen.length + ' de ' + U.MOSAIC_MAX;
    // Tras repintar, el foco vuelve al mismo botón (o a la búsqueda si ya no está).
    const active = document.activeElement;
    const focus = active && active.dataset ? active.dataset.mosaic : '';
    els.mosaicChosen.textContent = '';
    chosen.forEach(function (key, i) {
      const name = nameOf(key, state);
      const btn = function (act, label, text, off) {
        return el('button', { type: 'button', class: 'icon-btn layout__move', 'data-mosaic': act, 'data-key': key,
                              'aria-label': label + ' ' + name, disabled: !!off, text: text });
      };
      els.mosaicChosen.appendChild(el('li', { class: 'layout__row' }, [
        el('span', { class: 'mos-pick__name' }, [
          el('span', { class: 'mos-pick__text' + (key.indexOf('mail:') === 0 ? ' private' : ''), text: name }),
          el('span', { class: 'mos-pick__kind', text: sectionOf(key) })
        ]),
        btn('up', 'Subir', '↑', i === 0),
        btn('down', 'Bajar', '↓', i === chosen.length - 1),
        btn('del', 'Quitar', '✕')
      ]));
    });
    if (!chosen.length) els.mosaicChosen.appendChild(el('li', { class: 'settings__note', text: 'Nada todavía: elige abajo lo que quieras ver.' }));
    renderOptions();
    if (focus && !document.contains(active)) els.mosaicSearch.focus({ preventScroll: true });
  }

  const MAX_OPTIONS = 12;   // por sección, sin buscar

  function renderOptions() {
    const state = S.getState();
    const live = C.live(state);
    const chosen = alive();
    const q = U.plain(els.mosaicSearch.value);
    const groups = [{ name: 'Datos', list: U.MOSAIC_STATS.map(function (s) { return { key: 'stat:' + s.id, name: s.name }; }) },
                    { name: 'Correos', mail: true, list: C.emails(state).map(function (m) { return { key: 'mail:' + m.email, name: m.email }; }) }];
    U.KINDS.forEach(function (k) {
      groups.push({ name: k.name, list: live[k.id].slice().sort(function (a, b) {
        return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
      }).map(function (it) { return { key: 'item:' + k.id + ':' + it.id, name: it.name }; }) });
    });

    els.mosaicOptions.textContent = '';
    groups.forEach(function (g) {
      const free = g.list.filter(function (o) {
        return chosen.indexOf(o.key) < 0 && (!q || U.plain(o.name).indexOf(q) >= 0 || U.plain(g.name).indexOf(q) >= 0);
      });
      if (!free.length) return;
      els.mosaicOptions.appendChild(el('h3', { class: 'settings__sub', text: g.name }));
      const box = el('div', { class: 'tagbar mos-pick__options' });
      free.slice(0, MAX_OPTIONS).forEach(function (o) {
        box.appendChild(el('button', { type: 'button', class: 'tag tag--filter' + (g.mail ? ' private' : ''),
                                       'data-mosaic': 'add', 'data-key': o.key, text: '+ ' + o.name }));
      });
      if (free.length > MAX_OPTIONS) {
        box.appendChild(el('span', { class: 'mos-pick__more', text: 'y ' + (free.length - MAX_OPTIONS) + ' más: usa el buscador' }));
      }
      els.mosaicOptions.appendChild(box);
    });
    if (!els.mosaicOptions.firstChild) {
      els.mosaicOptions.appendChild(el('p', { class: 'settings__note', text: q ? 'Nada con ese nombre.' : 'Ya lo tienes todo puesto.' }));
    }
  }

  function open(day) {
    today = day;
    els.mosaicSearch.value = '';
    renderPicker();
    if (!els.mosaicModal.open) els.mosaicModal.showModal();
  }

  function close() { if (els.mosaicModal.open) els.mosaicModal.close(); }

  /** El mosaico tras una acción de la ventana; null si no cabe más. */
  function change(action, key) {
    const list = alive();
    const i = list.indexOf(key);
    if (action === 'reset') return U.MOSAIC_DEFAULT.slice();
    if (action === 'add') {
      if (list.length >= U.MOSAIC_MAX) return null;
      return i < 0 ? list.concat(key) : list;
    }
    if (i < 0) return list;
    if (action === 'del') { list.splice(i, 1); return list; }
    const j = action === 'up' ? i - 1 : i + 1;
    if (j < 0 || j >= list.length) return list;
    list[i] = list[j];
    list[j] = key;
    return list;
  }

  return { init: init, renderInventory: renderInventory, renderMosaic: renderMosaic, open: open, change: change };
})();
