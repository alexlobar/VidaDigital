/* ============================================================
   app.js — Conecta los eventos con el store, exporta e importa
   copias y arranca la app.
   ============================================================ */
window.VD = window.VD || {};

VD.app = (function () {
  'use strict';

  const U = VD.utils;
  const S = VD.store;
  const UI = VD.ui;

  let today = U.todayKey();
  let view = 'home';

  /* ── Repintado ────────────────────────────────────────────
     El store avisa de qué ha cambiado; aquí se apunta en `dirty` y se
     pinta una sola vez por fotograma, aunque un clic dispare varios
     eventos (borrar y deshacer, importar…). ─────────────────── */

  const dirty = {};
  let frame = null;

  function scheduleFlush() {
    if (frame) return;
    frame = window.requestAnimationFrame(flush);
  }

  function flush() {
    frame = null;
    const d = Object.assign({}, dirty);
    Object.keys(dirty).forEach(function (k) { delete dirty[k]; });

    if (d.all || d.settings) {
      VD.show.apply();
      const st = S.getSettings();
      UI.applyTheme(st.theme, st.accent, st.density, st.discreet, st.contrast);
      UI.renderSettings(today);
      UI.renderUnsaved();
    }
    U.KINDS.forEach(function (k) {
      if (d.all || d[k.id]) UI.renderList(k.id, today);
    });
    // El resumen lo cruza todo: cualquier cambio en los datos le afecta,
    // y los ajustes deciden qué tarjetas y secciones enseña.
    if (d.all || d.home || d.settings) UI.renderHome(today);
    if (d.all || d.settings) renderPage();
    if (d.all) UI.refreshDetail(today);
  }

  function renderAll() {
    dirty.all = true;
    flush();
  }

  function onStoreEvent(event, payload) {
    if (event === 'items') {
      // Todo: las filas enseñan los nombres de lo enlazado, que puede
      // estar en otra sección (renombrar una cuenta cambia la fila de su
      // suscripción). Son listas cortas; repintarlas cuesta poco.
      dirty.all = true;
    } else if (event === 'settings') {
      dirty.settings = true;
    } else if (event === 'replace') {
      dirty.all = true;
    } else if (event === 'error') {
      UI.toast(payload && payload.type === 'quota'
        ? 'No queda espacio para guardar. Mira Ajustes → Versión y exporta una copia.'
        : 'No se ha podido guardar el último cambio.', {
        type: 'error', icon: '⚠️', action: { label: 'Exportar', onClick: exportJson }
      });
      return;
    } else if (event === 'external') {
      // Otra ventana (la app instalada o una pestaña) ha guardado: lo de
      // aquí es viejo y ya no se guarda. Se recarga en cuanto se pueda.
      reloadWhenIdle('Has cambiado los datos en otra ventana de la app: se recarga para no pisarlos.');
      return;
    }
    scheduleFlush();
  }

  /* ── Navegación ───────────────────────────────────────────
     La vista va en el hash (#subs) para que recargar o el botón
     atrás del móvil te dejen donde estabas. ─────────────────── */

  function go(name, push) {
    const from = view;
    view = UI.showView(name);
    const hash = view === 'home' ? '' : '#' + view;
    if (location.hash !== hash) {
      const url = location.pathname + location.search + hash;
      // Se apunta si se llegó desde el Resumen: así ‹ vuelve con el
      // historial (y el botón atrás del móvil hace lo mismo) en vez de
      // apilar otra entrada.
      if (push) history.pushState({ fromHome: from === 'home' }, '', url);
      else history.replaceState(null, '', url);
    }
    if (view === 'settings') UI.renderBuildInfo();
    renderPage();
  }

  /** Las páginas para imprimir se pintan al entrar y al cambiar los datos. */
  function renderPage() {
    if (view === 'emergency') UI.renderEmergency(today);
    else if (view === 'lost') UI.renderLost(today);
    else if (view === 'legacy') UI.renderLegacy(today);
    else if (view === 'emailmove') UI.renderEmailMove(today);
    else if (view === 'discover') UI.renderDiscover();
    else if (view === 'trip') UI.renderTrip(today);
    else if (view === 'datamap') UI.renderDataMap(today);
    else if (view === 'tidy') UI.renderTidy(today);
    else if (view === 'complete') VD.complete.render(today);
  }

  /* ── Bajas en curso ───────────────────────────────────────── */

  function cancelPatch(id, patch, text, icon) {
    const sub = S.getItem('subs', id);
    if (!sub) return;
    const before = {};
    Object.keys(patch).forEach(function (k) { before[k] = sub[k]; });
    S.saveItem('subs', Object.assign({ id: id }, patch));
    UI.toast('«' + sub.name + '» ' + text, {
      type: 'success', icon: icon,
      action: { label: 'Deshacer', onClick: function () { S.saveItem('subs', Object.assign({ id: id }, before)); } }
    });
  }

  /** «He pedido la baja hoy»: se apunta la fecha y se ofrece poner el último cobro. */
  function cancelAsked(id) {
    const sub = S.getItem('subs', id);
    if (!sub) return;
    S.saveItem('subs', { id: id, cancelAsked: today });
    UI.toast('«' + sub.name + '»: baja pedida hoy. Pon cuándo es el último cobro y te aviso si vuelven a cobrar.', {
      icon: '✍️', duration: 8000,
      action: { label: 'Último cobro', onClick: function () { UI.openForm('subs', S.getItem('subs', id)); } }
    });
  }

  /* ── Completar de uno en uno ──────────────────────────────── */

  /** 'all', una sección ('devices') o un elemento ('devices:abc'). */
  function startComplete(where) {
    const p = where === 'all' ? [] : where.split(':');
    VD.complete.setScope(p[0], p[1]);
    UI.closeDetail();
    if (view === 'complete') VD.complete.render(today);
    else go('complete', true);
  }

  function setSkip(key, add) {
    const list = S.getSettings().completeSkip.filter(function (k) { return k !== key; });
    if (add) list.push(key);
    S.setSetting('completeSkip', list);
  }

  function completeAction(action, value) {
    const q = VD.complete.current();
    if (action === 'pick') completeSave(value);
    else if (action === 'never' && q) {
      setSkip(q.key, true);
      UI.toast('No te lo vuelvo a preguntar.', { action: { label: 'Deshacer', onClick: function () { setSkip(q.key, false); } } });
    } else {
      if (action === 'skip') VD.complete.skip();
      else if (action === 'restart') VD.complete.restart();
      else if (action === 'all') VD.complete.setScope('', '');
      VD.complete.render(today);
    }
  }

  function completeSave(raw) {
    const q = VD.complete.current();
    const item = q && S.getItem(q.kind, q.item.id);
    if (!item) return;
    const f = q.field;
    let value = String(raw).trim();
    if (!value) { VD.complete.error('Escribe la respuesta, o pulsa «Saltar».'); return; }
    if (f.type === 'money') {
      value = U.parseMoney(value);
      if (value === null || isNaN(value)) { VD.complete.error('No es un importe válido. Ejemplo: 9,99'); return; }
    }
    if (f.type === 'url' && !U.safeUrl(value)) { VD.complete.error('No parece una dirección web. Ejemplo: netflix.com'); return; }
    if (f.type === 'date' && !U.isValidKey(value)) { VD.complete.error('Elige una fecha.'); return; }

    // «Sin verificación» es una respuesta, aunque el dato siga siendo el de
    // partida: se apunta como contestada para no preguntarla otra vez.
    if (U.isBlank(f.key, value)) { setSkip(q.key, true); return; }
    const before = {};
    before[f.key] = item[f.key];
    const patch = { id: item.id };
    patch[f.key] = value;
    if (!S.saveItem(q.kind, patch)) { VD.complete.error('No se ha podido guardar.'); return; }
    UI.toast('«' + item.name + '»: apuntado.', { type: 'success', icon: '✓',
      action: { label: 'Deshacer', onClick: function () { S.saveItem(q.kind, Object.assign({ id: item.id }, before)); } } });
  }

  /* ── Cambiar varias a la vez ──────────────────────────────── */

  function changeMany(patchOf, done) {
    const kindId = VD.select.active();
    const changed = S.updateMany(kindId, VD.select.chosen(), patchOf);
    if (!changed.length) { UI.toast('Ya estaban así: no ha cambiado nada.', { icon: '✓' }); return; }
    UI.toast(changed.length + (changed.length === 1 ? ' ' + done[0] : ' ' + done[1]) + '.', {
      type: 'success', icon: '✓',
      action: { label: 'Deshacer', onClick: function () {
        S.updateMany(kindId, changed.map(function (c) { return c.id; }), function (it) {
          return changed.filter(function (c) { return c.id === it.id; })[0].patch;
        });
      } }
    });
  }

  function selectAction(action, kindId) {
    if (action === 'start') { UI.closeDetail(); VD.select.start(kindId); }
    else if (action === 'stop') VD.select.stop();
    else if (action === 'all') VD.select.toggleAll();
    else if (action === 'form') VD.select.openForm();
    else if (action === 'close') VD.select.closeForm();
    else if (action === 'archive') {
      const archive = VD.select.archives();
      changeMany(function () { return { archived: archive }; }, archive ? ['archivado', 'archivados'] : ['recuperado', 'recuperados']);
      VD.select.stop();
    }
  }

  /* ── Limpieza de cuentas ──────────────────────────────────── */

  function tidyAnswer(value) {
    const p = value.split(':');
    const acc = S.getItem('accounts', p[1]);
    if (!acc) return;
    if (p[0] === 'skip') { UI.tidySkip(acc.id); UI.renderTidy(today); return; }
    if (p[0] === 'si') {
      const before = acc.reviewedAt;
      S.markReviewed('accounts', acc.id);
      UI.toast('«' + acc.name + '»: la sigues usando. ✓', {
        icon: '👍', action: { label: 'Deshacer', onClick: function () { S.saveItem('accounts', { id: acc.id, reviewedAt: before }); } }
      });
    } else {
      S.saveItem('accounts', { id: acc.id, status: 'borrar' });
      UI.toast('«' + acc.name + '» pasa a «Cuentas para borrar».', {
        icon: '🧹', action: { label: 'Deshacer', onClick: function () { S.saveItem('accounts', { id: acc.id, status: 'uso' }); } }
      });
    }
  }

  /* ── Antes de un viaje y mapa de tus datos ────────────────── */

  function setTrip(patch) {
    S.setSetting('trip', Object.assign({}, S.getSettings().trip, patch));
  }

  function setDataMap(typeId, patch) {
    const map = Object.assign({}, S.getSettings().dataMap);
    map[typeId] = Object.assign({}, map[typeId], patch);
    S.setSetting('dataMap', map);
  }

  /** Menú de la pulsación larga en una fila. */
  function rowAction(act, kindId, id) {
    UI.closeRowMenu();
    const item = S.getItem(kindId, id);
    if (!item) return;
    if (act === 'edit') UI.openForm(kindId, item);
    else if (act === 'duplicate') {
      UI.openForm(kindId, item, { copy: true });
      UI.toast('Es una copia: cambia lo que haga falta y pulsa Guardar.', { icon: '⧉' });
    } else if (act === 'archive') toggleArchived(kindId, id);
    else if (act === 'select') { UI.closeDetail(); VD.select.start(kindId, id); }
    else if (act === 'copy') copyText(item.user || item.account || '');
    else if (act === 'card') UI.openCard(kindId, item, today);
  }

  /* ── Cambio de correo ─────────────────────────────────────── */

  function setEmailMove(from, to) {
    S.setSetting('emailMove', { from: from, to: to });
  }

  /** «📨 Cambiar este correo» desde la ficha: empieza (o sigue) el cambio de ese correo. */
  function startEmailMove(email) {
    const mv = S.getSettings().emailMove;
    UI.closeDetail();
    setEmailMove(email, mv.from === email ? mv.to : '');
    go('emailmove', true);
  }

  /** «✓ Pasada»: cambia el correo antiguo por el nuevo en ese elemento, con Deshacer. */
  function moveItem(key) {
    const p = key.split(':');
    const mv = S.getSettings().emailMove;
    const item = S.getItem(p[0], p[1]);
    const field = p[0] === 'accounts' ? 'user' : 'account';
    if (!item || !mv.from || !mv.to) return;
    const before = item[field] || '';
    const re = new RegExp(mv.from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig');
    const after = before.replace(re, mv.to);
    if (after === before) return;
    const patch = { id: item.id };
    patch[field] = after;
    S.saveItem(p[0], patch);
    UI.toast('«' + item.name + '» pasada a ' + mv.to + '.', {
      type: 'success', icon: '📨',
      action: { label: 'Deshacer', onClick: function () { const back = { id: item.id }; back[field] = before; S.saveItem(p[0], back); } }
    });
  }

  /* ── ¿Tienes cuenta en…? ──────────────────────────────────── */

  function discoverYes(i) {
    const d = U.DISCOVER[i];
    if (!d) return;
    const saved = S.saveItem('accounts', { name: d.name, category: d.category, url: d.url, status: 'uso' });
    if (!saved) return;
    UI.toast('«' + d.name + '» apuntada. Completa su usuario y la verificación.', {
      type: 'success', icon: '🔑', duration: 7000,
      action: { label: 'Completar', onClick: function () { UI.openForm('accounts', S.getItem('accounts', saved.id)); } }
    });
  }

  function discoverSkip(i, add) {
    const d = U.DISCOVER[i];
    if (!d) return;
    const list = S.getSettings().discoverSkip.filter(function (n) { return n !== d.name; });
    if (add) list.push(d.name);
    S.setSetting('discoverSkip', list);
  }

  /** «🔑 He cambiado la contraseña hoy» (solo la fecha), con Deshacer. */
  function passwordToday(id) {
    const acc = S.getItem('accounts', id);
    if (!acc) return;
    const before = acc.pwChanged;
    S.saveItem('accounts', { id: id, pwChanged: today });
    UI.toast('«' + acc.name + '»: contraseña cambiada hoy.', {
      type: 'success', icon: '🔑',
      action: { label: 'Deshacer', onClick: function () { S.saveItem('accounts', { id: id, pwChanged: before }); } }
    });
  }

  /** «¿La usas?»: apunta la respuesta de este mes, con Deshacer. */
  function answerUsage(value) {
    const p = value.split(':');
    const sub = S.getItem('subs', p[0]);
    if (!sub) return;
    const month = today.slice(0, 7);
    const before = (sub.usage || {})[month] || null;
    S.setUsage('subs', sub.id, month, p[1]);
    const streak = VD.calc.unusedStreak(S.getItem('subs', sub.id), month);
    UI.toast(p[1] === 'si' ? '«' + sub.name + '»: la usas. ✓'
             : streak >= 2 ? '«' + sub.name + '»: ' + streak + ' meses sin usarla. ¿Darte de baja?'
             : '«' + sub.name + '»: este mes no la has usado.', {
      icon: p[1] === 'si' ? '👍' : '💤',
      action: { label: 'Deshacer', onClick: function () { S.setUsage('subs', sub.id, month, before); } }
    });
  }

  /** Tareas de la tarjeta Salud digital que no abren un elemento. */
  function healthAction(action) {
    if (action === 'add-accounts') UI.openForm('accounts', null);
    else if (action === 'add-copies') UI.openForm('copies', null);
    else if (action === 'review') startReview();
    else if (action === 'backup') {
      // Igual que en Ajustes: en el móvil, al menú Compartir (Drive); en el ordenador, descarga.
      const touch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      if (touch) shareBackup(); else exportJson();
    }
  }

  /** Franja «Hoy»: lleva a la tarjeta (desplegándola si estaba plegada). */
  function scrollToCard(id) {
    if (view !== 'home') go('home', false);
    const card = document.getElementById(id);
    if (!card || card.hidden) return;
    const key = id.replace(/Card$/, '');
    UI.els.homeMore.open = true;       // la tarjeta vive dentro de «Más detalles»
    if (S.getSettings().foldedCards.indexOf(key) >= 0) toggleCardFold(key);
    card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /** ‹ de cada sección: vuelve al Resumen. */
  function back() {
    if (history.state && history.state.fromHome) history.back();
    else go('home', false);
  }

  /* ── Formulario ───────────────────────────────────────────── */

  /** Tocar un elemento abre su ficha de detalle; desde ahí, Editar. */
  function openItem(kindId, id) {
    const item = S.getItem(kindId, id);
    if (item) UI.openDetail(kindId, item, today);
  }

  /** Copiar al portapapeles (usuario, cuenta, nº de serie…) desde la ficha. */
  function copyText(text) {
    const done = function () { UI.toast('Copiado: ' + text, { type: 'success', icon: '📋' }); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { copyFallback(text) ? done() : copyFailed(); });
    } else if (copyFallback(text)) done();
    else copyFailed();
  }

  /** Sin la API del portapapeles (http, navegadores viejos): el truco de siempre. */
  function copyFallback(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    (UI.els.cardModal.open ? UI.els.cardModal : UI.els.detailModal.open ? UI.els.detailModal : document.body).appendChild(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    area.remove();
    return ok;
  }

  function copyFailed() {
    UI.toast('No se ha podido copiar: mantén pulsado el texto para copiarlo.', { type: 'error', icon: '⚠️' });
  }

  /** El mosaico del Resumen: abrir la ventana, añadir, quitar u ordenar. */
  function mosaicAction(action, key) {
    if (action === 'open') { VD.home.open(today); return; }
    const next = VD.home.change(action, key);
    if (next) S.setSetting('mosaic', next);
    else UI.toast('Caben ' + U.MOSAIC_MAX + ' datos: quita alguno para poner otro.', { icon: '🧩' });
  }

  /** ▾ de una tarjeta del Resumen: plegarla o desplegarla (se recuerda). */
  function toggleCardFold(id) {
    const folded = S.getSettings().foldedCards.slice();
    const i = folded.indexOf(id);
    if (i >= 0) folded.splice(i, 1);
    else folded.push(id);
    UI.focusAfterRender(['[data-card-fold="' + id + '"]']);
    S.setSetting('foldedCards', folded);
  }

  function onFormSubmit(e) {
    e.preventDefault();
    const read = UI.readForm();
    if (!read) return;

    const isNew = !read.data.id;
    read.data.editedAt = today;   // para la marca «Editado» de esta semana
    const saved = S.saveItem(read.kind, read.data);
    if (!saved) {
      UI.toast(isNew && S.getItems(read.kind).length >= S.MAX_ITEMS
        ? 'Esta sección ya tiene ' + S.MAX_ITEMS + ' elementos, el máximo. Borra alguno para añadir otro.'
        : 'No se ha podido guardar: revisa los datos.', { type: 'error', icon: '⚠️' });
      return;
    }
    UI.closeForm();
    UI.toast(isNew ? '«' + saved.name + '» añadido.' : 'Cambios guardados.', { type: 'success', icon: '✓' });
  }

  /** Borrar pide confirmación y además deja unos segundos para deshacer. */
  function deleteOpen() {
    const f = UI.formState();
    const item = f.kind && f.id ? S.getItem(f.kind, f.id) : null;
    if (!item) return;
    if (!window.confirm('¿Borrar «' + item.name + '»?')) return;

    const removed = S.removeItem(f.kind, f.id);
    UI.closeForm();
    UI.toast('«' + item.name + '» borrado.', {
      icon: '🗑️',
      action: { label: 'Deshacer', onClick: function () { S.restoreItem(removed); } }
    });
  }

  /** Saltar desde el formulario a un elemento enlazado. */
  function openLinked(kindId, id) {
    const item = S.getItem(kindId, id);
    if (!item) return;
    if (UI.formDirty() && !window.confirm('Tienes cambios sin guardar en este formulario. ¿Descartarlos y abrir «' +
                                          item.name + '»?')) return;
    UI.openForm(kindId, item);
  }

  /* ── Copias de seguridad ──────────────────────────────────── */

  /** «Hecha hoy»: apunta la fecha, con unos segundos para deshacerlo. */
  /** «Usado» / «Cargado» de un dispositivo: la fecha a hoy, con Deshacer. */
  function markDeviceToday(id, field) {
    const device = S.getItem('devices', id);
    if (!device) return;
    const before = device[field];
    const what = field === 'lastUsed' ? 'usado' : 'cargado';
    if (before === today) {
      UI.toast('«' + device.name + '» ya estaba apuntado como ' + what + ' hoy.', { icon: field === 'lastUsed' ? '✋' : '🔋' });
      return;
    }
    const patch = { id: id };
    patch[field] = today;
    S.saveItem('devices', patch);
    UI.toast('«' + device.name + '»: ' + what + ' hoy.', {
      type: 'success', icon: field === 'lastUsed' ? '✋' : '🔋',
      action: { label: 'Deshacer', onClick: function () { const back = { id: id }; back[field] = before; S.saveItem('devices', back); } }
    });
  }

  function markCopyDone(id) {
    const copy = S.getItem('copies', id);
    if (!copy) return;
    const before = copy.lastDate;
    if (before === today) {
      UI.toast('«' + copy.name + '» ya estaba apuntada hoy.', { icon: '💾' });
      return;
    }
    S.saveItem('copies', { id: id, lastDate: today });
    UI.toast((copy.method === 'auto' ? 'Comprobada hoy: «' : 'Copia hecha hoy: «') + copy.name + '».', {
      type: 'success', icon: '💾',
      action: { label: 'Deshacer', onClick: function () { S.saveItem('copies', { id: id, lastDate: before }); } }
    });
  }

  /** Archivar o recuperar el elemento abierto. Con Deshacer, como borrar. */
  function archiveOpen() {
    const f = UI.formState();
    const item = f.kind && f.id ? S.getItem(f.kind, f.id) : null;
    if (!item) return;
    UI.closeForm();
    toggleArchived(f.kind, f.id);
  }

  /** Archiva o desarchiva (formulario, deslizar o revisión), con Deshacer. */
  function toggleArchived(kindId, id) {
    const item = S.getItem(kindId, id);
    if (!item) return;
    const archive = !item.archived;
    S.setArchived(kindId, id, archive);
    UI.toast(archive ? '«' + item.name + '» archivado: ya no cuenta en el gasto ni en los avisos.'
                     : '«' + item.name + '» vuelve a estar activo.', {
      icon: archive ? '🗄️' : '↩️',
      action: { label: 'Deshacer', onClick: function () { S.setArchived(kindId, id, !archive); } }
    });
  }

  /** 📌 de Ajustes: fija el apartado arriba y abierto, o lo desfija. */
  function togglePin(id) {
    const pinned = S.getSettings().pinnedFolds.slice();
    const i = pinned.indexOf(id);
    if (i >= 0) pinned.splice(i, 1);
    else pinned.push(id);
    // El foco sigue en la misma 📌 aunque el apartado cambie de sitio.
    UI.focusAfterRender(['[data-pin="' + id + '"]']);
    S.setSetting('pinnedFolds', pinned);
  }

  /** Pausar o reactivar una suscripción (deslizando), con Deshacer. */
  function toggleActive(id) {
    const sub = S.getItem('subs', id);
    if (!sub) return;
    const active = !sub.active;
    S.saveItem('subs', { id: id, active: active });
    UI.toast(active ? '«' + sub.name + '» reactivada: vuelve a contar en el gasto.'
                    : '«' + sub.name + '» pausada: ya no cuenta en el gasto ni en los cobros.', {
      icon: active ? '▶️' : '⏸️',
      action: { label: 'Deshacer', onClick: function () { S.saveItem('subs', { id: id, active: !active }); } }
    });
  }

  /** Deslizar una fila: derecha, su acción rápida; izquierda, archivar. */
  function onSwipe(e) {
    if (VD.show.on() || VD.select.active()) return;
    const d = e.detail || {};
    const item = d.kind && d.id ? S.getItem(d.kind, d.id) : null;
    if (!item) return;
    if (d.side === 'left') toggleArchived(d.kind, d.id);
    else if (d.kind === 'subs') toggleActive(d.id);
    else if (d.kind === 'copies') markCopyDone(d.id);
    else if (d.kind === 'devices') {
      // Lo que se siga de él: el uso o, si solo se sigue la carga, la carga.
      markDeviceToday(d.id, VD.calc.deviceTrack(item).use ? 'lastUsed' : 'lastCharged');
    }
    else if (MOVES[d.kind]) toggleMigrated(d.kind, d.id);
  }

  /* ── Pruebas gratis: aviso en el calendario ───────────────
     Un .ics con un evento de día completo el día antes de que acabe la
     prueba y una alarma a las 9:00: el calendario del móvil o del
     ordenador avisa aunque no abras la app. Y, por si tu calendario es
     Google y el móvil no abre .ics, el aviso trae un botón para crearlo
     allí directamente. ─────────────────────────────────────── */

  function icsText(s) {
    return String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
  }

  /** Las líneas de un .ics no pueden pasar de 75 bytes: se parten con "\r\n ". */
  function icsFold(line) {
    const enc = new TextEncoder();
    let out = '';
    let bytes = 0;
    Array.from(line).forEach(function (ch) {
      const n = enc.encode(ch).length;
      if (bytes + n > 74) { out += '\r\n '; bytes = 1; }
      out += ch;
      bytes += n;
    });
    return out;
  }

  function trialReminder(sub) {
    // El día antes, para tener tiempo de darse de baja; si ya es tarde, hoy.
    let day = U.addDaysKey(sub.trialEnd, -1);
    if (day < today) day = today;
    const then = sub.price ? ' Después cobra ' + U.money(VD.calc.myAmount(sub)) + '.' : '';
    return {
      day: day,
      title: '🎁 Acaba la prueba gratis de ' + sub.name,
      text: 'La prueba gratis de ' + sub.name + ' acaba el ' + U.formatDate(sub.trialEnd) + '.' + then +
            ' Si no la quieres, date de baja antes.'
    };
  }

  function trialCalendar(id) {
    const sub = S.getItem('subs', id);
    if (!sub || !sub.trialEnd) return;
    const r = trialReminder(sub);
    const ymd = function (key) { return key.replace(/-/g, ''); };
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Vida digital//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:' + sub.id + '-prueba-' + ymd(sub.trialEnd) + '@vida-digital',
      'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + ymd(r.day),
      'DTEND;VALUE=DATE:' + ymd(U.addDaysKey(r.day, 1)),
      'SUMMARY:' + icsText(r.title),
      'DESCRIPTION:' + icsText(r.text),
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText(r.title), 'TRIGGER:PT9H', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'
    ];
    const slug = U.plain(sub.name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'suscripcion';
    download('fin-prueba-' + slug + '.ics', lines.map(icsFold).join('\r\n') + '\r\n', 'text/calendar;charset=utf-8');

    const google = 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
      '&text=' + encodeURIComponent(r.title) +
      '&dates=' + ymd(r.day) + '/' + ymd(U.addDaysKey(r.day, 1)) +
      '&details=' + encodeURIComponent(r.text);
    UI.toast('Aviso descargado: ábrelo y tu calendario te avisará el ' + U.formatDate(r.day) + '.', {
      icon: '📅', duration: 9000,
      action: { label: 'Google Calendar', onClick: function () { window.open(google, '_blank', 'noopener'); } }
    });
  }

  /* ── Revisión trimestral ──────────────────────────────────
     La cola se calcula al empezar. Cada paso salta solo lo que ya no
     hace falta revisar (lo editaste, archivaste o borraste mientras). ─ */

  let review = null;     // { queue: [{kind, id}], pos, kept, archived }

  /** Toda la cola o, con kindId, solo esa sección. */
  function startReview(kindId) {
    const q = VD.calc.reviewQueue(S.getState(), today).filter(function (x) {
      return typeof kindId !== 'string' || x.kind === kindId;
    });
    if (!q.length) { UI.toast('Nada que revisar: todo está al día.', { icon: '✅' }); return; }
    review = { queue: q.map(function (x) { return { kind: x.kind, id: x.item.id }; }), pos: 0, kept: 0, archived: 0 };
    UI.openReview();
    reviewStep();
  }

  function stillDue(entry) {
    const it = S.getItem(entry.kind, entry.id);
    if (!it || it.archived) return null;
    const last = VD.calc.lastTouch(it);
    return last && last <= U.addDaysKey(today, -VD.calc.REVIEW_DAYS) ? it : null;
  }

  function reviewStep() {
    if (!review) return;
    while (review.pos < review.queue.length && !stillDue(review.queue[review.pos])) review.pos++;
    if (review.pos >= review.queue.length) { UI.closeReview(); return; }
    const e = review.queue[review.pos];
    UI.renderReviewItem(e.kind, S.getItem(e.kind, e.id), review.pos + 1, review.queue.length, today);
  }

  function reviewAnswer(what) {
    if (!review || review.pos >= review.queue.length) return;
    const e = review.queue[review.pos];
    if (what === 'edit') { UI.openForm(e.kind, S.getItem(e.kind, e.id)); return; }
    if (what === 'ok') { S.markReviewed(e.kind, e.id); review.kept++; }
    if (what === 'archive') { S.setArchived(e.kind, e.id, true); review.archived++; }
    review.pos++;
    reviewStep();
  }

  /** Al cerrar el diálogo (✕, Esc o al acabar la cola): el resumen de lo hecho. */
  function onReviewClosed() {
    if (!review) return;
    const r = review;
    review = null;
    const left = VD.calc.reviewQueue(S.getState(), today).length;
    const done = [];
    if (r.kept) done.push(r.kept + (r.kept === 1 ? ' sigue igual' : ' siguen igual'));
    if (r.archived) done.push(r.archived + (r.archived === 1 ? ' archivado' : ' archivados'));
    UI.toast((left ? 'Revisión en pausa' : '✅ Revisión terminada') + (done.length ? ': ' + done.join(', ') : '') +
             (left ? '. ' + (left === 1 ? 'Queda 1' : 'Quedan ' + left) + ' para otro rato.' : '.'),
             { type: left ? '' : 'success', icon: '🔎' });
  }

  /* ── Cambio de móvil y de ordenador ───────────────────────── */

  const MOVES = {
    apps: { all: '¡Todas las apps migradas!', what: 'las apps', next: 'cambio de móvil', icon: '📲', no: '«No la paso»' },
    programs: { all: '¡Todos los programas migrados!', what: 'los programas', next: 'cambio de ordenador',
                icon: '🖥️', no: '«No lo paso»' }
  };

  /** El ✓ de la lista: migrado ↔ pendiente. */
  function toggleMigrated(kindId, id) {
    const item = S.getItem(kindId, id);
    if (!item || item.migration === 'no') return;
    const done = item.migration !== 'lista';
    S.saveItem(kindId, { id: id, migration: done ? 'lista' : 'pendiente' });

    const m = VD.calc.migration(S.getState(), kindId);
    if (done && m.total && m.done === m.total) {
      UI.toast(MOVES[kindId].all, { type: 'success', icon: '🎉' });
    }
  }

  function resetMigration(kindId) {
    const mv = MOVES[kindId];
    if (!window.confirm('Todos ' + mv.what + ' volverán a «Pendiente» para el siguiente ' + mv.next +
                        ' (lo marcado ' + mv.no + ' se queda como está). ¿Continuar?')) return;
    S.resetMigration(kindId);
    UI.toast('Listo para el siguiente ' + mv.next + '.', { type: 'success', icon: mv.icon });
  }

  /* ── Exportación e importación ────────────────────────────── */

  function download(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /**
   * La copia de ahora mismo, o null si aún se está cifrando el último
   * cambio (entonces se avisa y se fuerza el guardado para el siguiente toque).
   */
  function backupText() {
    const copy = S.exportNow();
    if (copy.fresh) return copy.text;
    S.save(true);
    UI.toast('Guardando el último cambio… vuelve a pulsar en un segundo.', { icon: '⏳' });
    return null;
  }

  function backupName() {
    return 'vida-digital-' + today;      // fecha local, no toISOString (UTC)
  }

  /** Con contraseña, la copia sale cifrada igual que lo guardado. */
  function exportJson() {
    const text = backupText();
    if (text === null) return;
    download(backupName() + '.json', text, 'application/json');
    S.markExported();
    UI.toast(S.isEncrypted() ? 'Copia cifrada descargada.' : 'Copia descargada.', { type: 'success', icon: '↓' });
  }

  /* ── Guardar en Drive (compartir) ─────────────────────────
     Las reglas, o no funciona:
     · Se llama directamente desde el toque del botón, sin esperas: si antes
       hay una promesa (cifrar, leer…), Chrome lo bloquea con NotAllowedError.
       Por eso la copia sale de store.exportNow(), que ya está hecha.
     · Solo el archivo, sin title ni text: con texto, Drive se queda con el
       texto y tira el archivo.
     · Siempre .txt: Chrome en Android no deja compartir .json, y aunque
       canShare diga que sí, share falla después. Importar acepta los dos.
     · Solo en pantallas táctiles: en Windows el menú de compartir no ofrece
       Drive, así que en el ordenador se descarga.
     · Cancelar el menú da AbortError: no es un fallo, no se avisa. Con
       cualquier otro error se descarga el .json.
     ─────────────────────────────────────────────────────── */

  function canShareFiles() {
    const touch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    return touch && !!navigator.share && !!navigator.canShare && typeof File === 'function';
  }

  function shareBackup() {
    const text = backupText();
    if (text === null) return;

    if (canShareFiles()) {
      const file = new File([text], backupName() + '.txt', { type: 'text/plain' });
      let ok = false;
      try { ok = navigator.canShare({ files: [file] }); } catch (e) { ok = false; }

      if (ok) {
        navigator.share({ files: [file] })
          .then(function () {
            S.markExported();
            UI.toast('Copia enviada.', { type: 'success', icon: '☁️' });
          })
          .catch(function (err) {
            if (err && err.name === 'AbortError') return;      // cerraste el menú
            download(backupName() + '.json', text, 'application/json');
            S.markExported();
            UI.toast('No se pudo compartir: la copia se ha descargado.', { icon: '↓', duration: 6000 });
          });
        return;
      }
    }

    download(backupName() + '.json', text, 'application/json');
    S.markExported();
    UI.toast(S.isEncrypted() ? 'Copia cifrada descargada.' : 'Copia descargada.', { type: 'success', icon: '↓' });
  }

  /* ── Tarjeta para compartir ───────────────────────────────
     Mismas reglas que la copia: la imagen se hace al momento
     (card.png no espera a nada) y va sola, sin título ni texto. ── */

  function shareCard() {
    const p = UI.cardPayload();
    const blob = VD.card.png(UI.els.cardCanvas);
    const name = (U.plain(p.name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tarjeta') + '.png';
    const save = function (message) {
      download(name, blob, 'image/png');
      UI.cardMessage(message);
    };
    if (canShareFiles()) {
      const file = new File([blob], name, { type: 'image/png' });
      let ok = false;
      try { ok = navigator.canShare({ files: [file] }); } catch (e) { ok = false; }
      if (ok) {
        navigator.share({ files: [file] })
          .then(function () { UI.cardMessage('Tarjeta enviada.'); })
          .catch(function (err) {
            if (err && err.name === 'AbortError') return;      // cerraste el menú
            save('No se pudo compartir: la imagen se ha descargado.');
          });
        return;
      }
    }
    save('Imagen descargada: ' + name);
  }

  function copyCard() {
    const text = VD.card.text(UI.cardPayload());
    const done = function () { UI.cardMessage('Texto copiado: pégalo en el chat.'); };
    const old = function () { if (copyFallback(text)) done(); else UI.cardMessage('No se pudo copiar el texto.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, old);
    else old();
  }

  function csvCell(value) {
    const s = VD.sheet.safeCell(value);       // sin fórmulas: "=…" entra como texto
    return /[",;\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  /** Filas → CSV con BOM y ";": Excel en español abre así los acentos bien y cada dato en su columna. */
  function toCsv(rows) {
    return '﻿' + rows.map(function (r) { return r.map(csvCell).join(';'); }).join('\r\n');
  }

  /**
   * Un solo archivo con todo, con las columnas de sheet.js (las mismas que
   * entiende Importar desde Excel): se puede editar y volver a importar.
   */
  function exportCsv() {
    const rows = [VD.sheet.header()];
    U.KINDS.forEach(function (k) {
      S.getItems(k.id).forEach(function (it) {
        const linked = S.getLinked(k.id, it.id).map(function (l) { return l.item.name; });
        rows.push(VD.sheet.row(k, it, linked));
      });
    });
    download('vida-digital-' + today + '.csv', toCsv(rows), 'text/csv;charset=utf-8');
    UI.toast('Datos exportados en CSV.', { type: 'success', icon: '↓' });
  }

  /* ── Importar desde Excel ─────────────────────────────────── */

  function downloadTemplate() {
    download('vida-digital-plantilla.csv', toCsv(VD.sheet.template()), 'text/csv;charset=utf-8');
    UI.importResult('Plantilla descargada: ábrela en Excel, cambia los ejemplos por lo tuyo y pégalo aquí.');
  }

  function chooseCsv() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv,.tsv,.txt,text/csv,text/plain';
    input.addEventListener('change', function () {
      const file = input.files && input.files[0];
      input.remove();
      if (!file) return;
      // Excel guarda "CSV (delimitado por comas)" en Windows-1252 y "CSV
      // UTF-8" en UTF-8. Se lee como UTF-8 y, si salen caracteres
      // imposibles (�), se vuelve a leer como Windows-1252.
      read('utf-8');

      function read(encoding) {
        const reader = new FileReader();
        reader.onload = function () {
          const text = String(reader.result);
          if (encoding === 'utf-8' && text.indexOf('�') >= 0) { read('windows-1252'); return; }
          UI.els.importText.value = text;
          UI.importResult('Archivo «' + file.name + '» cargado. Revisa y pulsa Importar.');
        };
        reader.onerror = function () { UI.importResult('No se pudo leer el archivo.', true); };
        reader.readAsText(file, encoding);
      }
    });
    input.style.display = 'none';
    document.body.appendChild(input);
    input.click();
  }

  function runImport(e) {
    e.preventDefault();
    if (importBlocked()) return;
    const text = UI.els.importText.value;
    if (!text.trim()) { UI.importResult('Pega primero las celdas copiadas de Excel o elige un CSV.', true); return; }

    const res = VD.sheet.parse(text, UI.els.importKind.value || null);
    const problems = res.skipped.slice(0, 4).map(function (s) { return 'fila ' + s.line + ': ' + s.reason; });
    if (res.skipped.length > 4) problems.push('y ' + (res.skipped.length - 4) + ' más');

    if (!res.entries.length) {
      UI.importResult('No hay nada que importar. ' + problems.join(' · '), true);
      return;
    }

    const byKind = Object.create(null);
    res.entries.forEach(function (en) { byKind[en.kind] = (byKind[en.kind] || 0) + 1; });
    const summary = Object.keys(byKind).map(function (k) {
      return byKind[k] + ' ' + (byKind[k] === 1 ? U.kindById(k).one : U.kindById(k).name.toLowerCase());
    }).join(', ');

    let msg = 'Se van a importar ' + res.entries.length + ' filas: ' + summary + '.';
    if (res.skipped.length) msg += '\n\nSe saltan ' + res.skipped.length + ':\n' + problems.join('\n');
    if (res.unclear.length) {
      msg += '\n\nCeldas que no entiendo (se dejan vacías): ' + res.unclear.slice(0, 4).map(function (u) {
        return 'fila ' + u.line + ', ' + u.column + ': «' + u.value + '»';
      }).join(' · ') + (res.unclear.length > 4 ? ' y ' + (res.unclear.length - 4) + ' más' : '');
    }
    if (res.ignored.length) msg += '\n\nColumnas que no reconozco (se ignoran): ' + res.ignored.join(', ');
    msg += '\n\nLo que ya exista (mismo Id, o mismo nombre y usuario) se completa, no se duplica. ¿Continuar?';
    if (!window.confirm(msg)) return;

    const done = S.importItems(res.entries);
    UI.els.importText.value = '';
    UI.closeImport();
    UI.toast('Importado: ' + done.added + ' nuevos' + (done.updated ? ' y ' + done.updated + ' completados' : '') + '.' +
             (done.full ? ' No han entrado ' + done.full + ': el máximo es ' + S.MAX_ITEMS + ' por sección.' : ''),
             done.full ? { type: 'error', icon: '⚠️', duration: 12000 } : { type: 'success', icon: '📥', duration: 6000 });
  }

  /** Con el guardado parado, importar diría «hecho» sin guardar nada. */
  function importBlocked() {
    const why = S.getBlocked();
    if (!why) return false;
    UI.toast(why === 'newer'
      ? 'Ahora no se guarda nada: actualiza la app (ciérrala y ábrela con conexión) y vuelve a importar.'
      : 'Ahora no se guarda nada: en Ajustes → Copias de rescate, descarga los datos dañados, bórralos de ahí y vuelve a importar.',
      { type: 'error', icon: '⚠️', duration: 12000 });
    return true;
  }

  /** Reemplaza todo por una copia ya abierta (descifrada si lo estaba). */
  function applyBackup(parsed) {
    if (importBlocked()) return;
    const looksRight = parsed && typeof parsed === 'object' &&
      U.KINDS.some(function (k) { return Array.isArray(parsed[k.id]); });
    if (!looksRight) {
      UI.toast('El archivo no parece una copia de Vida digital.', { type: 'error', icon: '⚠️' });
      return;
    }
    // Una copia de una versión más nueva perdería lo que esta no conoce.
    if ((Math.floor(Number(parsed.version)) || 1) > S.schemaVersion()) {
      UI.toast('Esta copia es de una versión más nueva de la app. Actualízala (cierra y abre con conexión) e impórtala otra vez.',
               { type: 'error', icon: '⚠️', duration: 9000 });
      return;
    }

    const count = U.KINDS.reduce(function (n, k) {
      return n + (Array.isArray(parsed[k.id]) ? parsed[k.id].length : 0);
    }, 0);
    // Una sección con más del máximo perdería el resto: se dice antes.
    const over = U.KINDS.filter(function (k) { return Array.isArray(parsed[k.id]) && parsed[k.id].length > S.MAX_ITEMS; })
      .map(function (k) { return k.name + ' tiene ' + parsed[k.id].length + ': se quedarán fuera ' + (parsed[k.id].length - S.MAX_ITEMS); });
    if (!window.confirm('La copia tiene ' + count + ' elementos y reemplazará todo lo que hay ahora.' +
                        (over.length ? '\n\n⚠️ Caben ' + S.MAX_ITEMS + ' por sección. ' + over.join('. ') + '.' : '') +
                        ' ¿Continuar?')) return;

    S.replaceState(parsed);
    UI.closeForm();
    UI.toast('Copia importada.', { type: 'success', icon: '↑' });
  }

  // Una copia cifrada espera aquí a que se escriba su contraseña.
  let pendingBackup = null;

  function importJson() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json,.txt';

    input.addEventListener('change', function () {
      const file = input.files && input.files[0];
      input.remove();
      if (!file) return;

      const reader = new FileReader();
      reader.onload = function () {
        let parsed;
        try {
          parsed = JSON.parse(reader.result);
        } catch (err) {
          UI.toast('El archivo no es un JSON válido.', { type: 'error', icon: '⚠️' });
          return;
        }

        if (S.isEnvelope(parsed)) {
          if (!S.cryptoAvailable()) {
            UI.toast('Esta copia está cifrada y este navegador no puede descifrarla.', { type: 'error', icon: '⚠️' });
            return;
          }
          pendingBackup = parsed;
          UI.openPassword('backup');
          return;
        }
        applyBackup(parsed);
      };
      reader.onerror = function () {
        UI.toast('No se pudo leer el archivo.', { type: 'error', icon: '⚠️' });
      };
      reader.readAsText(file);
    });

    // Firefox exige que el input esté en el documento para abrir el diálogo.
    input.style.display = 'none';
    document.body.appendChild(input);
    input.click();
  }

  /**
   * Aviso de copia. Los datos viven solo en este navegador: si nunca
   * exportas y se borran, no hay de dónde recuperarlos. Solo si hay algo
   * que perder.
   */
  function checkBackupReminder() {
    const days = S.getSettings().backupDays;
    if (!days) return;
    const state = S.getState();
    if (!U.KINDS.some(function (k) { return state[k.id].length > 0; })) return;

    const last = S.getSettings().lastExport;
    if (last && U.daysBetween(last, today) < days) return;

    UI.toast(last
      ? 'Llevas ' + U.daysBetween(last, today) + ' días sin exportar una copia.'
      : 'Aún no has exportado ninguna copia de tus datos.', {
      icon: '💾',
      // En el móvil, directo a Compartir (Drive…); si no se puede, descarga.
      action: { label: 'Guardar copia', onClick: shareBackup }
    });
  }

  function resetAll() {
    if (!window.confirm('Se borrará todo lo apuntado en este navegador' +
                        (S.isEncrypted() ? ', la contraseña' : '') +
                        (S.getRescues().length ? ' y las copias de rescate' : '') +
                        '. No se puede deshacer.\n\n¿Seguro?')) return;
    S.reset();
    UI.toast('Todo borrado.');
  }

  /* ── Copias de rescate (Ajustes) ──────────────────────────── */

  function downloadRescue(index) {
    const r = S.getRescues()[index];
    if (!r) return;
    download('vida-digital-rescate-' + (r.date || today) + '.json', r.text, 'application/json');
    UI.toast(r.kind === 'locked'
      ? 'Descargada. Para abrirla: Importar copia y la contraseña que tenías entonces.'
      : 'Descargada tal como estaba (dañada): ábrela en un editor de texto para rescatar lo que puedas.',
      { icon: '↓', duration: 7000 });
  }

  function deleteRescue(index) {
    const r = S.getRescues()[index];
    if (!r) return;
    if (!window.confirm('¿Borrar esta copia de rescate? ' +
                        (r.inPlace ? 'Los datos dañados se pierden y la app vuelve a guardar. Descárgala antes. ' : '') +
                        (r.kind === 'locked' ? 'Sin ella, esos datos cifrados se pierden para siempre.' : 'No se puede deshacer.'))) return;
    S.removeRescue(index);
    UI.renderSettings(today);
  }

  /* ── Contraseña ───────────────────────────────────────────── */

  const MIN_PASSWORD = 8;

  function onPasswordSubmit(e) {
    e.preventDefault();
    const f = UI.passwordForm();

    if (f.mode === 'set' || f.mode === 'change') {
      if (f.fresh.length < MIN_PASSWORD) { UI.passwordError('La contraseña nueva necesita al menos ' + MIN_PASSWORD + ' caracteres.'); return; }
      if (f.fresh !== f.repeat) { UI.passwordError('Las dos contraseñas nuevas no coinciden.'); return; }
    }
    if ((f.mode === 'change' || f.mode === 'remove' || f.mode === 'backup') && !f.current) {
      UI.passwordError('Escribe la contraseña.');
      return;
    }

    UI.passwordError('');
    UI.passwordBusy(true);

    if (f.mode === 'backup') {
      const backup = pendingBackup;
      S.openBackup(backup, f.current).then(function (res) {
        UI.passwordBusy(false);
        if (!res) { UI.passwordError('Contraseña incorrecta.'); return; }
        pendingBackup = null;
        UI.closePassword();
        applyBackup(res.obj);
      });
      return;
    }

    const check = f.mode === 'set' ? Promise.resolve(true) : S.checkPassword(f.current);
    check.then(function (ok) {
      if (!ok) { UI.passwordBusy(false); UI.passwordError('La contraseña actual no es esa.'); return null; }
      return (f.mode === 'remove' ? S.removePassword() : S.setPassword(f.fresh)).then(function () {
        UI.passwordBusy(false);
        UI.closePassword();
        UI.renderSettings(today);
        UI.toast({
          set: 'Contraseña puesta: tus datos ya se guardan cifrados. No la olvides.',
          change: 'Contraseña cambiada.',
          remove: 'Contraseña quitada: los datos se guardan sin cifrar.'
        }[f.mode], { type: 'success', icon: f.mode === 'remove' ? '🔓' : '🔒', duration: 6000 });
      });
    }).catch(function (err) {
      console.error(err);
      UI.passwordBusy(false);
      UI.passwordError('No se pudo completar: ' + (err && err.message || 'error') + '.');
    });
  }

  /* ── Candado al arrancar ──────────────────────────────────── */

  function onLockSubmit(e) {
    e.preventDefault();
    const pw = UI.els.lockInput.value;
    if (!pw) { UI.lockMessage('Escribe la contraseña.'); return; }
    UI.lockBusy(true);
    S.unlock(pw).then(function (ok) {
      if (!ok) {
        UI.lockBusy(false);
        UI.lockMessage('Contraseña incorrecta.');
        UI.els.lockInput.select();
        return;
      }
      UI.hideLock();
      afterLoad();
    });
  }

  function onLockForgot() {
    if (!window.confirm('Sin la contraseña no se pueden abrir tus datos: nadie puede, tampoco esta app.\n\n' +
                        'Si sigues, se empieza de cero sin datos. Lo cifrado se guarda en Ajustes → Copias de rescate ' +
                        'por si la recuerdas, y las copias que exportaste siguen abriéndose con su contraseña.\n\n' +
                        '¿Empezar de cero?')) return;
    if (!S.forgetAndReset()) {
      // Sin sitio para guardar lo cifrado: no se borra nada.
      UI.lockMessage('No hay espacio para guardar tus datos cifrados aparte, así que no se ha borrado nada. ' +
                     'Libera espacio (otras apps de este sitio) y vuelve a probar.');
      return;
    }
    UI.hideLock();
    afterLoad();
    UI.toast('Empezamos de cero. Lo cifrado está en Ajustes → Copias de rescate.', { icon: '🔓', duration: 7000 });
  }

  /* ── Duplicar ─────────────────────────────────────────────── */

  function duplicateOpen() {
    const f = UI.formState();
    const item = f.kind && f.id ? S.getItem(f.kind, f.id) : null;
    if (!item) return;
    if (UI.formDirty() && !window.confirm('Se duplica lo que está guardado, sin los cambios que no has guardado. ¿Seguir?')) return;
    UI.openForm(f.kind, item, { copy: true });
    UI.toast('Es una copia: cambia lo que haga falta y pulsa Guardar.', { icon: '⧉' });
  }

  /* ── Eventos ──────────────────────────────────────────────── */

  function bind() {
    const els = UI.els;

    // Un solo manejador para todo lo que navega, añade o abre: los botones
    // de las listas y del resumen se crean y se destruyen en cada repintado.
    document.addEventListener('click', function (e) {
      // Fuera del menú del +, lo cierra.
      if (!e.target.closest('#fabMenu, #fab')) UI.toggleFabMenu(false);

      // Eligiendo varios: tocar una fila la marca en vez de abrirla.
      const picked = VD.select.active() && e.target.closest('.list .item[data-id]');
      if (picked) { VD.select.toggle(picked.dataset.id); return; }

      const t = e.target.closest('[data-back], [data-view], [data-add], [data-migrate], [data-copy-done], ' +
                                 '[data-open-id], [data-tag-filter], [data-toggle-archived], [data-import-excel], ' +
                                 '[data-device-used], [data-device-charged], [data-trial-cal], [data-email], [data-review-kind], [data-pin], ' +
                                 '[data-card-fold], [data-copy], [data-detail-kind], ' +
                                 '[data-usage], [data-health-action], [data-scroll-to], [data-print], ' +
                                 '[data-move-item], [data-move-from], [data-move-reset], [data-pw-today], [data-dock-search], ' +
                                 '[data-discover-yes], [data-discover-no], [data-discover-undo], [data-discover-toggle], ' +
                                 '[data-accent], [data-layout-move], [data-rescue-download], [data-rescue-delete], ' +
                                 '[data-cancel-confirm], [data-cancel-done], [data-cancel-asked], [data-signin-group], ' +
                                 '[data-owner-filter], [data-trip-reset], [data-tidy], [data-tidy-restart], ' +
                                 '[data-row-act], [data-row-close], [data-mosaic], [data-complete], [data-complete-go], [data-select], ' +
                                 '.item[data-id], .event[data-id], .cloud-row[data-id], .signin__own[data-id], .trip__open[data-id]');
      if (!t) return;
      if (t.dataset.complete) completeAction(t.dataset.complete, t.dataset.value);
      else if (t.dataset.completeGo) startComplete(t.dataset.completeGo);
      else if (t.dataset.select) selectAction(t.dataset.select, t.dataset.kind);
      else if (t.dataset.mosaic) mosaicAction(t.dataset.mosaic, t.dataset.key);
      else if (t.dataset.rowAct) rowAction(t.dataset.rowAct, t.dataset.rowKind, t.dataset.rowId);
      else if (t.hasAttribute('data-row-close')) UI.closeRowMenu();   // «Abrir web»: el enlace sigue solo
      else if (t.dataset.cancelConfirm) cancelPatch(t.dataset.cancelConfirm, { cancelConfirmed: true }, 'tiene la baja confirmada.', '✓');
      else if (t.dataset.cancelDone) cancelPatch(t.dataset.cancelDone, { active: false }, 'dada de baja: ya no cuenta en el gasto.', '👋');
      else if (t.dataset.cancelAsked) cancelAsked(t.dataset.cancelAsked);
      else if (t.dataset.signinGroup) {
        const g = Object.assign({}, S.getSettings().groupBy);
        g[t.dataset.signinGroup] = 'signin';
        S.setSetting('groupBy', g);
        go(t.dataset.signinGroup, true);
      }
      else if (t.hasAttribute('data-owner-filter')) {
        UI.setOwnerFilter(t.dataset.kind, t.dataset.ownerFilter);
        UI.renderList(t.dataset.kind, today);
      }
      else if (t.hasAttribute('data-trip-reset')) {
        if (window.confirm('¿Borrar las fechas y lo marcado para empezar otro viaje?')) setTrip({ from: '', to: '', abroad: false, done: [] });
      }
      else if (t.dataset.tidy) tidyAnswer(t.dataset.tidy);
      else if (t.hasAttribute('data-tidy-restart')) { UI.tidyRestart(); UI.renderTidy(today); }
      else if (t.dataset.pin) {
        // La 📌 está dentro del <summary>: sin preventDefault, el toque
        // también abriría o cerraría el apartado.
        e.preventDefault();
        togglePin(t.dataset.pin);
      }
      else if (t.hasAttribute('data-back')) back();
      else if (t.dataset.accent) S.setSetting('accent', t.dataset.accent);
      else if (t.dataset.rescueDownload) downloadRescue(Number(t.dataset.rescueDownload));
      else if (t.dataset.rescueDelete) deleteRescue(Number(t.dataset.rescueDelete));
      else if (t.dataset.layoutMove) {
        const p = t.dataset.layoutMove.split(':');
        // Tras repintar, el foco vuelve a la misma flecha (o a la otra, si
        // esta quedó desactivada al llegar arriba o abajo del todo).
        const key = p[0] + ':' + p[1];
        UI.focusAfterRender(['[data-layout-move="' + t.dataset.layoutMove + '"]',
                             '[data-layout-move="' + key + ':' + (-Number(p[2])) + '"]',
                             '[data-layout-toggle="' + key + '"]']);
        S.moveLayout(p[0], p[1], Number(p[2]));
      }
      else if (t.hasAttribute('data-import-excel')) UI.openImport();
      else if (t.dataset.tagFilter) { UI.setTagFilter(t.dataset.kind, t.dataset.tagFilter); UI.renderList(t.dataset.kind, today); }
      else if (t.dataset.toggleArchived) { UI.toggleArchived(t.dataset.toggleArchived); UI.renderList(t.dataset.toggleArchived, today); }
      else if (t.dataset.openId) openLinked(t.dataset.openKind, t.dataset.openId);
      else if (t.dataset.trialCal) trialCalendar(t.dataset.trialCal);
      else if (t.dataset.reviewKind) startReview(t.dataset.reviewKind);
      else if (t.dataset.cardFold) toggleCardFold(t.dataset.cardFold);
      else if (t.dataset.usage) answerUsage(t.dataset.usage);
      else if (t.dataset.healthAction) healthAction(t.dataset.healthAction);
      else if (t.dataset.scrollTo) scrollToCard(t.dataset.scrollTo);
      else if (t.hasAttribute('data-print')) window.print();
      else if (t.dataset.moveItem) moveItem(t.dataset.moveItem);
      else if (t.dataset.moveFrom) startEmailMove(t.dataset.moveFrom);
      else if (t.hasAttribute('data-move-reset')) {
        setEmailMove('', '');
        UI.toast('Cambio de correo terminado.', { icon: '📨' });
      }
      else if (t.dataset.pwToday) passwordToday(t.dataset.pwToday);
      else if (t.hasAttribute('data-dock-search')) {
        go('home', false);
        els.globalSearch.focus();
      }
      else if (t.dataset.discoverYes) discoverYes(Number(t.dataset.discoverYes));
      else if (t.dataset.discoverNo) discoverSkip(Number(t.dataset.discoverNo), true);
      else if (t.dataset.discoverUndo) discoverSkip(Number(t.dataset.discoverUndo), false);
      else if (t.hasAttribute('data-discover-toggle')) { UI.toggleSkipped(); UI.renderDiscover(); }
      else if (t.dataset.copy) copyText(t.dataset.copy);
      else if (t.dataset.detailKind) openItem(t.dataset.detailKind, t.dataset.detailId);
      else if (t.dataset.email) {
        // Tus correos: todo lo que cuelga de ese email, con el buscador global.
        UI.closeDetail();
        if (view !== 'home') go('home', false);
        els.globalSearch.value = t.dataset.email;
        UI.renderGlobal(today);
        window.scrollTo(0, 0);
      }
      else if (t.dataset.copyDone) markCopyDone(t.dataset.copyDone);
      else if (t.dataset.deviceUsed) markDeviceToday(t.dataset.deviceUsed, 'lastUsed');
      else if (t.dataset.deviceCharged) markDeviceToday(t.dataset.deviceCharged, 'lastCharged');
      else if (t.dataset.migrate) toggleMigrated(t.dataset.kind, t.dataset.migrate);
      else if (t.dataset.view) go(t.dataset.view, true);
      else if (t.dataset.add) { UI.toggleFabMenu(false); UI.openForm(t.dataset.add, null); }
      else openItem(t.dataset.kind, t.dataset.id);
    });

    window.addEventListener('popstate', function () {
      view = UI.showView(location.hash.slice(1) || 'home');
      if (view === 'settings') UI.renderBuildInfo();
      renderPage();
    });

    U.KINDS.forEach(function (k) {
      els[k.id + 'Search'].addEventListener('input', function () { UI.renderList(k.id, today); });
    });

    els.globalSearch.addEventListener('input', function () { UI.renderGlobal(today); });
    els.globalSearch.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { els.globalSearch.value = ''; UI.renderGlobal(today); }
    });

    // Completar (el formulario se crea en cada pregunta) y cambiar varias.
    document.addEventListener('submit', function (e) {
      if (e.target.id === 'completeForm') { e.preventDefault(); completeSave(e.target.elements.value.value); }
      else if (e.target.id === 'bulkForm') {
        e.preventDefault();
        const patchOf = VD.select.read();
        if (!patchOf) return;
        VD.select.closeForm();
        changeMany(patchOf, ['cambiado', 'cambiados']);
      }
    });
    document.getElementById('completeScope').addEventListener('change', function (e) {
      const p = e.target.value.split(':');
      VD.complete.setScope(p[0], p[1]);
      VD.complete.render(today);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && VD.select.active() && !document.querySelector('dialog[open]')) VD.select.stop();
    });
    els.btnShowMode.addEventListener('click', function () {
      if (!window.confirm('Modo enseñar: solo se podrá mirar, sin importes, correos ni notas.\n\n' + (S.isEncrypted()
        ? 'Para salir hará falta tu contraseña.'
        : 'No tienes contraseña puesta: para salir basta con mantener pulsado el botón de arriba, así que quien tenga el móvil también podría. ¿Empezar?'))) return;
      S.setShowMode(true);
      go('home', false);
    });

    els.itemForm.addEventListener('submit', onFormSubmit);
    els.btnItemCancel.addEventListener('click', requestCloseForm);
    els.btnItemClose.addEventListener('click', requestCloseForm);
    els.btnItemDelete.addEventListener('click', deleteOpen);
    els.btnItemArchive.addEventListener('click', archiveOpen);
    els.btnItemDuplicate.addEventListener('click', duplicateOpen);

    // El +: en una sección añade ahí; en el Resumen abre el menú de secciones.
    els.fab.addEventListener('click', function () {
      const kind = UI.fabTarget();
      if (kind) UI.openForm(kind, null);
      else UI.toggleFabMenu();
    });

    // Ajustes → Resumen: las casillas Mostrar.
    [els.layoutSections, els.layoutCards].forEach(function (list) {
      list.addEventListener('change', function (e) {
        const key = e.target.dataset.layoutToggle;
        if (!key) return;
        const p = key.split(':');
        UI.focusAfterRender(['[data-layout-toggle="' + key + '"]']);
        S.toggleLayout(p[0], p[1]);
      });
    });

    els.btnShareJson.addEventListener('click', shareBackup);
    els.btnPwSet.addEventListener('click', function () { UI.openPassword('set'); });
    els.btnPwChange.addEventListener('click', function () { UI.openPassword('change'); });
    els.btnPwRemove.addEventListener('click', function () { UI.openPassword('remove'); });
    els.pwForm.addEventListener('submit', onPasswordSubmit);
    els.btnPwClose.addEventListener('click', UI.closePassword);
    els.btnPwCancel.addEventListener('click', UI.closePassword);
    // Mientras se deriva la clave no se puede cerrar (Esc, atrás): la
    // operación se aplicaría igual sin que lo vieras.
    els.pwModal.addEventListener('cancel', function (e) { if (UI.isPasswordBusy()) e.preventDefault(); });
    els.pwModal.addEventListener('close', function () { pendingBackup = null; UI.closePassword(); });

    els.importForm.addEventListener('submit', runImport);
    els.btnImportClose.addEventListener('click', UI.closeImport);
    els.btnImportTemplate.addEventListener('click', downloadTemplate);
    els.btnImportFile.addEventListener('click', chooseCsv);
    els.importModal.addEventListener('click', function (e) {
      if (e.target === els.importModal) UI.closeImport();
    });
    // Esc o el gesto atrás de Android llegan como `cancel`: con cambios sin
    // guardar se pregunta antes de cerrar (antes se perdía lo escrito).
    els.itemModal.addEventListener('cancel', function (e) {
      if (!UI.formDirty()) return;
      e.preventDefault();
      requestCloseForm();
    });
    // Al cerrarse por lo que sea, se limpia el estado del formulario. Si
    // venía de la revisión, se sigue con el siguiente.
    els.itemModal.addEventListener('close', function () {
      UI.closeForm();
      if (review) reviewStep();
      // Si venía de la ficha, la ficha enseña lo recién guardado (o se cierra si se borró).
      UI.refreshDetail(today);
    });

    // Ficha de detalle: Editar abre el formulario encima.
    els.btnDetailEdit.addEventListener('click', function () {
      const st = UI.detailState();
      const item = st.kind ? S.getItem(st.kind, st.id) : null;
      if (item) UI.openForm(st.kind, item);
    });
    // Tarjeta para compartir: desde la ficha o el menú de la fila.
    els.btnDetailCard.addEventListener('click', function () {
      const st = UI.detailState();
      const item = st.kind ? S.getItem(st.kind, st.id) : null;
      if (item) UI.openCard(st.kind, item, today);
    });
    els.cardFields.addEventListener('change', function (e) {
      if (e.target.dataset.cardField) UI.toggleCardField(e.target.dataset.cardField, e.target.checked);
    });
    els.btnCardShare.querySelector('span:last-child').textContent = canShareFiles() ? 'Compartir imagen' : 'Descargar imagen';
    els.btnCardShare.addEventListener('click', shareCard);
    els.btnCardCopy.addEventListener('click', copyCard);
    els.btnCardClose.addEventListener('click', UI.closeCard);
    els.cardModal.addEventListener('click', function (e) { if (e.target === els.cardModal) UI.closeCard(); });
    els.btnDetailClose.addEventListener('click', UI.closeDetail);
    els.btnDetailDone.addEventListener('click', UI.closeDetail);
    els.detailModal.addEventListener('click', function (e) {
      if (e.target === els.detailModal) UI.closeDetail();   // el fondo oscuro
    });

    // Revisión trimestral
    els.btnReview.addEventListener('click', function () { startReview(); });

    // Ficha de emergencia: el diálogo de imprimir del sistema (también
    // "Guardar como PDF"). El CSS de impresión deja solo la ficha.
    els.btnPrint.addEventListener('click', function () { window.print(); });
    els.btnReviewOk.addEventListener('click', function () { reviewAnswer('ok'); });
    els.btnReviewArchive.addEventListener('click', function () { reviewAnswer('archive'); });
    els.btnReviewSkip.addEventListener('click', function () { reviewAnswer('skip'); });
    els.btnReviewEdit.addEventListener('click', function () { reviewAnswer('edit'); });
    els.btnReviewClose.addEventListener('click', UI.closeReview);
    els.reviewModal.addEventListener('close', onReviewClosed);

    // Deslizar las filas en el móvil (ui.js detecta el gesto).
    document.addEventListener('vd:swipe', onSwipe);
    // Clic en el fondo oscuro: el propio <dialog> es el destino.
    els.itemModal.addEventListener('click', function (e) {
      if (e.target === els.itemModal) requestCloseForm();
    });

    // Esc cierra el menú del +.
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !els.fabMenu.hidden) UI.toggleFabMenu(false);
    });

    els.setTheme.addEventListener('change', function () { S.setSetting('theme', els.setTheme.value); });
    els.setDensity.addEventListener('change', function () { S.setSetting('density', els.setDensity.value); });
    // Un solo desplegable: el inventario o los recuadros en sus tres tamaños.
    els.setTileSize.addEventListener('change', function () {
      const v = els.setTileSize.value;
      if (v !== 'inventario') S.setSetting('tileSize', v);
      S.setSetting('homeMenu', v === 'inventario' ? 'inventario' : 'recuadros');
    });
    els.setMosaic.addEventListener('change', function () { S.setSetting('mosaicOn', els.setMosaic.checked); });
    // «Más detalles»: se recuerda solo si lo abres o cierras tú (no cuando lo abre un dato).
    els.homeMore.querySelector('summary').addEventListener('click', function () {
      S.setSetting('moreOpen', !els.homeMore.open);
    });
    els.setDiscreet.addEventListener('change', function () { S.setSetting('discreet', els.setDiscreet.value); });
    els.setContrast.addEventListener('change', function () { S.setSetting('contrast', els.setContrast.value); });
    els.setFillBar.addEventListener('change', function () { S.setSetting('fillBar', els.setFillBar.checked); });
    // Cambios sin copia: tocar el puntito de la cabecera hace la copia.
    els.btnUnsaved.addEventListener('click', function () { healthAction('backup'); });
    // Esc cierra la ficha cuando está al lado (no es una ventana modal).
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && els.detailModal.open && els.detailModal.classList.contains('modal--side') &&
          !els.itemModal.open && !els.cardModal.open) UI.closeDetail();
    });
    els.setTodayStrip.addEventListener('change', function () { S.setSetting('todayStrip', els.setTodayStrip.checked); });
    // Legado: se guarda al salir del campo (no a cada letra: el saneado recorta espacios).
    els.legacyContact.addEventListener('change', function () { S.setSetting('legacyContact', els.legacyContact.value); });
    els.legacyNote.addEventListener('change', function () { S.setSetting('legacyNote', els.legacyNote.value); });

    // Agrupar las listas y accesos de la barra inferior (se crean al pintar).
    document.addEventListener('change', function (e) {
      const t = e.target;
      if (t.dataset.tripCheck) {
        const done = S.getSettings().trip.done.filter(function (k) { return k !== t.dataset.tripCheck; });
        if (t.checked) done.push(t.dataset.tripCheck);
        setTrip({ done: done });
      } else if (t.dataset.tripDate) {
        const patch = {};
        patch[t.dataset.tripDate] = t.value;
        // La vuelta no puede ser antes de la ida.
        const cur = S.getSettings().trip;
        if (t.dataset.tripDate === 'from' && cur.to && t.value && cur.to < t.value) patch.to = '';
        setTrip(patch);
      } else if (t.hasAttribute('data-trip-abroad')) {
        setTrip({ abroad: t.checked });
      } else if (t.dataset.mapWhere) {
        setDataMap(t.dataset.mapWhere, { where: t.value });
      } else if (t.dataset.mapNote) {
        setDataMap(t.dataset.mapNote, { note: t.value });
      } else if (t.dataset.groupBy) {
        const g = Object.assign({}, S.getSettings().groupBy);
        g[t.dataset.groupBy] = t.value;
        S.setSetting('groupBy', g);
        dirty[t.dataset.groupBy] = true;
        scheduleFlush();
      } else if (t.dataset.dockPick !== undefined) {
        const d = S.getSettings().dock;
        const items = d.items.slice();
        items[Number(t.dataset.dockPick)] = t.value;
        UI.focusAfterRender(['[data-dock-pick="' + t.dataset.dockPick + '"]']);
        S.setSetting('dock', { on: d.on, items: items });
      }
    });
    els.setDock.addEventListener('change', function () {
      S.setSetting('dock', { on: els.setDock.value === 'on', items: S.getSettings().dock.items });
    });
    els.moveFrom.addEventListener('change', function () {
      const mv = S.getSettings().emailMove;
      setEmailMove(els.moveFrom.value, els.moveFrom.value === mv.from ? mv.to : '');
    });
    els.moveTo.addEventListener('change', function () { setEmailMove(S.getSettings().emailMove.from, els.moveTo.value); });

    // Arrastrar en Ajustes → Resumen: ui.js avisa con el orden nuevo.
    document.addEventListener('vd:layout-order', function (e) {
      const list = e.detail.list;
      if (list !== 'homeCards' && list !== 'homeSections') return;
      S.setSetting(list, { order: e.detail.order, hidden: S.getSettings()[list].hidden });
    });

    // 👁 del modo discreto.
    els.btnReveal.addEventListener('click', function () { UI.setReveal(!UI.isRevealed()); });

    // Tema automático: si el móvil cambia de claro a oscuro, la app también.
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: light)');
      const onScheme = function () { if (S.getState() && S.getSettings().theme === 'auto') { dirty.settings = true; scheduleFlush(); } };
      if (mq.addEventListener) mq.addEventListener('change', onScheme);
      else if (mq.addListener) mq.addListener(onScheme);
    }
    els.setBackup.addEventListener('change', function () { S.setSetting('backupDays', Number(els.setBackup.value)); });
    els.btnExportJson.addEventListener('click', exportJson);
    els.btnExportCsv.addEventListener('click', exportCsv);
    els.btnImport.addEventListener('click', importJson);
    els.btnWelcomeImport.addEventListener('click', importJson);
    els.btnReset.addEventListener('click', resetAll);
    els.btnResetMigration.addEventListener('click', function () { resetMigration('apps'); });
    els.btnResetPc.addEventListener('click', function () { resetMigration('programs'); });

    // Al volver a la app:
    //   · con contraseña y más de AUTOLOCK_MIN minutos fuera, se bloquea;
    //   · si hay una recarga pendiente (otra ventana, versión nueva) y nada
    //     a medias, se hace ahora;
    //   · si ha cambiado el día, se recalculan los "en 3 días" y los cobros.
    document.addEventListener('visibilitychange', function () {
      // Al salir de la app, lo que enseñaste con 👁 vuelve a difuminarse.
      if (document.hidden) { hiddenAt = Date.now(); UI.setReveal(false); return; }
      if (S.isEncrypted() && hiddenAt && Date.now() - hiddenAt > AUTOLOCK_MIN * 60000) {
        safeReload();
        return;
      }
      if (reloadPending && !busy()) { safeReload(); return; }
      const now = U.todayKey();
      if (now === today) return;
      today = now;
      dirty.all = true;
      scheduleFlush();
    });
  }

  /* ── Cerrar el formulario ─────────────────────────────────── */

  /** Cancelar, ✕ y el fondo: si hay cambios sin guardar, se pregunta. */
  function requestCloseForm() {
    if (UI.formDirty() && !window.confirm('Tienes cambios sin guardar. ¿Cerrar y perderlos?')) return;
    UI.closeForm();
  }

  /* ── Recargar sin perder nada ─────────────────────────────
     Una versión nueva, datos cambiados en otra ventana o el autobloqueo
     piden recargar. Nunca a mitad de algo: con un formulario abierto, la
     contraseña a medio escribir o un diálogo, se espera y se avisa. Y antes
     de recargar se espera a que lo cifrado esté escrito. ───── */

  // Con contraseña, la app se vuelve a bloquear tras estos minutos fuera
  // (en Android una app en segundo plano puede seguir viva días).
  const AUTOLOCK_MIN = 5;
  let hiddenAt = 0;
  let reloadPending = false;

  function busy() {
    const els = UI.els;
    const lockTyping = !els.lockScreen.hidden && !!els.lockInput.value;
    return els.itemModal.open || els.pwModal.open || els.importModal.open || els.reviewModal.open ||
           els.detailModal.open || els.cardModal.open || document.getElementById('mosaicModal').open ||
           document.getElementById('bulkModal').open || document.getElementById('showModal').open || lockTyping;
  }

  function safeReload() {
    S.flush().then(function () { window.location.reload(); }, function () { window.location.reload(); });
  }

  function reloadWhenIdle(message) {
    if (!busy()) { safeReload(); return; }
    if (reloadPending) return;
    reloadPending = true;
    UI.toast(message + ' Termina lo que estás haciendo y pulsa Recargar.', {
      icon: '↻', duration: 60000,
      action: { label: 'Recargar', onClick: safeReload }
    });
  }

  /* ── Arranque ─────────────────────────────────────────────── */

  /**
   * En file:// el origen es "null" y pedir el manifest da un error de CORS
   * que asusta sin ser nada. Se enlaza solo cuando sirve de algo.
   */
  function linkManifest() {
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    const link = document.createElement('link');
    link.rel = 'manifest';
    link.href = 'manifest.json';
    document.head.appendChild(link);
  }

  /* ── Instalar desde la propia app ─────────────────────────
     Chrome para Android (hasta la 157) comprueba por DOMINIO si una app ya
     está instalada: con Hábitos instalada en alexlobar.github.io, su menú
     "Instalar app" dice que esta ya lo está. El aviso beforeinstallprompt
     sí mira la carpeta: se guarda y se ofrece con un botón propio, que solo
     aparece cuando hay algo que instalar. Ver PWA-Android-ya-instalada.md.
     Tiene que escucharse antes de enlazar el manifest. ─────────────── */

  let installPrompt = null;

  function listenInstall() {
    window.addEventListener('beforeinstallprompt', function (ev) {
      ev.preventDefault();               // sin la mini-barra de Chrome: botón propio
      installPrompt = ev;
      UI.els.installRow.hidden = false;
    });

    UI.els.btnInstall.addEventListener('click', function () {
      if (!installPrompt) return;
      const ev = installPrompt;
      installPrompt = null;              // cada aviso solo se puede usar una vez
      UI.els.installRow.hidden = true;
      ev.prompt();
      if (ev.userChoice) ev.userChoice.catch(function () { /* cancelado */ });
    });

    window.addEventListener('appinstalled', function () {
      installPrompt = null;
      UI.els.installRow.hidden = true;
      UI.toast('App instalada. Ya la tienes en la pantalla de inicio.', { type: 'success', icon: '📲' });
      // Instalada, Chrome suele conceder la protección que antes negó.
      requestPersist();
    });
  }

  /* ── Datos protegidos ─────────────────────────────────────
     Sin esto el almacenamiento es "best-effort": el navegador puede
     borrarlo si le falta espacio. Se pide en cada arranque mientras no
     esté concedido, porque Chrome lo decide por uso e instalación. ── */
  function requestPersist() {
    if (!navigator.storage || !navigator.storage.persist) return;

    navigator.storage.persisted()
      .then(function (yes) { return yes || navigator.storage.persist(); })
      .catch(function () { /* sin permiso para preguntar: se queda como esté */ })
      .then(function () { UI.renderPersist(); });
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    // Un service worker necesita origen seguro: abierto con file:// no aplica.
    if (location.protocol !== 'https:' && location.hostname !== 'localhost') return;

    // Si ya había un service worker, el relevo puede pillar la página a
    // medias: index.html de una versión y .js de otra. Recargar una vez al
    // cambiar de dueño deja el conjunto coherente; si estás a mitad de algo
    // (formulario, contraseña), se espera y se avisa en vez de cortarte.
    if (navigator.serviceWorker.controller) {
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (reloading) return;           // el evento puede llegar más de una vez
        reloading = true;
        reloadWhenIdle('Hay una versión nueva de la app.');
      });
    }

    navigator.serviceWorker.register('sw.js').catch(function (err) {
      console.warn('Service worker no registrado:', err);
    });
  }

  /**
   * Si el arranque falla, una pantalla muerta parece pérdida de datos. Mejor
   * decir qué ha pasado, dejar claro que el almacén no se ha tocado y dar el
   * error listo para copiar.
   */
  function showStartupError(err) {
    const main = document.getElementById('main') || document.body;
    main.textContent = '';

    const box = document.createElement('div');
    box.className = 'fatal';

    const title = document.createElement('h1');
    title.className = 'fatal__title';
    title.textContent = 'La app no ha podido arrancar';

    const text = document.createElement('p');
    text.className = 'fatal__text';
    text.textContent = 'Tus datos siguen guardados: este fallo ocurre antes de escribir nada. ' +
                       'No borres los datos del navegador.';

    const pre = document.createElement('pre');
    pre.className = 'fatal__detail';
    pre.textContent = (err && (err.stack || err.message)) || String(err);

    box.appendChild(title);
    box.appendChild(text);
    box.appendChild(pre);
    main.appendChild(box);
  }

  /**
   * Avisa si el navegador ha mezclado versiones (un index.html de una y
   * unos .js de otra) o si faltan elementos en el HTML.
   */
  function checkBuildMatch() {
    const html = document.documentElement.dataset.build || null;
    const missing = UI.getMissingIds();
    if (html === U.version && !missing.length) return;

    console.error('Versiones descuadradas · index.html:', html, '· js:', U.version,
                  '· elementos que faltan:', missing);
    UI.toast('El navegador ha mezclado versiones (' + (html || 'desconocida') +
             ' y ' + U.version + '). Recarga forzando: Ctrl + Mayús + R.',
             { type: 'error', icon: '⚠️', duration: 12000 });
  }

  function boot() {
    UI.init();
    S.load();

    listenInstall();                     // antes del manifest: si no, el aviso puede perderse
    linkManifest();
    registerServiceWorker();
    requestPersist();

    // Con contraseña no hay datos hasta descifrarlos: primero el candado,
    // y el resto del arranque cuando se abra.
    const err = S.getLastError();
    if (err && (err.type === 'locked' || err.type === 'nocrypto')) {
      UI.els.lockForm.addEventListener('submit', onLockSubmit);
      UI.els.btnLockForgot.addEventListener('click', onLockForgot);
      if (err.type === 'nocrypto') {
        UI.showLock('Este navegador no puede descifrar. Ábrela desde https://alexlobar.github.io/VidaDigital/ o con Chrome o Edge.', false);
      } else {
        UI.showLock('');
      }
      return;
    }
    afterLoad();
  }

  let loaded = false;

  /** El resto del arranque, con los datos ya cargados (o descifrados). Una sola vez. */
  function afterLoad() {
    // Dos llamadas (p. ej. "He olvidado" justo al terminar un desbloqueo)
    // duplicarían los manejadores: cada clic se haría dos veces.
    if (loaded) return;
    loaded = true;
    S.subscribe(onStoreEvent);
    renderAll();
    bind();
    go(location.hash.slice(1) || 'home');

    // Avisos: datos dañados > almacenamiento bloqueado > recordatorio de copia.
    const err = S.getLastError();
    if (err && err.type === 'corrupt') {
      UI.toast('Había datos dañados: se empezó de cero y el original está en Ajustes → Copias de rescate.',
               { type: 'error', icon: '⚠️', duration: 8000 });
    } else if (err && err.type === 'damaged') {
      UI.toast('Hay datos dañados y no queda sitio para apartarlos. No se han tocado, pero no se guardará nada hasta que los descargues y los borres en Ajustes → Copias de rescate.',
               { type: 'error', icon: '⚠️', duration: 20000 });
    } else if (err && err.type === 'newer') {
      UI.toast('Estos datos son de una versión más nueva de la app: se ven, pero no se guardará nada hasta que la actualices (ciérrala y ábrela con conexión).',
               { type: 'error', icon: '⚠️', duration: 12000 });
    } else if (err && err.type === 'unavailable') {
      UI.toast('El navegador bloquea el almacenamiento: los cambios no se guardarán.',
               { type: 'error', icon: '⚠️' });
    } else if (!VD.show.on()) {
      checkBackupReminder();
    }

    // El último, porque es el que hay que ver aunque haya salido otro.
    checkBuildMatch();
  }

  function start() {
    try {
      boot();
    } catch (err) {
      console.error('Fallo al arrancar:', err);
      showStartupError(err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }

  return {};
})();
