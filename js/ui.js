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
                 'emergency', 'lost', 'legacy', 'emailmove', 'discover'];
  const PAGE_VIEWS = ['settings', 'emergency', 'lost', 'legacy', 'emailmove', 'discover'];   // sin botón + flotante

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
      'globalSearch', 'globalResults', 'homeBody', 'homeGrid', 'spendCard', 'upcomingCard', 'securityCard',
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
      'dock', 'dockPicks', 'setDock', 'moveFrom', 'moveTo', 'moveBody', 'discoverBody', 'discoverCount'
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

    initSwipe();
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
      summary.appendChild(el('span', { class: 'fold__icon fold__icon--' + f.tone, 'aria-hidden': 'true', text: f.icon }));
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
                   { grande: 'menú grande', normal: 'menú normal', pequeno: 'menú pequeño' }[s.tileSize],
                   s.density === 'compact' ? 'listas compactas' : 'listas cómodas',
                   s.discreet === 'on' ? 'modo discreto' : ''].filter(Boolean).join(' · '),
      resumen: count(s.homeSections, U.KINDS.length) + ' de ' + U.KINDS.length + ' secciones · ' +
               count(s.homeCards, U.HOME_CARDS.length) + ' de ' + U.HOME_CARDS.length + ' tarjetas' +
               (s.todayStrip ? ' · franja Hoy' : ''),
      contrasena: !S.cryptoAvailable() ? 'No disponible en este navegador'
                : enc ? '🔒 Activada: datos y copias cifrados' : 'Sin contraseña: tus datos no van cifrados',
      emergencia: mails || important
        ? ['Emergencia, móvil perdido y legado',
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
      if (!row || !row.parentNode) return;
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
      swallowClickUntil = 0;
      e.stopPropagation();
      e.preventDefault();
    }, true);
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
    if (VIEWS.indexOf(name) < 0) name = 'home';
    VIEWS.forEach(function (v) { els['view-' + v].hidden = v !== name; });
    currentView = name;
    renderDock();   // el acceso de la vista actual, marcado
    // El + flotante: en una sección añade ahí; en el Resumen pregunta dónde;
    // en Ajustes no hay nada que añadir.
    els.fab.hidden = PAGE_VIEWS.indexOf(name) >= 0;
    toggleFabMenu(false);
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

  function applyTheme(theme, accentId, density, discreet) {
    const root = document.documentElement;
    theme = resolveTheme(theme);
    root.dataset.theme = theme;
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
    els.btnReveal.textContent = on ? '🙈' : '👁';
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
          el('span', { 'aria-hidden': 'true', text: k.icon }), k.add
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
    const late = C.copies(state, today).late;
    if (late) chips.push({ icon: '💾', text: late + (late === 1 ? ' copia atrasada' : ' copias atrasadas'), view: 'copies', tone: 'danger' });

    // Lo que se cobra de aquí a fin de mes (sin las pruebas en curso).
    const d = U.fromKey(today);
    const end = U.addDaysKey(today, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate());
    const due = C.live(state).subs.reduce(function (t, s) {
      if (!s.active || C.inTrial(s, today)) return t;
      const next = C.nextCharge(s, today);
      return next && next <= end ? t + (C.myAmount(s) || 0) : t;
    }, 0);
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

  /* ── Resumen ──────────────────────────────────────────────── */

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

    // El menú: un recuadro por sección con su dato más útil. Su tamaño
    // (grande, normal, pequeño) se elige en Ajustes → Apariencia.
    const sections = S.getSettings().homeSections;
    els.homeTiles.dataset.size = S.getSettings().tileSize;
    els.homeTiles.textContent = '';
    sections.order.map(U.kindById).forEach(function (k) {
      if (!k || sections.hidden.indexOf(k.id) >= 0) return;
      els.homeTiles.appendChild(el('button', { type: 'button', class: 'tile', 'data-view': k.id }, [
        el('span', { class: 'tile__icon', 'aria-hidden': 'true', text: k.icon }),
        el('span', { class: 'tile__label', text: k.name }),
        el('span', { class: 'tile__meta', text: tileMeta(k, state[k.id]) }),
        el('span', { class: 'tile__chevron', 'aria-hidden': 'true', text: '›' })
      ]));
    });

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

  /** Lo que enseña la tarjeta de cada elemento, según su tipo. */
  function describe(kindId, it, today) {
    const d = { meta: [], value: '', badge: null, dim: false, star: false, trial: false };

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

    } else if (kindId === 'accounts') {
      if (it.user) d.meta.push('👤 ' + it.user);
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
      if (it.login && it.login !== 'nose') d.meta.push(U.optionName(U.LOGIN_METHODS, it.login));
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
      if (it.purchaseDate) d.meta.push('Comprado ' + U.formatDate(it.purchaseDate));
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
      if (it.holder) d.meta.push('👤 ' + it.holder);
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
          freshTag(it, today)
        ]),
        d.meta.length ? el('span', { class: 'item__meta', text: d.meta.join(' · ') }) : null,
        tags
      ]),
      el('span', { class: 'item__side' }, d.countdown !== undefined && !it.archived
        // Prueba gratis: la cuenta atrás, grande, en vez de precio e insignia.
        ? [countdownEl(d.countdown, true)]
        : [
          d.value ? el('span', { class: 'item__value', text: d.value }) : null,
          d.badge ? el('span', { class: 'badge badge--' + d.badge.tone, text: d.badge.text }) : null
        ])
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
    m.push('name');
    return m;
  }

  function groupLabel(kind, mode) {
    if (mode === 'cat') return kind.fields.filter(function (f) { return f.key === 'category'; })[0].label;
    return { email: 'Correo o cuenta', status: 'Estado', payment: 'Método de pago', name: 'Sin grupos (A–Z)' }[mode];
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
      else if (mode === 'email') {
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
    const keep = function (it) {
      return (!query || matches(kind, it, query)) && (!tag || hasTags(it, [tag]));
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
    const mode = modes.indexOf(chosen) >= 0 ? chosen : 'cat';
    if (live.length > 1) {
      const select = el('select', { 'data-group-by': kindId, 'aria-label': 'Agrupar la lista por' },
        modes.map(function (m) { return el('option', { value: m, text: groupLabel(kind, m) }); }));
      select.value = mode;
      list.appendChild(el('div', { class: 'listbar' }, [
        el('label', { class: 'listbar__group' }, [el('span', { text: 'Agrupar por' }), select])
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

    if (live.length && !items.length) {
      list.appendChild(el('p', { class: 'list__none', text: 'Nada coincide con ' +
        [search.value.trim() ? '«' + search.value.trim() + '»' : '', tag ? '#' + tag : ''].filter(Boolean).join(' y ') + '.' }));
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
      if (kindId === 'subs') {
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
  }

  function setTagFilter(kindId, tag) {
    tagFilter[kindId] = tagFilter[kindId] === tag ? null : tag;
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
        if (isNaN(n)) { showFormError('«' + f.label + '» no es un importe válido. Ejemplo: 9,99', input); return null; }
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
    els.setTileSize.value = s.tileSize;
    els.setDiscreet.value = s.discreet;
    renderDockPicks(s.dock);
    renderDock();
    els.setTodayStrip.checked = s.todayStrip;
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
        return [x.name, x.holder, x.expires ? U.formatDate(x.expires) : '', x.where];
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

  /* ── Barra inferior (móvil) ───────────────────────────────
     Resumen y los 4 accesos elegidos en Ajustes. Solo en pantallas
     estrechas (el CSS la quita en el ordenador). ─────────────── */

  const DOCK_EXTRA = { home: ['🏠', 'Resumen'], buscar: ['🔍', 'Buscar'], settings: ['⚙️', 'Ajustes'] };

  function dockTarget(id) {
    if (DOCK_EXTRA[id]) return { icon: DOCK_EXTRA[id][0], label: DOCK_EXTRA[id][1] };
    const k = U.kindById(id);
    return k ? { icon: k.icon, label: k.nav } : null;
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
        el('span', { class: 'dock__icon', 'aria-hidden': 'true', text: t.icon }),
        el('span', { class: 'dock__label', text: t.label })
      ]));
    });
  }

  /** Ajustes → Apariencia: los cuatro desplegables de la barra. */
  function renderDockPicks(d) {
    els.setDock.value = d.on ? 'on' : 'off';
    els.dockPicks.hidden = !d.on;
    els.dockPicks.textContent = '';
    const options = [['', '— Vacío —'], ['buscar', '🔍 Buscar'], ['settings', '⚙️ Ajustes']]
      .concat(U.KINDS.map(function (k) { return [k.id, k.icon + ' ' + k.name]; }));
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
  // Lo que conviene tener apuntado en cada sección: si falta, se dice.
  const KEY_FIELDS = {
    subs: ['price', 'nextDate', 'account', 'payment'],
    accounts: ['user', 'recovery'],
    apps: ['account'],
    programs: ['source'],
    devices: ['serial', 'location'],
    licenses: ['keyWhere'],
    copies: ['where', 'lastDate'],
    webs: ['expires']
  };
  const SKIP_DETAIL = ['name', 'category', 'logo', 'tags', 'links'];

  /** El valor de un campo listo para leer: { text, href, pre, copy, tone } o null si está vacío. */
  function detailValue(kindId, f, it, today) {
    const v = it[f.key];
    if (f.type === 'check') return { text: v ? 'Sí' : 'No' };
    if (v === null || v === undefined || v === '') return null;
    switch (f.type) {
      case 'select': return { text: U.optionName(f.options, v) || String(v) };
      case 'money': return { text: U.money(v) };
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

  function renderDetail(today) {
    const kind = U.kindById(detailKind);
    const it = kind ? S.getItem(detailKind, detailId) : null;
    if (!it) { closeDetail(); return; }
    const d = describe(detailKind, it, today);
    const body = els.detailBody;

    els.detailLogo.textContent = '';
    els.detailLogo.appendChild(logoEl(it));
    els.detailTitle.textContent = it.name + (d.star ? ' ★' : '');
    els.detailSub.textContent = [kind.icon + ' ' + kind.one.charAt(0).toUpperCase() + kind.one.slice(1),
                                 catOf(kind, it).name, it.archived ? 'Archivado' : ''].filter(Boolean).join(' · ');
    body.textContent = '';

    // Arriba, el estado de un vistazo: la cuenta atrás, el importe, la insignia.
    const status = [];
    if (d.countdown !== undefined) status.push(countdownEl(d.countdown));
    else if (d.value) status.push(el('span', { class: 'detail__value', text: d.value }));
    if (d.badge && d.countdown === undefined) status.push(el('span', { class: 'badge badge--' + d.badge.tone, text: d.badge.text }));
    if (d.trial) status.push(el('span', { class: 'detail__status-text', text: 'Prueba gratis: ' + lowerFirst(trialLeft(d.countdown)) }));
    if (status.length) body.appendChild(el('div', { class: 'detail__status' }, status));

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
    const missing = (KEY_FIELDS[detailKind] || []).filter(function (key) {
      const v = it[key];
      return v === null || v === undefined || v === '';
    }).map(function (key) {
      const f = kind.fields.filter(function (x) { return x.key === key; })[0];
      return f ? lowerFirst(f.label.replace(/ \(€\)$/, '')) : key;
    });
    if (missing.length) {
      body.appendChild(el('p', { class: 'detail__missing', text: 'Sin apuntar: ' + missing.join(', ') + '. Pulsa Editar para añadirlo.' }));
    }

    const dates = ['Apuntado el ' + U.formatDate(it.createdAt)];
    if (it.updatedAt && it.updatedAt !== it.createdAt) dates.push('cambiado ' + relative(today, it.updatedAt));
    if (it.reviewedAt) dates.push('revisado ' + relative(today, it.reviewedAt));
    body.appendChild(el('p', { class: 'detail__dates', text: dates.join(' · ') }));
  }

  function openDetail(kindId, item, today) {
    detailKind = kindId;
    detailId = item.id;
    renderDetail(today);
    if (!els.detailModal.open) {
      if (typeof els.detailModal.showModal === 'function') els.detailModal.showModal();
      else els.detailModal.setAttribute('open', '');
    }
    els.detailBody.scrollTop = 0;
  }

  function closeDetail() {
    if (els.detailModal.open) {
      if (typeof els.detailModal.close === 'function') els.detailModal.close();
      else els.detailModal.removeAttribute('open');
    }
  }

  /** Tras editar (el formulario va encima), la ficha se pone al día o se cierra si se borró. */
  function refreshDetail(today) {
    if (els.detailModal.open) renderDetail(today);
  }

  function detailState() { return { kind: detailKind, id: detailId, open: els.detailModal.open }; }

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
    setReveal: setReveal, isRevealed: isRevealed,
    openDetail: openDetail, closeDetail: closeDetail, refreshDetail: refreshDetail, detailState: detailState,
    toast: toast
  };
})();
