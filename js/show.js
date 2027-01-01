/* ============================================================
   show.js — Modo enseñar: para dejarle la app a alguien. Se puede
   mirar, pero no cambiar nada ni ver importes, correos o notas.

   Va por capas, para que un descuido en una no lo enseñe todo:
     1. store.js no guarda ningún cambio mientras está encendido.
     2. Las fichas y las filas solo llevan una lista corta de datos
        (clean y FIELDS): lo demás ni se pinta.
     3. Cualquier correo o importe que aun así llegue a la pantalla se
        tapa (mask) antes de que se vea.
     4. Solo responden los botones de mirar (allowed).
   No cifra nada: para eso está la contraseña de la app, que además
   es la que se pide para salir.
   ============================================================ */
window.VD = window.VD || {};

VD.show = (function () {
  'use strict';

  const U = VD.utils;
  const S = VD.store;
  const C = VD.calc;

  const HOLD_MS = 1500;
  const HIDDEN = '•••';
  const RE_MAIL = /[^\s@<>()«»,;:]+@[^\s@<>()«»,;:]+\.[a-z]{2,}/gi;
  const RE_MONEY = /(?:≈\s*)?\d[\d.]*(?:,\d+)?\s*€/g;

  /* Lo único que enseña una ficha. Lo que no esté aquí, no sale. */
  const FIELDS = ['model', 'status', 'period', 'active', 'nextDate', 'trialEnd', 'purchaseDate', 'warrantyUntil',
                  'lifeYears', 'lastUsed', 'lastCharged', 'expires', 'issued', 'method', 'frequency', 'lastDate',
                  'migration', 'autoRenew'];
  /* Los datos calculados del mosaico que se pueden enseñar. */
  const STATS = ['trial', 'copies', 'devices', 'doc', 'life'];

  let ui = null;            // { toast, pages }
  const els = {};
  let observer = null;
  let masked = [];          // lo tapado, para devolverlo al salir

  function on() {
    return !!S.getState() && S.getSettings().showMode === true;
  }

  function init(helpers) {
    ui = helpers;
    ['showBar', 'btnShowExit', 'showExitText', 'showModal', 'showForm', 'showPassword', 'showError', 'btnShowCancel', 'btnShowOk']
      .forEach(function (id) { els[id] = document.getElementById(id) || document.createElement('div'); });

    document.addEventListener('click', function (e) {
      if (!on() || allowed(e.target)) return;
      if (!e.target.closest('button, a, summary, select, input, textarea, label')) return;
      stop(e);
      ui.toast('Modo enseñar: solo se puede mirar.', { icon: '👁' });
    }, true);
    ['change', 'submit'].forEach(function (type) {
      document.addEventListener(type, function (e) {
        if (on() && !e.target.closest('#showModal') && e.target.type !== 'search') stop(e);
      }, true);
    });

    initHold();
    els.showForm.addEventListener('submit', onPassword);
    els.btnShowCancel.addEventListener('click', closeModal);
  }

  function stop(e) { e.preventDefault(); e.stopPropagation(); }

  /** Lo que se puede tocar: moverse por la app, buscar y abrir fichas. */
  function allowed(t) {
    if (t.closest('#showBar, #showModal, input[type="search"], .skip-link')) return true;
    const nav = t.closest('[data-view]');
    if (nav) return ui.pages.indexOf(nav.dataset.view) < 0;
    return !!t.closest('[data-back], .item[data-id], .event[data-id], [data-detail-kind], [data-toggle-archived], ' +
                       '[data-tag-filter], [data-dock-search], #btnDetailClose, #btnDetailDone');
  }

  /* ── Lo que se enseña ─────────────────────────────────────── */

  /** Lo que describe() dice de un elemento, sin nada privado. */
  function clean(kindId, it, d, today) {
    const meta = [];
    if (kindId === 'devices') {
      if (it.model) meta.push(it.model);
      if (it.warrantyUntil && it.warrantyUntil >= today) meta.push('Garantía hasta ' + U.formatDate(it.warrantyUntil));
    } else if (kindId === 'subs' && it.active && !d.trial) {
      const next = C.nextCharge(it, today);
      if (next) meta.push('Próximo cobro ' + U.formatDate(next));
    }
    // En las cuentas la insignia dice si tienen verificación: eso no se cuenta.
    return { meta: meta, value: '', badge: kindId === 'accounts' ? null : d.badge, dim: d.dim, star: false,
             trial: d.trial, countdown: d.countdown, chips: [], life: d.life };
  }

  /* ── Tapar correos e importes ─────────────────────────────── */

  function hide(text) { return text.replace(RE_MAIL, HIDDEN).replace(RE_MONEY, HIDDEN + ' €'); }

  function maskText(node) {
    const after = hide(node.data);
    if (after === node.data) return;
    masked.push({ node: node, text: node.data, now: after });
    node.data = after;
  }

  function maskAttrs(node) {
    ['title', 'aria-label'].forEach(function (a) {
      const v = node.getAttribute(a);
      if (!v || hide(v) === v) return;
      masked.push({ node: node, attr: a, text: v });
      node.setAttribute(a, hide(v));
    });
  }

  function mask(root) {
    if (root.nodeType === 3) { maskText(root); return; }
    if (root.nodeType !== 1 || root.closest('script, style')) return;
    maskAttrs(root);
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const n = walk.currentNode;
      if (n.nodeType === 3) { if (!n.parentNode.closest('script, style')) maskText(n); } else maskAttrs(n);
    }
  }

  function unmask() {
    masked.forEach(function (m) {
      if (!m.node.isConnected) return;
      if (m.attr) m.node.setAttribute(m.attr, m.text);
      else if (m.node.data === m.now) m.node.data = m.text;
    });
    masked = [];
  }

  /** Enciende o apaga lo visible según el ajuste. La llama app.js en cada repintado. */
  function apply() {
    const active = on();
    els.showBar.hidden = !active;
    if (active === (document.documentElement.dataset.show === 'on')) return;
    if (active) {
      document.documentElement.dataset.show = 'on';
      els.showExitText.textContent = S.isEncrypted() ? 'Salir' : 'Mantén pulsado para salir';
      mask(document.body);
      // Avisa antes de que el navegador pinte: lo nuevo no se llega a ver.
      observer = new MutationObserver(function (list) {
        list.forEach(function (m) {
          if (m.type === 'characterData') maskText(m.target);
          else Array.prototype.forEach.call(m.addedNodes, mask);
        });
      });
      observer.observe(document.body, { childList: true, characterData: true, subtree: true });
    } else {
      if (observer) observer.disconnect();
      observer = null;
      unmask();
      delete document.documentElement.dataset.show;
    }
  }

  /* ── Salir ────────────────────────────────────────────────
     Con contraseña en la app, se pide. Sin ella, mantener pulsado:
     evita salir sin querer, pero no a quien quiera salir. ──── */

  function initHold() {
    const b = els.btnShowExit;
    let timer = null;
    const cancel = function () {
      if (timer) { clearTimeout(timer); timer = null; }
      b.classList.remove('is-holding');
    };
    const start = function () {
      if (S.isEncrypted() || timer) return;
      b.classList.add('is-holding');
      timer = setTimeout(function () { cancel(); exit(); }, HOLD_MS);
    };
    b.addEventListener('pointerdown', start);
    ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(function (t) { b.addEventListener(t, cancel); });
    b.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) start(); });
    b.addEventListener('keyup', cancel);
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    b.addEventListener('click', function () { if (S.isEncrypted()) openModal(); });
  }

  function exit() {
    S.setShowMode(false);
    ui.toast('Modo enseñar terminado: vuelves a ver todo.', { type: 'success', icon: '👁' });
  }

  function openModal() {
    els.showPassword.value = '';
    els.showError.hidden = true;
    if (!els.showModal.open) els.showModal.showModal();
    els.showPassword.focus();
  }

  function closeModal() {
    els.showPassword.value = '';
    if (els.showModal.open) els.showModal.close();
  }

  function onPassword(e) {
    e.preventDefault();
    const fail = function () {
      els.btnShowOk.disabled = false;
      els.showError.textContent = 'Esa no es la contraseña.';
      els.showError.hidden = false;
      els.showPassword.select();
    };
    if (!els.showPassword.value) { fail(); return; }
    els.btnShowOk.disabled = true;
    S.checkPassword(els.showPassword.value).then(function (ok) {
      if (ok === false) { fail(); return; }
      els.btnShowOk.disabled = false;
      closeModal();
      exit();
    }, fail);
  }

  return { init: init, on: on, apply: apply, clean: clean, FIELDS: FIELDS, STATS: STATS };
})();
