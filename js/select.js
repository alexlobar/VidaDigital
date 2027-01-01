/* ============================================================
   select.js — Cambiar varias a la vez: marcar filas de una lista y
   ponerles la misma categoría, estado, dueño o etiqueta.

   Pinta y lee, pero no escribe: read() devuelve qué cambiar y lo
   guarda app.js con store.updateMany, en un solo paso con Deshacer.
   ============================================================ */
window.VD = window.VD || {};

VD.select = (function () {
  'use strict';

  const U = VD.utils;
  const S = VD.store;
  const el = U.createEl;

  /* Desplegables que no tiene sentido igualar, y textos que sí. */
  const SKIP = ['period'];
  const TEXTS = ['payment', 'location'];
  const NONE = '__igual';       // «No cambiar»
  const OTHER = '__otra';

  let kind = null;              // sección en la que se está eligiendo
  let ids = [];
  const els = {};

  function init() {
    ['bulkBar', 'bulkCount', 'btnBulkAll', 'btnBulkEdit', 'btnBulkArchive', 'bulkModal', 'bulkTitle', 'bulkFields', 'bulkError']
      .forEach(function (id) { els[id] = document.getElementById(id) || document.createElement('div'); });
    els.bulkModal.addEventListener('click', function (e) { if (e.target === els.bulkModal) closeForm(); });
    els.bulkFields.addEventListener('change', function (e) {
      if (e.target.name !== 'owner') return;
      const other = els.bulkFields.querySelector('[name="ownerOther"]');
      other.hidden = e.target.value !== OTHER;
      if (!other.hidden) other.focus();
    });
  }

  function active() { return kind; }
  function chosen() { return ids.slice(); }

  function rows() {
    return kind ? Array.prototype.slice.call(document.querySelectorAll('#' + kind + 'List .item[data-id]')) : [];
  }

  function items() {
    return ids.map(function (id) { return S.getItem(kind, id); }).filter(Boolean);
  }

  function start(kindId, id) {
    kind = kindId;
    ids = id ? [id] : [];
    document.documentElement.dataset.selecting = 'on';
    sync(kindId);
  }

  function stop() {
    if (!kind) return;
    rows().forEach(function (r) { r.classList.remove('is-picked'); r.removeAttribute('aria-pressed'); });
    kind = null;
    ids = [];
    delete document.documentElement.dataset.selecting;
    els.bulkBar.hidden = true;
    closeForm();
  }

  function toggle(id) {
    const i = ids.indexOf(id);
    if (i >= 0) ids.splice(i, 1);
    else ids.push(id);
    sync(kind);
  }

  /** «Todas»: las que se ven con el filtro puesto; si ya lo están, ninguna. */
  function toggleAll() {
    const seen = rows().map(function (r) { return r.dataset.id; });
    const all = seen.length && seen.every(function (id) { return ids.indexOf(id) >= 0; });
    ids = all ? ids.filter(function (id) { return seen.indexOf(id) < 0; })
              : ids.concat(seen.filter(function (id) { return ids.indexOf(id) < 0; }));
    sync(kind);
  }

  /** Tras pintar una lista: marca las filas elegidas y olvida lo que ya no existe. */
  function sync(kindId) {
    if (!kind || kindId !== kind) return;
    ids = ids.filter(function (id) { return !!S.getItem(kind, id); });
    const list = rows();
    if (!list.length && !ids.length) { stop(); return; }
    list.forEach(function (r) {
      const picked = ids.indexOf(r.dataset.id) >= 0;
      r.classList.toggle('is-picked', picked);
      r.setAttribute('aria-pressed', picked ? 'true' : 'false');
    });
    const n = ids.length;
    // Lo elegido puede quedar fuera de la vista al buscar o filtrar: se dice.
    const out = ids.filter(function (id) { return !list.some(function (r) { return r.dataset.id === id; }); }).length;
    els.bulkBar.hidden = false;
    els.bulkCount.textContent = (n ? n + (n === 1 ? ' elegido' : ' elegidos') : 'Toca los que quieras') +
                                (out ? ' (' + out + ' sin ver)' : '');
    els.btnBulkAll.textContent = list.length && list.every(function (r) { return ids.indexOf(r.dataset.id) >= 0; }) ? 'Ninguno' : 'Todos';
    els.btnBulkEdit.disabled = els.btnBulkArchive.disabled = !n;
    els.btnBulkArchive.textContent = archives() ? 'Archivar' : 'Desarchivar';
  }

  /** Archivar si queda alguno sin archivar; si no, recuperarlos. */
  function archives() {
    const list = items();
    return !list.length || list.some(function (it) { return !it.archived; });
  }

  /* ── La ventana ───────────────────────────────────────────── */

  function field(label, control, extra) {
    return el('div', { class: 'field' }, [
      el('label', { class: 'field__label', for: control.id, text: label }), control, extra || null
    ]);
  }

  function select(name, options) {
    const s = el('select', { id: 'b_' + name, name: name }, [el('option', { value: NONE, text: 'No cambiar' })]
      .concat(options.map(function (o) { return el('option', { value: o[0], text: o[1] }); })));
    s.value = NONE;
    return s;
  }

  function owners() {
    const seen = Object.create(null);
    U.KINDS.forEach(function (k) {
      S.getItems(k.id).forEach(function (it) { if (it.owner && !seen[U.plain(it.owner)]) seen[U.plain(it.owner)] = it.owner; });
    });
    return Object.keys(seen).sort().map(function (k) { return seen[k]; });
  }

  function openForm() {
    const def = U.kindById(kind);
    if (!def || !ids.length) return;
    const n = ids.length;
    els.bulkTitle.textContent = 'Cambiar ' + n + (n === 1 ? ' elemento' : ' elementos');
    els.bulkError.hidden = true;
    els.bulkFields.textContent = '';

    def.fields.forEach(function (f) {
      if (f.type === 'select' && SKIP.indexOf(f.key) < 0) {
        els.bulkFields.appendChild(field(f.label, select(f.key, f.options.map(function (o) { return [o.id, o.name]; }))));
      } else if (f.key === 'owner') {
        const other = el('input', { type: 'text', name: 'ownerOther', maxlength: '80', placeholder: 'Nombre',
                                    'aria-label': 'Nombre de la persona', autocomplete: 'off', hidden: true });
        els.bulkFields.appendChild(field(f.label, select('owner', [['', 'Tuyo']]
          .concat(owners().map(function (o) { return [o, o]; }), [[OTHER, 'Otra persona…']])), other));
      } else if (TEXTS.indexOf(f.key) >= 0) {
        els.bulkFields.appendChild(field(f.label, el('input', { type: 'text', id: 'b_' + f.key, name: f.key, maxlength: '80',
                                                                placeholder: 'Vacío = no cambiar', autocomplete: 'off' })));
      }
    });

    els.bulkFields.appendChild(field('Añadir etiqueta', el('input', { type: 'text', id: 'b_addTag', name: 'addTag', maxlength: '60',
                                                                    placeholder: 'trabajo, familia…', autocomplete: 'off' })));
    const tags = Object.create(null);
    items().forEach(function (it) { (it.tags || []).forEach(function (t) { tags[U.plain(t)] = t; }); });
    const own = Object.keys(tags).sort();
    if (own.length) {
      els.bulkFields.appendChild(field('Quitar etiqueta', select('delTag', own.map(function (k) { return [k, '#' + tags[k]]; }))));
    }
    if (!els.bulkModal.open) els.bulkModal.showModal();
  }

  function closeForm() { if (els.bulkModal && els.bulkModal.open) els.bulkModal.close(); }

  /**
   * Lo elegido en la ventana, como función: elemento → qué cambia en él.
   * null si no se ha elegido nada (y lo dice en la propia ventana).
   */
  function read() {
    const patch = {};
    let add = [];
    let del = null;
    Array.prototype.forEach.call(els.bulkFields.querySelectorAll('select, input'), function (c) {
      const v = c.value.trim();
      if (c.name === 'addTag') add = v.split(',').map(function (t) { return t.trim().replace(/^#/, ''); }).filter(Boolean);
      else if (c.name === 'delTag') del = v === NONE ? null : v;
      else if (c.name === 'ownerOther') { if (!c.hidden && v) patch.owner = v; }
      else if (c.tagName === 'SELECT') { if (v !== NONE && v !== OTHER) patch[c.name] = v; }
      else if (v) patch[c.name] = v;
    });
    if (!Object.keys(patch).length && !add.length && del === null) {
      els.bulkError.textContent = 'Elige al menos una cosa para cambiar.';
      els.bulkError.hidden = false;
      return null;
    }
    return function (it) {
      const out = Object.assign({}, patch);
      if (add.length || del !== null) {
        out.tags = (it.tags || []).filter(function (t) { return U.plain(t) !== del; }).concat(add);
      }
      return out;
    };
  }

  return { init: init, active: active, chosen: chosen, start: start, stop: stop, toggle: toggle, toggleAll: toggleAll,
           sync: sync, archives: archives, openForm: openForm, closeForm: closeForm, read: read };
})();
