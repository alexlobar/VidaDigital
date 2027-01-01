/* ============================================================
   ui.js — Todo el DOM vive aquí: vistas, listas, formulario,
   avisos y la línea de versión. Lee del store y de calc, pero
   nunca escribe datos: las acciones pasan por app.js.
   ============================================================ */
window.VD = window.VD || {};

VD.ui = (function () {
  'use strict';

  const U = VD.utils;
  const S = VD.store;
  const C = VD.calc;
  const $ = U.$;
  const el = U.createEl;

  const VIEWS = ['home', 'subs', 'accounts', 'apps', 'programs', 'devices', 'licenses', 'docs', 'copies', 'webs', 'settings',
                 'emergency', 'lost', 'legacy', 'emailmove', 'discover', 'trip', 'datamap', 'tidy', 'complete'];
  const PAGE_VIEWS = ['settings', 'emergency', 'lost', 'legacy', 'emailmove', 'discover',
                      'trip', 'datamap', 'tidy', 'complete'];   // sin botón + flotante

  /** Icono de línea propio (icons.js); si no existe, nada. */
  function icon(name, cls) {
    return VD.icons ? VD.icons.svg(name, cls) : null;
  }

  /* Las dos listas de cambio de equipo: misma lógica, distinto texto. */
  const MIGRATIONS = {
    apps: { card: 'migration', what: 'apps', done: 'migradas', all: 'Las {n} apps están migradas.',
            badges: { pendiente: 'Pendiente', instalada: 'Instalada', lista: 'Migrada', no: 'No la paso' },
            installed: 'Instalada' },
    programs: { card: 'pc', what: 'programas', done: 'migrados', all: 'Los {n} programas están migrados.',
                badges: { pendiente: 'Pendiente', instalada: 'Instalado', lista: 'Migrado', no: 'No lo paso' },
                installed: 'Instalado' }
  };

  const ALWAYS_CARDS = ['spend', 'upcoming', 'security'];

  const tagFilter = {};      // tipo → etiqueta elegida en su lista
  const ownerFilter = {};    // tipo → de quién: '' todo, '-' lo tuyo, o la persona
  const showArchived = {};   // tipo → si la lista enseña los archivados
  const THEME_COLOR = { dark: '#0d1117', light: '#f5f7fb' };
  const fmtMonth = new Intl.DateTimeFormat('es-ES', { month: 'short' });

  const els = {};
  let missingIds = [];      // ids que no estaban en el HTML al arrancar
  let formKind = null;      // tipo del formulario abierto
  let formId = null;        // elemento que se edita; null = nuevo
  let formLinks = [];       // enlaces del formulario abierto, "tipo:id"
  let formSnapshot = '';    // cómo estaba al abrirlo, para avisar de cambios sin guardar

  /* ── Arranque ─────────────────────────────────────────────── */

  function init() {
    const ids = [
      'main', 'homeWelcome', 'btnWelcomeImport',
      'spendMonth', 'spendYear', 'spendCats',
      'homeUpcoming', 'homeUpcomingEmpty', 'securityLine', 'securityList', 'homeTiles',
      'migrationCard', 'migrationLine', 'migrationTrack', 'migrationFill', 'migrationList',
      'migrationActions', 'btnResetMigration', 'cleanupCard', 'cleanupLine', 'cleanupList',
      'copiesCard', 'copiesLine', 'copiesHomeList', 'careCard', 'careLine', 'careList',
      'pcCard', 'pcLine', 'pcTrack', 'pcFill', 'pcList', 'pcActions', 'btnResetPc',
      'globalSearch', 'globalResults', 'homeBody', 'homeGrid', 'homeMore', 'homeMoreCount',
      'mosaic', 'setMosaic', 'spendCard', 'upcomingCard', 'securityCard',
      'setAccent', 'layoutSections', 'layoutCards', 'btnShareJson', 'btnItemDuplicate',
      'pwStatus', 'btnPwSet', 'btnPwChange', 'btnPwRemove',
      'pwModal', 'pwForm', 'pwTitle', 'pwIntro', 'pwCurrentField', 'pwCurrentLabel', 'pwCurrent',
      'pwNewField', 'pwNew', 'pwRepeatField', 'pwRepeat', 'pwError', 'btnPwClose', 'btnPwCancel', 'btnPwSubmit',
      'lockScreen', 'lockForm', 'lockInput', 'lockError', 'lockSubmit', 'btnLockForgot',
      'fab', 'fabMenu',
      'itemModal', 'itemForm', 'itemTitle', 'itemFields', 'itemError',
      'btnItemClose', 'btnItemDelete', 'btnItemCancel', 'btnItemArchive',
      'importModal', 'importForm', 'importText', 'importKind', 'importResult',
      'btnImportClose', 'btnImportTemplate', 'btnImportFile', 'btnImportRun',
      'appShell', 'privacyNote', 'rescueCard', 'rescueList',
      'setTheme', 'setBackup', 'backupStatus',
      'btnExportJson', 'btnImport', 'btnExportCsv', 'btnReset',
      'installRow', 'btnInstall', 'buildCache', 'buildQuota', 'buildPersist', 'buildHint',
      'toastStack',
      'spendTrial', 'trialsCard', 'trialsLine', 'trialsList', 'reviewCard', 'reviewLine', 'btnReview',
      'emailsCard', 'emailsLine', 'emailsList', 'storedCard', 'storedBig', 'storedTotal', 'storedLine', 'storedList',
      'setDensity', 'settingsFolds', 'setTileSize',
      'detailModal', 'detailLogo', 'detailTitle', 'detailSub', 'detailBody',
      'btnDetailClose', 'btnDetailDone', 'btnDetailEdit',
      'reviewModal', 'reviewProgress', 'reviewItem',
      'btnReviewClose', 'btnReviewSkip', 'btnReviewArchive', 'btnReviewEdit', 'btnReviewOk',
      'reviewKinds', 'emergencyBody', 'btnPrint',
      'btnReveal', 'todayStrip', 'healthCard', 'healthScore', 'healthLabel', 'healthParts', 'healthTasks',
      'usageCard', 'usageLine', 'usageIdle', 'usageList', 'setDiscreet', 'setTodayStrip',
      'lostBody', 'legacyBody', 'legacyContact', 'legacyNote',
      'dock', 'dockPicks', 'setDock', 'moveFrom', 'moveTo', 'moveBody', 'discoverBody', 'discoverCount',
      'cancelsCard', 'cancelsLine', 'cancelsList', 'cloudCard', 'cloudLine', 'cloudList',
      'signinCard', 'signinLine', 'signinList', 'datamapCard', 'datamapLine', 'datamapList',
      'tidyCard', 'tidyLine', 'btnTidy', 'tripBody', 'datamapBody', 'tidyBody',
      'completeCard', 'completeLine', 'btnShowMode',
      'setContrast', 'setFillBar', 'btnUnsaved', 'detailActions', 'rowMenu', 'ownerList',
      'btnDetailCard', 'cardModal', 'cardCanvas', 'cardFields', 'cardStatus', 'btnCardClose', 'btnCardCopy', 'btnCardShare'
    ];
    // Todas las listas comparten estructura: sus ids salen del catálogo.
    U.KINDS.forEach(function (k) {
      ['List', 'Empty', 'Search', 'Count', 'Add'].forEach(function (s) { ids.push(k.id + s); });
    });
    VIEWS.forEach(function (v) { ids.push('view-' + v); });

    ids.forEach(function (id) { els[id] = document.getElementById(id); });

    // Un id que falte no puede tumbar la app: antes, un solo hueco en el
    // HTML la dejaba pintada pero sin responder a nada. Se rellena con un
    // nodo suelto, lo que dependa de él no se ve, y app.js avisa al arrancar.
    missingIds = ids.filter(function (id) { return !els[id]; });
    missingIds.forEach(function (id) { els[id] = document.createElement(id.indexOf('view-') === 0 ? 'section' : 'span'); });
    if (missingIds.length) console.error('Faltan estos elementos en index.html: ' + missingIds.join(', '));

    els.themeMeta = $('meta[name="theme-color"]');

    // Sugerencias del campo Logo: todas las marcas que la app sabe dibujar.
    document.body.appendChild(el('datalist', { id: 'logoTitles' },
      VD.logos.titles().map(function (t) { return el('option', { value: t }); })));

    // Añadir y quitar enlaces es estado del formulario, no del almacén:
    // se queda aquí hasta que se pulse Guardar.
    // La vista previa del logo sigue lo que se escribe en los campos que la deciden.
    els.itemFields.addEventListener('input', function (e) {
      if (['name', 'logo', 'url', 'model', 'where', 'seller', 'provider', 'source', 'account'].indexOf(e.target.name) >= 0) {
        updateLogoPreview();
      }
    });
    els.itemFields.addEventListener('change', function (e) {
      if (e.target.id !== 'formLinkPicker' || !e.target.value) return;
      formLinks.push(e.target.value);
      renderLinks();
    });
    els.itemFields.addEventListener('click', function (e) {
      const unlink = e.target.closest('[data-unlink]');
      if (unlink) {
        formLinks = formLinks.filter(function (k) { return k !== unlink.dataset.unlink; });
        renderLinks();
        return;
      }
      const pick = e.target.closest('[data-logo-pick]');
      if (pick) { toggleLogoPicker(); return; }
      const choice = e.target.closest('[data-logo-choose]');
      if (choice) { chooseLogo(choice.dataset.logoChoose); return; }

      // Etiqueta sugerida: se añade al final si no estaba.
      const add = e.target.closest('[data-add-tag]');
      const input = els.itemForm.elements.tags;
      if (!add || !input) return;
      const current = input.value.split(',').map(function (t) { return t.trim(); }).filter(Boolean);
      if (!current.some(function (t) { return U.plain(t) === U.plain(add.dataset.addTag); })) {
        current.push(add.dataset.addTag);
        input.value = current.join(', ');
      }
    });

    // Secciones para las filas pegadas sin columna "tipo".
    els.importKind.appendChild(el('option', { value: '', text: 'Según la columna «tipo»' }));
    U.KINDS.forEach(function (k) {
      els.importKind.appendChild(el('option', { value: k.id, text: k.name }));
    });

    // Los <span data-icon> del HTML: iconos propios en vez de emojis.
    if (VD.icons) VD.icons.hydrate(document);

    // La ficha se puede cerrar por su cuenta (Esc, «Hecho»): se limpia el modo «al lado».
    els.detailModal.addEventListener('close', function () {
      delete document.documentElement.dataset.side;
      els.detailModal.classList.remove('modal--side');
      markSelected();
    });
    // Pasar de ancho a estrecho con la ficha al lado: se cierra.
    if (SIDE_MQ && SIDE_MQ.addEventListener) {
      SIDE_MQ.addEventListener('change', function () {
        if (!SIDE_MQ.matches && document.documentElement.dataset.side === 'on') closeDetail();
      });
    }

    VD.home.init({ describe: describe, relative: relative, weekDate: weekDate, trialLeft: trialLeft,
                   icon: icon, logoEl: logoEl, meter: meter, lifeNote: lifeNote });
    VD.select.init();
    VD.complete.init({ logoEl: logoEl });
    VD.show.init({ toast: toast, pages: PAGE_VIEWS });
    initSwipe();
    initLongPress();
    buildFolds();
    buildCardFolds();
    initLayoutDrag();
  }

  /* ── Plegar las tarjetas del Resumen ──────────────────────
     Cada tarjeta lleva arriba su título, una línea corta (solo se ve
     plegada: «22,98 € al mes») y un botón ▾. Las plegadas se guardan en
     settings.foldedCards. ─────────────────────────────────────── */

  const cardFolds = {};      // id → { card, peek, btn }
  let cardPeek = {};         // id → la línea corta; renderHome la rellena

  function buildCardFolds() {
    U.HOME_CARDS.forEach(function (c) {
      const card = els[c.id + 'Card'];
      const title = card && card.querySelector(':scope > .card__title');
      if (!title) return;
      const peek = el('span', { class: 'card__peek' });
      const btn = el('button', { type: 'button', class: 'card__fold', 'data-card-fold': c.id,
                                 'aria-expanded': 'true', 'aria-label': 'Plegar ' + c.name, title: 'Plegar', text: '▾' });
      const head = el('div', { class: 'card__head' });
      card.insertBefore(head, title);
      head.appendChild(title);
      head.appendChild(peek);
      head.appendChild(btn);
      cardFolds[c.id] = { card: card, peek: peek, btn: btn, name: c.name };
    });
  }

  function applyCardFolds() {
    const folded = S.getSettings().foldedCards;
    Object.keys(cardFolds).forEach(function (id) {
      const f = cardFolds[id];
      const on = folded.indexOf(id) >= 0;
      f.card.classList.toggle('card--folded', on);
      f.peek.textContent = cardPeek[id] || '';
      f.btn.setAttribute('aria-expanded', on ? 'false' : 'true');
      f.btn.setAttribute('aria-label', (on ? 'Desplegar ' : 'Plegar ') + f.name);
      f.btn.title = on ? 'Desplegar' : 'Plegar';
    });
  }

  /* ── Apartados de Ajustes (receta Ajustes-plegados.md) ────
     <details> nativo para plegar; la cabecera sale de
     U.SETTINGS_FOLDS. Fijado con 📌: sube arriba en el orden en que se
     fijó, siempre abierto y sin flecha. Al repintar no se toca el
     `open` de los demás: el apartado en el que estabas sigue abierto. ── */

  const folds = {};          // id → { node, sum, pin }

  function buildFolds() {
    U.SETTINGS_FOLDS.forEach(function (f) {
      const node = els.settingsFolds.querySelector('[data-fold="' + f.id + '"]');
      if (!node) return;
      const summary = node.querySelector(':scope > summary');
      const sum = el('span', { class: 'settings__hint fold__summary', text: f.hint });
      const pin = el('button', {
        type: 'button', class: 'fold__pin', 'data-pin': f.id, 'aria-pressed': 'false',
        'aria-label': 'Fijar arriba y abierto: ' + f.name, title: 'Fijar arriba', text: '📌'
      });
      summary.textContent = '';
      summary.appendChild(el('span', { class: 'fold__icon fold__icon--' + f.tone, 'aria-hidden': 'true' }, [icon(f.glyph)]));
      summary.appendChild(el('span', { class: 'fold__txt' }, [el('h2', { class: 'card__title', text: f.name }), sum]));
      summary.appendChild(pin);
      folds[f.id] = { node: node, sum: sum, pin: pin };
    });

    // Un fijado no se pliega: el toque en su cabecera no hace nada (la 📌
    // la gestiona app.js, que también cancela el plegado).
    els.settingsFolds.addEventListener('click', function (e) {
      const summary = e.target.closest('summary');
      if (!summary || e.target.closest('[data-pin]')) return;
      if (summary.parentNode.classList.contains('is-pinned')) e.preventDefault();
    });
  }

  /** "Tema oscuro · Turquesa · listas cómodas": lo elegido en cada apartado. */
  function foldSummaries(s, today) {
    const accent = U.byId(U.ACCENTS, s.accent);
    const count = function (layout, total) { return total - layout.hidden.length; };
    const enc = S.isEncrypted();
    const live = C.live(S.getState());
    const important = live.accounts.filter(function (a) { return a.important && a.status !== 'borrada'; }).length;
    const mails = C.emails(S.getState()).length;
    const every = { 0: 'sin recordatorio', 7: 'aviso cada semana', 14: 'aviso cada 2 semanas', 30: 'aviso cada mes' }[s.backupDays];
    const standalone = !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
    return {
      apariencia: [{ auto: 'Tema automático', light: 'Tema claro', dark: 'Tema oscuro' }[s.theme], accent ? accent.name : '',
                   s.homeMenu === 'inventario' ? 'menú de inventario' : { grande: 'menú grande', normal: 'menú normal', pequeno: 'menú pequeño' }[s.tileSize],
                   s.density === 'compact' ? 'listas compactas' : 'listas cómodas',
                   s.discreet === 'on' ? 'modo discreto' : '',
                   s.contrast === 'on' ? 'alto contraste' : ''].filter(Boolean).join(' · '),
      resumen: count(s.homeSections, U.KINDS.length) + ' de ' + U.KINDS.length + ' secciones · ' +
               count(s.homeCards, U.HOME_CARDS.length) + ' de ' + U.HOME_CARDS.length + ' tarjetas' +
               (s.todayStrip ? ' · franja Hoy' : '') + (s.mosaicOn ? ' · mosaico' : ''),
      contrasena: !S.cryptoAvailable() ? 'No disponible en este navegador'
                : enc ? '🔒 Activada: datos y copias cifrados' : 'Sin contraseña: tus datos no van cifrados',
      emergencia: mails || important
        ? ['Emergencia, móvil perdido, legado, viaje y mapa',
           mails ? mails + (mails === 1 ? ' correo' : ' correos') : '',
           important ? important + (important === 1 ? ' cuenta importante' : ' cuentas importantes') : ''].filter(Boolean).join(' · ')
        : '',
      copias: (s.lastExport ? 'Última ' + relative(today, s.lastExport) : 'Aún no has hecho ninguna') + ' · ' + every,
      instalacion: 'Versión ' + U.version + ' · ' + (standalone ? 'app instalada' : 'en el navegador'),
      borrar: ''
    };
  }

  function renderFolds(s, today) {
    const text = foldSummaries(s, today);
    const pinned = s.pinnedFolds;

    U.SETTINGS_FOLDS.forEach(function (f) {
      const fold = folds[f.id];
      if (!fold) return;
      const on = pinned.indexOf(f.id) >= 0;
      fold.sum.textContent = text[f.id] || f.hint;
      // Al desfijar vuelve plegado a su sitio; al fijar, abierto.
      if (fold.node.classList.contains('is-pinned') !== on) fold.node.open = on;
      fold.node.classList.toggle('is-pinned', on);
      fold.pin.setAttribute('aria-pressed', on ? 'true' : 'false');
      fold.pin.setAttribute('aria-label', (on ? 'Desfijar: ' : 'Fijar arriba y abierto: ') + f.name);
      fold.pin.title = on ? 'Desfijar' : 'Fijar arriba';
    });

    // Orden: los fijados en el orden en que se fijaron; luego el resto, de
    // serie. Solo se mueven los nodos si el orden cambia (mover quita el foco).
    const order = pinned.concat(U.SETTINGS_FOLDS.map(function (f) { return f.id; })
      .filter(function (id) { return pinned.indexOf(id) < 0; }));
    const now = Array.prototype.map.call(els.settingsFolds.children, function (n) { return n.dataset.fold; });
    if (now.join() !== order.join()) {
      order.forEach(function (id) { if (folds[id]) els.settingsFolds.appendChild(folds[id].node); });
    }
  }

  /* ── Deslizar las filas (móvil) ───────────────────────────
     Hacia la derecha, la acción rápida de la fila (✓ migrada, copia
     hecha hoy, usado hoy); hacia la izquierda, archivar. Solo con el
     dedo: con ratón no hace nada. Detrás de la fila se ve qué va a
     pasar y se "arma" al pasar SWIPE_MIN píxeles; al soltar, app.js
     recibe el evento 'vd:swipe'. ──────────────────────────── */

  const SWIPE_MIN = 80;
  let swipe = null;
  let swallowClickUntil = 0;

  function resetSwipe(s) {
    s.row.classList.remove('item-row--swiping');
    s.row.style.transform = '';
    s.li.classList.remove('swipe--armed');
    s.li.removeAttribute('data-swipe');
    s.li.removeAttribute('data-swipe-label');
  }

  function initSwipe() {
    document.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' || !e.isPrimary) return;
      const row = e.target.closest('.item-row[data-swipe-id]');
      if (!row || !row.parentNode || VD.select.active() || VD.show.on()) return;
      swipe = { row: row, li: row.parentNode, x: e.clientX, y: e.clientY, pid: e.pointerId, dx: 0, axis: null };
    });

    document.addEventListener('pointermove', function (e) {
      if (!swipe || e.pointerId !== swipe.pid) return;
      const dx = e.clientX - swipe.x;
      const dy = e.clientY - swipe.y;
      if (!swipe.axis) {
        if (Math.abs(dx) < 12 && Math.abs(dy) < 12) return;
        // En vertical es desplazar la página: se suelta y no se toca nada.
        swipe.axis = Math.abs(dx) > Math.abs(dy) * 1.3 ? 'x' : 'y';
        if (swipe.axis === 'y') { swipe = null; return; }
        try { swipe.row.setPointerCapture(e.pointerId); } catch (err) { /* sin captura también va */ }
        swipe.row.classList.add('item-row--swiping');
      }
      const side = dx > 0 ? 'right' : 'left';
      const label = swipe.row.getAttribute('data-swipe-' + side) || '';
      // Hacia un lado sin acción, se mueve poco: se nota que no hay nada.
      swipe.dx = label ? dx : dx / 5;
      swipe.side = side;
      swipe.armed = !!label && Math.abs(dx) >= SWIPE_MIN;
      swipe.row.style.transform = 'translateX(' + Math.round(swipe.dx) + 'px)';
      swipe.li.setAttribute('data-swipe', side);
      swipe.li.setAttribute('data-swipe-label', label);
      swipe.li.classList.toggle('swipe--armed', swipe.armed);
    });

    const end = function (e) {
      if (!swipe || e.pointerId !== swipe.pid) return;
      const s = swipe;
      swipe = null;
      if (!s.axis) return;
      resetSwipe(s);
      // El navegador puede mandar un clic al soltar: no debe abrir la fila.
      swallowClickUntil = Date.now() + 400;
      if (e.type === 'pointerup' && s.armed) {
        document.dispatchEvent(new CustomEvent('vd:swipe', {
          detail: { kind: s.row.dataset.swipeKind, id: s.row.dataset.swipeId, side: s.side }
        }));
      }
    };
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', end);

    window.addEventListener('click', function (e) {
      if (Date.now() > swallowClickUntil) return;
      // Lo que se toca dentro del menú de la fila sí cuenta (con ratón no
      // hay clic al soltar, y el primero sería ya el de una opción).
      if (e.target.closest && e.target.closest('#rowMenu')) return;
      swallowClickUntil = 0;
      e.stopPropagation();
      e.preventDefault();
    }, true);
  }

  /* ── Pulsación larga en una fila ──────────────────────────
     Medio segundo con el dedo quieto (o clic derecho con ratón): un
     menú con Editar, Duplicar, Archivar, Copiar usuario y Abrir web,
     sin abrir la ficha. ───────────────────────────────────── */

  const LONG_MS = 500;
  let press = null;

  function initLongPress() {
    const cancel = function () {
      if (press) { clearTimeout(press.timer); press = null; }
    };
    document.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' || !e.isPrimary) return;
      const row = e.target.closest('.item-row[data-swipe-id]');
      // Los botones pequeños de la fila (✓, Hoy, ↗) van a lo suyo.
      if (!row || !e.target.closest('.item')) return;
      cancel();
      press = { row: row, x: e.clientX, y: e.clientY, pid: e.pointerId };
      press.timer = setTimeout(function () {
        const p = press;
        press = null;
        if (!p || swipe) return;
        swallowClickUntil = Date.now() + 800;     // el clic al soltar no abre la ficha
        openRowMenu(p.row.dataset.swipeKind, p.row.dataset.swipeId, p.x, p.y);
      }, LONG_MS);
    });
    document.addEventListener('pointermove', function (e) {
      if (press && e.pointerId === press.pid && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) cancel();
    });
    document.addEventListener('pointerup', cancel);
    document.addEventListener('pointercancel', cancel);
    window.addEventListener('scroll', cancel, { passive: true });

    // Clic derecho (y la pulsación larga de Android, que también lo lanza).
    document.addEventListener('contextmenu', function (e) {
      const row = e.target.closest('.item-row[data-swipe-id]');
      if (!row || !e.target.closest('.item')) return;
      e.preventDefault();
      cancel();
      if (!els.rowMenu.hidden && els.rowMenu.dataset.for === row.dataset.swipeKind + ':' + row.dataset.swipeId) return;
      swallowClickUntil = Date.now() + 800;
      openRowMenu(row.dataset.swipeKind, row.dataset.swipeId, e.clientX, e.clientY);
    });

    document.addEventListener('pointerdown', function (e) {
      if (!els.rowMenu.hidden && !e.target.closest('#rowMenu')) closeRowMenu();
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !els.rowMenu.hidden) { e.preventDefault(); closeRowMenu(); }
    });
  }

  function openRowMenu(kindId, id, x, y) {
    const it = S.getItem(kindId, id);
    if (!it || VD.select.active() || VD.show.on()) return;
    const m = els.rowMenu;
    const user = it.user || it.account || '';
    const web = U.safeUrl(it.url);
    const act = function (name, glyph, text) {
      return el('button', { type: 'button', class: 'row-menu__item', role: 'menuitem',
                            'data-row-act': name, 'data-row-kind': kindId, 'data-row-id': id }, [icon(glyph), el('span', { text: text })]);
    };
    m.textContent = '';
    m.dataset.for = kindId + ':' + id;
    m.appendChild(el('p', { class: 'row-menu__title', text: it.name }));
    m.appendChild(act('edit', 'edit', 'Editar'));
    m.appendChild(act('duplicate', 'duplicate', 'Duplicar'));
    m.appendChild(act('archive', 'archive', it.archived ? 'Desarchivar' : 'Archivar'));
    if (currentView === kindId) m.appendChild(act('select', 'check', 'Elegir varios'));
    m.appendChild(act('card', 'photo', 'Tarjeta para compartir'));
    if (user) m.appendChild(act('copy', 'copy', 'Copiar usuario'));
    if (web) {
      m.appendChild(el('a', { class: 'row-menu__item', role: 'menuitem', href: web, target: '_blank', rel: 'noopener noreferrer',
                              'data-row-close': '' }, [icon('external'), el('span', { text: 'Abrir web' })]));
    }
    m.hidden = false;
    // Donde se pulsó, sin salirse de la pantalla.
    const w = m.offsetWidth;
    const h = m.offsetHeight;
    m.style.left = Math.max(8, Math.min(x, window.innerWidth - w - 8)) + 'px';
    m.style.top = Math.max(8, Math.min(y, window.innerHeight - h - 8)) + 'px';
    const first = m.querySelector('.row-menu__item');
    if (first) first.focus({ preventScroll: true });
  }

  function closeRowMenu() {
    if (!els.rowMenu || els.rowMenu.hidden) return;
    els.rowMenu.hidden = true;
    els.rowMenu.textContent = '';
    delete els.rowMenu.dataset.for;
  }

  /** Lo que hace deslizar a la derecha en una fila, o '' si nada. */
  function swipeRight(kindId, it) {
    if (it.archived) return '';
    if (kindId === 'subs') return it.active ? '⏸ Pausar' : '▶ Reactivar';
    if (MIGRATIONS[kindId] && it.migration !== 'no') {
      return it.migration === 'lista' ? '↩ Pendiente' : '✓ ' + MIGRATIONS[kindId].badges.lista;
    }
    if (kindId === 'copies') return it.method === 'auto' ? '✓ Comprobada hoy' : '✓ Hecha hoy';
    if (kindId === 'devices' && it.status !== 'vendido' && it.status !== 'roto') {
      const tr = C.deviceTrack(it);
      return tr.use ? '✋ Usado hoy' : tr.charge ? '🔋 Cargado hoy' : '';
    }
    return '';
  }

  function getMissingIds() { return missingIds.slice(); }

  /* ── Vistas ───────────────────────────────────────────────── */

  function showView(name) {
    if (VIEWS.indexOf(name) < 0 || (VD.show.on() && PAGE_VIEWS.indexOf(name) >= 0)) name = 'home';
    if (VD.select.active() !== name) VD.select.stop();
    VIEWS.forEach(function (v) { els['view-' + v].hidden = v !== name; });
    currentView = name;
    renderDock();   // el acceso de la vista actual, marcado
    // El + flotante: en una sección añade ahí; en el Resumen pregunta dónde;
    // en Ajustes no hay nada que añadir.
    els.fab.hidden = PAGE_VIEWS.indexOf(name) >= 0;
    toggleFabMenu(false);
    closeRowMenu();
    // Ficha al lado (pantalla ancha): fuera de una lista no tiene sitio.
    if (isSideDetail() && name !== detailKind) closeDetail();
    window.scrollTo(0, 0);
    return name;
  }

  /** "#2dd4bf" + 0.14 → "rgba(45, 212, 191, 0.14)" */
  function rgba(hex, alpha) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16 & 255) + ', ' + (n >> 8 & 255) + ', ' + (n & 255) + ', ' + alpha + ')';
  }

  /**
   * Tema y color de acento. El acento se escribe en el style de <html>,
   * que manda sobre las hojas de estilo: así sirve igual en claro y oscuro
   * sin repetir cada color en el CSS.
   */
  /** El tema que toca de verdad: «auto» sigue al sistema (claro u oscuro). */
  function resolveTheme(theme) {
    if (theme !== 'auto') return theme;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  function applyTheme(theme, accentId, density, discreet, contrast) {
    const root = document.documentElement;
    theme = resolveTheme(theme);
    root.dataset.theme = theme;
    // Alto contraste: textos más fuertes y bordes marcados (CSS, sección 11t).
    root.dataset.contrast = contrast === 'on' ? 'on' : 'off';
    root.dataset.density = density === 'compact' ? 'compact' : 'comfy';
    // Modo discreto: el CSS difumina importes, correos y notas; 👁 los enseña.
    root.dataset.discreet = discreet === 'on' ? 'on' : 'off';
    els.btnReveal.hidden = discreet !== 'on';
    if (discreet !== 'on') setReveal(false);
    if (els.themeMeta) els.themeMeta.setAttribute('content', THEME_COLOR[theme] || THEME_COLOR.dark);

    const accent = U.byId(U.ACCENTS, accentId) || U.ACCENTS[0];
    const c = theme === 'light' ? accent.light : accent.dark;
    root.style.setProperty('--accent', c[0]);
    root.style.setProperty('--accent-hover', c[1]);
    // Como texto, en oscuro se lee mejor la versión clara; en claro, la oscura.
    root.style.setProperty('--accent-text', theme === 'light' ? c[0] : c[1]);
    root.style.setProperty('--on-accent', c[2]);
    root.style.setProperty('--accent-soft', rgba(c[0], theme === 'light' ? 0.1 : 0.14));
  }

  /** 👁 del modo discreto: enseña lo difuminado (hasta volver a pulsar o salir de la app). */
  function setReveal(on) {
    const root = document.documentElement;
    if (on) root.dataset.reveal = '1';
    else delete root.dataset.reveal;
    els.btnReveal.setAttribute('aria-pressed', on ? 'true' : 'false');
    els.btnReveal.setAttribute('aria-label', on ? 'Volver a difuminar' : 'Mostrar importes y correos');
    els.btnReveal.title = on ? 'Volver a difuminar' : 'Mostrar lo difuminado';
    els.btnReveal.textContent = '';
    els.btnReveal.appendChild(icon('eye'));
    els.btnReveal.classList.toggle('is-on', !!on);
  }

  function isRevealed() { return !!document.documentElement.dataset.reveal; }

  /* ── Botón + flotante ─────────────────────────────────────── */

  let currentView = 'home';

  /** Abre o cierra el menú de secciones del + (solo en el Resumen). */
  function toggleFabMenu(force) {
    const open = force === undefined ? els.fabMenu.hidden : force;
    if (open) {
      const hidden = S.getState() ? S.getSettings().homeSections.hidden : [];
      els.fabMenu.textContent = '';
      U.KINDS.filter(function (k) { return hidden.indexOf(k.id) < 0; }).forEach(function (k) {
        els.fabMenu.appendChild(el('button', { type: 'button', class: 'fab-menu__item', 'data-add': k.id }, [
          el('span', { class: 'fab-menu__icon', 'aria-hidden': 'true' }, [icon(k.id)]), k.add
        ]));
      });
    }
    const wasOpen = !els.fabMenu.hidden;
    els.fabMenu.hidden = !open;
    els.fab.setAttribute('aria-expanded', open ? 'true' : 'false');
    els.fab.classList.toggle('fab--open', open);
    // Con teclado: al abrir, el foco va a la primera opción; al cerrar con
    // Esc, vuelve al +.
    if (open && els.fabMenu.firstChild) els.fabMenu.firstChild.focus();
    else if (wasOpen && !open && els.fabMenu.contains(document.activeElement)) els.fab.focus();
  }

  /** Lo que hace el +: el tipo a añadir, o null si toca abrir el menú. */
  function fabTarget() {
    return U.kindById(currentView) ? currentView : null;
  }

  /* ── Piezas comunes ───────────────────────────────────────── */

  function catOf(kind, item) {
    return U.byId(kind.cats, item.category) || { icon: kind.icon, name: '' };
  }

  function byName(a, b) {
    return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
  }

  /** "Partidas guardadas" → "partidas guardadas", para "falta partidas…". */
  function lowerFirst(s) {
    return s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
  }

  /** "hoy", "mañana", "en 5 días", "hace 3 días" */
  function relative(today, key) {
    const n = U.daysBetween(today, key);
    if (n === 0) return 'hoy';
    if (n === 1) return 'mañana';
    if (n === -1) return 'ayer';
    // Desde dos meses, en meses: "hace 10 meses" se entiende, "hace 300 días" no.
    const abs = Math.abs(n);
    const span = abs >= 60 ? Math.round(abs / 30.44) + ' meses' : abs + ' días';
    return (n > 0 ? 'en ' : 'hace ') + span;
  }

  /* ── Logos ────────────────────────────────────────────────
     El de la marca si la app lo conoce (logos.js); si no, las iniciales
     sobre un color que sale del nombre, para que cada elemento tenga
     siempre el mismo y se distinga de sus vecinos. ─────────── */

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function initials(name) {
    const words = String(name).trim().split(/\s+/).filter(Boolean);
    const letters = words.length > 1 ? words[0][0] + words[1][0] : Array.from(words[0] || '?').slice(0, 2).join('');
    return letters.toUpperCase();
  }

  function hueOf(name) {
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
    return h;
  }

  function logoEl(item, size) {
    const slug = VD.logos.find(item);
    const logo = slug ? VD.logos.get(slug) : null;
    const node = el('span', {
      class: 'logo' + (size ? ' logo--' + size : ''), 'aria-hidden': 'true',
      title: logo ? logo.title : null,
      '--logo-bg': logo ? logo.bg : 'hsl(' + hueOf(item.name) + ' 42% 36%)',
      '--logo-fg': logo ? logo.fg : '#FFFFFF'
    });

    if (logo && logo.path) {
      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', logo.path);
      svg.appendChild(path);
      node.appendChild(svg);
    } else {
      const text = (logo && logo.text) || initials(item.name);
      node.appendChild(el('span', { class: 'logo__text' + (text.length > 2 ? ' logo__text--long' : ''), text: text }));
    }
    return node;
  }

  /** Fila pulsable que abre un elemento; la usan las tarjetas del Resumen. */
  function rowButton(kindId, item, date, meta, tone) {
    // `date`: la fecha (el cuadrito día/mes) o ya un elemento (la cuenta atrás).
    const lead = date && typeof date === 'object' ? date : null;
    const d = date && !lead ? U.fromKey(date) : null;
    return el('button', {
      type: 'button', class: 'event' + (tone ? ' event--' + tone : ''),
      'data-kind': kindId, 'data-id': item.id
    }, [
      lead,
      d ? el('span', { class: 'event__date' }, [
        el('span', { class: 'event__day', text: String(d.getDate()) }),
        el('span', { class: 'event__month', text: fmtMonth.format(d).replace('.', '') })
      ]) : null,
      logoEl(item, 'sm'),
      el('span', { class: 'event__body' }, [
        el('span', { class: 'event__name', text: item.name }),
        el('span', { class: 'event__meta', text: meta })
      ])
    ]);
  }

  /** "Quedan 5 días" / "Acaba mañana" / "Acaba hoy" */
  function trialLeft(days) {
    return days === 0 ? 'Acaba hoy' : days === 1 ? 'Acaba mañana' : 'Quedan ' + days + ' días';
  }

  const fmtWeek = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });

  /** "jue 20 nov": con el día de la semana se sitúa mejor. */
  function weekDate(key) {
    return fmtWeek.format(U.fromKey(key)).replace(',', '').replace(/\./g, '');
  }

  /**
   * Cuenta atrás de una prueba gratis: el número grande y debajo «días».
   * Verde con margen, ámbar la última semana, rojo los dos últimos días
   * (y «HOY» el último). Negativo: ya acabó y cobra.
   */
  function countdownEl(days, small) {
    const tone = days <= 2 ? 'danger' : days <= 7 ? 'warn' : 'ok';
    const num = days < 0 ? '!' : days === 0 ? 'HOY' : String(days);
    const unit = days < 0 ? 'ya cobra' : days === 0 ? 'acaba' : days === 1 ? 'día' : 'días';
    return el('span', {
      class: 'countdown countdown--' + tone + (small ? ' countdown--sm' : ''),
      title: days < 0 ? 'La prueba ya acabó' : trialLeft(days)
    }, [
      el('span', { class: 'countdown__num', text: num }),
      el('span', { class: 'countdown__unit', text: unit })
    ]);
  }

  /** Lo que costará al acabar: "luego 9,99 € / mes", o '' sin precio. */
  function trialThen(sub) {
    const mine = C.myAmount(sub);
    if (!mine) return '';
    const p = U.periodById(sub.period) || U.PERIODS[0];
    return 'luego ' + U.money(mine) + ' / ' + p.short;
  }

  /** Botón 📅: descarga el aviso para el calendario (app.js). */
  function calButton(sub) {
    return el('button', {
      type: 'button', class: 'cal-btn', 'data-trial-cal': sub.id,
      title: 'Aviso en el calendario el día antes',
      'aria-label': 'Añadir al calendario el fin de la prueba de ' + sub.name, text: '📅'
    });
  }

  /** Botón «Baja»: abre la página para cancelarla, si la apuntaste. */
  function cancelLink(sub, cls) {
    const href = U.safeUrl(sub.cancelUrl);
    return href ? el('a', {
      class: cls || 'cal-btn cancel-btn', href: href, target: '_blank', rel: 'noopener noreferrer',
      title: 'Darse de baja: abre ' + U.shortUrl(sub.cancelUrl),
      'aria-label': 'Darse de baja de ' + sub.name + ' (abre su web)'
    }, [el('span', { 'aria-hidden': 'true', text: '✕' }), el('span', { class: 'cancel-btn__text', text: 'Baja' })]) : null;
  }

  /** Fila de la tarjeta Pruebas gratis: la fila de siempre, «Baja» y el 📅 al lado. */
  function trialRow(x, today) {
    const s = x.item;
    const ended = x.days < 0;
    const meta = ended
      ? 'Acabó ' + relative(today, s.trialEnd) + ' · ya cobra' + (trialThen(s) ? ' ' + trialThen(s).slice(6) : '') + ' · ¿te diste de baja?'
      : ['Acaba el ' + weekDate(s.trialEnd), trialThen(s)].filter(Boolean).join(' · ');
    const tone = ended || x.days <= 2 ? 'danger' : x.days <= 7 ? 'warn' : '';
    return el('li', { class: 'event-row' }, [
      rowButton('subs', s, countdownEl(x.days), meta, tone),
      cancelLink(s),
      ended ? null : calButton(s)
    ]);
  }

  /** Fila de la tarjeta Tus correos: tocarla busca el email en todo. */
  function emailRow(m) {
    const meta = [m.deps.length + (m.deps.length === 1 ? ' cosa depende de él' : ' cosas dependen de él')];
    if (m.important) meta.push(m.important + (m.important === 1 ? ' importante' : ' importantes'));
    let tone = '';
    if (!m.self) {
      meta.push('apunta la cuenta del correo');
    } else if (m.self.twofa === 'no') {
      meta.push('⚠️ el correo no tiene verificación en dos pasos');
      tone = 'danger';
    } else {
      meta.push('verificación: ' + lowerFirst(U.optionName(U.TWOFA, m.self.twofa)));
    }
    return el('button', { type: 'button', class: 'event' + (tone ? ' event--' + tone : ''), 'data-email': m.email }, [
      logoEl(m.self || { name: m.email.split('@')[1], url: m.email.split('@')[1] }, 'sm'),
      el('span', { class: 'event__body' }, [
        el('span', { class: 'event__name', text: m.email }),
        el('span', { class: 'event__meta', text: meta.join(' · ') })
      ])
    ]);
  }

  /* ── Salud digital ────────────────────────────────────────
     La nota (0–100) en un círculo de color, cada parte con su %, y
     las tres tareas que más suman. ───────────────────────────── */

  const HEALTH_ACTIONS = { 'add-accounts': true, 'add-copies': true, backup: true, review: true };

  function renderHealth(state, today) {
    const h = C.health(state, today, S.getSettings());
    els.healthCard.hidden = !h;
    els.healthParts.textContent = '';
    els.healthTasks.textContent = '';
    if (!h) return null;
    const tone = h.score >= 80 ? 'ok' : h.score >= 50 ? 'warn' : 'danger';
    els.healthScore.textContent = String(h.score);
    els.healthScore.className = 'health__score health__score--' + tone;
    els.healthScore.style.setProperty('--p', String(h.score));
    els.healthScore.setAttribute('aria-label', 'Salud digital: ' + h.score + ' de 100');
    els.healthLabel.textContent = h.score >= 90 ? '¡Muy bien! Lo tienes casi todo en orden.'
      : h.score >= 70 ? 'Bien, con algunas cosas por hacer.'
      : h.score >= 50 ? 'Mejorable: empieza por lo de abajo.'
      : 'Floja: con las tareas de abajo sube rápido.';
    h.parts.forEach(function (p) {
      const pct = Math.round(p.value * 100);
      els.healthParts.appendChild(el('li', {
        class: 'health__part health__part--' + (pct >= 80 ? 'ok' : pct >= 50 ? 'warn' : 'danger'),
        text: p.name + ' ' + pct + ' %'
      }));
    });
    h.tasks.slice(0, 3).forEach(function (t) {
      const attrs = { type: 'button', class: 'event health__task' };
      if (t.item) { attrs['data-kind'] = t.kind; attrs['data-id'] = t.item.id; }
      else if (HEALTH_ACTIONS[t.action]) attrs['data-health-action'] = t.action;
      els.healthTasks.appendChild(el('li', null, [el('button', attrs, [
        el('span', { class: 'health__gain', text: '+' + t.gain }),
        el('span', { class: 'event__body' }, [
          el('span', { class: 'event__name health__task-text', text: t.text }),
          el('span', { class: 'event__meta', text: t.gain === 1 ? '1 punto' : t.gain + ' puntos' })
        ])
      ])]));
    });
    cardPeek.health = h.score + ' de 100' + (h.tasks[0] ? ' · ' + h.tasks[0].text : '');
    return h;
  }

  /* ── ¿Las usas? ───────────────────────────────────────────
     Arriba, las que llevas 2 meses sin usar (con lo que ahorrarías);
     debajo, las de este mes sin contestar, con Sí / No. ───────── */

  const fmtMonthLong = new Intl.DateTimeFormat('es-ES', { month: 'long' });

  function renderUsage(state, today) {
    const u = C.usage(state, today);
    const month = fmtMonthLong.format(U.fromKey(today));
    els.usageCard.hidden = !u.pending.length && !u.idle.length;
    els.usageIdle.textContent = '';
    els.usageList.textContent = '';
    if (els.usageCard.hidden) return u;

    els.usageLine.textContent = u.pending.length
      ? '¿Has usado estas suscripciones en ' + month + '? Contesta una vez al mes y la app te dirá cuáles sobran.'
      : '✅ Ya has contestado las de ' + month + '.';
    u.idle.forEach(function (x) {
      els.usageIdle.appendChild(el('li', { class: 'event-row' }, [
        rowButton('subs', x.item, null, 'Llevas ' + x.months + ' meses sin usarla' +
                  (x.yearly ? ' · darte de baja ahorra ' + U.money(x.yearly) + ' al año' : ''), 'danger'),
        cancelLink(x.item)
      ]));
    });
    u.pending.forEach(function (s) {
      els.usageList.appendChild(el('li', { class: 'usage__row' }, [
        logoEl(s, 'sm'),
        el('span', { class: 'usage__name', text: s.name }),
        el('span', { class: 'usage__btns', role: 'group', 'aria-label': '¿Has usado ' + s.name + ' en ' + month + '?' }, [
          el('button', { type: 'button', class: 'usage__btn usage__btn--si', 'data-usage': s.id + ':si', text: 'Sí' }),
          el('button', { type: 'button', class: 'usage__btn usage__btn--no', 'data-usage': s.id + ':no', text: 'No' })
        ])
      ]));
    });
    cardPeek.usage = [u.pending.length ? u.pending.length + ' por contestar' : '',
                      u.idle.length ? '💸 ' + U.money(u.saving) + ' al año sin usar' : ''].filter(Boolean).join(' · ');
    return u;
  }

  /* ── Franja «Hoy» ─────────────────────────────────────────
     Lo más urgente en tres o cuatro datos que se tocan: llevan a su
     tarjeta (o a su sección). Solo sale lo que tiene algo. ────── */

  function renderToday(state, today, h, u) {
    const strip = els.todayStrip;
    strip.textContent = '';
    if (!S.getSettings().todayStrip) { strip.hidden = true; return; }
    const chips = [];
    const visible = function (id) { return els[id] && !els[id].hidden; };

    const soon = C.trials(state, today).running.filter(function (x) { return x.days <= 7; }).length;
    if (soon && visible('trialsCard')) {
      chips.push({ icon: '🎁', text: soon + (soon === 1 ? ' prueba acaba' : ' pruebas acaban') + ' esta semana', to: 'trialsCard', tone: 'danger' });
    }
    const charged = C.cancels(state, today).filter(function (x) { return x.st.state === 'charged'; }).length;
    if (charged && visible('cancelsCard')) {
      chips.push({ icon: '⚠️', text: charged === 1 ? '¿Te han vuelto a cobrar?' : charged + ' bajas siguen activas', to: 'cancelsCard', tone: 'danger' });
    }
    const late = C.copies(state, today).late;
    if (late) chips.push({ icon: '💾', text: late + (late === 1 ? ' copia atrasada' : ' copias atrasadas'), view: 'copies', tone: 'danger' });
    const full = C.clouds(state, today).full.length;
    if (full && visible('cloudCard')) {
      chips.push({ icon: '☁️', text: full === 1 ? 'Una nube casi llena' : full + ' nubes casi llenas', to: 'cloudCard', tone: 'danger' });
    }
    // Un viaje en las próximas 2 semanas: lo que queda por revisar.
    const trip = C.trip(state, today);
    if (trip.days !== null && trip.days >= 0 && trip.days <= 14) {
      chips.push({ icon: '🧳', text: trip.days === 0 ? 'Te vas hoy' : 'Viaje ' + (trip.days === 1 ? 'mañana' : 'en ' + trip.days + ' días'),
                   view: 'trip', tone: trip.docs.some(function (d) { return d.st.tone === 'danger'; }) ? 'danger' : '' });
    }

    // Lo que se cobra de aquí a fin de mes (sin las pruebas en curso).
    const due = C.dueThisMonth(state, today);
    if (due && visible('upcomingCard')) chips.push({ icon: '💳', text: U.money(due) + ' hasta fin de mes', to: 'upcomingCard', tone: 'money' });

    if (h && visible('healthCard')) {
      chips.push({ icon: h.score >= 80 ? '💚' : h.score >= 50 ? '💛' : '❤️', text: 'Salud ' + h.score, to: 'healthCard',
                   tone: h.score >= 80 ? 'ok' : h.score >= 50 ? '' : 'danger' });
    }
    if (u && u.pending.length && visible('usageCard')) chips.push({ icon: '❔', text: u.pending.length + ' por contestar', to: 'usageCard' });

    chips.slice(0, 4).forEach(function (c) {
      const attrs = { type: 'button', class: 'today__chip' + (c.tone ? ' today__chip--' + c.tone : '') };
      if (c.view) attrs['data-view'] = c.view;
      else attrs['data-scroll-to'] = c.to;
      strip.appendChild(el('button', attrs, [el('span', { 'aria-hidden': 'true', text: c.icon }), el('span', { text: c.text })]));
    });
    strip.hidden = !strip.firstChild;
  }

  /** ["A", "B", "C"] → "A, B y C". */
  function listY(names) {
    return names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' y ' + names[names.length - 1];
  }

  /* ── Bajas en curso ───────────────────────────────────────
     Pedida, confirmada y último cobro. Si el último cobro ya pasó y
     sigue activa: «¿Te han vuelto a cobrar?». ───────────────── */

  function renderCancels(state, today, many) {
    const cc = C.cancels(state, today);
    els.cancelsCard.hidden = !cc.length;
    els.cancelsList.textContent = '';
    if (!cc.length) return;
    const charged = cc.filter(function (x) { return x.st.state === 'charged'; }).length;
    const waiting = cc.filter(function (x) { return x.st.state === 'waiting'; }).length;
    cardPeek.cancels = charged ? '⚠️ ' + many(charged, 'sigue activa', 'siguen activas') : many(cc.length, 'baja en curso', 'bajas en curso');
    els.cancelsLine.textContent = [
      charged ? '⚠️ ' + (charged === 1 ? 'Una ya pasó su último cobro y sigue activa' : charged + ' ya pasaron su último cobro y siguen activas') +
                ': ¿te han vuelto a cobrar? Míralo en el banco.' : '',
      waiting ? (waiting === 1 ? 'Una' : waiting) + ' sin confirmación: guarda el correo o la captura de la baja.' : '',
      'Cuando ya no esté activa, pulsa «De baja».'
    ].filter(Boolean).join(' ');
    cc.forEach(function (x) {
      const it = x.item;
      const meta = ['Pedida ' + relative(today, it.cancelAsked)];
      if (it.lastCharge) meta.push((it.lastCharge < today ? 'el último cobro era el ' : 'último cobro el ') + U.formatDate(it.lastCharge));
      else meta.push('sin fecha de último cobro');
      meta.push(x.st.text);
      els.cancelsList.appendChild(el('li', { class: 'event-row' }, [
        rowButton('subs', it, null, meta.join(' · '), x.st.tone === 'ok' ? '' : x.st.tone),
        el('span', { class: 'item__pair' }, [
          it.cancelConfirmed ? null : el('button', {
            type: 'button', class: 'item__mini', 'data-cancel-confirm': it.id,
            title: 'Ya me han confirmado la baja', 'aria-label': 'Baja confirmada: ' + it.name
          }, [icon('check'), el('span', { text: 'Confirmada' })]),
          el('button', {
            type: 'button', class: 'item__mini item__mini--ok', 'data-cancel-done': it.id,
            title: 'Ya no está activa: marcarla como dada de baja', 'aria-label': 'Ya está de baja: ' + it.name
          }, [icon('cancel'), el('span', { text: 'De baja' })])
        ])
      ]));
    });
  }

  /* ── Espacio en la nube ───────────────────────────────────
     Una barra por nube (GB usados de los totales), roja al 90 %, y
     el aviso si pagas más de una. ───────────────────────────── */

  function meter(pct) {
    const tone = pct >= C.CLOUD_FULL ? 'danger' : pct >= 75 ? 'warn' : 'ok';
    return el('span', { class: 'meter meter--' + tone, 'aria-hidden': 'true' }, [
      el('span', { class: 'meter__fill', '--w': Math.min(100, Math.max(0, pct)) + '%' })
    ]);
  }

  /** "12,4 de 15 GB · medido hace 2 meses" o lo que falta apuntar. */
  function storageText(it, st, today) {
    if (!st) return 'Apunta el espacio total y el usado (en GB)';
    if (st.used === null) return 'Apunta cuánto usas de ' + U.formatNum(st.total) + ' GB';
    return U.formatNum(st.used) + ' de ' + U.formatNum(st.total) + ' GB' +
           (it.storageAt ? ' · medido ' + relative(today, it.storageAt) : '');
  }

  function cloudRow(x, today) {
    const st = x.st;
    const meta = [storageText(x.item, st, today)];
    if (x.kind === 'subs' && C.myAmount(x.item)) meta.push(U.money(C.monthly(x.item)) + ' al mes');
    if (x.kind === 'accounts') meta.push('gratis con la cuenta');
    return el('button', { type: 'button', class: 'cloud-row', 'data-kind': x.kind, 'data-id': x.item.id }, [
      logoEl(x.item, 'sm'),
      el('span', { class: 'cloud-row__body' }, [
        el('span', { class: 'cloud-row__top' }, [
          el('span', { class: 'cloud-row__name', text: x.item.name }),
          el('span', { class: 'cloud-row__pct' + (st && st.full ? ' cloud-row__pct--full' : ''),
                       text: st && st.pct !== null ? st.pct + ' %' : '—' })
        ]),
        st && st.pct !== null ? meter(st.pct) : null,
        el('span', { class: 'cloud-row__meta', text: meta.join(' · ') })
      ])
    ]);
  }

  function renderCloud(state, today, many) {
    const cl = C.clouds(state, today);
    els.cloudCard.hidden = !cl.items.length;
    els.cloudList.textContent = '';
    if (!cl.items.length) return;
    const parts = [];
    if (cl.full.length) {
      parts.push('⚠️ ' + listY(cl.full.map(function (x) { return x.item.name; })) +
                 (cl.full.length === 1 ? ' está' : ' están') + ' casi llena' + (cl.full.length === 1 ? '' : 's') +
                 ': libera espacio o te quedarás sin copias.');
    }
    if (cl.paid.length >= 2) {
      parts.push('💸 Pagas ' + cl.paid.length + ' nubes (' + listY(cl.paid.map(function (s) { return s.name; })) + '): ' +
                 U.money(cl.paidMonth) + ' al mes. ¿Podrías quedarte con una?');
    }
    const unknown = cl.unknown.length;
    if (unknown) parts.push(unknown === 1 ? 'A una le falta el espacio usado: edítala y pon los GB.' : 'A ' + unknown + ' les falta el espacio usado: edítalas y pon los GB.');
    els.cloudLine.textContent = parts.join(' ') || '✅ Todas con sitio de sobra.';
    cardPeek.cloud = cl.full.length ? '⚠️ ' + many(cl.full.length, 'casi llena', 'casi llenas')
                   : cl.paid.length >= 2 ? '💸 Pagas ' + cl.paid.length + ' nubes' : many(cl.items.length, 'nube', 'nubes');
    cl.items.forEach(function (x) { els.cloudList.appendChild(el('li', null, [cloudRow(x, today)])); });
  }

  /* ── Entras con Google, Apple… ────────────────────────────
     «Si pierdes tu cuenta de Google, caen estas N», con cómo está
     protegida esa cuenta. ─────────────────────────────────── */

  function renderSignin(state, many) {
    const groups = C.signins(state);
    const unknown = C.signinUnknown(state).length;
    els.signinCard.hidden = !groups.length && !unknown;
    els.signinList.textContent = '';
    if (els.signinCard.hidden) return;
    els.signinLine.textContent = groups.length
      ? 'Lo que abres con otra cuenta depende de ella: si la pierdes, lo pierdes también.'
      : 'Di en cada cuenta cómo entras (con Google, con Apple, con su contraseña…) y aquí verás qué depende de qué.';
    groups.forEach(function (g) {
      const p = g.provider;
      const own = g.own;
      const tone = !own ? 'warn' : own.twofa === 'no' ? 'danger' : !own.recovery ? 'warn' : 'ok';
      const ownText = !own ? 'No tienes apuntada tu cuenta de ' + p.name + ': apúntala para vigilarla.'
        : own.twofa === 'no' ? '⚠️ Tu cuenta de ' + p.name + ' no tiene verificación en dos pasos.'
        : !own.recovery ? '⚠️ Tu cuenta de ' + p.name + ' no tiene forma de recuperación apuntada.'
        : '✅ Tu cuenta de ' + p.name + ' tiene verificación y recuperación.';
      const deps = g.accounts.map(function (a) { return { kind: 'accounts', item: a }; })
        .concat(g.apps.map(function (a) { return { kind: 'apps', item: a }; }));
      els.signinList.appendChild(el('li', { class: 'signin' }, [
        el('div', { class: 'signin__head' }, [
          logoEl({ name: p.name, logo: p.logo }, 'sm'),
          el('span', { class: 'signin__title', text: 'Si pierdes tu cuenta de ' + p.name + ', ' +
                                                     (g.total === 1 ? 'cae esta' : 'caen estas ' + g.total) })
        ]),
        el('div', { class: 'detail__chips' }, deps.map(function (d) {
          return el('button', { type: 'button', class: 'link-chip', 'data-detail-kind': d.kind, 'data-detail-id': d.item.id },
                    [logoEl(d.item, 'xs'), el('span', { text: d.item.name })]);
        })),
        own ? el('button', { type: 'button', class: 'signin__own signin__own--' + tone, 'data-kind': 'accounts', 'data-id': own.id, text: ownText })
            : el('p', { class: 'signin__own signin__own--' + tone, text: ownText })
      ]));
    });
    if (unknown) {
      els.signinList.appendChild(el('li', null, [el('button', {
        type: 'button', class: 'link-btn', 'data-signin-group': 'accounts',
        text: (unknown === 1 ? '1 cuenta' : unknown + ' cuentas') + ' sin decir cómo entras: verlas agrupadas ›'
      })]));
    }
    cardPeek.signin = groups.map(function (g) { return g.provider.name + ' ' + g.total; }).join(' · ') ||
                      many(unknown, 'cuenta sin indicar', 'cuentas sin indicar');
  }

  /* ── Mapa de tus datos (tarjeta) ──────────────────────────
     Una línea por tipo de dato con su semáforo; se completa en la
     página del mapa. ───────────────────────────────────────── */

  function dataMapRow(x) {
    return el('li', { class: 'datamap__row datamap__row--' + x.tone }, [
      el('span', { class: 'datamap__icon', 'aria-hidden': 'true' }, [icon(x.type.glyph)]),
      el('span', { class: 'datamap__body' }, [
        el('span', { class: 'datamap__name', text: x.type.name + (x.where && x.where !== 'no' ? ' · ' + lowerFirst(U.optionName(U.PLACES, x.where)) : '') }),
        el('span', { class: 'datamap__text', text: x.text })
      ]),
      el('span', { class: 'datamap__dot', 'aria-hidden': 'true' })
    ]);
  }

  function renderDataMapCard(state, today, many) {
    const anyData = U.KINDS.some(function (k) { return state[k.id].length > 0; });
    els.datamapCard.hidden = !anyData;
    els.datamapList.textContent = '';
    if (!anyData) return;
    const dm = C.dataMap(state, today);
    const told = dm.filter(function (x) { return x.where; }).length;
    const bad = dm.filter(function (x) { return x.tone === 'danger'; });
    els.datamapLine.textContent = bad.length
      ? '⚠️ ' + bad[0].text + (bad.length > 1 ? ' (y ' + (bad.length - 1) + ' más)' : '') + '.'
      : told < dm.length ? 'Di dónde están tus fotos, contactos, documentos, chats y contraseñas, y si tienen copia.'
      : 'Así están tus datos importantes.';
    dm.forEach(function (x) { els.datamapList.appendChild(dataMapRow(x)); });
    cardPeek.datamap = bad.length ? '⚠️ ' + many(bad.length, 'sin copia', 'sin copia') : told + ' de ' + dm.length + ' apuntados';
  }

  /* ── Resumen ──────────────────────────────────────────────── */

  let moreReady = false;     // «Más detalles»: se abre o no una vez; luego manda lo que toques

  function renderHome(today) {
    const state = S.getState();
    els.homeWelcome.hidden = U.KINDS.some(function (k) { return state[k.id].length > 0; });
    // La línea corta de cada tarjeta, para cuando está plegada.
    cardPeek = {};
    const many = function (n, one, more) { return n + ' ' + (n === 1 ? one : more); };

    renderMigration(state, 'apps');
    renderMigration(state, 'programs');

    // Gasto
    const t = C.totals(state);
    els.spendMonth.textContent = U.money(t.month);
    // Con dominios, se desglosa: si no, el recuadro de Suscripciones (que
    // solo suma suscripciones) y esta cifra no cuadraban a simple vista.
    const sub = [U.money(t.year) + ' al año'];
    if (t.websYear) sub.push(U.money(t.subsMonth) + ' suscripciones + ' + U.money(t.websYear / 12) + ' dominios');
    if (t.sharedSubs) sub.push('solo tu parte de las compartidas');
    els.spendYear.textContent = sub.join(' · ');
    // Las pruebas gratis no suman mientras duran: se enseña aparte lo que
    // costarían si te quedas, para que no pillen por sorpresa.
    els.spendTrial.hidden = !t.trialSubs;
    els.spendTrial.textContent = t.trialSubs
      ? '🎁 ' + t.trialSubs + ' en prueba gratis, sin contar' +
        (t.trialMonth ? ': + ' + U.money(t.trialMonth) + ' al mes si te ' + (t.trialSubs === 1 ? 'quedas con ella' : 'quedas con todas') : '')
      : '';
    cardPeek.spend = U.money(t.month) + ' al mes' + (t.trialSubs ? ' · 🎁 ' + t.trialSubs + ' en prueba' : '');

    // Pruebas gratis: cuánto queda de cada una y el aviso al calendario.
    const tr = C.trials(state, today);
    els.trialsCard.hidden = !tr.running.length && !tr.ended.length;
    els.trialsList.textContent = '';
    if (tr.running.length) {
      const first = tr.running[0];
      cardPeek.trials = first.item.name + ': ' + lowerFirst(trialLeft(first.days)) +
                        (tr.running.length > 1 ? ' · +' + (tr.running.length - 1) : '');
    } else if (tr.ended.length) {
      cardPeek.trials = '⚠️ ' + many(tr.ended.length, 'ya cobra', 'ya cobran');
    }
    if (!els.trialsCard.hidden) {
      const parts = [];
      if (tr.running.length) {
        parts.push(tr.running.length + (tr.running.length === 1 ? ' prueba en curso' : ' pruebas en curso') +
                   (tr.month ? ' · si te quedas, + ' + U.money(tr.month) + ' al mes' : ''));
      }
      if (tr.ended.length) parts.push('⚠️ ' + tr.ended.length + (tr.ended.length === 1 ? ' acabó y ya cobra' : ' acabaron y ya cobran'));
      els.trialsLine.textContent = parts.join(' · ') + '. Pulsa 📅 para que tu calendario te avise el día antes.';
      tr.running.forEach(function (x) { els.trialsList.appendChild(trialRow(x, today)); });
      tr.ended.forEach(function (x) { els.trialsList.appendChild(trialRow(x, today)); });
    }

    const health = renderHealth(state, today);
    const usage = renderUsage(state, today);

    // Revisión trimestral
    const rq = C.reviewQueue(state, today);
    els.reviewCard.hidden = !rq.length;
    cardPeek.review = many(rq.length, 'por revisar', 'por revisar');
    els.reviewKinds.textContent = '';
    if (rq.length) {
      els.reviewLine.textContent = (rq.length === 1 ? '1 cosa lleva' : rq.length + ' cosas llevan') +
        ' más de 3 meses sin revisarse. Un repaso rápido, una a una: ¿sigue igual, la cambias o la archivas?';
      // Por sección, para hacerla a ratos: "💳 Suscripciones 3".
      const perKind = Object.create(null);
      rq.forEach(function (x) { perKind[x.kind] = (perKind[x.kind] || 0) + 1; });
      const kinds = U.KINDS.filter(function (k) { return perKind[k.id]; });
      if (kinds.length > 1) {
        kinds.forEach(function (k) {
          els.reviewKinds.appendChild(el('button', {
            type: 'button', class: 'tag tag--filter', 'data-review-kind': k.id,
            'aria-label': 'Revisar solo ' + k.name.toLowerCase() + ' (' + perKind[k.id] + ')',
            text: k.icon + ' ' + k.name + ' ' + perKind[k.id]
          }));
        });
      }
    }
    els.reviewKinds.hidden = !els.reviewKinds.firstChild;

    // Tus correos: qué arrastra perder cada uno
    const mails = C.emails(state);
    els.emailsCard.hidden = !mails.length;
    const unsafe = mails.filter(function (m) { return m.self && m.self.twofa === 'no'; }).length;
    cardPeek.emails = many(mails.length, 'correo', 'correos') + (unsafe ? ' · ⚠️ ' + unsafe + ' sin verificación' : '');
    els.emailsList.textContent = '';
    if (mails.length) {
      els.emailsLine.textContent = 'Si pierdes un correo, pierdes la forma de recuperar todo lo que cuelga de él. ' +
        'Toca uno para verlo todo.';
      mails.forEach(function (m) { els.emailsList.appendChild(el('li', null, [emailRow(m)])); });
    }

    // Dispositivos parados: lo que vale lo que está en un cajón
    const st = C.stored(state, today);
    els.storedCard.hidden = !st.items.length;
    cardPeek.stored = st.total ? U.money(st.total) + ' en cajones' : many(st.items.length, 'parado', 'parados');
    els.storedList.textContent = '';
    if (st.items.length) {
      els.storedBig.hidden = !st.total;
      els.storedTotal.textContent = U.money(st.total);
      const line = [st.items.length + (st.items.length === 1 ? ' dispositivo guardado o sin usar' : ' dispositivos guardados o sin usar')];
      if (st.noValue) line.push(st.noValue + ' sin valor estimado' + (st.total ? '' : ': apúntalo para saber cuánto tienes parado'));
      if (st.all > st.total) line.push('todos tus equipos: ' + U.money(st.all));
      els.storedLine.textContent = line.join(' · ') + '.';
      st.items.forEach(function (d) {
        const ds = C.deviceStatus(d, today);
        const meta = [d.value ? U.money(d.value) : 'Sin valor',
                      d.status === 'guardado' ? 'Guardado' : 'Sin usar ' + (d.lastUsed ? relative(today, d.lastUsed) : '')];
        if (d.location) meta.push('📍 ' + d.location);
        els.storedList.appendChild(el('li', null, [rowButton('devices', d, null, meta.join(' · '), ds.idle ? 'warn' : '')]));
      });
    }

    els.spendCats.textContent = '';
    const top = t.categories.length ? t.categories[0].month : 0;
    t.categories.forEach(function (c) {
      els.spendCats.appendChild(el('li', { class: 'bar' }, [
        el('span', { class: 'bar__label', text: c.cat.icon + ' ' + c.cat.name }),
        el('span', { class: 'bar__value', text: U.money(c.month) }),
        el('span', { class: 'bar__track', 'aria-hidden': 'true' }, [
          el('span', { class: 'bar__fill', '--w': (c.month / top * 100).toFixed(1) + '%' })
        ])
      ]));
    });

    // Próximos 30 días
    const events = C.upcoming(state, today, 30);
    els.homeUpcoming.textContent = '';
    events.forEach(function (ev) {
      const n = U.daysBetween(today, ev.date);
      // Fin de prueba gratis: en vez de la fecha, la cuenta atrás.
      els.homeUpcoming.appendChild(el('li', null, [
        rowButton(ev.kind, ev.item, ev.trial ? countdownEl(n) : ev.date,
                  ev.text + ' · ' + (ev.trial ? 'el ' + weekDate(ev.date) : relative(today, ev.date)),
                  ev.overdue ? 'danger' : ev.soon || n <= 3 ? 'warn' : '')
      ]));
    });
    els.homeUpcomingEmpty.hidden = events.length > 0;
    cardPeek.upcoming = events.length
      ? many(events.length, 'aviso', 'avisos') + ' · ' + events[0].item.name + ' ' + relative(today, events[0].date)
      : 'Nada a la vista';

    // Seguridad
    const sec = C.security(state, today);
    cardPeek.security = !sec.total ? '' : sec.without
      ? '⚠️ ' + sec.without + ' de ' + sec.total + ' sin verificación' : '✅ Todas con verificación';
    els.securityList.textContent = '';
    if (!sec.total) {
      els.securityLine.textContent = 'Cuando apuntes tus cuentas, aquí verás cuáles no tienen verificación en dos pasos.';
    } else if (!sec.without) {
      els.securityLine.textContent = '✅ Tus ' + sec.total + ' cuentas tienen verificación en dos pasos.';
    } else {
      els.securityLine.textContent = '⚠️ ' + sec.without + ' de ' + sec.total +
        (sec.total === 1 ? ' cuenta' : ' cuentas') + ' sin verificación en dos pasos' +
        (sec.important.length ? '. Empieza por las importantes:' : '.');
      sec.important.forEach(function (a) {
        els.securityList.appendChild(el('li', null, [
          rowButton('accounts', a, null, a.user || 'Sin verificación', 'danger')
        ]));
      });
    }
    // Contraseñas de más de un año en las importantes (si apuntaste la fecha).
    sec.stalePw.forEach(function (a) {
      els.securityList.appendChild(el('li', null, [
        rowButton('accounts', a, null, '🔑 Contraseña cambiada ' + relative(today, a.pwChanged) + ' · toca cambiarla', 'warn')
      ]));
    });
    if (sec.stalePw.length) {
      cardPeek.security = (cardPeek.security ? cardPeek.security + ' · ' : '') + '🔑 ' + sec.stalePw.length + ' contraseña' +
        (sec.stalePw.length === 1 ? ' vieja' : 's viejas');
    }

    // Copias de seguridad que tocan
    const cp = C.copies(state, today);
    els.copiesCard.hidden = !cp.pending.length;
    els.copiesHomeList.textContent = '';
    if (cp.pending.length) {
      const soon = cp.pending.length - cp.late;
      cardPeek.copies = cp.late ? '⚠️ ' + many(cp.late, 'atrasada', 'atrasadas') : many(soon, 'toca esta semana', 'tocan esta semana');
      els.copiesLine.textContent = (cp.late ? '⚠️ ' + cp.late + (cp.late === 1 ? ' copia atrasada' : ' copias atrasadas') : '') +
        (cp.late && soon ? ' · ' : '') + (soon ? soon + ' toca' + (soon === 1 ? '' : 'n') + ' esta semana' : '') +
        '. Ábrela y pulsa «Hecha hoy» al hacerla.';
      cp.pending.forEach(function (x) {
        els.copiesHomeList.appendChild(el('li', null, [
          rowButton('copies', x.item, null, copyText(x.item, x.status, today),
                    x.status.state === 'soon' ? 'warn' : 'danger')
        ]));
      });
    }

    // Cuidado de dispositivos: lo que toca cargar y lo que no se usa
    const care = C.deviceCare(state, today);
    els.careCard.hidden = !care.toCharge.length && !care.idle.length;
    els.careList.textContent = '';
    if (!els.careCard.hidden) {
      const parts = [];
      if (care.toCharge.length) parts.push('🔋 ' + care.toCharge.length + (care.toCharge.length === 1 ? ' toca cargarlo' : ' toca cargarlos'));
      if (care.idle.length) parts.push('💤 ' + care.idle.length + (care.idle.length === 1 ? ' lleva' : ' llevan') + ' más de 6 meses sin usarse');
      els.careLine.textContent = parts.join(' · ') + '. Usa «Cargado» y «Usado» en su fila.';
      cardPeek.care = [care.toCharge.length ? '🔋 ' + care.toCharge.length + ' por cargar' : '',
                       care.idle.length ? '💤 ' + care.idle.length + ' sin usar' : ''].filter(Boolean).join(' · ');
      care.toCharge.forEach(function (x) {
        els.careList.appendChild(el('li', null, [
          rowButton('devices', x.item, null, chargeText(x.status, today), x.status.charge === 'soon' ? 'warn' : 'danger')
        ]));
      });
      care.idle.forEach(function (x) {
        if (care.toCharge.some(function (c) { return c.item.id === x.item.id; })) return;
        els.careList.appendChild(el('li', null, [
          rowButton('devices', x.item, null, 'Sin usar ' + relative(today, x.item.lastUsed) + ' · ¿lo guardas, lo vendes o lo archivas?', '')
        ]));
      });
    }

    // Cuentas para borrar
    const clean = C.cleanup(state);
    els.cleanupCard.hidden = !clean.pending.length;
    els.cleanupList.textContent = '';
    if (clean.pending.length) {
      cardPeek.cleanup = many(clean.pending.length, 'por borrar', 'por borrar');
      els.cleanupLine.textContent = clean.pending.length +
        (clean.pending.length === 1 ? ' cuenta por borrar' : ' cuentas por borrar') +
        (clean.done ? ' · ya has borrado ' + clean.done : '') +
        '. Cuando la borres, márcala como «Ya la he borrado».';
      clean.pending.slice().sort(byName).forEach(function (a) {
        els.cleanupList.appendChild(el('li', null, [
          rowButton('accounts', a, null, a.user || catOf(U.kindById('accounts'), a).name, '')
        ]));
      });
    }

    renderCancels(state, today, many);
    renderCloud(state, today, many);
    renderSignin(state, many);
    renderDataMapCard(state, today, many);

    // Limpieza de cuentas: las no importantes sin revisar en un año.
    const tq = C.tidyQueue(state, today);
    els.tidyCard.hidden = !tq.length;
    if (tq.length) {
      els.tidyLine.textContent = tq.length + (tq.length === 1 ? ' cuenta no importante no se ha' : ' cuentas no importantes no se han') +
        ' revisado en el último año. Una a una: ¿la sigues usando? Si no, pasa a «Cuentas para borrar».';
      cardPeek.tidy = many(tq.length, 'por repasar', 'por repasar');
    }

    // Datos por apuntar: la entrada a «Completar de uno en uno».
    const gaps = C.missing(state).pending.length;
    els.completeCard.hidden = !gaps;
    if (gaps) {
      els.completeLine.textContent = many(gaps, 'dato clave', 'datos clave') + ' sin apuntar. Te los pregunta de uno en uno y se contesta con un toque.';
      cardPeek.complete = many(gaps, 'dato', 'datos');
    }

    // Orden y visibilidad elegidos en Ajustes → Resumen. Lo oculto a mano
    // se oculta aunque tenga algo que enseñar; lo visible solo sale si
    // tiene contenido (las tarjetas que dependen de los datos ya se han
    // ocultado arriba si no lo tienen).
    const layout = S.getSettings().homeCards;
    layout.order.forEach(function (id) {
      const card = els[id + 'Card'];
      if (!card) return;
      els.homeGrid.appendChild(card);
      // Gasto, Próximos y Seguridad no dependen de los datos: nadie más les
      // quita el `hidden`, así que hay que hacerlo aquí al volver a marcarlas.
      if (ALWAYS_CARDS.indexOf(id) >= 0) card.hidden = false;
      if (layout.hidden.indexOf(id) >= 0) card.hidden = true;
    });
    applyCardFolds();
    // Después de decidir qué tarjetas se ven: la franja solo lleva a las visibles.
    renderToday(state, today, health, usage);

    // Cuántas tarjetas hay detrás de «Más detalles»; sin ninguna, sobra.
    const shown = U.HOME_CARDS.filter(function (c) { return els[c.id + 'Card'] && !els[c.id + 'Card'].hidden; }).length;
    els.homeMore.hidden = !shown;
    els.homeMoreCount.textContent = many(shown, 'tarjeta', 'tarjetas');
    if (!moreReady) { els.homeMore.open = S.getSettings().moreOpen; moreReady = true; }

    // El menú: el inventario (una fila por sección, home.js) o los
    // recuadros en tres tamaños. Se elige en Ajustes → Apariencia.
    const sections = S.getSettings().homeSections;
    const inventory = S.getSettings().homeMenu === 'inventario';
    els.homeTiles.className = inventory ? 'inv' : 'tiles';
    els.homeTiles.dataset.size = S.getSettings().tileSize;
    els.homeTiles.textContent = '';
    if (inventory) VD.home.renderInventory(els.homeTiles, state, today);
    else sections.order.map(U.kindById).forEach(function (k) {
      if (!k || sections.hidden.indexOf(k.id) >= 0) return;
      els.homeTiles.appendChild(el('button', { type: 'button', class: 'tile', 'data-view': k.id }, [
        el('span', { class: 'tile__icon', 'aria-hidden': 'true' }, [icon(k.id)]),
        el('span', { class: 'tile__label', text: k.name }),
        el('span', { class: 'tile__meta', text: tileMeta(k, state[k.id]) }),
        el('span', { class: 'tile__chevron', 'aria-hidden': 'true', text: '›' })
      ]));
    });

    VD.home.renderMosaic(state, today);
    renderGlobal(today);
  }

  /** "3 · 16,98 €/mes": cuántos hay y el dato que más importa de la sección. */
  function tileMeta(kind, all) {
    const live = all.filter(function (it) { return !it.archived; });
    if (!live.length) return all.length ? 'Todo archivado' : 'Vacío';
    const parts = countLine(kind, live).split(' · ');
    parts[0] = String(live.length);
    // Las pruebas gratis se ven también desde el menú.
    const keep = parts.slice(0, 2);
    if (parts[2] && parts[2].indexOf('🎁') === 0) keep.push(parts[2]);
    return keep.join(' · ');
  }

  /* ── Buscador global ──────────────────────────────────────
     Busca en todas las secciones a la vez, archivados incluidos.
     "#trabajo" filtra por etiqueta; se puede combinar con texto
     ("#trabajo google"). ──────────────────────────────────── */

  /** "#trabajo google" → { tags: ['trabajo'], text: 'google' } */
  function parseQuery(q) {
    const tags = [];
    const words = [];
    String(q).trim().split(/\s+/).forEach(function (w) {
      if (!w) return;
      if (w[0] === '#' && w.length > 1) tags.push(U.plain(w.slice(1)));
      else words.push(w);
    });
    return { tags: tags, text: U.plain(words.join(' ')) };
  }

  function hasTags(it, tags) {
    const own = (it.tags || []).map(U.plain);
    return tags.every(function (t) { return own.indexOf(t) >= 0; });
  }

  function renderGlobal(today) {
    const q = parseQuery(els.globalSearch.value);
    const active = !!(q.text || q.tags.length);
    els.globalResults.hidden = !active;
    els.homeBody.hidden = active;
    if (!active) return;

    els.globalResults.textContent = '';
    let total = 0;
    U.KINDS.forEach(function (kind) {
      const found = S.getItems(kind.id).filter(function (it) {
        return hasTags(it, q.tags) && (!q.text || matches(kind, it, q.text));
      }).sort(function (a, b) { return (a.archived - b.archived) || byName(a, b); });
      if (!found.length) return;
      total += found.length;

      els.globalResults.appendChild(el('section', { class: 'group' }, [
        el('h2', { class: 'group__head' }, [
          el('span', { class: 'group__name', text: kind.icon + ' ' + kind.name }),
          el('span', { class: 'group__count', text: String(found.length) })
        ]),
        el('ul', { class: 'events card' }, found.map(function (it) {
          const meta = describe(kind.id, it, today).meta.slice(0, 2);
          if (it.archived) meta.unshift('Archivado');
          return el('li', null, [rowButton(kind.id, it, null, meta.join(' · ') || kind.one, '')]);
        }))
      ]));
    });

    if (!total) {
      els.globalResults.appendChild(el('p', { class: 'list__none',
        text: 'Nada coincide con «' + els.globalSearch.value.trim() + '» en ninguna sección.' }));
    }
  }

  /**
   * Tarjetas "Cambio de móvil" (apps) y "Cambio de ordenador" (programs):
   * progreso y lo que falta por pasar. Los ids del HTML llevan el prefijo
   * de MIGRATIONS[kindId].card: migrationLine, pcLine…
   */
  function renderMigration(state, kindId) {
    const cfg = MIGRATIONS[kindId];
    const id = function (s) { return els[cfg.card + s]; };
    const m = C.migration(state, kindId);
    id('Card').hidden = !m.total;
    if (!m.total) return;
    cardPeek[cfg.card] = m.left.length ? m.done + ' de ' + m.total + ' ' + cfg.done : '✅ Completado';

    const pct = Math.round(m.done / m.total * 100);
    id('Fill').style.setProperty('--w', pct + '%');
    id('Track').setAttribute('aria-valuenow', String(pct));
    id('Line').textContent = m.left.length
      ? m.done + ' de ' + m.total + ' ' + cfg.what + ' ' + cfg.done + ' · faltan ' + m.left.length
      : '✅ ' + cfg.all.replace('{n}', m.total);
    id('Actions').hidden = m.left.length > 0;

    const list = id('List');
    list.textContent = '';
    m.left.forEach(function (a) {
      const installed = a.migration === 'instalada';
      const login = a.login && a.login !== 'nose' && a.login !== 'sin' ? ' · ' + U.optionName(U.LOGIN_METHODS, a.login) : '';
      list.appendChild(el('li', null, [
        rowButton(kindId, a, null,
                  (installed ? cfg.installed + ' · falta ' + lowerFirst(a.transfer || 'entrar o pasar datos') : 'Pendiente') + login,
                  installed ? 'warn' : '')
      ]));
    });
    list.hidden = !m.left.length;
  }

  /** "Sin cargar desde hace 40 días" / "Cargar en 3 días" / "Nunca apuntaste una carga" */
  function chargeText(status, today) {
    if (status.charge === 'never') return 'No has apuntado ninguna carga';
    if (status.charge === 'late') return 'Tocaba cargarlo ' + relative(today, status.due);
    return 'Toca cargarlo ' + relative(today, status.due);
  }

  /** "Atrasada 12 días · Google Fotos" / "Nunca hecha · disco externo" */
  function copyText(copy, status, today) {
    let text;
    if (status.state === 'never') text = copy.method === 'auto' ? 'Nunca comprobada' : 'Nunca hecha';
    else if (status.state === 'late') text = 'Atrasada ' + (-status.days) + (status.days === -1 ? ' día' : ' días');
    else if (status.state === 'soon') text = 'Toca ' + relative(today, status.due);
    else text = 'Próxima ' + U.formatDate(status.due);
    return copy.where ? text + ' · ' + copy.where : text;
  }

  /* ── Listas ───────────────────────────────────────────────── */

  /** "8 meses" o "3,5 años": la edad de un dispositivo. */
  function ageText(years) {
    if (years < 1) {
      const m = Math.max(0, Math.floor(years * 12));
      return m + (m === 1 ? ' mes' : ' meses');
    }
    const y = Math.floor(years * 10) / 10;
    return U.formatNum(y) + (y === 1 ? ' año' : ' años');
  }

  /** "Le quedan unos 2 años" / "Ha durado más de lo previsto". */
  function lifeNote(l) {
    if (l.left <= 0) return 'Ha durado más de lo previsto';
    const m = Math.round(l.left * 12);
    const left = m < 1 ? 'Le queda menos de un mes' : m === 1 ? 'Le queda un mes'
               : m < 18 ? 'Le quedan unos ' + m + ' meses' : 'Le quedan unos ' + Math.round(l.left) + ' años';
    return left + (l.tone === 'warn' ? ': ve pensando en cambiarlo' : '');
  }

  /** La barra de vida: "3,5 de 5 años" y lo gastado. */
  function lifeEl(l) {
    return el('span', { class: 'life', title: lifeNote(l) }, [
      el('span', { class: 'meter meter--' + (l.tone === 'ok' ? 'ok' : l.tone), 'aria-hidden': 'true' }, [
        el('span', { class: 'meter__fill', '--w': Math.min(100, l.pct) + '%' })
      ]),
      el('span', { class: 'life__text', text: (l.age < 1 ? ageText(l.age) : U.formatNum(Math.floor(l.age * 10) / 10)) + ' de ' +
        U.formatNum(l.life) + (l.life === 1 ? ' año' : ' años') })
    ]);
  }

  /** Lo que enseña la tarjeta de cada elemento, según su tipo. En modo enseñar, sin nada privado. */
  function describe(kindId, it, today) {
    const d = describeAll(kindId, it, today);
    return VD.show.on() ? VD.show.clean(kindId, it, d, today) : d;
  }

  function describeAll(kindId, it, today) {
    const d = { meta: [], value: '', badge: null, dim: false, star: false, trial: false, chips: [] };

    // De quién es (vacío = tuyo): una etiqueta con su nombre.
    if (it.owner) d.chips.push({ text: it.owner, tone: 'owner', title: 'De ' + it.owner });

    if (kindId === 'subs') {
      const p = U.periodById(it.period) || U.PERIODS[0];
      const mine = C.myAmount(it);
      const left = C.trialDays(it, today);
      // Compartida: lo grande es lo que pagas tú; el precio entero, al lado.
      if (mine !== null) d.value = U.money(mine) + ' / ' + p.short;
      if (left !== null) {
        // En prueba: lo grande es "Gratis", y la insignia cuenta los días.
        // Es lo que más se olvida: tiene que saltar a la vista.
        d.trial = true;
        d.value = 'Gratis';
        // En las filas, la cuenta atrás grande (card); la insignia queda
        // para donde no cabe (revisión, buscador).
        d.countdown = left;
        d.badge = { text: '🎁 ' + (left === 0 ? 'Hoy' : left === 1 ? 'Mañana' : left + ' días'),
                    tone: left <= 7 ? 'danger' : 'warn' };
        d.meta.push('🎁 Gratis hasta el ' + weekDate(it.trialEnd));
        if (trialThen(it)) d.meta.push(trialThen(it));
      }
      if (it.myPrice === 0) {
        d.meta.push('Te la pagan' + (it.price ? ' (' + U.money(it.price) + ')' : ''));
      } else if (it.myPrice !== null && it.price !== null && it.myPrice !== it.price) {
        d.meta.push('Tu parte de ' + U.money(it.price));
      }
      if (it.sharedWith) d.meta.push('Con ' + it.sharedWith);
      if (!it.active) {
        d.dim = true;
        d.badge = { text: 'Pausada', tone: 'muted' };
      } else {
        const next = C.nextCharge(it, today);
        // En prueba, el primer cobro de verdad es al acabar (o después).
        const first = left !== null && (!next || next < it.trialEnd) ? it.trialEnd : next;
        // En prueba, si el primer cobro es el día que acaba, ya está dicho.
        if (first && !(left !== null && first === it.trialEnd)) {
          d.meta.push((left !== null ? 'Primer cobro ' : 'Próximo cobro ') + U.formatDate(first));
        }
        if (mine && p.id !== 'mensual' && left === null) d.meta.push('≈ ' + U.money(C.monthly(it)) + ' al mes');
      }
      if (it.account) d.meta.push('👤 ' + it.account);

      // Baja pedida: manda sobre la insignia normal.
      const cs = C.cancelState(it, today);
      if (cs) {
        d.badge = { text: cs.state === 'charged' ? '¿Te han vuelto a cobrar?' : cs.state === 'waiting' ? 'Baja pedida' : 'Baja confirmada',
                    tone: cs.tone === 'ok' ? 'muted' : cs.tone };
        if (it.lastCharge) d.meta.unshift('Último cobro ' + U.formatDate(it.lastCharge));
      }
      // Nube: cuánto ocupa, con su barra debajo del nombre.
      const stg = C.storage(it);
      if (stg && stg.used !== null) {
        d.meta.unshift('☁️ ' + U.formatNum(stg.used) + ' de ' + U.formatNum(stg.total) + ' GB');
        d.meter = stg.pct;
      }

    } else if (kindId === 'accounts') {
      signinChip(d, it.signin);
      if (it.user) d.meta.push('👤 ' + it.user);
      const stg = C.storage(it);
      if (stg && stg.used !== null && it.status !== 'borrada') {
        d.meta.push('☁️ ' + U.formatNum(stg.used) + ' de ' + U.formatNum(stg.total) + ' GB');
        d.meter = stg.pct;
      }
      if (it.recovery && it.status !== 'borrada') d.meta.push('🛟 ' + it.recovery);
      if (it.important && it.pwChanged && it.pwChanged < U.addDaysKey(today, -C.PW_DAYS) && it.status !== 'borrada') {
        d.meta.push('🔑 Contraseña cambiada ' + relative(today, it.pwChanged));
      }
      d.star = it.important && it.status !== 'borrada';
      d.dim = it.status === 'borrada';
      if (it.status === 'borrada') d.badge = { text: 'Borrada', tone: 'muted' };
      else if (it.status === 'borrar') d.badge = { text: 'Para borrar', tone: 'warn' };
      else d.badge = it.twofa === 'no'
        ? { text: 'Sin verificación', tone: it.important ? 'danger' : 'warn' }
        : { text: U.optionName(U.TWOFA, it.twofa), tone: 'ok' };

    } else if (kindId === 'apps' || kindId === 'programs') {
      if (it.account) d.meta.push('👤 ' + it.account);
      if (U.byId(U.PROVIDERS, it.login)) signinChip(d, it.login);
      else if (it.login && it.login !== 'nose') d.meta.push(U.optionName(U.LOGIN_METHODS, it.login));
      if (it.source) d.meta.push(it.source);
      if (it.transfer && it.migration !== 'lista') d.meta.push('Pasar: ' + it.transfer);
      d.dim = it.migration === 'no';
      const tone = { pendiente: 'muted', instalada: 'warn', lista: 'ok', no: 'muted' }[it.migration];
      d.badge = { text: MIGRATIONS[kindId].badges[it.migration], tone: tone };

    } else if (kindId === 'devices') {
      const st = C.deviceStatus(it, today);
      if (it.model) d.meta.push(it.model);
      if (it.location && it.status !== 'vendido') d.meta.push('📍 ' + it.location);
      // Uso y carga primero: es lo que cambia y lo que se mira. Solo si se
      // siguen; si no, sobran ("Usado hace 3 meses" de un monitor no dice nada).
      const tr = C.deviceTrack(it);
      if (tr.use && it.lastUsed) d.meta.push('Usado ' + relative(today, it.lastUsed));
      if (tr.charge && it.lastCharged) d.meta.push('Cargado ' + relative(today, it.lastCharged));
      if (it.accessories) d.meta.push('Con ' + lowerFirst(it.accessories));
      if (it.value && it.status !== 'vendido') d.value = '≈ ' + U.money(it.value);
      if (it.warrantyUntil && it.warrantyUntil >= today) d.meta.push('Garantía hasta ' + U.formatDate(it.warrantyUntil));
      // Con fecha de compra, la barra de vida dice más que la fecha (que está en la ficha).
      d.life = C.deviceLife(it, today);
      if (it.purchaseDate && !d.life) d.meta.push('Comprado ' + U.formatDate(it.purchaseDate));
      d.dim = it.status === 'vendido';
      // La carga manda sobre el estado: "toca cargar" es lo que hay que hacer.
      if (st.charge === 'never' || st.charge === 'late') d.badge = { text: 'Toca cargar', tone: 'danger' };
      else if (st.charge === 'soon') d.badge = { text: 'Cargar ' + relative(today, st.due), tone: 'warn' };
      else if (st.idle) d.badge = { text: 'Sin usar', tone: 'warn' };
      else d.badge = { text: U.optionName(U.DEVICE_STATUS, it.status),
                       tone: it.status === 'uso' ? 'ok' : it.status === 'roto' ? 'danger' : 'muted' };

    } else if (kindId === 'licenses') {
      if (it.keyWhere) d.meta.push('Clave: ' + it.keyWhere);
      if (it.account) d.meta.push('👤 ' + it.account);
      if (it.price) d.value = U.money(it.price);
      if (!it.expires) d.badge = { text: 'Para siempre', tone: 'muted' };
      else {
        const n = U.daysBetween(today, it.expires);
        d.badge = n < 0 ? { text: 'Caducada', tone: 'danger' }
                : n <= 30 ? { text: 'Caduca ' + relative(today, it.expires), tone: 'warn' }
                : { text: 'Hasta ' + U.formatDate(it.expires), tone: 'muted' };
        d.dim = n < -30;
      }

    } else if (kindId === 'docs') {
      if (it.where) d.meta.push('📍 ' + it.where);
      if (it.renew) d.meta.push(it.renew);
      if (!it.expires) d.badge = { text: 'Sin caducidad', tone: 'muted' };
      else {
        const n = U.daysBetween(today, it.expires);
        d.badge = n < 0 ? { text: 'Caducado', tone: 'danger' }
                : n <= C.DOC_DAYS ? { text: 'Caduca ' + relative(today, it.expires), tone: n <= 30 ? 'danger' : 'warn' }
                : { text: 'Hasta ' + U.formatDate(it.expires), tone: 'ok' };
        d.dim = n < -30;
      }

    } else if (kindId === 'copies') {
      const st = C.copyStatus(it, today);
      const freq = U.byId(U.COPY_FREQ, it.frequency);
      if (it.where) d.meta.push(it.where);
      d.meta.push((freq ? freq.name : '') + (it.method === 'auto' ? ' · automática' : ''));
      if (it.lastDate) d.meta.push('Última ' + relative(today, it.lastDate));
      d.badge = {
        never: { text: it.method === 'auto' ? 'Sin comprobar' : 'Sin hacer', tone: 'danger' },
        late: { text: 'Atrasada', tone: 'danger' },
        soon: { text: 'Toca ' + (st.days === 0 ? 'hoy' : 'en ' + st.days + ' d'), tone: 'warn' },
        ok: { text: 'Al día', tone: 'ok' }
      }[st.state];

    } else if (kindId === 'webs') {
      if (it.url) d.meta.push(U.shortUrl(it.url));
      if (it.provider) d.meta.push(it.provider);
      if (it.price) d.value = U.money(it.price) + ' / año';
      const exp = C.nextExpiry(it, today);
      if (exp) {
        const n = U.daysBetween(today, exp);
        if (n < 0) d.badge = { text: 'Caducado', tone: 'danger' };
        else if (n <= 30) d.badge = { text: (it.autoRenew ? 'Se renueva ' : 'Caduca ') + relative(today, exp),
                                      tone: it.autoRenew ? 'muted' : 'warn' };
        else d.meta.push((it.autoRenew ? 'Se renueva el ' : 'Caduca el ') + U.formatDate(exp));
      }
    }
    return d;
  }

  /**
   * Cómo entras, bien a la vista: «Con Google» destaca (si pierdes esa
   * cuenta, pierdes esta); Apple, Facebook… en neutro; «Contraseña
   * propia» dice que no depende de nadie.
   */
  function signinChip(d, id) {
    const via = U.byId(U.PROVIDERS, id);
    if (via) d.chips.unshift({ text: 'Con ' + via.name, tone: via.id === 'google' ? 'google' : 'via',
                               title: 'Entras con tu cuenta de ' + via.name + ': si la pierdes, pierdes esta' });
    else if (id === 'propio') d.chips.unshift({ text: 'Sin Google', tone: 'own', title: 'Entras con su propio usuario y contraseña' });
    else if (id === 'otra') d.chips.unshift({ text: 'Con otra cuenta', tone: 'via' });
  }

  /** Lo apuntado de lo que conviene tener (U.KEY_FIELDS): { done, total, pct }. */
  function fillOf(kindId, it) {
    const skip = S.getSettings().completeSkip;      // «No hace falta»: ni cuenta ni falta
    const keys = (U.KEY_FIELDS[kindId] || []).filter(function (k) { return skip.indexOf(kindId + ':' + it.id + ':' + k) < 0; });
    if (!keys.length) return null;
    const done = keys.filter(function (k) { return !U.isBlank(k, it[k]); }).length;
    return { done: done, total: keys.length, pct: Math.round(done / keys.length * 100) };
  }

  function chipEl(c) {
    return el('span', { class: 'chip chip--' + c.tone, title: c.title || null }, [
      c.tone === 'google' ? el('span', { class: 'chip__g', 'aria-hidden': 'true', text: 'G' }) : null,
      c.tone === 'owner' ? icon('accounts', 'chip__ico') : null,
      c.text
    ]);
  }

  /**
   * «Nuevo» (apuntado esta semana) o «Editado» (guardado desde el
   * formulario esta semana). Los botones rápidos no cuentan como edición.
   */
  function freshTag(it, today) {
    const weekAgo = U.addDaysKey(today, -7);
    if (it.createdAt && it.createdAt > weekAgo) return el('span', { class: 'fresh fresh--new', text: 'Nuevo' });
    if (it.editedAt && it.editedAt > weekAgo) return el('span', { class: 'fresh', text: 'Editado' });
    return null;
  }

  function card(kind, it, today) {
    const d = describe(kind.id, it, today);

    // Lo enlazado, al final de la línea: "🔗 Gmail, Netflix +2".
    const linked = S.getLinked(kind.id, it.id);
    if (linked.length) {
      const names = linked.slice(0, 2).map(function (l) { return l.item.name; }).join(', ');
      d.meta.push('🔗 ' + names + (linked.length > 2 ? ' +' + (linked.length - 2) : ''));
    }
    const tags = it.tags && it.tags.length ? el('span', { class: 'item__tags' }, it.tags.map(function (t) {
      return el('span', { class: 'tag', text: '#' + t });
    })) : null;

    // Barra de «completo»: una línea fina que se llena con lo apuntado
    // (usuario, recuperación, verificación…). Llena del todo, en verde.
    // Con barra de vida no sale: dos barras juntas se confunden.
    const f = S.getSettings().fillBar && !it.archived && !d.life && !VD.show.on() ? fillOf(kind.id, it) : null;
    const fill = f ? el('span', {
      class: 'fill' + (f.done === f.total ? ' fill--full' : ''), '--w': f.pct + '%',
      title: f.done + ' de ' + f.total + ' datos clave apuntados'
    }) : null;

    // El nombre manda: va en su línea, entero, solo con el importe al lado.
    // El estado y las etiquetas, juntos y debajo de los datos.
    const counting = d.countdown !== undefined && !it.archived;
    const states = [d.badge && !counting ? el('span', { class: 'badge badge--' + d.badge.tone, text: d.badge.text }) : null]
      .concat(d.chips.map(chipEl), [freshTag(it, today)]).filter(Boolean);

    const main = el('button', {
      type: 'button', class: 'item' + (d.dim || it.archived ? ' item--dim' : '') + (d.trial ? ' item--trial' : ''),
      'data-kind': kind.id, 'data-id': it.id
    }, [
      logoEl(it),
      el('span', { class: 'item__body' }, [
        el('span', { class: 'item__name' }, [
          // El texto se recorta solo; ★, 📝 y «Nuevo» se ven siempre.
          el('span', { class: 'item__name-text', text: it.name }),
          d.star ? el('span', { class: 'item__star', title: 'Importante', text: ' ★' }) : null,
          // Tiene notas: se leen enteras en su ficha.
          it.notes ? el('span', { class: 'item__has-notes', title: 'Tiene notas', 'aria-label': '(tiene notas)', text: ' 📝' }) : null,
          d.value && !counting ? el('span', { class: 'item__value', text: d.value }) : null
        ]),
        fill,
        // Icono y dato van juntos: que no quede un 👤 solo al final de la línea.
        d.meta.length ? el('span', { class: 'item__meta', text: d.meta.join(' · ').replace(/(👤|📍|🛟|☁️|🔗|🔑|🎁) /gu, '$1\u00a0') }) : null,
        d.meter !== undefined ? meter(d.meter) : null,
        d.life ? lifeEl(d.life) : null,
        states.length ? el('span', { class: 'item__chips' }, states) : null,
        tags
      ]),
      // Prueba gratis: la cuenta atrás, grande, en vez de precio e insignia.
      counting ? el('span', { class: 'item__side' }, [countdownEl(d.countdown, true)]) : null
    ]);

    // Al cambiar de móvil u ordenador se marcan decenas seguidas: un toque
    // en ✓ en vez de abrir el formulario de cada uno.
    const done = it.migration === 'lista';
    const doneWord = MIGRATIONS[kind.id] ? MIGRATIONS[kind.id].badges.lista.toLowerCase() : '';
    const check = MIGRATIONS[kind.id] && it.migration !== 'no' && !it.archived ? el('button', {
      type: 'button', class: 'item__check', 'data-migrate': it.id, 'data-kind': kind.id,
      'aria-pressed': done ? 'true' : 'false',
      'aria-label': (done ? 'Desmarcar ' : 'Marcar como ' + doneWord + ' ') + it.name,
      title: done ? 'Tocar para desmarcar' : 'Marcar como ' + doneWord, text: '✓'
    }) : null;

    // Copias: "Hecha hoy" en un toque, sin abrir el formulario.
    const copyDone = kind.id === 'copies' && !it.archived ? el('button', {
      type: 'button', class: 'item__done', 'data-copy-done': it.id,
      title: it.method === 'auto' ? 'Comprobada hoy' : 'Hecha hoy',
      'aria-label': (it.method === 'auto' ? 'Marcar como comprobada hoy: ' : 'Marcar como hecha hoy: ') + it.name
    }, [el('span', { 'aria-hidden': 'true', text: '✓' }), el('span', { class: 'item__done-text', text: 'Hoy' })]) : null;

    // Dispositivos: "Usado" y "Cargado" hoy, en un toque. Solo los que se
    // siguen (C.deviceTrack): un monitor siempre enchufado no lleva ninguno.
    // Lo vendido o roto, tampoco.
    const track = kind.id === 'devices' ? C.deviceTrack(it) : null;
    const deviceDone = track && (track.use || track.charge) && !it.archived && it.status !== 'vendido' && it.status !== 'roto'
      ? el('span', { class: 'item__pair' }, [
          track.use ? el('button', { type: 'button', class: 'item__mini', 'data-device-used': it.id,
                         title: 'Lo he usado hoy', 'aria-label': 'Usado hoy: ' + it.name }, [
            el('span', { 'aria-hidden': 'true', text: '✋' }), el('span', { text: 'Usado' })]) : null,
          track.charge ? el('button', { type: 'button', class: 'item__mini', 'data-device-charged': it.id,
                         title: 'Lo he cargado hoy', 'aria-label': 'Cargado hoy: ' + it.name }, [
            el('span', { 'aria-hidden': 'true', text: '🔋' }), el('span', { text: 'Cargado' })]) : null
        ])
      : null;

    // El enlace va fuera del botón: un <a> dentro de un <button> no es válido.
    const href = U.safeUrl(it.url);
    return el('div', {
      class: 'item-row' + (d.trial ? ' item-row--trial' : ''),
      'data-swipe-kind': kind.id, 'data-swipe-id': it.id,
      'data-swipe-right': swipeRight(kind.id, it) || null,
      'data-swipe-left': it.archived ? '↩ Desarchivar' : '🗄️ Archivar'
    }, [
      main,
      check,
      copyDone,
      deviceDone,
      // Prueba gratis: «Baja» (si apuntaste dónde) y «Aviso» al calendario,
      // uno encima del otro para no comerse el nombre en el móvil.
      d.trial && !it.archived ? el('span', { class: 'item__pair' }, [
        U.safeUrl(it.cancelUrl) ? el('a', {
          class: 'item__mini item__mini--danger', href: U.safeUrl(it.cancelUrl), target: '_blank', rel: 'noopener noreferrer',
          title: 'Darse de baja: abre ' + U.shortUrl(it.cancelUrl), 'aria-label': 'Darse de baja de ' + it.name + ' (abre su web)'
        }, [el('span', { 'aria-hidden': 'true', text: '✕' }), el('span', { text: 'Baja' })]) : null,
        el('button', { type: 'button', class: 'item__mini', 'data-trial-cal': it.id,
                       title: 'Aviso en el calendario el día antes',
                       'aria-label': 'Añadir al calendario el fin de la prueba de ' + it.name }, [
          el('span', { 'aria-hidden': 'true', text: '📅' }), el('span', { text: 'Aviso' })])
      ]) : null,
      href ? el('a', {
        class: 'item__link', href: href, target: '_blank', rel: 'noopener noreferrer',
        title: 'Abrir ' + U.shortUrl(it.url), 'aria-label': 'Abrir la web de ' + it.name, text: '↗'
      }) : null
    ]);
  }

  function matches(kind, it, query) {
    // Modo enseñar: solo por el nombre. Buscar «gmail» no puede decir qué cuentas lo usan.
    if (VD.show.on()) return U.plain(it.name).indexOf(query) >= 0;
    return kind.fields.some(function (f) {
      if (f.type === 'select') return U.plain(U.optionName(f.options, it[f.key])).indexOf(query) >= 0;
      if (f.type === 'tags') return (it.tags || []).some(function (t) { return U.plain(t).indexOf(query) >= 0; });
      if (typeof it[f.key] !== 'string') return false;
      return U.plain(it[f.key]).indexOf(query) >= 0;
    });
  }

  /** Lo que pagas al mes por estas suscripciones; las que están en prueba, aún no. */
  function subsMonth(list) {
    const today = U.todayKey();
    return list.reduce(function (s, x) { return C.inTrial(x, today) ? s : s + C.monthly(x); }, 0);
  }

  function countLine(kind, all) {
    const n = all.length;
    if (!n) return 'Nada apuntado todavía';
    const head = n + ' ' + (n === 1 ? kind.one : kind.name.toLowerCase());
    if (VD.show.on()) return head;

    if (kind.id === 'subs') {
      const today = U.todayKey();
      const trials = all.filter(function (x) { return C.inTrial(x, today); }).length;
      const m = subsMonth(all);
      // Si todo está en prueba, "0,00 € al mes" no dice nada: va la prueba.
      return [head, m || !trials ? U.money(m) + ' al mes' : '', trials ? '🎁 ' + trials + ' en prueba' : '']
        .filter(Boolean).join(' · ');
    }
    if (kind.id === 'accounts') {
      const alive = all.filter(function (a) { return a.status !== 'borrada'; });
      const no = alive.filter(function (a) { return a.twofa === 'no'; }).length;
      const toDelete = alive.filter(function (a) { return a.status === 'borrar'; }).length;
      return head + (no ? ' · ' + no + ' sin verificación' : ' · todas con verificación') +
             (toDelete ? ' · ' + toDelete + ' para borrar' : '');
    }
    if (MIGRATIONS[kind.id]) {
      const m = C.migration(S.getState(), kind.id);
      return head + ' · ' + m.done + ' de ' + m.total + ' ' + MIGRATIONS[kind.id].done;
    }
    if (kind.id === 'licenses') {
      const today = U.todayKey();
      const expired = all.filter(function (l) { return l.expires && l.expires < today; }).length;
      const forever = all.filter(function (l) { return !l.expires; }).length;
      return head + ' · ' + forever + ' para siempre' + (expired ? ' · ' + expired + ' caducadas' : '');
    }
    if (kind.id === 'docs') {
      const today = U.todayKey();
      const soon = U.addDaysKey(today, C.DOC_DAYS);
      const expired = all.filter(function (x) { return x.expires && x.expires < today; }).length;
      const renew = all.filter(function (x) { return x.expires && x.expires >= today && x.expires <= soon; }).length;
      return head + (renew ? ' · ' + renew + ' por renovar' : '') + (expired ? ' · ' + expired + (expired === 1 ? ' caducado' : ' caducados') : '') +
             (!renew && !expired ? ' · todo en vigor' : '');
    }
    if (kind.id === 'copies') {
      const cp = C.copies(S.getState(), U.todayKey());
      return head + (cp.late ? ' · ' + cp.late + (cp.late === 1 ? ' atrasada' : ' atrasadas') : ' · todas al día');
    }
    if (kind.id === 'devices') {
      const care = C.deviceCare(S.getState(), U.todayKey());
      const used = all.filter(function (d) { return d.status === 'uso'; }).length;
      return head + ' · ' + used + ' en uso' +
             (care.toCharge.length ? ' · ' + care.toCharge.length + ' por cargar' : '') +
             (care.idle.length ? ' · ' + care.idle.length + ' sin usar' : '');
    }
    const y = all.reduce(function (s, w) { return s + (w.price || 0); }, 0);
    return y ? head + ' · ' + U.money(y) + ' al año' : head;
  }

  /** Todas las etiquetas usadas en una sección, de la más usada a la menos. */
  function tagsOf(items) {
    const count = Object.create(null);
    const label = Object.create(null);
    items.forEach(function (it) {
      (it.tags || []).forEach(function (t) {
        const k = U.plain(t);
        count[k] = (count[k] || 0) + 1;
        if (!label[k]) label[k] = t;
      });
    });
    return Object.keys(count).sort(function (a, b) { return count[b] - count[a] || a.localeCompare(b, 'es'); })
      .map(function (k) { return { key: k, label: label[k], count: count[k] }; });
  }

  /* ── Agrupar las listas ───────────────────────────────────
     Por categoría (de serie), por correo o cuenta, por estado, por método
     de pago (suscripciones) o sin grupos. Se guarda por sección en
     settings.groupBy. ──────────────────────────────────────── */

  const EMAIL_KINDS = { accounts: 'user', subs: 'account', apps: 'account', programs: 'account', licenses: 'account' };

  function groupModes(kindId) {
    const m = ['cat'];
    if (kindId === 'subs') m.push('payment');
    if (EMAIL_KINDS[kindId]) m.push('email');
    if (kindId !== 'webs') m.push('status');
    if (kindId === 'accounts' || kindId === 'apps') m.push('signin');
    m.push('owner', 'name');
    return m;
  }

  function groupLabel(kind, mode) {
    if (mode === 'cat') return kind.fields.filter(function (f) { return f.key === 'category'; })[0].label;
    return { email: 'Correo o cuenta', status: 'Estado', payment: 'Método de pago', signin: 'Cómo entras',
             owner: 'De quién es', name: 'Sin grupos (A–Z)' }[mode];
  }

  /** Grupo «Cómo entras»: con Google primero (es lo que más arrastra). */
  function signinGroup(kindId, it) {
    const id = kindId === 'apps' ? it.login : it.signin;
    const via = U.byId(U.PROVIDERS, id);
    if (via) return { key: via.id, name: 'Con ' + via.name, order: via.id === 'google' ? 0 : 1 };
    if (kindId === 'apps') {
      return id && id !== 'nose' ? { key: id, name: U.optionName(U.LOGIN_METHODS, id), order: 2 }
                                 : { key: '', name: 'Sin indicar', order: 3 };
    }
    if (id === 'propio') return { key: id, name: 'Sin Google: usuario y contraseña propios', order: 2 };
    if (id === 'otra') return { key: id, name: 'Con otra cuenta', order: 2 };
    return { key: '', name: 'Sin indicar cómo entras', order: 3 };
  }

  /** El estado de un elemento para agrupar: { key, name, order }. */
  function statusOf(kindId, it, today) {
    const byList = function (list, id) {
      const i = list.map(function (o) { return o.id; }).indexOf(id);
      return { key: id, name: i >= 0 ? list[i].name : 'Otro', order: i };
    };
    const expiry = function (date, soonDays) {
      if (!date) return { key: 'none', name: '∞ Sin caducidad', order: 3 };
      const n = U.daysBetween(today, date);
      return n < 0 ? { key: 'late', name: '⛔ Caducados', order: 0 }
           : n <= soonDays ? { key: 'soon', name: '⏳ Caducan pronto', order: 1 }
           : { key: 'ok', name: '✅ En vigor', order: 2 };
    };
    switch (kindId) {
      case 'subs':
        return C.inTrial(it, today) ? { key: 'trial', name: '🎁 En prueba gratis', order: 0 }
             : it.active ? { key: 'on', name: '✅ Activas', order: 1 } : { key: 'off', name: '⏸ Pausadas', order: 2 };
      case 'accounts': return byList(U.ACCOUNT_STATUS, it.status);
      case 'apps': return byList(U.MIGRATION, it.migration);
      case 'programs': return byList(U.MIGRATION_PC, it.migration);
      case 'devices': return byList(U.DEVICE_STATUS, it.status);
      case 'copies': {
        const st = C.copyStatus(it, today).state;
        return { never: { key: 'never', name: '⚠️ Sin hacer', order: 0 }, late: { key: 'late', name: '⛔ Atrasadas', order: 1 },
                 soon: { key: 'soon', name: '⏳ Tocan pronto', order: 2 }, ok: { key: 'ok', name: '✅ Al día', order: 3 } }[st];
      }
      case 'licenses': return expiry(it.expires, 30);
      case 'docs': return expiry(it.expires, C.DOC_DAYS);
      default: return { key: 'all', name: 'Todos', order: 0 };
    }
  }

  function groupsFor(kind, items, mode, today) {
    if (mode === 'name') return [{ name: '🔤 De la A a la Z', items: items.slice() }];
    if (mode === 'cat') {
      return kind.cats.map(function (cat) {
        return { name: cat.icon + ' ' + cat.name, items: items.filter(function (it) { return it.category === cat.id; }) };
      });
    }
    const map = Object.create(null);
    items.forEach(function (it) {
      let g;
      if (mode === 'status') g = statusOf(kind.id, it, today);
      else if (mode === 'signin') g = signinGroup(kind.id, it);
      else if (mode === 'owner') {
        g = it.owner ? { key: U.plain(it.owner), name: 'De ' + it.owner, order: 1 } : { key: '', name: 'Tuyo', order: 0 };
      } else if (mode === 'email') {
        const raw = String(it[EMAIL_KINDS[kind.id]] || '').trim();
        const email = C.emailIn(raw);
        g = email ? { key: email, name: '✉️ ' + email, order: 0 }
          : raw ? { key: U.plain(raw), name: '👤 ' + raw, order: 1 } : { key: '', name: 'Sin correo ni cuenta', order: 2 };
      } else {
        const pay = String(it.payment || '').trim();
        g = pay ? { key: U.plain(pay), name: '💳 ' + pay, order: 0 } : { key: '', name: 'Sin método de pago', order: 1 };
      }
      if (!map[g.key]) map[g.key] = { name: g.name, order: g.order, items: [] };
      map[g.key].items.push(it);
    });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) {
      return (a.order - b.order) || a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
    });
  }

  function renderList(kindId, today) {
    const kind = U.kindById(kindId);
    const all = S.getItems(kindId);
    const live = all.filter(function (it) { return !it.archived; });
    const archived = all.filter(function (it) { return it.archived; });
    const search = els[kindId + 'Search'];
    const query = U.plain(search.value);
    const tag = tagFilter[kindId] || null;
    // De quién es: '' = todo, '-' = lo tuyo, o el nombre (en minúsculas sin tildes).
    const owners = ownersOf(all);
    let who = ownerFilter[kindId] || '';
    if (who && who !== '-' && !owners.some(function (o) { return o.key === who; })) who = ownerFilter[kindId] = '';
    const keep = function (it) {
      return (!query || matches(kind, it, query)) && (!tag || hasTags(it, [tag])) &&
             (!who || (who === '-' ? !it.owner : U.plain(it.owner || '') === who));
    };
    const items = live.filter(keep);
    const list = els[kindId + 'List'];

    els[kindId + 'Count'].textContent = countLine(kind, live) +
      (archived.length ? ' · ' + archived.length + ' archivad' + (archived.length === 1 ? 'o' : 'os') : '');
    els[kindId + 'Empty'].hidden = all.length > 0;
    // Con pocos elementos el buscador estorba más que ayuda.
    search.hidden = all.length < 6 && !query;

    list.textContent = '';

    // Agrupar por: categoría (lo de siempre), correo, estado, método de pago o sin grupos.
    const modes = groupModes(kindId);
    const chosen = S.getSettings().groupBy[kindId];
    const show = VD.show.on();
    const mode = modes.indexOf(chosen) >= 0 && !show ? chosen : 'cat';
    const missing = show ? 0 : C.missing(S.getState(), { kind: kindId }).pending.length;
    if (!show && (live.length > 1 || missing)) {
      const select = el('select', { 'data-group-by': kindId, 'aria-label': 'Agrupar la lista por' },
        modes.map(function (m) { return el('option', { value: m, text: groupLabel(kind, m) }); }));
      select.value = mode;
      list.appendChild(el('div', { class: 'listbar' }, [
        missing ? el('button', { type: 'button', class: 'btn btn--small', 'data-complete-go': kindId, text: 'Completar (' + missing + ')' }) : null,
        live.length > 1 ? el('button', { type: 'button', class: 'btn btn--small', 'data-select': 'start', 'data-kind': kindId, text: 'Elegir varios' }) : null,
        live.length > 1 ? el('label', { class: 'listbar__group' }, [el('span', { text: 'Agrupar por' }), select]) : null
      ]));
    }

    // Etiquetas de la sección: tocar una filtra; tocarla otra vez, quita el filtro.
    const tags = tagsOf(all);
    if (tag && !tags.some(function (t) { return t.key === tag; })) tagFilter[kindId] = null;
    if (tags.length) {
      list.appendChild(el('div', { class: 'tagbar', role: 'group', 'aria-label': 'Filtrar por etiqueta' },
        tags.map(function (t) {
          return el('button', {
            type: 'button', class: 'tag tag--filter', 'data-tag-filter': t.key, 'data-kind': kindId,
            'aria-pressed': tag === t.key ? 'true' : 'false', text: '#' + t.label + ' ' + t.count
          });
        })));
    }

    // De quién es: solo si hay algo de otra persona. Todo · Tuyo · Ana…
    if (owners.length && !show) {
      const chip = function (key, text) {
        return el('button', { type: 'button', class: 'owner-chip', 'data-owner-filter': key, 'data-kind': kindId,
                              'aria-pressed': who === key ? 'true' : 'false', text: text });
      };
      list.appendChild(el('div', { class: 'ownerbar', role: 'group', 'aria-label': 'Filtrar por de quién es' },
        [chip('', 'Todo'), chip('-', 'Tuyo')].concat(owners.map(function (o) { return chip(o.key, o.label + ' ' + o.count); }))));
    }

    if (live.length && !items.length) {
      const whoName = who === '-' ? 'lo tuyo' : who ? 'lo de ' + (owners.filter(function (o) { return o.key === who; })[0] || {}).label : '';
      list.appendChild(el('p', { class: 'list__none', text: 'Nada coincide con ' +
        [search.value.trim() ? '«' + search.value.trim() + '»' : '', tag ? '#' + tag : '', whoName].filter(Boolean).join(' y ') + '.' }));
    }

    groupsFor(kind, items, mode, today).forEach(function (g) {
      const group = g.items;
      if (!group.length) return;

      // Las pruebas gratis, arriba: es lo que hay que vigilar. Las
      // suscripciones inactivas y los equipos vendidos, al final.
      group.sort(function (a, b) {
        const da = describe(kindId, a, today);
        const db = describe(kindId, b, today);
        if (da.trial !== db.trial) return da.trial ? -1 : 1;
        return da.dim === db.dim ? byName(a, b) : da.dim ? 1 : -1;
      });

      const head = [
        el('span', { class: 'group__name', text: g.name }),
        el('span', { class: 'group__count', text: String(group.length) })
      ];
      if (kindId === 'subs' && !show) {
        const m = subsMonth(group);
        if (m) head.push(el('span', { class: 'group__sum', text: U.money(m) + '/mes' }));
      }

      list.appendChild(el('section', { class: 'group' }, [
        el('h2', { class: 'group__head' }, head),
        el('ul', { class: 'group__list' }, group.map(function (it) {
          return el('li', null, [card(kind, it, today)]);
        }))
      ]));
    });

    // Archivados: al final, plegados. El buscador y la etiqueta también los filtran.
    if (archived.length) {
      const open = !!showArchived[kindId];
      const shown = archived.filter(keep).sort(byName);
      list.appendChild(el('button', {
        type: 'button', class: 'archived-toggle', 'data-toggle-archived': kindId,
        'aria-expanded': open ? 'true' : 'false',
        text: (open ? '▾ ' : '▸ ') + 'Archivados (' + archived.length + ')'
      }));
      if (open && shown.length) {
        list.appendChild(el('ul', { class: 'group__list group__list--archived' }, shown.map(function (it) {
          return el('li', null, [card(kind, it, today)]);
        })));
      }
    }
    if (kindId === detailKind) markSelected();
    VD.select.sync(kindId);
  }

  function setTagFilter(kindId, tag) {
    tagFilter[kindId] = tagFilter[kindId] === tag ? null : tag;
  }

  /** Las personas de una sección (campo «De quién es»), de la que más tiene a la que menos. */
  function ownersOf(items) {
    const count = Object.create(null);
    const label = Object.create(null);
    items.forEach(function (it) {
      if (!it.owner) return;
      const k = U.plain(it.owner);
      count[k] = (count[k] || 0) + 1;
      if (!label[k]) label[k] = it.owner;
    });
    return Object.keys(count).sort(function (a, b) { return count[b] - count[a] || a.localeCompare(b, 'es'); })
      .map(function (k) { return { key: k, label: label[k], count: count[k] }; });
  }

  /** Todas las personas apuntadas en cualquier sección: sugerencias del campo. */
  function allOwners() {
    const state = S.getState();
    return ownersOf(U.KINDS.reduce(function (acc, k) { return acc.concat(state[k.id]); }, []))
      .map(function (o) { return o.label; });
  }

  function setOwnerFilter(kindId, key) {
    ownerFilter[kindId] = ownerFilter[kindId] === key ? '' : key;
  }

  function toggleArchived(kindId) {
    showArchived[kindId] = !showArchived[kindId];
  }

  /* ── Formulario ───────────────────────────────────────────
     Uno para todos los tipos. Los campos se crean desde
     utils.KINDS, la misma tabla que usa el saneado. ────────── */

  function fieldNode(f, value) {
    const id = 'f_' + f.key;

    if (f.type === 'check') {
      const box = el('input', { type: 'checkbox', id: id, name: f.key });
      box.checked = value === undefined ? !!f.default : !!value;
      return el('label', { class: 'field field--check' }, [box, el('span', { text: f.label })]);
    }

    let input;
    if (f.type === 'select') {
      input = el('select', { id: id, name: f.key }, f.options.map(function (o) {
        return el('option', { value: o.id, text: o.icon ? o.icon + ' ' + o.name : o.name });
      }));
      input.value = value || f.default || f.options[0].id;
    } else if (f.type === 'textarea') {
      input = el('textarea', { id: id, name: f.key, rows: '3', maxlength: '2000', placeholder: f.placeholder });
      input.value = value || '';
    } else {
      const attrs = { id: id, name: f.key, placeholder: f.placeholder, autocomplete: 'off', list: f.list };
      if (f.type === 'date') attrs.type = 'date';
      // Texto y no type="number": así se puede escribir "9,99" con coma.
      else if (f.type === 'money') { attrs.type = 'text'; attrs.inputmode = 'decimal'; }
      // Texto y no type="url": "netflix.com" sin https:// tiene que valer.
      else if (f.type === 'url') { attrs.type = 'text'; attrs.inputmode = 'url'; attrs.spellcheck = 'false'; attrs.maxlength = '300'; }
      else if (f.type === 'tags') { attrs.type = 'text'; attrs.maxlength = '260'; }
      else { attrs.type = 'text'; attrs.maxlength = '80'; }
      if (f.required) attrs.required = true;
      input = el('input', attrs);
      input.value = value === null || value === undefined ? ''
                  : f.type === 'money' ? String(value).replace('.', ',')
                  : f.type === 'tags' ? value.join(', ') : String(value);
    }

    // Etiquetas ya usadas en cualquier sección: un toque las añade, para no
    // acabar con "trabajo", "Trabajo" y "curro".
    let suggest = null;
    if (f.type === 'tags') {
      const used = tagsOf(U.KINDS.reduce(function (all, k) { return all.concat(S.getItems(k.id)); }, []));
      if (used.length) {
        suggest = el('div', { class: 'tag-suggest' }, used.slice(0, 20).map(function (t) {
          return el('button', { type: 'button', class: 'tag tag--filter', 'data-add-tag': t.label, text: '#' + t.label });
        }));
      }
    }

    // Logo: vista previa de lo que saldrá (se actualiza al escribir el
    // nombre, la web…) y un botón para elegirlo de una cuadrícula.
    if (f.key === 'logo') {
      input = el('div', { class: 'logo-field' }, [
        el('span', { class: 'logo-field__preview', id: 'logoPreview' }),
        input,
        el('button', { type: 'button', class: 'btn', 'data-logo-pick': '', 'aria-expanded': 'false',
                       'aria-controls': 'logoPicker', text: 'Elegir' })
      ]);
      suggest = el('div', { class: 'logo-picker', id: 'logoPicker', hidden: true });
    }

    return el('div', { class: 'field' + (f.half ? ' field--half' : '') }, [
      el('label', { class: 'field__label', for: id, text: f.label + (f.required ? ' *' : '') }),
      input,
      suggest,
      f.hint ? el('p', { class: 'field__hint', text: f.hint }) : null
    ]);
  }

  /* ── Selector de logos ────────────────────────────────────── */

  /** Lo escrito en el formulario, con la forma de un elemento, para buscarle logo. */
  function formProbe() {
    const form = els.itemForm.elements;
    const probe = { name: form.name ? form.name.value : '' };
    ['logo', 'url', 'model', 'where', 'seller', 'provider', 'source', 'account'].forEach(function (k) {
      if (form[k]) probe[k] = form[k].value;
    });
    return probe;
  }

  function updateLogoPreview() {
    const box = document.getElementById('logoPreview');
    if (!box) return;
    const probe = formProbe();
    box.textContent = '';
    box.appendChild(logoEl({ name: probe.name || '?', logo: probe.logo, url: probe.url, model: probe.model,
                             where: probe.where, seller: probe.seller, provider: probe.provider,
                             source: probe.source, account: probe.account }));
  }

  /** La cuadrícula se pinta la primera vez que se abre: son más de 200 logos. */
  function toggleLogoPicker(force) {
    const panel = document.getElementById('logoPicker');
    const btn = els.itemFields.querySelector('[data-logo-pick]');
    if (!panel) return;
    const open = force === undefined ? panel.hidden : force;
    panel.hidden = !open;
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!open || panel.childNodes.length) {
      if (open) panel.querySelector('input').focus();
      return;
    }

    const search = el('input', { type: 'search', class: 'search logo-picker__search',
                                 placeholder: 'Buscar marca…', 'aria-label': 'Buscar marca', autocomplete: 'off' });
    const grid = el('div', { class: 'logo-picker__grid', role: 'group', 'aria-label': 'Logos' });
    grid.appendChild(el('button', { type: 'button', class: 'logo-choice', 'data-logo-choose': '', title: 'Automático' }, [
      el('span', { class: 'logo logo--auto', 'aria-hidden': 'true', text: 'Auto' }),
      el('span', { class: 'logo-choice__name', text: 'Automático' })
    ]));
    VD.logos.all().forEach(function (l) {
      grid.appendChild(el('button', { type: 'button', class: 'logo-choice', 'data-logo-choose': l.title,
                                      'data-search': U.plain(l.title), title: l.title }, [
        logoEl({ name: l.title, logo: l.title }),
        el('span', { class: 'logo-choice__name', text: l.title })
      ]));
    });
    search.addEventListener('input', function () {
      const q = U.plain(search.value);
      Array.prototype.forEach.call(grid.children, function (b) {
        b.hidden = !!q && (b.dataset.search || '').indexOf(q) < 0;
      });
    });
    // El buscador está dentro del formulario: Enter (el "Ir" del teclado
    // del móvil) lo enviaría y guardaría el elemento a medias. Aquí, Enter
    // elige la marca si solo queda una.
    search.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const left = Array.prototype.filter.call(grid.children, function (b) { return !b.hidden && b.dataset.search; });
      if (left.length === 1) chooseLogo(left[0].dataset.logoChoose);
    });
    panel.appendChild(search);
    panel.appendChild(grid);
    search.focus();
  }

  function chooseLogo(title) {
    const input = els.itemForm.elements.logo;
    if (input) input.value = title;
    toggleLogoPicker(false);
    updateLogoPreview();
  }

  /* ── Enlaces del formulario ───────────────────────────────
     Viven aquí mientras el formulario está abierto y se guardan con el
     resto al pulsar Guardar. Se enseñan en los dos sentidos: lo que
     enlazaste desde este elemento y lo que se enlazó a él desde otro. ── */

  function linkKey(kindId, id) { return kindId + ':' + id; }

  function linkField(f) {
    return el('div', { class: 'field links-field' }, [
      el('span', { class: 'field__label', text: f.label }),
      el('ul', { class: 'links', id: 'formLinks' }),
      el('select', { class: 'links__picker', id: 'formLinkPicker', 'aria-label': 'Enlazar con otro elemento' }),
      el('p', { class: 'field__hint',
                text: 'Lo que va junto: la suscripción con su cuenta y su app, una licencia con el equipo donde está…' })
    ]);
  }

  /**
   * Candidatos para enlazar. Arriba, los que parecen ir con este elemento:
   * el mismo logo o el mismo nombre en otra sección (Netflix suscripción,
   * cuenta y app).
   */
  function linkOptions() {
    const probe = formProbe();
    const slug = probe.name ? VD.logos.find(probe) : null;
    const plainName = U.plain(probe.name);
    const self = formId ? linkKey(formKind, formId) : null;

    const suggested = [];
    const groups = [];
    U.KINDS.forEach(function (kind) {
      const options = [];
      S.getItems(kind.id).sort(byName).forEach(function (it) {
        const key = linkKey(kind.id, it.id);
        if (key === self || formLinks.indexOf(key) >= 0) return;
        const option = { key: key, label: it.name, kind: kind };
        const alike = (slug && VD.logos.find(it) === slug) || (plainName && U.plain(it.name) === plainName);
        if (alike) suggested.push(option);
        else options.push(option);
      });
      if (options.length) groups.push({ label: kind.name, options: options });
    });
    if (suggested.length) groups.unshift({ label: 'Sugeridos', options: suggested, suggested: true });
    return groups;
  }

  function renderLinks() {
    const list = document.getElementById('formLinks');
    const picker = document.getElementById('formLinkPicker');
    if (!list || !picker) return;

    list.textContent = '';
    formLinks.forEach(function (key) {
      const ref = S.resolveLink(key);
      if (!ref) return;
      list.appendChild(el('li', { class: 'link-chip' }, [
        el('button', {
          type: 'button', class: 'link-chip__open', title: 'Abrir',
          'data-open-kind': ref.kind, 'data-open-id': ref.item.id
        }, [
          logoEl(ref.item, 'xs'),
          el('span', { class: 'link-chip__name', text: ref.item.name }),
          el('span', { class: 'link-chip__kind', text: U.kindById(ref.kind).one })
        ]),
        el('button', {
          type: 'button', class: 'link-chip__remove', 'data-unlink': key,
          'aria-label': 'Quitar el enlace con ' + ref.item.name, title: 'Quitar enlace', text: '✕'
        })
      ]));
    });
    list.hidden = !formLinks.length;

    const groups = linkOptions();
    picker.textContent = '';
    picker.appendChild(el('option', { value: '', text: groups.length ? '+ Enlazar con…' : 'No hay nada más que enlazar' }));
    groups.forEach(function (g) {
      picker.appendChild(el('optgroup', { label: g.label }, g.options.map(function (o) {
        return el('option', { value: o.key, text: g.suggested ? o.label + ' (' + o.kind.one + ')' : o.label });
      })));
    });
    picker.disabled = !groups.length;
    picker.value = '';
  }

  /** Lo que hay en el formulario, para saber si se ha tocado. */
  function snapshot() {
    // Solo los campos de verdad (llevan `name`): abrir el selector de logos
    // o el de enlaces añade controles al formulario, y eso no es un cambio.
    return JSON.stringify([Array.prototype.filter.call(els.itemForm.elements, function (e) { return !!e.name; })
      .map(function (e) { return e.type === 'checkbox' ? e.checked : e.value; }), formLinks]);
  }

  function formDirty() {
    return !!formKind && snapshot() !== formSnapshot;
  }

  /**
   * Abre el formulario: nuevo (sin item), para editar (item) o para
   * duplicar (item + { copy: true }): un elemento nuevo con todo lo del
   * original, enlaces incluidos, y "(copia)" en el nombre.
   */
  function openForm(kindId, item, opts) {
    const kind = U.kindById(kindId);
    const copy = !!(item && opts && opts.copy);
    const editing = !!item && !copy;
    formKind = kindId;
    formId = editing ? item.id : null;
    formLinks = item ? S.getLinked(kindId, item.id).map(function (l) { return linkKey(l.kind, l.item.id); }) : [];

    els.itemTitle.textContent = copy ? kind.add + ' (copia)'
      : (editing ? kind.edit : kind.add) + (editing && item.archived ? ' (archivado)' : '');
    els.btnItemDelete.hidden = !editing;
    els.btnItemArchive.hidden = !editing;
    els.btnItemDuplicate.hidden = !editing;
    els.btnItemArchive.textContent = editing && item.archived ? 'Desarchivar' : 'Archivar';
    els.itemError.hidden = true;
    els.itemFields.textContent = '';
    // «De quién es»: las personas ya usadas y las de siempre.
    els.ownerList.textContent = '';
    allOwners().concat(['Pareja', 'Hijo', 'Hija', 'Padres']).filter(function (n, i, all) {
      return all.map(U.plain).indexOf(U.plain(n)) === i;
    }).forEach(function (n) { els.ownerList.appendChild(el('option', { value: n })); });
    kind.fields.forEach(function (f) {
      let value = item ? item[f.key] : undefined;
      if (copy && f.key === 'name') value = String(value).slice(0, 72) + ' (copia)';
      els.itemFields.appendChild(f.type === 'links' ? linkField(f) : fieldNode(f, value));
    });
    renderLinks();
    updateLogoPreview();
    // Una copia nace "con cambios": cerrarla sin guardar debe avisar igual
    // que un formulario tocado.
    formSnapshot = copy ? '' : snapshot();

    // Puede estar ya abierto: al saltar a un elemento enlazado se reutiliza.
    if (!els.itemModal.open) {
      if (typeof els.itemModal.showModal === 'function') els.itemModal.showModal();
      else els.itemModal.setAttribute('open', '');
    }
    els.itemFields.scrollTop = 0;
    // Al crear o duplicar, directo al nombre. Al editar no: en el móvil
    // sacaría el teclado encima de lo que quieres leer.
    if (!editing) {
      els.itemForm.elements.name.focus();
      if (copy) els.itemForm.elements.name.select();
    }
  }

  function closeForm() {
    if (els.itemModal.open) {
      if (typeof els.itemModal.close === 'function') els.itemModal.close();
      else els.itemModal.removeAttribute('open');
    }
    formKind = null;
    formId = null;
    formLinks = [];
  }

  function formState() {
    return { kind: formKind, id: formId };
  }

  function showFormError(text, input) {
    els.itemError.textContent = text;
    els.itemError.hidden = false;
    if (input) input.focus();
  }

  /** Lee el formulario. Devuelve { kind, data } o null si hay un error (ya enseñado). */
  function readForm() {
    const kind = U.kindById(formKind);
    if (!kind) return null;     // enviado con el formulario ya cerrado
    const form = els.itemForm.elements;
    const data = { id: formId };

    for (let i = 0; i < kind.fields.length; i++) {
      const f = kind.fields[i];
      if (f.type === 'links') { data.links = formLinks.slice(); continue; }
      const input = form[f.key];
      if (!input) continue;

      if (f.type === 'check') {
        data[f.key] = input.checked;
      } else if (f.type === 'money') {
        const n = U.parseMoney(input.value);
        if (isNaN(n)) {
          showFormError('«' + f.label + '» no es ' + (f.unit ? 'un número válido. Ejemplo: 15 o 12,5' : 'un importe válido. Ejemplo: 9,99'), input);
          return null;
        }
        data[f.key] = n;
      } else {
        data[f.key] = input.value;
      }

      if (f.required && !String(input.value).trim()) {
        showFormError('Falta «' + f.label + '».', input);
        return null;
      }
    }

    els.itemError.hidden = true;
    return { kind: formKind, data: data };
  }

  /* ── Importar desde Excel ─────────────────────────────────── */

  function openImport() {
    els.importResult.hidden = true;
    els.importResult.textContent = '';
    if (!els.importModal.open) {
      if (typeof els.importModal.showModal === 'function') els.importModal.showModal();
      else els.importModal.setAttribute('open', '');
    }
    els.importText.focus();
  }

  function closeImport() {
    if (!els.importModal.open) return;
    if (typeof els.importModal.close === 'function') els.importModal.close();
    else els.importModal.removeAttribute('open');
  }

  /** Mensaje bajo el cuadro de texto: lo que se ha leído o por qué no. */
  function importResult(text, isError) {
    els.importResult.textContent = text;
    els.importResult.classList.toggle('import-result--error', !!isError);
    els.importResult.hidden = !text;
  }

  /* ── Ajustes ──────────────────────────────────────────────── */

  function renderSettings(today) {
    const s = S.getSettings();
    els.setTheme.value = s.theme;
    els.setDensity.value = s.density;
    els.setTileSize.value = s.homeMenu === 'inventario' ? 'inventario' : s.tileSize;
    els.setDiscreet.value = s.discreet;
    els.setContrast.value = s.contrast;
    els.setFillBar.checked = s.fillBar;
    renderDockPicks(s.dock);
    renderDock();
    els.setTodayStrip.checked = s.todayStrip;
    els.setMosaic.checked = s.mosaicOn;
    els.setBackup.value = String(s.backupDays);

    if (!s.lastExport) {
      els.backupStatus.textContent = 'Aún no has exportado ninguna copia.';
    } else {
      els.backupStatus.textContent = 'Última copia: ' + U.formatDate(s.lastExport) +
        ' (' + relative(today, s.lastExport) + ').';
    }
    renderFolds(s, today);

    // Compartir a Drive solo tiene sentido en pantallas táctiles: en el
    // ordenador el menú de compartir no ofrece Drive, y se descarga.
    const touch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    els.btnShareJson.hidden = !touch;
    els.btnExportJson.classList.toggle('btn--primary', !touch);

    // Colores de acento: una muestra por color, con el del tema actual.
    els.setAccent.textContent = '';
    U.ACCENTS.forEach(function (a) {
      const on = a.id === s.accent;
      els.setAccent.appendChild(el('button', {
        type: 'button', class: 'swatch', 'aria-pressed': on ? 'true' : 'false',
        'aria-label': a.name, title: a.name, 'data-accent': a.id,
        '--swatch': (resolveTheme(s.theme) === 'light' ? a.light : a.dark)[0]
      }));
    });

    renderLayout(els.layoutSections, 'homeSections', U.KINDS.map(function (k) { return { id: k.id, name: k.icon + ' ' + k.name }; }));
    renderLayout(els.layoutCards, 'homeCards', U.HOME_CARDS);

    // Contraseña
    const enc = S.isEncrypted();
    if (!S.cryptoAvailable()) {
      els.pwStatus.textContent = 'Este navegador no puede cifrar (hace falta abrir la app desde https o con doble clic en Chrome o Edge).';
    } else {
      els.pwStatus.textContent = enc
        ? '🔒 Tus datos se guardan cifrados. Al abrir la app se pide la contraseña, y las copias que exportes también van cifradas.'
        : 'Sin contraseña: cualquiera que abra este navegador puede ver tus datos. Con contraseña se guardan cifrados (AES-256).';
    }
    els.btnPwSet.hidden = enc || !S.cryptoAvailable();
    els.btnPwChange.hidden = !enc;
    els.btnPwRemove.hidden = !enc;

    els.privacyNote.textContent = enc
      ? '🔒 Tus datos van cifrados con tu contraseña. Aun así, no apuntes aquí contraseñas ni números de tarjeta: para eso, un gestor de contraseñas.'
      : '🔒 Aquí no se guardan contraseñas ni números de tarjeta: sin contraseña, los datos del navegador no van cifrados. Para eso, un gestor de contraseñas.';

    // Copias de rescate: lo que no se pudo abrir y no se debe perder.
    const rescues = S.getRescues();
    els.rescueCard.hidden = !rescues.length;
    els.rescueList.textContent = '';
    rescues.forEach(function (r, i) {
      const what = r.kind === 'locked' ? '🔒 Datos cifrados de «He olvidado la contraseña»' : '⚠️ Datos que llegaron dañados';
      els.rescueList.appendChild(el('li', { class: 'layout__row rescue' }, [
        el('span', { class: 'layout__name', text: what + (r.date ? ' · ' + U.formatDate(r.date) : '') }),
        el('button', { type: 'button', class: 'btn', 'data-rescue-download': String(i), text: 'Descargar' }),
        el('button', { type: 'button', class: 'btn btn--ghost-danger', 'data-rescue-delete': String(i), text: 'Borrar' })
      ]));
    });

    // Al reordenar o marcar en Ajustes → Resumen se repinta la lista: el
    // foco vuelve al mismo control (o al de al lado, si quedó desactivado).
    if (pendingFocus) {
      const target = pendingFocus.map(function (sel) { return document.querySelector(sel); })
        .filter(function (n) { return n && !n.disabled; })[0];
      if (target) target.focus();
      pendingFocus = null;
    }
  }

  let pendingFocus = null;

  /** Selectores por orden de preferencia, para el próximo renderSettings. */
  function focusAfterRender(selectors) {
    pendingFocus = selectors;
  }

  /** Una lista de Ajustes → Resumen: nombre, Mostrar y ↑ ↓. */
  function renderLayout(listEl, list, catalog) {
    const layout = S.getSettings()[list];
    listEl.textContent = '';
    listEl.dataset.layout = list;
    layout.order.forEach(function (id, i) {
      const item = U.byId(catalog, id);
      if (!item) return;
      const shown = layout.hidden.indexOf(id) < 0;
      const key = list + ':' + id;
      listEl.appendChild(el('li', { class: 'layout__row' + (shown ? '' : ' layout__row--off'), 'data-id': id }, [
        el('span', { class: 'layout__drag', 'aria-hidden': 'true', title: 'Arrastra para ordenar', text: '⠿' }),
        el('label', { class: 'layout__name' }, [
          el('input', { type: 'checkbox', 'data-layout-toggle': key, checked: shown }),
          el('span', { text: item.name })
        ]),
        el('button', { type: 'button', class: 'icon-btn layout__move', 'data-layout-move': key + ':-1',
                       'aria-label': 'Subir ' + item.name, disabled: i === 0, text: '↑' }),
        el('button', { type: 'button', class: 'icon-btn layout__move', 'data-layout-move': key + ':1',
                       'aria-label': 'Bajar ' + item.name, disabled: i === layout.order.length - 1, text: '↓' })
      ]));
    });
  }

  /* ── Contraseña ───────────────────────────────────────────
     Un diálogo para cuatro casos. Cada modo dice qué campos enseña y qué
     pone en los textos; app.js comprueba y guarda. ─────────── */

  const PW_MODES = {
    set: { title: 'Poner contraseña', submit: 'Cifrar mis datos', current: false, fresh: true,
           intro: 'Tus datos se guardarán cifrados y la app pedirá esta contraseña al abrirse. ' +
                  'Si la olvidas, NO hay forma de recuperarlos: apúntala en tu gestor de contraseñas.' },
    change: { title: 'Cambiar contraseña', submit: 'Cambiar', current: true, fresh: true,
              intro: 'Escribe la actual y la nueva. Las copias que exportaste antes siguen abriéndose con la contraseña de entonces.' },
    remove: { title: 'Quitar contraseña', submit: 'Quitar y guardar sin cifrar', current: true, fresh: false,
              intro: 'Tus datos volverán a guardarse sin cifrar en este navegador.' },
    backup: { title: 'Copia cifrada', submit: 'Abrir copia', current: true, fresh: false, currentLabel: 'Contraseña de la copia',
              intro: 'Esta copia está cifrada. Escribe la contraseña que tenía la app cuando la exportaste.' }
  };

  let pwMode = null;

  function openPassword(mode) {
    const m = PW_MODES[mode];
    pwMode = mode;
    els.pwTitle.textContent = m.title;
    els.pwIntro.textContent = m.intro;
    els.btnPwSubmit.textContent = m.submit;
    els.pwCurrentLabel.textContent = m.currentLabel || 'Contraseña actual';
    els.pwCurrentField.hidden = !m.current;
    els.pwNewField.hidden = !m.fresh;
    els.pwRepeatField.hidden = !m.fresh;
    els.pwCurrent.value = '';
    els.pwNew.value = '';
    els.pwRepeat.value = '';
    passwordError('');
    passwordBusy(false);
    if (!els.pwModal.open) {
      if (typeof els.pwModal.showModal === 'function') els.pwModal.showModal();
      else els.pwModal.setAttribute('open', '');
    }
    (m.current ? els.pwCurrent : els.pwNew).focus();
  }

  function closePassword() {
    // Las contraseñas no se quedan en el DOM al cerrar.
    els.pwCurrent.value = '';
    els.pwNew.value = '';
    els.pwRepeat.value = '';
    pwMode = null;
    if (!els.pwModal.open) return;
    if (typeof els.pwModal.close === 'function') els.pwModal.close();
    else els.pwModal.removeAttribute('open');
  }

  function passwordForm() {
    return { mode: pwMode, current: els.pwCurrent.value, fresh: els.pwNew.value, repeat: els.pwRepeat.value };
  }

  function passwordError(text) {
    els.pwError.textContent = text;
    els.pwError.hidden = !text;
  }

  let pwBusy = false;

  /**
   * Derivar la clave tarda un segundo: el botón lo dice para que no se
   * pulse dos veces, y mientras tanto no se puede cerrar el diálogo (si
   * se cerrara, la operación se aplicaría igual sin que lo vieras).
   */
  function passwordBusy(busy) {
    pwBusy = busy;
    els.btnPwSubmit.disabled = busy;
    els.btnPwCancel.disabled = busy;
    els.btnPwClose.disabled = busy;
    if (busy) els.btnPwSubmit.textContent = 'Un momento…';
    else if (pwMode) els.btnPwSubmit.textContent = PW_MODES[pwMode].submit;
  }

  function isPasswordBusy() { return pwBusy; }

  /* ── Candado ──────────────────────────────────────────────── */

  /**
   * `canUnlock` false (navegador sin Web Crypto): solo el mensaje y
   * "He olvidado la contraseña"; escribirla no serviría de nada.
   */
  function showLock(message, canUnlock) {
    els.lockScreen.hidden = false;
    // Lo de detrás del candado, fuera del alcance del tabulador y del lector de pantalla.
    if (els.appShell) els.appShell.inert = true;
    els.lockInput.value = '';
    els.lockInput.hidden = canUnlock === false;
    els.lockSubmit.hidden = canUnlock === false;
    lockMessage(message || '');
    lockBusy(false);
    if (canUnlock !== false) els.lockInput.focus();
  }

  function hideLock() {
    els.lockInput.value = '';
    els.lockScreen.hidden = true;
    if (els.appShell) els.appShell.inert = false;
  }

  function lockMessage(text) {
    els.lockError.textContent = text;
    els.lockError.hidden = !text;
    if (text) {
      // Un temblor corto: se ve que algo falló sin tener que leer.
      els.lockForm.classList.remove('lock__box--shake');
      void els.lockForm.offsetWidth;
      els.lockForm.classList.add('lock__box--shake');
    }
  }

  function lockBusy(busy) {
    els.lockSubmit.disabled = busy;
    els.lockInput.disabled = busy;
    // "He olvidado" en mitad de un desbloqueo arrancaría la app dos veces.
    els.btnLockForgot.disabled = busy;
    els.lockSubmit.textContent = busy ? 'Abriendo…' : 'Abrir';
  }

  /* ── Versión, espacio y protección ────────────────────────
     Receta de Version-y-espacio.md: qué versión guarda la caché
     offline, cuánto ocupa todo, cuánto queda de los 5 MB y si el
     navegador puede borrar los datos. ────────────────────────── */

  /** 1234 → "1,2 KB"; por debajo de 10 KB con un decimal. */
  function formatKB(bytes) {
    const kb = bytes / 1024;
    return kb.toLocaleString('es-ES', { maximumFractionDigits: kb < 10 ? 1 : 0 }) + ' KB';
  }

  function cacheBytes(name) {
    return caches.open(name).then(function (cache) {
      return cache.keys().then(function (reqs) {
        return Promise.all(reqs.map(function (req) {
          return cache.match(req)
            .then(function (res) { return res ? res.blob() : null; })
            .then(function (b) { return b ? b.size : 0; });
        }));
      });
    }).then(function (sizes) { return sizes.reduce(function (a, b) { return a + b; }, 0); });
  }

  function setBuildHint(text) {
    els.buildHint.textContent = text;
    els.buildHint.hidden = !text;
  }

  function renderQuota(use) {
    const pct = (use.mine + use.others) / use.max * 100;
    let text = 'Datos: ' + formatKB(use.mine) + ' de ' + formatKB(use.max) + ' máx.';
    if (use.others >= 1024) text += ' · otras apps: ' + formatKB(use.others);
    if (pct >= 1) text += ' (' + Math.round(pct) + ' %)';

    els.buildQuota.textContent = text;
    els.buildQuota.dataset.state = pct >= 90 ? 'full' : pct >= 70 ? 'high' : 'ok';
    els.buildQuota.title = 'El navegador guarda hasta 5 MB por sitio, a repartir con tus otras apps de GitHub Pages.';
  }

  /** Solo pinta el estado; pedir la protección es cosa de app.js. */
  function renderPersist() {
    if (!navigator.storage || !navigator.storage.persisted) { els.buildPersist.hidden = true; return; }

    navigator.storage.persisted().then(function (yes) {
      els.buildPersist.hidden = false;
      els.buildPersist.dataset.state = yes ? 'ok' : 'risk';
      els.buildPersist.textContent = yes ? '🔒 Protegidos: el navegador no los borrará'
                                         : '⚠️ Sin proteger: el navegador podría borrarlos';
      els.buildPersist.title = yes
        ? 'El navegador los trata como persistentes: no los borra aunque le falte espacio.'
        : 'Si le falta espacio (o, en Safari, tras días sin abrirla) podría borrarlos. ' +
          'Instalar la app y usarla a menudo suele bastar para que los proteja. Exporta copias.';
    }).catch(function () { els.buildPersist.hidden = true; });
  }

  function renderBuildInfo() {
    const use = S.storageUse();
    const data = use.mine;
    const prefix = U.CACHE_PREFIX;
    renderQuota(use);
    renderPersist();

    // La fecha solo se pone si la versión guardada es la del código: de una
    // versión vieja no la conocemos.
    function line(version, appBytes) {
      return 'v' + version + (version === U.version ? ' · ' + U.buildDate() : '') +
             ' · ' + formatKB(appBytes + data);
    }

    setBuildHint('');
    els.buildCache.dataset.state = 'plain';
    els.buildCache.title = '';

    // Se mira el protocolo y no isSecureContext: file:// cuenta como contexto
    // seguro, pero su CacheStorage no se puede leer.
    if (location.protocol === 'file:' || !window.caches) {
      els.buildCache.textContent = line(U.version, 0);
      els.buildCache.title = 'Sin caché offline: solo cuentan tus datos';
      return;
    }

    const expected = prefix + U.version;
    els.buildCache.textContent = 'Comprobando…';

    caches.keys().then(function (keys) {
      // Solo las cachés de esta app: el almacén es de todo alexlobar.github.io.
      const mine = keys.filter(function (k) { return k.indexOf(prefix) === 0; });

      if (!mine.length) {
        els.buildCache.textContent = line(U.version, 0);
        setBuildHint('Todavía no se ha guardado una copia offline.');
        return null;
      }

      // Justo al actualizar pueden convivir dos: se enseña la nueva y se suman ambas.
      const stale = mine.indexOf(expected) < 0;
      const name = stale ? mine[mine.length - 1] : expected;

      return Promise.all(mine.map(cacheBytes)).then(function (sizes) {
        const app = sizes.reduce(function (a, b) { return a + b; }, 0);
        els.buildCache.textContent = line(name.replace(prefix, ''), app);
        els.buildCache.title = 'App ' + formatKB(app) + ' + datos ' + formatKB(data);
        els.buildCache.dataset.state = stale ? 'stale' : 'ok';
        if (stale) {
          setBuildHint('La copia offline no coincide con la v' + U.version +
                       '. Cierra la app del todo y ábrela otra vez para que se actualice.');
        }
      });
    }).catch(function () {
      els.buildCache.textContent = line(U.version, 0);
      els.buildCache.title = 'No se pudo leer la caché: solo cuentan tus datos';
    });
  }

  /* ── Ficha de emergencia ──────────────────────────────────
     Lo que necesitas si pierdes el móvil (o lo que necesita quien te
     ayude), en tablas que se imprimen bien. Sin contraseñas: solo qué
     tienes, con qué correo y cómo se recupera. Lo archivado no sale. ── */

  function emTable(headers, rows) {
    return el('table', { class: 'em-table' }, [
      el('thead', null, [el('tr', null, headers.map(function (h) { return el('th', { scope: 'col', text: h }); }))]),
      el('tbody', null, rows.map(function (r) {
        return el('tr', null, r.map(function (c, i) {
          return el('td', { 'data-label': headers[i], text: c || '—' });
        }));
      }))
    ]);
  }

  function emSection(title, intro, headers, rows) {
    if (!rows.length) return null;
    return el('section', { class: 'em-section' }, [
      el('h2', { class: 'em-section__title', text: title }),
      intro ? el('p', { class: 'em-section__intro', text: intro }) : null,
      emTable(headers, rows)
    ]);
  }

  function renderEmergency(today) {
    const box = els.emergencyBody;
    const live = C.live(S.getState());
    const twofa = function (id) { return U.optionName(U.TWOFA, id) || '—'; };
    box.textContent = '';

    const parts = [];

    parts.push(emSection('✉️ Tus correos',
      'Lo primero que hay que recuperar: con el correo se recupera casi todo lo demás.',
      ['Correo', 'Verificación', 'Cómo recuperarlo', 'Dependen de él'],
      C.emails(S.getState()).map(function (m) {
        return [m.email, m.self ? twofa(m.self.twofa) : 'Sin apuntar',
                m.self ? m.self.recovery : '', String(m.deps.length)];
      })));

    parts.push(emSection('🔑 Cuentas importantes', 'Las que marcaste como «Importante».',
      ['Servicio', 'Usuario', 'Verificación', 'Cómo recuperarla'],
      live.accounts.filter(function (a) { return a.important && a.status !== 'borrada'; }).sort(byName)
        .map(function (a) { return [a.name, a.user, twofa(a.twofa), a.recovery]; })));

    parts.push(emSection('💻 Dispositivos',
      'El número de serie es lo que piden para denunciar un robo o bloquear un equipo.',
      ['Dispositivo', 'Modelo', 'Nº de serie', 'Dónde está'],
      live.devices.filter(function (d) { return d.status !== 'vendido' && d.status !== 'roto'; }).sort(byName)
        .map(function (d) { return [d.name, d.model, d.serial, d.location]; })));

    parts.push(emSection('🪪 Documentos', 'Dónde están y cuándo caducan (sin números).',
      ['Documento', 'De quién', 'Caduca', 'Dónde está'],
      live.docs.slice().sort(byName).map(function (x) {
        return [x.name, x.owner, x.expires ? U.formatDate(x.expires) : '', x.where];
      })));

    parts.push(emSection('💳 Lo que se cobra',
      'Si te roban la tarjeta o el móvil: qué se paga y con qué, para cambiarlo o darlo de baja.',
      ['Servicio', 'Importe', 'Se paga con', 'Dónde darla de baja'],
      live.subs.filter(function (s) { return s.active; }).sort(byName).map(function (s) {
        const p = U.periodById(s.period) || U.PERIODS[0];
        const mine = C.myAmount(s);
        const trial = C.inTrial(s, today) ? ' (gratis hasta el ' + U.formatDate(s.trialEnd) + ')' : '';
        return [s.name, (mine ? U.money(mine) + ' / ' + p.short : '') + trial, s.payment,
                s.cancelUrl ? U.shortUrl(s.cancelUrl) : ''];
      })));

    parts.push(emSection('💾 Copias de seguridad', 'Dónde están tus fotos, chats y documentos.',
      ['Qué', 'Dónde está', 'Última vez'],
      live.copies.slice().sort(byName).map(function (c) {
        return [c.name, c.where, c.lastDate ? U.formatDate(c.lastDate) : 'Nunca'];
      })));

    parts.push(emSection('🎟️ Licencias', 'Para reinstalar: dónde encontrar cada clave.',
      ['Programa', 'Dónde está la clave', 'Cuenta'],
      live.licenses.slice().sort(byName).map(function (l) { return [l.name, l.keyWhere, l.account]; })));

    const filled = parts.filter(Boolean);
    box.appendChild(el('div', { class: 'em-head' }, [
      el('p', { class: 'em-head__title', text: 'Vida digital · ficha de emergencia' }),
      el('p', { class: 'em-head__date', text: 'Hecha el ' +
        new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }).format(U.fromKey(today)) +
        '. Si cambias algo importante, vuelve a imprimirla.' })
    ]));
    if (!filled.length) {
      box.appendChild(el('p', { class: 'list__none',
        text: 'Aún no hay nada que poner: apunta tus cuentas (marca las importantes), correos y dispositivos.' }));
    }
    filled.forEach(function (s) { box.appendChild(s); });
    box.appendChild(el('p', { class: 'em-foot',
      text: '🔒 No contiene contraseñas, pero sí qué cuentas tienes y cómo se recuperan: guárdala como un documento importante, no a la vista.' }));
  }

  function emHead(title, today) {
    return el('div', { class: 'em-head' }, [
      el('p', { class: 'em-head__title', text: title }),
      el('p', { class: 'em-head__date', text: 'Hecha el ' +
        new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }).format(U.fromKey(today)) + '.' })
    ]);
  }

  /* ── ¿Y si pierdo el móvil? ───────────────────────────────
     Los pasos en orden (con casillas para ir marcando, que no se
     guardan: es para el momento) y qué cuentas dependen del teléfono. ── */

  function renderLost(today) {
    const box = els.lostBody;
    const r = C.phoneRisk(S.getState());
    const names = function (list) { return list.map(function (a) { return a.name; }).join(', '); };
    const link = function (text, href) { return el('a', { href: href, target: '_blank', rel: 'noopener noreferrer', text: text }); };
    box.textContent = '';
    box.appendChild(emHead('Vida digital · si pierdo el móvil', today));

    const steps = [
      { title: 'Localiza, bloquea o borra el móvil', text: 'Desde otro dispositivo o un ordenador: ',
        links: [['Encontrar mi dispositivo (Android)', 'https://www.google.com/android/find'], ['Buscar (iPhone)', 'https://www.icloud.com/find']] },
      { title: 'Llama a tu operador', text: 'Bloquea la SIM y pide un duplicado: los SMS de verificación llegan a tu número, no al móvil.' +
        (r.sms.length ? ' Lo vas a necesitar para ' + r.sms.length + (r.sms.length === 1 ? ' cuenta.' : ' cuentas.') : '') },
      { title: 'Recupera tus correos', text: 'Con el correo se recupera casi todo lo demás.' +
        (r.mails.length ? ' Los tuyos: ' + r.mails.map(function (m) { return m.email; }).join(', ') + '.' : '') },
      r.banks.length ? { title: 'Avisa a tu banco', text: 'Bloquea tarjetas y el acceso desde ese móvil: ' + names(r.banks) + '.' } : null,
      r.app.length ? { title: 'Entra en las cuentas con app autenticadora', text: 'La app estaba en el móvil: usa los códigos de respaldo o la copia de la app (' + names(r.app) + ').' } : null,
      { title: 'Cierra la sesión del móvil perdido', text: 'En la seguridad de cada cuenta importante: «cerrar sesión en otros dispositivos» y cambia la contraseña de las críticas.' },
      { title: 'Denuncia', text: r.phones.some(function (p) { return p.serial; })
        ? 'Con el número de serie o el IMEI: ' + r.phones.filter(function (p) { return p.serial; }).map(function (p) { return p.name + ' ' + p.serial; }).join(', ') + '.'
        : 'Con el IMEI: está en la caja o en la factura (apúntalo en el dispositivo, campo Número de serie).' }
    ].filter(Boolean);

    box.appendChild(el('section', { class: 'em-section' }, [
      el('h2', { class: 'em-section__title', text: '📋 Qué hacer, en orden' }),
      el('ol', { class: 'lost-steps' }, steps.map(function (s) {
        return el('li', null, [el('label', { class: 'lost-step' }, [
          el('input', { type: 'checkbox', class: 'no-print' }),
          el('span', { class: 'lost-step__body' }, [
            el('strong', { text: s.title }),
            el('span', { class: 'lost-step__text' }, [s.text].concat((s.links || []).reduce(function (acc, l, i) {
              return acc.concat(i ? [' · '] : [], [link(l[0], l[1])]);
            }, [])))
          ])
        ])]);
      }))
    ]));

    const rec = function (a) { return a.recovery || '⚠️ Sin apuntar'; };
    [
      emSection('📩 Dependen de tu número (SMS)', 'Se recuperan con el duplicado de la SIM.',
        ['Cuenta', 'Usuario', 'Cómo recuperarla'], r.sms.map(function (a) { return [a.name + (a.important ? ' ★' : ''), a.user, rec(a)]; })),
      emSection('🔐 Dependen de la app autenticadora', 'Sin el móvil hacen falta los códigos de respaldo: apunta dónde están.',
        ['Cuenta', 'Usuario', 'Códigos o recuperación'], r.app.map(function (a) { return [a.name + (a.important ? ' ★' : ''), a.user, rec(a)]; })),
      emSection('📱 Se recuperan por el móvil', 'Su recuperación pasa por tu teléfono o tu número.',
        ['Cuenta', 'Usuario', 'Cómo recuperarla'], r.recovery.map(function (a) { return [a.name, a.user, a.recovery]; })),
      emSection('🔑 Tu app autenticadora', 'Lo que hay que pasar para no perderla.',
        ['App', 'Qué hay que pasar'], r.authApps.map(function (a) { return [a.name, a.transfer]; }))
    ].filter(Boolean).forEach(function (s) { box.appendChild(s); });

    // Lo que conviene arreglar ya, antes de necesitarlo.
    const gaps = r.sms.concat(r.app).filter(function (a) { return !a.recovery; });
    if (gaps.length) {
      box.appendChild(el('section', { class: 'em-section lost-gaps no-print' }, [
        el('h2', { class: 'em-section__title', text: '⚠️ Arréglalo antes de necesitarlo' }),
        el('p', { class: 'em-section__intro', text: gaps.length === 1
          ? 'Esta cuenta depende del móvil y no tiene apuntado cómo recuperarla. Tócala para completarla:'
          : 'Estas cuentas dependen del móvil y no tienen apuntado cómo recuperarlas. Toca una para completarla:' }),
        el('div', { class: 'detail__chips' }, gaps.map(function (a) {
          return el('button', { type: 'button', class: 'link-chip', 'data-detail-kind': 'accounts', 'data-detail-id': a.id },
                    [logoEl(a, 'xs'), el('span', { text: a.name })]);
        }))
      ]));
    }
    if (!r.sms.length && !r.app.length && !r.recovery.length) {
      box.appendChild(el('p', { class: 'list__none',
        text: 'Ninguna cuenta apuntada depende del móvil (verificación por SMS o app, o recuperación por teléfono).' }));
    }
  }

  /* ── Legado digital ───────────────────────────────────────
     Qué hacer con cada cuenta (campo «Si me pasa algo»), lo que se
     cobra y hay que dar de baja, los dominios, dónde están las fotos y
     los equipos. Para tu persona de confianza; sin contraseñas. ── */

  const LEGACY_ORDER = ['descargar', 'pasar', 'conservar', 'cerrar'];

  function renderLegacy(today) {
    const s = S.getSettings();
    // No se pisa lo que estás escribiendo.
    if (document.activeElement !== els.legacyContact) els.legacyContact.value = s.legacyContact;
    if (document.activeElement !== els.legacyNote) els.legacyNote.value = s.legacyNote;

    const box = els.legacyBody;
    const live = C.live(S.getState());
    box.textContent = '';
    box.appendChild(emHead('Vida digital · legado digital', today));
    box.appendChild(el('p', { class: 'em-section__intro legacy-intro',
      text: 'Qué hacer con mis cuentas y servicios digitales si un día no puedo ocuparme yo. No hay contraseñas: ' +
            'para entrar hará falta mi gestor de contraseñas o la recuperación de cada servicio.' }));
    if (s.legacyContact || s.legacyNote) {
      box.appendChild(el('section', { class: 'em-section' }, [
        s.legacyContact ? el('p', null, [el('strong', { text: 'Persona de confianza: ' }), s.legacyContact]) : null,
        s.legacyNote ? el('p', { class: 'detail__notes', text: s.legacyNote }) : null
      ]));
    }

    const alive = live.accounts.filter(function (a) { return a.status !== 'borrada'; });
    const decided = alive.filter(function (a) { return a.legacy; }).sort(function (a, b) {
      return (LEGACY_ORDER.indexOf(a.legacy) - LEGACY_ORDER.indexOf(b.legacy)) || byName(a, b);
    });
    const p = function (list) { return list.slice().sort(byName); };

    [
      emSection('🔑 Cuentas', 'Qué hacer con cada una.', ['Cuenta', 'Usuario', 'Qué hacer', 'Instrucciones'],
        decided.map(function (a) { return [a.name, a.user, U.optionName(U.LEGACY, a.legacy), a.legacyNote]; })),
      emSection('💳 Lo que se cobra', 'Darlo de baja o pasarlo a otra persona; si no, se seguirá cobrando.',
        ['Servicio', 'Importe', 'Se paga con', 'Dónde darla de baja'],
        p(live.subs.filter(function (x) { return x.active; })).map(function (x) {
          const per = U.periodById(x.period) || U.PERIODS[0];
          const mine = C.myAmount(x);
          return [x.name, mine ? U.money(mine) + ' / ' + per.short : '', x.payment, x.cancelUrl ? U.shortUrl(x.cancelUrl) : ''];
        })),
      emSection('🌐 Dominios y webs', 'Si no se renuevan, caducan y se pierden.', ['Nombre', 'Proveedor', 'Caduca', 'Se renueva sola'],
        p(live.webs).map(function (w) { return [w.name, w.provider, w.expires ? U.formatDate(C.nextExpiry(w, today)) : '', w.autoRenew ? 'Sí' : 'No']; })),
      emSection('📷 Fotos, documentos y copias', 'Dónde están los recuerdos y los papeles.', ['Qué', 'Dónde está'],
        p(live.copies).map(function (c) { return [c.name, c.where]; })),
      emSection('💻 Dispositivos', 'Dónde están y qué llevan.', ['Dispositivo', 'Dónde está', 'Accesorios'],
        p(live.devices.filter(function (d) { return d.status !== 'vendido' && d.status !== 'roto'; }))
          .map(function (d) { return [d.name, d.location, d.accessories]; }))
    ].filter(Boolean).forEach(function (sec) { box.appendChild(sec); });

    const pending = alive.filter(function (a) { return !a.legacy; }).sort(byName);
    if (pending.length) {
      box.appendChild(el('section', { class: 'em-section' }, [
        el('h2', { class: 'em-section__title', text: '❔ Sin instrucciones' }),
        el('p', { class: 'em-section__intro', text: (pending.length === 1 ? 'Esta cuenta no tiene' : 'Estas cuentas no tienen') +
          ' nada decidido. Decídelo en cada una (campo «Si me pasa algo»):' }),
        el('div', { class: 'detail__chips' }, pending.map(function (a) {
          return el('button', { type: 'button', class: 'link-chip', 'data-detail-kind': 'accounts', 'data-detail-id': a.id },
                    [logoEl(a, 'xs'), el('span', { text: a.name })]);
        }))
      ]));
    }
    box.appendChild(el('p', { class: 'em-foot',
      text: '🔒 Sin contraseñas. Guárdala con tus documentos importantes y dile a tu persona de confianza dónde está.' }));
  }

  /* ── Cambio de correo ─────────────────────────────────────
     Eliges el correo antiguo y escribes el nuevo; cada cosa que usa el
     antiguo tiene «✓ Pasada», que cambia el email en ese elemento. La
     cuenta del propio correo antiguo va aparte: esa no se «pasa». ── */

  function renderEmailMove(today) {
    const state = S.getState();
    const mv = S.getSettings().emailMove;
    const mails = C.emails(state);
    const options = [''].concat(mails.map(function (m) { return m.email; }));
    if (mv.from && options.indexOf(mv.from) < 0) options.push(mv.from);
    els.moveFrom.textContent = '';
    options.forEach(function (e) { els.moveFrom.appendChild(el('option', { value: e, text: e || 'Elige el correo antiguo…' })); });
    els.moveFrom.value = mv.from;
    if (document.activeElement !== els.moveTo) els.moveTo.value = mv.to;

    const box = els.moveBody;
    box.textContent = '';
    if (!mv.from) {
      box.appendChild(el('p', { class: 'list__none', text: 'Elige el correo antiguo y verás todo lo que lo usa.' }));
      return;
    }
    const entry = mails.filter(function (m) { return m.email === mv.from; })[0];
    const self = entry && entry.self;
    const notSelf = function (u) { return !(self && u.kind === 'accounts' && u.item.id === self.id); };
    const pending = C.emailUsers(state, mv.from).filter(notSelf);
    const validTo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mv.to) && mv.to !== mv.from;
    const done = validTo ? C.emailUsers(state, mv.to).filter(function (u) {
      return !(u.kind === 'accounts' && (u.item.category === 'correo'));
    }) : [];
    const total = pending.length + done.length;
    const pct = total ? Math.round(done.length / total * 100) : 0;

    const card = el('article', { class: 'card migration' }, [
      el('p', { class: 'migration__line', text: !validTo
        ? (mv.to ? '⚠️ El correo nuevo no parece válido.' : 'Escribe el correo nuevo para ir marcando cada cosa como pasada.')
        : pending.length ? done.length + ' de ' + total + ' pasadas al correo nuevo · faltan ' + pending.length
        : '✅ Todo pasado a ' + mv.to + '.' }),
      el('span', { class: 'bar__track migration__track', role: 'progressbar', 'aria-label': 'Cosas pasadas al correo nuevo',
                   'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct) }, [
        el('span', { class: 'bar__fill', '--w': pct + '%' })
      ]),
      el('ul', { class: 'events' }, pending.map(function (u) {
        const kind = U.kindById(u.kind);
        return el('li', { class: 'event-row' }, [
          rowButton(u.kind, u.item, null, kind.icon + ' ' + kind.one + ' · ' + u.item[u.field], ''),
          el('button', { type: 'button', class: 'btn btn--small move-done', 'data-move-item': u.kind + ':' + u.item.id,
                         disabled: !validTo, title: validTo ? 'Cambia el email a ' + mv.to : 'Escribe antes el correo nuevo',
                         text: '✓ Pasada' })
        ]);
      }))
    ]);
    box.appendChild(card);

    if (self) {
      box.appendChild(el('p', { class: 'settings__note move-self' }, [
        'Queda la cuenta del propio correo antiguo, ',
        el('button', { type: 'button', class: 'link-btn', 'data-detail-kind': 'accounts', 'data-detail-id': self.id, text: self.name }),
        ': consérvala unos meses para recibir lo que aún llegue y, al final, decide si la cierras.'
      ]));
    }
    if (done.length) {
      box.appendChild(el('details', { class: 'card move-done-list' }, [
        el('summary', { text: 'Ya en el correo nuevo (' + done.length + ')' }),
        el('ul', { class: 'events' }, done.map(function (u) {
          return el('li', null, [rowButton(u.kind, u.item, null, u.item[u.field], '')]);
        }))
      ]));
    }
    box.appendChild(el('div', { class: 'btn-row' }, [
      el('button', { type: 'button', class: 'btn btn--ghost', 'data-move-reset': '', text: 'Terminar este cambio' })
    ]));
  }

  /* ── ¿Tienes cuenta en…? ──────────────────────────────────
     Servicios habituales (U.DISCOVER) por categoría. Lo que ya tienes
     apuntado sale marcado; «Sí» la apunta; «No» la quita de la lista. ── */

  let showSkipped = false;

  function discoverHas(d, accounts) {
    const name = U.plain(d.name);
    const domain = d.url ? U.plain(d.url.split('.')[0]) : '';
    return accounts.some(function (a) {
      const an = U.plain(a.name);
      return an === name || (domain.length > 2 && (an.indexOf(domain) >= 0 || U.plain(a.url || '').indexOf(domain) >= 0));
    });
  }

  function renderDiscover() {
    const skip = S.getSettings().discoverSkip;
    const accounts = S.getItems('accounts');
    const box = els.discoverBody;
    box.textContent = '';
    let have = 0;
    let skipped = 0;

    U.ACCOUNT_CATEGORIES.forEach(function (cat) {
      const rows = [];
      U.DISCOVER.forEach(function (d, i) {
        if (d.category !== cat.id) return;
        const has = discoverHas(d, accounts);
        const no = skip.indexOf(d.name) >= 0;
        if (has) have++;
        if (no) { skipped++; if (!showSkipped) return; }
        rows.push(el('li', { class: 'usage__row' + (has || no ? ' discover--done' : '') }, [
          logoEl({ name: d.name, url: d.url }, 'sm'),
          el('span', { class: 'usage__name', text: d.name }),
          has ? el('span', { class: 'badge badge--ok', text: '✓ Apuntada' })
          : no ? el('button', { type: 'button', class: 'usage__btn', 'data-discover-undo': String(i), text: 'Deshacer «No»' })
          : el('span', { class: 'usage__btns', role: 'group', 'aria-label': '¿Tienes cuenta en ' + d.name + '?' }, [
              el('button', { type: 'button', class: 'usage__btn usage__btn--si', 'data-discover-yes': String(i), text: 'Sí' }),
              el('button', { type: 'button', class: 'usage__btn usage__btn--no', 'data-discover-no': String(i), text: 'No' })
            ])
        ]));
      });
      if (!rows.length) return;
      box.appendChild(el('section', { class: 'group' }, [
        el('h2', { class: 'group__head' }, [el('span', { class: 'group__name', text: cat.icon + ' ' + cat.name })]),
        el('ul', { class: 'card usage discover' }, rows)
      ]));
    });

    const total = U.DISCOVER.length;
    els.discoverCount.textContent = (have + skipped) + ' de ' + total + ' revisados · ' + have + ' apuntadas. ' +
      'Toca «Sí» en las que tengas y se apuntan; luego completa su usuario y verificación.';
    if (skipped) {
      box.appendChild(el('div', { class: 'btn-row' }, [
        el('button', { type: 'button', class: 'btn btn--ghost', 'data-discover-toggle': '',
                       text: showSkipped ? 'Ocultar las que dijiste que no' : 'Ver las que dijiste que no (' + skipped + ')' })
      ]));
    }
  }

  function toggleSkipped() { showSkipped = !showSkipped; }

  /* ── Antes de un viaje ────────────────────────────────────
     Fechas de ida y vuelta; documentos que caducan antes de volver;
     lista para marcar de lo que llevas y las apps de viaje. Lo marcado
     se guarda (settings.trip.done) hasta «Empezar otro viaje». ── */

  function tripCheck(key, done, label, meta, tone, open) {
    const on = done.indexOf(key) >= 0;
    return el('li', { class: 'trip__row' + (on ? ' is-done' : '') + (tone ? ' trip__row--' + tone : '') }, [
      el('label', { class: 'trip__check' }, [
        el('input', { type: 'checkbox', 'data-trip-check': key, checked: on ? true : null }),
        el('span', { class: 'trip__text' }, [
          el('span', { class: 'trip__label', text: label }),
          meta ? el('span', { class: 'trip__meta', text: meta }) : null
        ])
      ]),
      open ? el('button', { type: 'button', class: 'trip__open', 'data-kind': open.kind, 'data-id': open.id,
                            'aria-label': 'Abrir ' + label, text: '›' }) : null
    ]);
  }

  function tripSection(title, intro, rows) {
    if (!rows.length) return null;
    return el('section', { class: 'card trip__section' }, [
      el('h2', { class: 'card__title', text: title }),
      intro ? el('p', { class: 'card__line', text: intro }) : null,
      el('ul', { class: 'trip__list' }, rows)
    ]);
  }

  /** Repinta una página con formularios sin perder el control que tenía el foco. */
  const FOCUS_KEYS = ['data-trip-check', 'data-trip-date', 'data-trip-abroad', 'data-map-where', 'data-map-note'];

  function keepFocus(box, paint) {
    const a = document.activeElement;
    const key = a && box.contains(a) ? FOCUS_KEYS.filter(function (n) { return a.hasAttribute(n); })[0] : null;
    const sel = key ? '[' + key + '="' + CSS.escape(a.getAttribute(key)) + '"]' : null;
    paint();
    const n = sel ? box.querySelector(sel) : null;
    if (n) n.focus({ preventScroll: true });
  }

  function renderTrip(today) {
    keepFocus(els.tripBody, function () { paintTrip(today); });
  }

  function renderDataMap(today) {
    keepFocus(els.datamapBody, function () { paintDataMap(today); });
  }

  function paintTrip(today) {
    const t = C.trip(S.getState(), today);
    const box = els.tripBody;
    const done = t.done;
    const put = function (node) { if (node) box.appendChild(node); };
    box.textContent = '';

    const dateInput = function (key, label, value) {
      return el('label', { class: 'field field--half' }, [
        el('span', { class: 'field__label', text: label }),
        el('input', { type: 'date', 'data-trip-date': key, value: value || null, min: key === 'to' ? (t.from || null) : null })
      ]);
    };
    const abroad = el('input', { type: 'checkbox', 'data-trip-abroad': '', checked: t.abroad ? true : null });
    box.appendChild(el('section', { class: 'card trip__dates' }, [
      el('div', { class: 'form-grid' }, [dateInput('from', 'Te vas el', t.from), dateInput('to', 'Vuelves el', t.to)]),
      el('label', { class: 'field field--check' }, [abroad, el('span', { text: 'Salgo de la Unión Europea (pide pasaporte)' })]),
      el('p', { class: 'card__line', text: !t.from ? 'Pon las fechas y la app mira si algún documento caduca antes de volver.'
        : t.days > 0 ? 'Te vas ' + (t.days === 1 ? 'mañana' : 'en ' + t.days + ' días') + '.'
        : t.days === 0 ? 'Te vas hoy. ¡Buen viaje!' : t.to && t.to >= today ? 'Estás de viaje.' : 'Este viaje ya pasó: empieza otro cuando quieras.' })
    ]));

    // Documentos: lo primero, que es lo que no tiene arreglo en el aeropuerto.
    const docRows = t.docs.filter(function (x) {
      return t.abroad || x.item.category !== 'pasaporte' || x.st.tone !== 'ok';
    }).map(function (x) {
      return tripCheck('doc:' + x.item.id, done, x.item.name + (x.item.owner ? ' (' + x.item.owner + ')' : ''), x.st.text, x.st.tone,
                       { kind: 'docs', id: x.item.id });
    });
    const bad = t.docs.filter(function (x) { return x.st.tone === 'danger'; }).length;
    box.appendChild(tripSection('Documentos',
      !t.docs.length ? '' : bad ? '⚠️ ' + (bad === 1 ? 'Uno caduca' : bad + ' caducan') + ' antes de volver: renuévalo ya, la cita tarda.'
        : 'Márcalos al meterlos en la maleta.', docRows) ||
      el('section', { class: 'card trip__section' }, [
        el('h2', { class: 'card__title', text: 'Documentos' }),
        el('p', { class: 'card__line', text: 'Apunta tu DNI y pasaporte en Documentos (solo la caducidad, sin el número) y aquí verás si te valen para el viaje.' }),
        el('button', { type: 'button', class: 'btn btn--small', 'data-view': 'docs', text: 'Ir a Documentos' })
      ]));

    // Dispositivos y sus accesorios.
    const devRows = [];
    t.devices.forEach(function (x) {
      devRows.push(tripCheck('dev:' + x.item.id, done, x.item.name, x.item.model || '', '', { kind: 'devices', id: x.item.id }));
      x.extras.forEach(function (a, i) {
        devRows.push(tripCheck('dev:' + x.item.id + ':' + i, done, '↳ ' + a.charAt(0).toUpperCase() + a.slice(1), '', 'sub'));
      });
    });
    put(tripSection('Lo que llevas', 'Tus dispositivos en uso y sus accesorios (los del campo «Accesorios»).', devRows));

    // Apps y cuentas de viaje.
    const appRows = t.apps.map(function (a) {
      return tripCheck('app:' + a.id, done, a.name, 'Abierta y con la sesión iniciada antes de salir', '', { kind: 'apps', id: a.id });
    }).concat(t.accounts.map(function (a) {
      return tripCheck('acc:' + a.id, done, a.name, a.user ? 'Usuario: ' + a.user : 'Cuenta de viajes', '', { kind: 'accounts', id: a.id });
    }));
    put(tripSection('Apps y cuentas de viaje', 'Las de categoría «Transporte y viajes».', appRows));

    // Lo de siempre.
    const s = S.getSettings();
    const extra = [
      tripCheck('x:copia', done, 'Haz una copia de esta app', s.lastExport ? 'Última ' + relative(today, s.lastExport) : 'Aún no has hecho ninguna'),
      tripCheck('x:mapas', done, 'Descarga los mapas sin conexión', 'Google Maps, Organic Maps…'),
      tripCheck('x:fotos', done, 'Libera espacio para las fotos', 'O comprueba que la copia de fotos está al día')
    ];
    if (t.abroad) {
      extra.push(tripCheck('x:roaming', done, 'Mira el roaming o compra una eSIM', 'Fuera de la UE el roaming se paga aparte'));
      extra.push(tripCheck('x:enchufe', done, 'Adaptador de enchufe', ''));
    }
    put(tripSection('Antes de salir', '', extra));

    const total = box.querySelectorAll('[data-trip-check]').length;
    const marked = box.querySelectorAll('[data-trip-check]:checked').length;
    box.insertBefore(el('p', { class: 'trip__progress', text: marked + ' de ' + total + ' marcados' }), box.children[1] || null);
    box.appendChild(el('div', { class: 'btn-row' }, [
      el('button', { type: 'button', class: 'btn btn--ghost', 'data-trip-reset': '', text: 'Empezar otro viaje' })
    ]));
  }

  /* ── Mapa de tus datos (página) ───────────────────────────
     Para cada tipo de dato: dónde está (lo eliges), una nota y las
     copias que lo cubren. Debajo, la frase de cómo está. ─────── */

  function paintDataMap(today) {
    const box = els.datamapBody;
    box.textContent = '';
    C.dataMap(S.getState(), today).forEach(function (x) {
      const select = el('select', { 'data-map-where': x.type.id, 'aria-label': 'Dónde están: ' + x.type.name },
        U.PLACES.map(function (p) { return el('option', { value: p.id, text: p.name }); }));
      select.value = x.where;
      const note = el('input', { type: 'text', maxlength: '80', 'data-map-note': x.type.id, value: x.note || null,
                                 placeholder: 'Dónde exactamente (opcional)', 'aria-label': 'Nota: ' + x.type.name });
      box.appendChild(el('section', { class: 'card datamap__card datamap__card--' + x.tone }, [
        el('div', { class: 'datamap__head' }, [
          el('span', { class: 'datamap__icon', 'aria-hidden': 'true' }, [icon(x.type.glyph)]),
          el('h2', { class: 'card__title', text: x.type.name })
        ]),
        el('p', { class: 'datamap__verdict', text: x.text }),
        el('div', { class: 'form-grid' }, [
          el('label', { class: 'field field--half' }, [el('span', { class: 'field__label', text: 'Dónde están' }), select]),
          el('label', { class: 'field field--half' }, [el('span', { class: 'field__label', text: 'Nota' }), note])
        ]),
        el('p', { class: 'field__hint', text: x.type.hint }),
        x.copies.length
          ? el('ul', { class: 'list' }, x.copies.map(function (c) {
              return el('li', null, [rowButton('copies', c.item, null, copyText(c.item, c.status, today),
                                               c.status.state === 'ok' ? '' : c.status.state === 'soon' ? 'warn' : 'danger')]);
            }))
          : el('p', { class: 'datamap__none' }, [
              'Ninguna copia la cubre. ',
              el('button', { type: 'button', class: 'link-btn', 'data-add': 'copies', text: 'Apuntar una copia' })
            ])
      ]));
    });
  }

  /* ── Limpieza de cuentas ──────────────────────────────────
     De una en una: «¿La sigues usando?». Sí → revisada (vuelve en un
     año). No → «Quiero borrarla». Saltar → al final de la cola. ── */

  const tidySkipped = [];

  function tidyNext(today) {
    const q = C.tidyQueue(S.getState(), today);
    return { queue: q, next: q.filter(function (a) { return tidySkipped.indexOf(a.id) < 0; })[0] || null };
  }

  function renderTidy(today) {
    const box = els.tidyBody;
    box.textContent = '';
    const t = tidyNext(today);
    const a = t.next;
    if (!a) {
      box.appendChild(el('section', { class: 'card tidy__done' }, [
        el('p', { class: 'tidy__big', text: t.queue.length ? 'Has saltado las que quedan.' : '✅ Todo repasado.' }),
        el('p', { class: 'card__line', text: t.queue.length
          ? 'Quedan ' + t.queue.length + ' sin contestar. Vuelve cuando quieras.'
          : 'Todas las cuentas no importantes se han revisado en el último año.' }),
        C.cleanup(S.getState()).pending.length
          ? el('button', { type: 'button', class: 'btn btn--primary', 'data-scroll-to': 'cleanupCard', text: 'Ver «Cuentas para borrar»' }) : null,
        t.queue.length ? el('button', { type: 'button', class: 'btn btn--ghost', 'data-tidy-restart': '', text: 'Volver a las saltadas' }) : null
      ]));
      return;
    }
    const d = describe('accounts', a, today);
    const touched = [a.reviewedAt, a.editedAt].filter(Boolean).sort().pop();
    box.appendChild(el('p', { class: 'tidy__progress', text: t.queue.length + (t.queue.length === 1 ? ' por repasar' : ' por repasar') }));
    box.appendChild(el('section', { class: 'card tidy__card' }, [
      el('div', { class: 'review__head' }, [logoEl(a), el('span', { class: 'review__name', text: a.name })]),
      d.meta.length ? el('p', { class: 'review__meta', text: d.meta.join(' · ') }) : null,
      el('p', { class: 'review__when', text: touched ? 'Revisada por última vez ' + relative(today, touched) : 'Nunca revisada desde que la apuntaste' }),
      el('p', { class: 'tidy__q', text: '¿La sigues usando?' }),
      el('div', { class: 'tidy__btns' }, [
        el('button', { type: 'button', class: 'btn btn--primary', 'data-tidy': 'si:' + a.id, text: 'Sí, la uso' }),
        el('button', { type: 'button', class: 'btn btn--danger', 'data-tidy': 'no:' + a.id, text: 'No: a borrar' }),
        el('button', { type: 'button', class: 'btn btn--ghost', 'data-tidy': 'skip:' + a.id, text: 'Saltar' })
      ])
    ]));
  }

  function tidySkip(id) { if (tidySkipped.indexOf(id) < 0) tidySkipped.push(id); }
  function tidyRestart() { tidySkipped.length = 0; }

  /* ── Cambios sin copia ────────────────────────────────────
     Un puntito en la cabecera con los cambios desde la última copia
     exportada. Tocarlo hace la copia. ───────────────────────── */

  function renderUnsaved() {
    const s = S.getSettings();
    const n = s.unsaved;
    const any = U.KINDS.some(function (k) { return S.getItems(k.id).length > 0; });
    els.btnUnsaved.hidden = !n || !any;
    if (els.btnUnsaved.hidden) return;
    els.btnUnsaved.querySelector('.unsaved__n').textContent = n > 99 ? '99+' : String(n);
    const text = n + (n === 1 ? ' cambio' : ' cambios') + ' desde tu última copia' +
                 (s.lastExport ? ' (' + U.formatDate(s.lastExport) + ')' : ' (aún no has hecho ninguna)') + '. Tocar para guardar una copia.';
    els.btnUnsaved.title = text;
    els.btnUnsaved.setAttribute('aria-label', text);
    els.btnUnsaved.classList.toggle('unsaved--many', n >= 20);
  }

  /* ── Barra inferior (móvil) ───────────────────────────────
     Resumen y los 4 accesos elegidos en Ajustes. Solo en pantallas
     estrechas (el CSS la quita en el ordenador). ─────────────── */

  const DOCK_EXTRA = { home: ['home', 'Resumen'], buscar: ['search', 'Buscar'], settings: ['settings', 'Ajustes'] };

  function dockTarget(id) {
    if (DOCK_EXTRA[id]) return { icon: DOCK_EXTRA[id][0], label: DOCK_EXTRA[id][1] };
    const k = U.kindById(id);
    return k ? { icon: k.id, label: k.nav } : null;
  }

  function renderDock() {
    if (!S.getState()) return;
    const d = S.getSettings().dock;
    els.dock.hidden = !d.on;
    document.documentElement.classList.toggle('has-dock', d.on);
    if (!d.on) return;
    els.dock.textContent = '';
    ['home'].concat(d.items.filter(Boolean)).forEach(function (id) {
      const t = dockTarget(id);
      if (!t) return;
      const attrs = { type: 'button', class: 'dock__btn', 'aria-current': currentView === id ? 'page' : null };
      if (id === 'buscar') attrs['data-dock-search'] = '';
      else attrs['data-view'] = id;
      els.dock.appendChild(el('button', attrs, [
        el('span', { class: 'dock__icon', 'aria-hidden': 'true' }, [icon(t.icon)]),
        el('span', { class: 'dock__label', text: t.label })
      ]));
    });
  }

  /** Ajustes → Apariencia: los cuatro desplegables de la barra. */
  function renderDockPicks(d) {
    els.setDock.value = d.on ? 'on' : 'off';
    els.dockPicks.hidden = !d.on;
    els.dockPicks.textContent = '';
    const options = [['', '— Vacío —'], ['buscar', 'Buscar'], ['settings', 'Ajustes']]
      .concat(U.KINDS.map(function (k) { return [k.id, k.name]; }));
    d.items.forEach(function (id, i) {
      const select = el('select', { 'data-dock-pick': String(i), 'aria-label': 'Acceso ' + (i + 1) + ' de la barra' },
        options.map(function (o) { return el('option', { value: o[0], text: o[1] }); }));
      select.value = id;
      els.dockPicks.appendChild(el('label', { class: 'row' }, [el('span', { text: 'Acceso ' + (i + 1) }), select]));
    });
  }

  /* ── Arrastrar para ordenar (Ajustes → Resumen) ───────────
     Se arrastra por el asa ⠿ (dedo o ratón); al soltar, app.js guarda
     el orden nuevo. Las flechas ↑ ↓ siguen para el teclado. ── */

  function initLayoutDrag() {
    let drag = null;
    document.addEventListener('pointerdown', function (e) {
      const handle = e.target.closest('.layout__drag');
      if (!handle) return;
      const row = handle.closest('.layout__row');
      e.preventDefault();
      drag = { row: row, list: row.parentNode, pid: e.pointerId, moved: false };
      row.classList.add('layout__row--drag');
      try { handle.setPointerCapture(e.pointerId); } catch (err) { /* sin captura también va */ }
    });
    document.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.pid) return;
      e.preventDefault();
      const rows = Array.prototype.filter.call(drag.list.children, function (r) { return r !== drag.row; });
      let before = null;
      for (let i = 0; i < rows.length; i++) {
        const b = rows[i].getBoundingClientRect();
        if (e.clientY < b.top + b.height / 2) { before = rows[i]; break; }
      }
      if (before !== drag.row.nextSibling) {
        drag.list.insertBefore(drag.row, before);
        drag.moved = true;
      }
    });
    const end = function (e) {
      if (!drag || e.pointerId !== drag.pid) return;
      const d = drag;
      drag = null;
      d.row.classList.remove('layout__row--drag');
      if (!d.moved) return;
      const order = Array.prototype.map.call(d.list.children, function (r) { return r.dataset.id; });
      document.dispatchEvent(new CustomEvent('vd:layout-order', { detail: { list: d.list.dataset.layout, order: order } }));
    };
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', end);
  }

  /* ── Ficha de detalle ─────────────────────────────────────
     Al tocar un elemento: cada campo con su etiqueta, en su propia
     fila, las notas enteras, botones para copiar (usuario, cuenta, nº
     de serie), lo enlazado y lo que falta por apuntar. Se pinta desde
     los mismos campos que el formulario (U.KINDS). ─────────── */

  let detailKind = null;
  let detailId = null;

  // Los datos que se copian a menudo: un toque y al portapapeles.
  const COPYABLE = ['user', 'account', 'serial', 'model'];
  const SKIP_DETAIL = ['name', 'category', 'logo', 'tags', 'links'];

  /** El valor de un campo listo para leer: { text, href, pre, copy, tone } o null si está vacío. */
  function detailValue(kindId, f, it, today) {
    const v = it[f.key];
    if (f.type === 'check') return { text: v ? 'Sí' : 'No' };
    if (v === null || v === undefined || v === '') return null;
    switch (f.type) {
      case 'select': return { text: U.optionName(f.options, v) || String(v) };
      case 'money': return { text: f.unit === 'años' && v === 1 ? '1 año' : f.unit ? U.formatNum(v) + ' ' + f.unit : U.money(v) };
      case 'url': return { text: U.shortUrl(v), href: U.safeUrl(v) };
      case 'textarea': return { text: v, pre: true };
      case 'date': {
        // El próximo cobro guardado puede ser de hace meses: se enseña el que toca.
        const key = kindId === 'subs' && f.key === 'nextDate' ? (C.nextCharge(it, today) || v) : v;
        const n = U.daysBetween(today, key);
        return { text: U.formatDate(key) + ' · ' + relative(today, key),
                 tone: f.key === 'trialEnd' && n >= 0 ? (n <= 2 ? 'danger' : n <= 7 ? 'warn' : '') : '' };
      }
      default: return { text: String(v), copy: COPYABLE.indexOf(f.key) >= 0 };
    }
  }

  /** La ficha en modo enseñar: solo su estado y los campos de VD.show.FIELDS. */
  function renderDetailShown(kind, it, d, today) {
    const status = [];
    if (d.countdown !== undefined) status.push(countdownEl(d.countdown));
    else if (d.badge) status.push(el('span', { class: 'badge badge--' + d.badge.tone, text: d.badge.text }));
    if (status.length) els.detailBody.appendChild(el('div', { class: 'detail__status' }, status));
    if (d.life) els.detailBody.appendChild(lifeBlock(d.life));
    const rows = kind.fields.filter(function (f) { return VD.show.FIELDS.indexOf(f.key) >= 0; }).map(function (f) {
      const v = detailValue(kind.id, f, it, today);
      return v ? el('div', { class: 'detail__row' }, [
        el('dt', { class: 'detail__label', text: f.label.split(':')[0] }),
        el('dd', { class: 'detail__data' }, [el('span', { class: 'detail__text', text: v.text })])
      ]) : null;
    }).filter(Boolean);
    if (rows.length) els.detailBody.appendChild(el('dl', { class: 'detail__list' }, rows));
    els.detailBody.appendChild(el('p', { class: 'detail__missing', text: 'Modo enseñar: el resto de datos no se ve.' }));
  }

  function lifeBlock(l) {
    return el('section', { class: 'detail__block' }, [
      el('h3', { class: 'detail__block-title', text: 'Vida' }),
      lifeEl(l),
      el('p', { class: 'life__note' + (l.tone === 'ok' ? '' : ' tone-' + l.tone), text: lifeNote(l) + '.' +
        (l.own || VD.show.on() ? '' : ' La duración es la habitual en su tipo: cámbiala en Editar.') })
    ]);
  }

  function renderDetail(today) {
    const kind = U.kindById(detailKind);
    const it = kind ? S.getItem(detailKind, detailId) : null;
    if (!it) { closeDetail(); return; }
    const d = describe(detailKind, it, today);
    const body = els.detailBody;

    els.detailLogo.textContent = '';
    els.detailLogo.appendChild(logoEl(it));
    els.detailTitle.textContent = it.name + (d.star ? ' ★' : '');
    els.detailSub.textContent = [kind.one.charAt(0).toUpperCase() + kind.one.slice(1),
                                 catOf(kind, it).name, it.archived ? 'Archivado' : ''].filter(Boolean).join(' · ');
    body.textContent = '';

    if (VD.show.on()) {
      els.detailActions.textContent = '';
      els.detailActions.hidden = true;
      renderDetailShown(kind, it, d, today);
      return;
    }

    // Lo que más se hace con una ficha, en botones grandes arriba.
    els.detailActions.textContent = '';
    const acts = [];
    const web = U.safeUrl(it.url);
    if (web) {
      acts.push(el('a', { class: 'detail-act', href: web, target: '_blank', rel: 'noopener noreferrer',
                          title: 'Abrir ' + U.shortUrl(it.url) }, [icon('external'), el('span', { text: 'Abrir web' })]));
    }
    const cancelUrl = detailKind === 'subs' && it.active ? U.safeUrl(it.cancelUrl) : null;
    if (cancelUrl) {
      acts.push(el('a', { class: 'detail-act detail-act--danger', href: cancelUrl, target: '_blank', rel: 'noopener noreferrer',
                          title: 'Abre ' + U.shortUrl(it.cancelUrl) }, [icon('cancel'), el('span', { text: 'Darse de baja' })]));
    }
    const user = it.user || it.account || '';
    if (user) {
      acts.push(el('button', { type: 'button', class: 'detail-act', 'data-copy': user, 'aria-label': 'Copiar usuario: ' + user },
                   [icon('copy'), el('span', { text: 'Copiar usuario' })]));
    }
    acts.forEach(function (a) { els.detailActions.appendChild(a); });
    els.detailActions.hidden = !acts.length;

    // Arriba, el estado de un vistazo: la cuenta atrás, el importe, la insignia.
    const status = [];
    if (d.countdown !== undefined) status.push(countdownEl(d.countdown));
    else if (d.value) status.push(el('span', { class: 'detail__value', text: d.value }));
    if (d.badge && d.countdown === undefined) status.push(el('span', { class: 'badge badge--' + d.badge.tone, text: d.badge.text }));
    if (d.trial) status.push(el('span', { class: 'detail__status-text', text: 'Prueba gratis: ' + lowerFirst(trialLeft(d.countdown)) }));
    // Cómo entras, siempre a la vista en las cuentas: con Google o no.
    if (detailKind === 'accounts' && !it.signin) d.chips.unshift({ text: 'Cómo entras: sin indicar', tone: 'unknown' });
    d.chips.forEach(function (c) { status.push(chipEl(c)); });
    if (status.length) body.appendChild(el('div', { class: 'detail__status' }, status));

    if (d.life) body.appendChild(lifeBlock(d.life));

    // Nube: la barra de lo usado.
    const stg = C.storage(it);
    if (stg) {
      body.appendChild(el('div', { class: 'detail__cloud' }, [
        el('span', { class: 'detail__cloud-text', text: '☁️ ' + storageText(it, stg, today) + (stg.pct !== null ? ' · ' + stg.pct + ' %' : '') }),
        stg.pct !== null ? meter(stg.pct) : null,
        stg.full ? el('p', { class: 'detail__warn', text: '⚠️ Casi llena: libera espacio o amplía, o dejará de guardar copias.' }) : null
      ]));
    }

    // Baja en curso: qué falta y los dos botones.
    const cs = detailKind === 'subs' ? C.cancelState(it, today) : null;
    if (cs) {
      body.appendChild(el('section', { class: 'detail__block detail__cancel detail__cancel--' + cs.tone }, [
        el('h3', { class: 'detail__block-title', text: 'Baja en curso' }),
        el('p', { class: 'detail__cancel-text', text: [
          'Pedida el ' + U.formatDate(it.cancelAsked) + '.',
          it.cancelConfirmed ? 'Confirmada.' : 'Aún sin confirmar: guarda el correo o la captura.',
          it.lastCharge ? (it.lastCharge < today ? 'El último cobro era el ' + U.formatDate(it.lastCharge) + ' y sigue activa: ¿te han vuelto a cobrar? Míralo en el banco.'
                                                 : 'Último cobro el ' + U.formatDate(it.lastCharge) + '.') : ''
        ].filter(Boolean).join(' ') }),
        el('div', { class: 'btn-row' }, [
          it.cancelConfirmed ? null : el('button', { type: 'button', class: 'btn btn--small', 'data-cancel-confirm': it.id, text: '✓ Me la han confirmado' }),
          el('button', { type: 'button', class: 'btn btn--small btn--primary', 'data-cancel-done': it.id, text: 'Ya está de baja' })
        ])
      ]));
    } else if (detailKind === 'subs' && it.active && !it.cancelAsked && !C.inTrial(it, today)) {
      body.appendChild(el('button', { type: 'button', class: 'btn btn--small detail__ask', 'data-cancel-asked': it.id,
                                      text: '✍️ He pedido la baja hoy' }));
    }

    // La cuenta de Google (Apple…) de la que dependen otras: lo que cae si la pierdes.
    if (detailKind === 'accounts') {
      const g = C.signins(S.getState()).filter(function (x) { return x.own && x.own.id === it.id; })[0];
      if (g) {
        const deps = g.accounts.map(function (a) { return { kind: 'accounts', item: a }; })
          .concat(g.apps.map(function (a) { return { kind: 'apps', item: a }; }));
        body.appendChild(el('section', { class: 'detail__block' }, [
          el('h3', { class: 'detail__block-title', text: 'Si pierdes esta cuenta, ' + (g.total === 1 ? 'cae esta' : 'caen estas ' + g.total) }),
          el('div', { class: 'detail__chips' }, deps.map(function (x) {
            return el('button', { type: 'button', class: 'link-chip', 'data-detail-kind': x.kind, 'data-detail-id': x.item.id },
                      [logoEl(x.item, 'xs'), el('span', { text: x.item.name })]);
          }))
        ]));
      }
    }

    // Cada campo, con su etiqueta.
    const rows = [];
    let notes = null;
    kind.fields.forEach(function (f) {
      if (SKIP_DETAIL.indexOf(f.key) >= 0) return;
      const v = detailValue(detailKind, f, it, today);
      if (!v) return;
      if (f.key === 'notes') { notes = v; return; }
      rows.push(el('div', { class: 'detail__row' }, [
        // "Importante: perderla sería un problema" → "Importante".
        el('dt', { class: 'detail__label', text: f.label.replace(/ \(€\)$/, '').split(':')[0] }),
        el('dd', { class: 'detail__data' + (v.tone ? ' detail__data--' + v.tone : '') }, [
          v.href ? el('a', { href: v.href, target: '_blank', rel: 'noopener noreferrer', text: v.text + ' ↗' })
                 : el('span', { class: 'detail__text', text: v.text }),
          v.copy ? el('button', { type: 'button', class: 'copy-btn', 'data-copy': v.text,
                                  'aria-label': 'Copiar ' + f.label.toLowerCase(), text: 'Copiar' }) : null
        ])
      ]));
    });
    if (rows.length) body.appendChild(el('dl', { class: 'detail__list' }, rows));

    // ¿La usas?: los últimos 6 meses contestados (✓ sí, ✗ no).
    const used = it.usage ? Object.keys(it.usage).sort().slice(-6).reverse() : [];
    if (detailKind === 'subs' && used.length) {
      const fmt = new Intl.DateTimeFormat('es-ES', { month: 'short' });
      body.appendChild(el('section', { class: 'detail__block' }, [
        el('h3', { class: 'detail__block-title', text: '❔ ¿La usas?' }),
        el('div', { class: 'detail__chips' }, used.map(function (m) {
          const yes = it.usage[m] === 'si';
          return el('span', { class: 'usage-chip usage-chip--' + (yes ? 'si' : 'no'),
                              text: fmt.format(U.fromKey(m + '-01')).replace('.', '') + ' ' + (yes ? '✓' : '✗') });
        }))
      ]));
    }

    if (notes) {
      body.appendChild(el('section', { class: 'detail__block' }, [
        el('h3', { class: 'detail__block-title', text: '📝 Notas' }),
        el('p', { class: 'detail__notes', text: notes.text })
      ]));
    }

    // Si su usuario o cuenta es un email: lo que depende de ese correo.
    const email = C.emailIn(it.user || it.account || '');
    if (email) {
      const entry = C.emails(S.getState()).filter(function (m) { return m.email === email; })[0];
      const n = entry ? entry.deps.length : 0;
      body.appendChild(el('div', { class: 'btn-row' }, [
        el('button', { type: 'button', class: 'btn detail__email', 'data-email': email,
          text: '✉️ Todo lo de ' + email + (n ? ' (' + n + ')' : '') }),
        el('button', { type: 'button', class: 'btn btn--small', 'data-move-from': email, text: '📨 Cambiar este correo' })
      ]));
    }

    // Cuentas: apuntar el cambio de contraseña en un toque (solo la fecha).
    if (detailKind === 'accounts' && it.status !== 'borrada' && it.pwChanged !== today) {
      body.appendChild(el('button', { type: 'button', class: 'btn btn--small detail__pw', 'data-pw-today': it.id,
        text: '🔑 He cambiado la contraseña hoy' }));
    }

    // Enlazado y etiquetas.
    const linked = S.getLinked(detailKind, it.id);
    if (linked.length) {
      body.appendChild(el('section', { class: 'detail__block' }, [
        el('h3', { class: 'detail__block-title', text: '🔗 Enlazado con' }),
        el('div', { class: 'detail__chips' }, linked.map(function (l) {
          return el('button', { type: 'button', class: 'link-chip', 'data-detail-kind': l.kind, 'data-detail-id': l.item.id },
                    [logoEl(l.item, 'xs'), el('span', { text: l.item.name })]);
        }))
      ]));
    }
    if (it.tags && it.tags.length) {
      body.appendChild(el('div', { class: 'item__tags detail__tags' },
        it.tags.map(function (t) { return el('span', { class: 'tag', text: '#' + t }); })));
    }

    // Lo que conviene apuntar y falta.
    // (La verificación en dos pasos ya la dice su insignia.)
    const missing = (U.KEY_FIELDS[detailKind] || []).filter(function (key) {
      return key !== 'twofa' && U.isBlank(key, it[key]) &&
             S.getSettings().completeSkip.indexOf(detailKind + ':' + it.id + ':' + key) < 0;
    }).map(function (key) {
      const f = kind.fields.filter(function (x) { return x.key === key; })[0];
      return f ? lowerFirst(f.label.replace(/ \(€\)$/, '')) : key;
    });
    if (missing.length) {
      body.appendChild(el('p', { class: 'detail__missing', text: 'Sin apuntar: ' + missing.join(', ') + '.' }));
      if (C.missing(S.getState(), { kind: detailKind, id: it.id }).pending.length) {
        body.appendChild(el('button', { type: 'button', class: 'btn btn--small', 'data-complete-go': detailKind + ':' + it.id, text: 'Completar de uno en uno' }));
      }
    }

    const dates = ['Apuntado el ' + U.formatDate(it.createdAt)];
    if (it.updatedAt && it.updatedAt !== it.createdAt) dates.push('cambiado ' + relative(today, it.updatedAt));
    if (it.reviewedAt) dates.push('revisado ' + relative(today, it.reviewedAt));
    body.appendChild(el('p', { class: 'detail__dates', text: dates.join(' · ') }));
  }

  /* Tablet y ordenador: en una lista, la ficha se abre a la derecha (sin
     ventana encima) y se cambia de elemento tocando otra fila. */
  const SIDE_MQ = window.matchMedia ? window.matchMedia('(min-width: 1024px)') : null;

  function isSideDetail() {
    return !!(SIDE_MQ && SIDE_MQ.matches && U.kindById(currentView));
  }

  /** Marca en la lista la fila cuya ficha está abierta al lado. */
  function markSelected() {
    document.querySelectorAll('.item.is-selected').forEach(function (n) { n.classList.remove('is-selected'); });
    if (document.documentElement.dataset.side !== 'on' || !els.detailModal.open) return;
    const list = els[detailKind + 'List'];
    const row = list && list.querySelector('.item[data-id="' + CSS.escape(detailId) + '"]');
    if (row) row.classList.add('is-selected');
  }

  function openDetail(kindId, item, today) {
    const side = isSideDetail() && kindId === currentView;
    const wasSide = document.documentElement.dataset.side === 'on';
    // Cambia de modo (ventana ↔ al lado): se cierra para abrirla bien.
    if (els.detailModal.open && side !== wasSide) closeDetail();
    detailKind = kindId;
    detailId = item.id;
    renderDetail(today);
    els.detailModal.classList.toggle('modal--side', side);
    if (side) document.documentElement.dataset.side = 'on';
    else delete document.documentElement.dataset.side;
    if (!els.detailModal.open) {
      if (side && typeof els.detailModal.show === 'function') els.detailModal.show();
      else if (typeof els.detailModal.showModal === 'function') els.detailModal.showModal();
      else els.detailModal.setAttribute('open', '');
    }
    els.detailBody.scrollTop = 0;
    markSelected();
  }

  function closeDetail() {
    if (els.detailModal.open) {
      if (typeof els.detailModal.close === 'function') els.detailModal.close();
      else els.detailModal.removeAttribute('open');
    }
    delete document.documentElement.dataset.side;
    els.detailModal.classList.remove('modal--side');
    markSelected();
  }

  /** Tras editar (el formulario va encima), la ficha se pone al día o se cierra si se borró. */
  function refreshDetail(today) {
    if (els.detailModal.open) { renderDetail(today); markSelected(); }
  }

  function detailState() { return { kind: detailKind, id: detailId, open: els.detailModal.open }; }

  /* ── Tarjeta para compartir ───────────────────────────────
     Vista previa y casillas: qué datos salen en la imagen. Los privados
     empiezan sin marcar cada vez. El dibujo está en card.js; compartir y
     descargar, en app.js. ─────────────────────────────────── */

  let cardData = null;      // { name, sub, logo, all: [{key,label,text,on,private}], date }

  function openCard(kindId, it, today) {
    const kind = U.kindById(kindId);
    const slug = VD.logos.find(it);
    const logo = slug ? VD.logos.get(slug) : null;
    cardData = {
      name: it.name,
      sub: kind.one.charAt(0).toUpperCase() + kind.one.slice(1) + ' · ' + catOf(kind, it).name,
      logo: {
        bg: logo ? logo.bg : 'hsl(' + hueOf(it.name) + ', 42%, 36%)', fg: logo ? logo.fg : '#FFFFFF',
        path: logo ? logo.path : null, text: (logo && logo.text) || initials(it.name)
      },
      all: VD.card.fields(kind, it), date: today
    };
    els.cardFields.textContent = '';
    const group = function (title, list) {
      if (!list.length) return;
      els.cardFields.appendChild(el('fieldset', { class: 'share-card__group' }, [
        el('legend', { class: 'field__label', text: title }),
        el('div', { class: 'share-card__checks' }, list.map(function (f) {
          return el('label', { class: 'share-card__check' }, [
            el('input', { type: 'checkbox', 'data-card-field': f.key, checked: f.on }), el('span', { text: f.label })]);
        }))
      ]));
    };
    group('Qué sale en la tarjeta', cardData.all.filter(function (f) { return !f.private; }));
    group('Privado: solo si lo marcas', cardData.all.filter(function (f) { return f.private; }));
    paintCard();
    if (typeof els.cardModal.showModal === 'function') els.cardModal.showModal();
    else els.cardModal.setAttribute('open', '');
  }

  /** Lo elegido, listo para card.draw y card.text. */
  function cardPayload() {
    return { name: cardData.name, sub: cardData.sub, logo: cardData.logo, date: cardData.date,
             rows: cardData.all.filter(function (f) { return f.on; }) };
  }

  function paintCard() {
    const p = cardPayload();
    VD.card.draw(els.cardCanvas, p);
    els.cardCanvas.setAttribute('aria-label', 'Vista previa. ' + VD.card.text(p).replace(/\n/g, '. '));
    els.cardStatus.textContent = p.rows.some(function (f) { return f.private; })
      ? 'Lleva datos privados: mándala solo a quien deba verlos.' : '';
  }

  function toggleCardField(key, on) {
    if (!cardData) return;
    cardData.all.forEach(function (f) { if (f.key === key) f.on = on; });
    paintCard();
  }

  function cardMessage(text) { els.cardStatus.textContent = text; }

  function closeCard() {
    if (!els.cardModal.open) return;
    if (typeof els.cardModal.close === 'function') els.cardModal.close();
    else els.cardModal.removeAttribute('open');
  }

  /* ── Revisión trimestral ──────────────────────────────────
     app.js lleva la cola y decide; aquí solo se pinta el elemento que
     toca y se abre o cierra el diálogo. ───────────────────── */

  function openReview() {
    if (els.reviewModal.open) return;
    if (typeof els.reviewModal.showModal === 'function') els.reviewModal.showModal();
    else els.reviewModal.setAttribute('open', '');
  }

  function closeReview() {
    if (!els.reviewModal.open) return;
    if (typeof els.reviewModal.close === 'function') els.reviewModal.close();
    else els.reviewModal.removeAttribute('open');
  }

  function renderReviewItem(kindId, it, pos, total, today) {
    const kind = U.kindById(kindId);
    const d = describe(kindId, it, today);
    const last = C.lastTouch(it);
    els.reviewProgress.textContent = pos + ' de ' + total + ' · ' + kind.icon + ' ' + kind.name;
    els.reviewItem.textContent = '';
    els.reviewItem.appendChild(el('div', { class: 'review__head' }, [
      logoEl(it),
      el('span', { class: 'review__name', text: it.name }),
      d.badge ? el('span', { class: 'badge badge--' + d.badge.tone, text: d.badge.text }) : null
    ]));
    if (d.value) d.meta.unshift(d.value);
    if (d.meta.length) els.reviewItem.appendChild(el('p', { class: 'review__meta', text: d.meta.join(' · ') }));
    if (it.notes) els.reviewItem.appendChild(el('p', { class: 'review__notes', text: it.notes }));
    // ¿Ya no la quieres? La página de baja, a mano.
    if (kindId === 'subs' && it.active && U.safeUrl(it.cancelUrl)) {
      els.reviewItem.appendChild(el('a', { class: 'link-btn review__cancel', href: U.safeUrl(it.cancelUrl),
        target: '_blank', rel: 'noopener noreferrer', text: 'Darse de baja ↗' }));
    }
    els.reviewItem.appendChild(el('p', { class: 'review__when',
      text: 'Sin tocar desde el ' + U.formatDate(last) + ' (' + relative(today, last) + ')' }));
    els.btnReviewOk.focus();
  }

  /* ── Toasts ───────────────────────────────────────────────── */

  /** toast('Hecho', { type:'success', icon:'✓', action:{label, onClick}, duration }) */
  function toast(message, opts) {
    const o = opts || {};
    const node = el('div', { class: 'toast' + (o.type ? ' toast--' + o.type : ''), role: 'status' });

    if (o.icon) node.appendChild(el('span', { class: 'toast__icon', 'aria-hidden': 'true', text: o.icon }));
    node.appendChild(el('span', { class: 'toast__text', text: message }));

    let life = 3000;
    if (o.action) {
      node.classList.add('toast--action');
      const btn = el('button', { type: 'button', class: 'toast__action', text: o.action.label });
      btn.addEventListener('click', function () {
        o.action.onClick();
        node.remove();
      });
      node.appendChild(btn);
      life = 7000;      // hace falta tiempo real para leer y decidir
    }
    if (o.duration > 0) life = o.duration;

    els.toastStack.appendChild(node);

    setTimeout(function () {
      if (!node.isConnected) return;
      node.classList.add('is-leaving');
      node.addEventListener('animationend', function () { node.remove(); }, { once: true });
      setTimeout(function () { node.remove(); }, 400);   // red de seguridad
    }, life);
  }

  return {
    els: els, init: init, getMissingIds: getMissingIds,
    showView: showView, applyTheme: applyTheme,
    renderHome: renderHome, renderList: renderList, renderSettings: renderSettings,
    renderBuildInfo: renderBuildInfo, renderPersist: renderPersist,
    openForm: openForm, closeForm: closeForm, readForm: readForm, formState: formState, formDirty: formDirty,
    renderGlobal: renderGlobal, setTagFilter: setTagFilter, toggleArchived: toggleArchived,
    toggleFabMenu: toggleFabMenu, fabTarget: fabTarget,
    openPassword: openPassword, closePassword: closePassword, passwordForm: passwordForm,
    passwordError: passwordError, passwordBusy: passwordBusy, isPasswordBusy: isPasswordBusy,
    focusAfterRender: focusAfterRender,
    showLock: showLock, hideLock: hideLock, lockMessage: lockMessage, lockBusy: lockBusy,
    openImport: openImport, closeImport: closeImport, importResult: importResult,
    openReview: openReview, closeReview: closeReview, renderReviewItem: renderReviewItem,
    renderEmergency: renderEmergency, renderLost: renderLost, renderLegacy: renderLegacy,
    renderEmailMove: renderEmailMove, renderDiscover: renderDiscover, toggleSkipped: toggleSkipped, renderDock: renderDock,
    renderTrip: renderTrip, renderDataMap: renderDataMap, renderTidy: renderTidy, tidySkip: tidySkip, tidyRestart: tidyRestart,
    renderUnsaved: renderUnsaved, openRowMenu: openRowMenu, closeRowMenu: closeRowMenu, setOwnerFilter: setOwnerFilter,
    isSideDetail: isSideDetail,
    openCard: openCard, closeCard: closeCard, cardPayload: cardPayload, toggleCardField: toggleCardField, cardMessage: cardMessage,
    setReveal: setReveal, isRevealed: isRevealed,
    openDetail: openDetail, closeDetail: closeDetail, refreshDetail: refreshDetail, detailState: detailState,
    toast: toast
  };
})();
