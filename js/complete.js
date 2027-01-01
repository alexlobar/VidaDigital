/* ============================================================
   complete.js — Completar de uno en uno: la app pregunta lo que
   falta por apuntar y se contesta con un toque.

   Qué falta sale de calc.missing (los datos clave de cada sección,
   U.KEY_FIELDS). Aquí solo se pinta la pregunta; app.js guarda.
   ============================================================ */
window.VD = window.VD || {};

VD.complete = (function () {
  'use strict';

  const U = VD.utils;
  const S = VD.store;
  const C = VD.calc;
  const el = U.createEl;

  const ASK = {
    subs: { price: '¿Cuánto cuesta?', nextDate: '¿Cuándo es el próximo cobro?', account: '¿Con qué cuenta la tienes?',
            payment: '¿Cómo la pagas?', cancelUrl: '¿En qué página se da de baja?' },
    accounts: { user: '¿Con qué usuario o correo entras?', signin: '¿Cómo entras?', recovery: '¿Cómo la recuperarías?',
                twofa: '¿Qué verificación en dos pasos tiene?' },
    apps: { account: '¿Qué cuenta o usuario usas?', login: '¿Cómo se entra?' },
    programs: { source: '¿De dónde se instala?', account: '¿Qué cuenta o usuario usas?' },
    devices: { model: '¿Qué marca y modelo es?', serial: '¿Cuál es su número de serie?', purchaseDate: '¿Cuándo lo compraste?',
               location: '¿Dónde está?' },
    licenses: { keyWhere: '¿Dónde está guardada la clave?', account: '¿Con qué cuenta está?', purchaseDate: '¿Cuándo la compraste?' },
    docs: { expires: '¿Cuándo caduca?', where: '¿Dónde está?', renew: '¿Cómo se renueva?' },
    copies: { where: '¿Dónde se guarda?', lastDate: '¿Cuándo fue la última vez?' },
    webs: { url: '¿Cuál es su dirección?', provider: '¿Con qué proveedor está?', expires: '¿Cuándo caduca o se renueva?' }
  };

  let ui = null;            // { icon, logoEl }
  const els = {};
  let scope = { kind: '', id: '' };
  let later = [];           // saltadas en esta visita
  let current = null;       // { kind, item, field, key }

  function init(helpers) {
    ui = helpers;
    ['completeBody', 'completeScope'].forEach(function (id) { els[id] = document.getElementById(id) || document.createElement('div'); });
  }

  /** De qué sección (o de qué elemento) preguntar. Sin nada, de todo. */
  function setScope(kind, id) {
    scope = { kind: kind || '', id: id || '' };
    later = [];
  }

  function skip() { if (current) later.push(current.key); }
  function restart() { later = []; }
  function getCurrent() { return current; }

  /* ── Respuestas de un toque ───────────────────────────────── */

  function chipsFor(q, today) {
    const f = q.field;
    if (f.type === 'select') {
      return f.options.filter(function (o) { return o.id && o.id !== 'nose'; }).map(function (o) { return [o.id, o.name]; });
    }
    if (f.key === 'purchaseDate') {
      const year = Number(today.slice(0, 4));
      return [0, 1, 2, 3, 4, 5].map(function (n) {
        const y = year - n;
        const mid = y + '-07-01';
        return [mid > today ? y + '-01-01' : mid, n ? String(y) : 'Este año'];
      });
    }
    if (f.key === 'lastDate') {
      return [[today, 'Hoy'], [U.addDaysKey(today, -7), 'Hace una semana'], [U.addDaysKey(today, -30), 'Hace un mes']];
    }
    if (f.type !== 'text' || f.key === 'serial' || f.key === 'model') return [];

    // Lo que ya has puesto en otros: primero, lo que más se repite.
    const count = Object.create(null);
    const label = Object.create(null);
    const add = function (v, n) {
      const k = U.plain(v);
      if (!k) return;
      count[k] = (count[k] || 0) + n;
      if (!label[k]) label[k] = v;
    };
    S.getItems(q.kind).forEach(function (it) { if (typeof it[f.key] === 'string') add(it[f.key], 1); });
    if (f.key === 'account' || f.key === 'user') {
      C.emails(S.getState()).forEach(function (m) { add(m.email, m.deps.length); });
    }
    return Object.keys(count).sort(function (a, b) { return count[b] - count[a]; }).slice(0, 5)
      .map(function (k) { return [label[k], label[k]]; });
  }

  function inputFor(f) {
    const attrs = { id: 'completeInput', name: 'value', class: 'complete__input', type: 'text', autocomplete: 'off',
                    placeholder: f.placeholder || null, 'aria-labelledby': 'completeAsk' };
    if (f.type === 'date') attrs.type = 'date';
    else if (f.type === 'money') attrs.inputmode = 'decimal';
    else if (f.type === 'url') { attrs.inputmode = 'url'; attrs.maxlength = '300'; }
    else attrs.maxlength = '80';
    return el('input', attrs);
  }

  /* ── Pintar ───────────────────────────────────────────────── */

  function renderScope(state) {
    const all = C.missing(state);
    const options = [['', 'Todo (' + all.pending.length + ')']];
    U.KINDS.forEach(function (k) {
      const n = all.pending.filter(function (q) { return q.kind === k.id; }).length;
      if (n || (scope.kind === k.id && !scope.id)) options.push([k.id, k.name + ' (' + n + ')']);
    });
    // Desde una ficha: solo ese elemento, y el desplegable lo dice.
    const one = scope.id ? S.getItem(scope.kind, scope.id) : null;
    if (one) options.push([scope.kind + ':' + scope.id, 'Solo ' + one.name]);
    els.completeScope.textContent = '';
    options.forEach(function (o) { els.completeScope.appendChild(el('option', { value: o[0], text: o[1] })); });
    els.completeScope.value = one ? scope.kind + ':' + scope.id : scope.kind;
  }

  function render(today) {
    const state = S.getState();
    const before = current && current.key;
    const box = els.completeBody;
    const m = C.missing(state, scope);
    renderScope(state);
    box.textContent = '';
    current = m.pending.filter(function (q) { return later.indexOf(q.key) < 0; })[0] || null;

    const n = m.pending.length;
    box.appendChild(el('p', { class: 'complete__progress', role: 'status',
      text: n ? (n === 1 ? 'Queda 1 dato' : 'Quedan ' + n + ' datos') + ' por apuntar' : m.total ? 'Todo apuntado' : 'Nada que completar' }));
    if (m.total) {
      box.appendChild(el('span', { class: 'fill complete__bar' + (n ? '' : ' fill--full'),
                                   '--w': Math.round((m.total - n) / m.total * 100) + '%', 'aria-hidden': 'true' }));
    }

    if (!current) {
      box.appendChild(el('section', { class: 'card tidy__done' }, [
        el('p', { class: 'tidy__big', text: n ? 'Has saltado las que quedan.' : m.total ? '✅ No falta nada.' : 'Aún no hay nada apuntado aquí.' }),
        n ? el('button', { type: 'button', class: 'btn btn--primary', 'data-complete': 'restart', text: 'Volver a las saltadas' }) : null,
        scope.kind ? el('button', { type: 'button', class: 'btn', 'data-complete': 'all', text: 'Seguir con todo lo demás' }) : null,
        el('button', { type: 'button', class: 'btn btn--ghost', 'data-back': '', text: 'Volver' })
      ]));
      return;
    }

    const q = current;
    const kind = U.kindById(q.kind);
    const chips = chipsFor(q, today);
    const ask = el('h2', { class: 'tidy__q', id: 'completeAsk', tabindex: '-1', text: ASK[q.kind][q.field.key] || q.field.label });
    box.appendChild(el('section', { class: 'card tidy__card' }, [
      el('div', { class: 'review__head' }, [
        ui.logoEl(q.item),
        el('span', { class: 'complete__who' }, [
          el('span', { class: 'review__name', text: q.item.name }),
          el('span', { class: 'complete__kind', text: kind.name })
        ])
      ]),
      ask,
      chips.length ? el('div', { class: 'complete__chips' }, chips.map(function (c) {
        return el('button', { type: 'button', class: 'complete__chip', 'data-complete': 'pick', 'data-value': c[0], text: c[1] });
      })) : null,
      q.field.key === 'purchaseDate' ? el('p', { class: 'field__hint',
        text: 'Si eliges solo el año, se apunta el 1 de julio (o el 1 de enero si aún no ha llegado). Con la fecha exacta, mejor.' }) : null,
      q.field.type === 'select' ? null : el('form', { class: 'complete__form', id: 'completeForm', novalidate: true }, [
        inputFor(q.field),
        el('button', { type: 'submit', class: 'btn btn--primary', text: 'Guardar' })
      ]),
      q.field.hint ? el('p', { class: 'field__hint', text: q.field.hint }) : null,
      el('p', { class: 'complete__error', id: 'completeError', role: 'alert', hidden: true }),
      el('div', { class: 'tidy__btns' }, [
        el('button', { type: 'button', class: 'btn', 'data-complete': 'skip', text: 'Saltar' }),
        el('button', { type: 'button', class: 'btn btn--ghost', 'data-complete': 'never', text: 'No hace falta' })
      ])
    ]));
    // Al pasar a la siguiente, el foco va a la pregunta (sin abrir el teclado del móvil).
    if (before && before !== q.key) ask.focus({ preventScroll: true });
  }

  function error(text) {
    const p = document.getElementById('completeError');
    if (!p) return;
    p.textContent = text;
    p.hidden = false;
    const input = document.getElementById('completeInput');
    if (input) input.focus();
  }

  return { init: init, setScope: setScope, skip: skip, restart: restart, current: getCurrent, render: render, error: error };
})();
