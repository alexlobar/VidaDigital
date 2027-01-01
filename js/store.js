/* ============================================================
   store.js — Persistencia y CRUD. Única capa que habla con
   localStorage. No toca el DOM: avisa de los cambios por
   suscripción.
   ============================================================ */
window.VD = window.VD || {};

VD.store = (function () {
  'use strict';

  const U = VD.utils;

  /* Todas las apps de alexlobar.github.io comparten el mismo localStorage:
     la clave lleva el nombre de la app para no pisar los datos de otra. */
  const KEY = 'vidaDigital.v1';
  const BACKUP_KEY = 'vidaDigital.corrupt-backup';
  const VERSION = 1;                 // esquema de datos, no la versión de la app

  /* Topes de longitud por tipo de campo. No están para limitar lo que
     escribas, sino para que un pegado accidental enorme no se coma la
     cuota que comparten todas las apps del dominio. */
  const MAX_LEN = { text: 80, url: 300, textarea: 2000 };
  const MAX_ITEMS = 1000;            // por tipo
  const MAX_LINKS = 200;             // enlaces por elemento (holgado: recortar borraría enlaces)
  const MAX_TAGS = 10;               // etiquetas por elemento
  const MAX_TAG = 24;                // caracteres por etiqueta
  const THEMES = ['dark', 'light', 'auto'];   // auto: el del sistema (prefers-color-scheme)
  const DENSITIES = ['comfy', 'compact'];   // modo cómodo o compacto de las listas
  const TILE_SIZES = ['grande', 'normal', 'pequeno'];   // tamaño del menú del Resumen
  const BACKUP_DAYS = [0, 7, 14, 30];   // 0 = no recordar

  let state = null;
  let listeners = [];
  let lastError = null;      // lo consulta app.js tras arrancar
  let writable = true;       // false si el navegador bloquea localStorage
  /* Datos guardados que no se deben pisar: 'newer' (de una versión más nueva)
     o 'damaged' (dañados y sin sitio para su copia de rescate). Mientras
     tanto `writable` es false y se quita al borrar todo. */
  let blocked = null;
  let damagedText = null;    // el original dañado que no cupo en las copias de rescate

  /* ── Saneado ──────────────────────────────────────────────
     Los datos vienen de localStorage o de una copia importada: son
     entrada externa y pueden estar rotos o editados a mano. Todo lo que
     no encaje se descarta o vuelve a su valor por defecto en lugar de
     romper la app.

     Es además la ÚNICA definición de la forma de los datos: el estado
     inicial también pasa por aquí (defaultState). Un campo nuevo se añade
     en utils.KINDS y este saneado lo rellena solo, tanto en instalaciones
     nuevas como en datos antiguos. ────────────────────────── */

  function cleanField(field, value) {
    switch (field.type) {
      case 'select':
        return U.byId(field.options, value) ? value : (field.default || field.options[0].id);
      case 'money': {
        // Vacío es "sin precio", que no es lo mismo que 0 € (gratis).
        if (value === null || value === undefined || value === '') return null;
        const n = Number(value);
        return isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
      }
      case 'date':
        return U.isValidKey(value) ? value : null;
      case 'check':
        return typeof value === 'boolean' ? value : !!field.default;
      case 'tags': {
        // Lista o "trabajo, familia". Sin repetir, sin distinguir
        // mayúsculas: "Trabajo" y "trabajo" son la misma etiqueta.
        const raw = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : [];
        const seen = Object.create(null);
        return raw.map(function (t) { return typeof t === 'string' ? t.trim().replace(/^#/, '').slice(0, MAX_TAG) : ''; })
          .filter(function (t) {
            const k = U.plain(t);
            if (!k || seen[k]) return false;
            seen[k] = true;
            return true;
          }).slice(0, MAX_TAGS);
      }
      case 'links': {
        // "tipo:id", sin repetir. Que el elemento exista se comprueba
        // después, cuando ya están saneadas todas las listas.
        if (!Array.isArray(value)) return [];
        const seen = Object.create(null);
        return value.filter(function (k) {
          if (typeof k !== 'string' || seen[k]) return false;
          const parts = k.split(':');
          if (parts.length !== 2 || !U.kindById(parts[0]) || !parts[1] || parts[1].length > 40) return false;
          seen[k] = true;
          return true;
        }).slice(0, MAX_LINKS);
      }
      default:
        return typeof value === 'string' ? value.trim().slice(0, MAX_LEN[field.type] || MAX_LEN.text) : '';
    }
  }

  const GROUP_MODES = ['cat', 'name', 'email', 'status', 'payment', 'signin', 'owner'];

  /* Antes de un viaje: fechas, si sales de la UE y lo ya marcado. */
  function cleanTrip(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    return {
      from: U.isValidKey(r.from) ? r.from : '',
      to: U.isValidKey(r.to) ? r.to : '',
      abroad: r.abroad === true,
      done: (Array.isArray(r.done) ? r.done : []).filter(function (k, i, all) {
        return typeof k === 'string' && k.length <= 60 && all.indexOf(k) === i;
      }).slice(0, 300)
    };
  }

  /* Mapa de tus datos: { fotos: { where, note }, … }. */
  function cleanDataMap(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const out = {};
    U.DATA_TYPES.forEach(function (t) {
      const v = U.own(r, t.id) && r[t.id] && typeof r[t.id] === 'object' ? r[t.id] : {};
      out[t.id] = {
        where: U.byId(U.PLACES, v.where) ? v.where : '',
        note: typeof v.note === 'string' ? v.note.trim().slice(0, 80) : ''
      };
    });
    return out;
  }
  const DOCK_TARGETS = ['buscar', 'settings'];   // además de las secciones

  function cleanGroupBy(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    U.KINDS.forEach(function (k) {
      if (U.own(raw, k.id) && GROUP_MODES.indexOf(raw[k.id]) >= 0 && raw[k.id] !== 'cat') out[k.id] = raw[k.id];
    });
    return out;
  }

  function cleanDock(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const ok = function (id) { return id === '' || DOCK_TARGETS.indexOf(id) >= 0 || !!U.kindById(id); };
    const items = Array.isArray(r.items) ? r.items.slice(0, 4).map(function (id) { return typeof id === 'string' && ok(id) ? id : ''; }) : [];
    const defaults = ['subs', 'accounts', 'devices', 'buscar'];
    while (items.length < 4) items.push(defaults[items.length]);
    return { on: r.on === true, items: items };
  }

  function cleanUsage(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    Object.keys(raw).filter(function (k) {
      return /^\d{4}-(0[1-9]|1[0-2])$/.test(k) && (raw[k] === 'si' || raw[k] === 'no');
    }).sort().slice(-12).forEach(function (k) { out[k] = raw[k]; });
    return out;
  }

  function cleanItem(kind, raw) {
    if (!raw || typeof raw !== 'object') return null;
    // Documentos de la 2.12 guardaban «De quién» como `holder`: ahora es
    // el campo común `owner` de todas las secciones.
    if (kind.id === 'docs' && raw.owner === undefined && typeof raw.holder === 'string') {
      raw = Object.assign({}, raw, { owner: raw.holder });
    }

    const item = {
      id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 40) : U.uid(kind.id),
      createdAt: U.isValidKey(raw.createdAt) ? raw.createdAt : U.todayKey(),
      updatedAt: U.isValidKey(raw.updatedAt) ? raw.updatedAt : null,
      // No es un campo del formulario: se cambia con el botón Archivar.
      archived: raw.archived === true,
      // Última vez que la revisión trimestral lo dio por bueno ("Sigue igual").
      reviewedAt: U.isValidKey(raw.reviewedAt) ? raw.reviewedAt : null,
      // «¿La usas?» de cada mes: { '2026-11': 'si' | 'no' }, los 12 últimos.
      usage: cleanUsage(raw.usage),
      // Última vez que se guardó desde el formulario (los botones rápidos
      // —Usado, Hecha hoy…— no cuentan): para la marca «Editado».
      editedAt: U.isValidKey(raw.editedAt) ? raw.editedAt : null,
      // Cuándo apuntaste el espacio usado de la nube: para «medido hace 3 meses».
      storageAt: U.isValidKey(raw.storageAt) ? raw.storageAt : null
    };
    kind.fields.forEach(function (f) { item[f.key] = cleanField(f, raw[f.key]); });

    return item.name ? item : null;
  }

  /**
   * Orden y visibilidad de las tarjetas o secciones del Resumen:
   * { order: [ids], hidden: [ids] }. Los ids que ya no existen se caen y
   * los que falten (una tarjeta nueva de una versión posterior) entran
   * visibles, detrás de la que les precede en el catálogo: así "Pruebas
   * gratis" sale arriba y no perdida al final.
   */
  function cleanLayout(raw, catalog) {
    const ids = catalog.map(function (c) { return c.id; });
    const r = raw && typeof raw === 'object' ? raw : {};
    const order = (Array.isArray(r.order) ? r.order : [])
      .filter(function (id, i, all) { return ids.indexOf(id) >= 0 && all.indexOf(id) === i; });
    ids.forEach(function (id, i) {
      if (order.indexOf(id) >= 0) return;
      const prev = i > 0 ? order.indexOf(ids[i - 1]) : -1;
      order.splice(prev + 1, 0, id);
    });
    const hidden = (Array.isArray(r.hidden) ? r.hidden : [])
      .filter(function (id, i, all) { return ids.indexOf(id) >= 0 && all.indexOf(id) === i; });
    return { order: order, hidden: hidden };
  }

  /** El mosaico: claves conocidas, sin repetir. null = aún no has elegido (sale el de serie). */
  function cleanMosaic(raw) {
    if (!Array.isArray(raw)) return null;
    return raw.filter(function (k, i, all) {
      if (typeof k !== 'string' || k.length > 260 || all.indexOf(k) !== i) return false;
      const p = k.split(':');
      return p[0] === 'stat' ? !!U.byId(U.MOSAIC_STATS, p[1])
           : p[0] === 'item' ? !!U.kindById(p[1]) && !!p[2]
           : p[0] === 'mail' && !!p[1];
    }).slice(0, U.MOSAIC_MAX);
  }

  function cleanState(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const s = src.settings && typeof src.settings === 'object' ? src.settings : {};

    const out = {
      version: VERSION,
      settings: {
        theme: THEMES.indexOf(s.theme) >= 0 ? s.theme : 'dark',
        accent: U.byId(U.ACCENTS, s.accent) ? s.accent : U.ACCENTS[0].id,
        density: DENSITIES.indexOf(s.density) >= 0 ? s.density : 'comfy',
        tileSize: TILE_SIZES.indexOf(s.tileSize) >= 0 ? s.tileSize : 'normal',
        discreet: s.discreet === 'on' ? 'on' : 'off',          // modo discreto: difumina importes y correos
        contrast: s.contrast === 'on' ? 'on' : 'off',          // alto contraste: textos y bordes más marcados
        fillBar: s.fillBar !== false,                          // barra de «completo» en las filas
        // Cambios guardados desde la última copia exportada (el puntito de la cabecera).
        unsaved: Number.isInteger(s.unsaved) && s.unsaved > 0 ? Math.min(s.unsaved, 99999) : 0,
        trip: cleanTrip(s.trip),
        dataMap: cleanDataMap(s.dataMap),
        todayStrip: s.todayStrip !== false,                    // franja «Hoy» del Resumen
        legacyContact: typeof s.legacyContact === 'string' ? s.legacyContact.trim().slice(0, 200) : '',
        legacyNote: typeof s.legacyNote === 'string' ? s.legacyNote.trim().slice(0, 1500) : '',
        // Cómo se agrupa cada lista: { subs: 'payment', accounts: 'email', … }.
        groupBy: cleanGroupBy(s.groupBy),
        // Barra inferior del móvil: encendida o no y sus cuatro accesos.
        dock: cleanDock(s.dock),
        // Cambio de correo en curso: { from, to } (vacíos si no hay ninguno).
        emailMove: {
          from: s.emailMove && typeof s.emailMove.from === 'string' ? s.emailMove.from.trim().toLowerCase().slice(0, 200) : '',
          to: s.emailMove && typeof s.emailMove.to === 'string' ? s.emailMove.to.trim().toLowerCase().slice(0, 200) : ''
        },
        // ¿Tienes cuenta en…?: los servicios a los que dijiste «No».
        discoverSkip: (Array.isArray(s.discoverSkip) ? s.discoverSkip : []).filter(function (n, i, all) {
          return typeof n === 'string' && n.length <= 60 && all.indexOf(n) === i;
        }).slice(0, 300),
        // Tarjetas del Resumen plegadas con su botón ▾.
        foldedCards: (Array.isArray(s.foldedCards) ? s.foldedCards : []).filter(function (id, i, all) {
          return typeof id === 'string' && !!U.byId(U.HOME_CARDS, id) && all.indexOf(id) === i;
        }),
        backupDays: BACKUP_DAYS.indexOf(Number(s.backupDays)) >= 0 ? Number(s.backupDays) : 14,
        lastExport: U.isValidKey(s.lastExport) ? s.lastExport : null,
        homeCards: cleanLayout(s.homeCards, U.HOME_CARDS),
        homeSections: cleanLayout(s.homeSections, U.KINDS),
        homeMenu: s.homeMenu === 'recuadros' ? 'recuadros' : 'inventario',   // el menú del Resumen
        mosaicOn: s.mosaicOn !== false,
        mosaic: cleanMosaic(s.mosaic),
        moreOpen: s.moreOpen === true,                         // «Más detalles» desplegado
        showMode: s.showMode === true,                         // modo enseñar: solo mirar (js/show.js)
        // Completar: lo marcado como «No hace falta», "tipo:id:campo".
        completeSkip: (Array.isArray(s.completeSkip) ? s.completeSkip : []).filter(function (k, i, all) {
          return typeof k === 'string' && k.length <= 120 && k.split(':').length === 3 && all.indexOf(k) === i;
        }).slice(-3000),
        // Apartados de Ajustes fijados con 📌, en el orden en que se fijaron.
        pinnedFolds: (Array.isArray(s.pinnedFolds) ? s.pinnedFolds : []).filter(function (id, i, all) {
          return typeof id === 'string' && !!U.byId(U.SETTINGS_FOLDS, id) && all.indexOf(id) === i;
        })
      }
    };

    U.KINDS.forEach(function (kind) {
      const seen = Object.create(null);
      out[kind.id] = (Array.isArray(src[kind.id]) ? src[kind.id] : [])
        .map(function (r) { return cleanItem(kind, r); })
        .filter(function (it) {
          // Un id repetido (copia editada a mano) haría que editar uno
          // cambiase otro: se queda el primero.
          if (!it || seen[it.id]) return false;
          seen[it.id] = true;
          return true;
        })
        .slice(0, MAX_ITEMS);
    });

    // Enlaces a elementos que ya no existen (borrados, o de una copia
    // editada a mano) y enlaces de un elemento consigo mismo: fuera.
    const exists = Object.create(null);
    U.KINDS.forEach(function (kind) {
      out[kind.id].forEach(function (it) { exists[kind.id + ':' + it.id] = true; });
    });
    U.KINDS.forEach(function (kind) {
      out[kind.id].forEach(function (it) {
        if (!it.links) return;
        const self = kind.id + ':' + it.id;
        it.links = it.links.filter(function (k) { return exists[k] && k !== self; });
      });
    });

    return out;
  }

  /** La app empieza vacía: lo que tienes se añade a mano o se importa. */
  function defaultState() {
    return cleanState({});
  }

  /* ── Migraciones ──────────────────────────────────────────
     Una función por cambio de esquema que TRANSFORME datos que ya
     existen. Un campo nuevo no necesita migración: basta con su valor
     por defecto en el saneado. Hoy no hay ninguna (esquema 1).
     ─────────────────────────────────────────────────────── */

  function migrate(incoming) {
    // if (incoming < 2) migrateXxx();
    return incoming;
  }

  /* ── Cifrado ──────────────────────────────────────────────
     Con contraseña, lo que se guarda en localStorage (y las copias
     exportadas) es un sobre cifrado, no el JSON a la vista:

       { app: 'vida-digital', enc: 1, iter, salt, iv, data }

     · La clave sale de la contraseña con PBKDF2-SHA-256 (600 000 vueltas,
       lo que recomienda OWASP) y una sal aleatoria: probar contraseñas a
       ciegas cuesta lo mismo que esas vueltas por cada intento.
     · Se cifra con AES-GCM de 256 bits y un IV nuevo en cada guardado. GCM
       además detecta cualquier cambio en los datos: una contraseña mala o
       un sobre manipulado dan error, nunca datos basura.
     · La contraseña no se guarda en ningún sitio. Solo vive en memoria la
       clave derivada, y no se puede extraer. Si se olvida la contraseña,
       no hay forma de recuperar los datos: es lo que hace útil el cifrado.
     ─────────────────────────────────────────────────────── */

  const KDF_ITER = 600000;
  const ENC_APP = 'vida-digital';

  let cryptoKey = null;      // CryptoKey AES-GCM, solo si hay contraseña
  let cryptoSalt = null;     // sal de la contraseña actual (Uint8Array)
  let verifier = null;       // un sobre pequeño para comprobar la contraseña
  let lockedEnvelope = null; // el sobre leído al arrancar, hasta desbloquear
  let writeChain = Promise.resolve();
  /* El último sobre escrito, listo para compartir. Compartir tiene que
     llamarse en el mismo toque del botón, sin esperas: si antes hubiera que
     cifrar (asíncrono), el navegador lo bloquearía con NotAllowedError.
     Como cada cambio ya se cifra al guardarse, la copia está siempre hecha. */
  let sealedText = null;
  let sealsPending = 0;      // cifrados en marcha

  function toB64(bytes) {
    let s = '';
    const arr = new Uint8Array(bytes);
    for (let i = 0; i < arr.length; i++) s += String.fromCharCode(arr[i]);
    return btoa(s);
  }

  function fromB64(text) {
    const s = atob(text);
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }

  function isEnvelope(obj) {
    return !!obj && obj.enc === 1 && typeof obj.data === 'string' &&
           typeof obj.salt === 'string' && typeof obj.iv === 'string';
  }

  function cryptoAvailable() {
    return !!(window.crypto && window.crypto.subtle);
  }

  function deriveKey(password, salt, iter) {
    // Dentro de una promesa: sin Web Crypto, `crypto.subtle` no existe y el
    // error saltaría al momento, fuera de los .catch, dejando el candado en
    // "Abriendo…" para siempre.
    return Promise.resolve().then(function () {
      return crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    }).then(function (base) {
        return crypto.subtle.deriveKey(
          { name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' },
          base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      });
  }

  function seal(obj, key, salt) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plain = new TextEncoder().encode(JSON.stringify(obj));
    return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, plain).then(function (data) {
      return { app: ENC_APP, enc: 1, iter: KDF_ITER, salt: toB64(salt), iv: toB64(iv), data: toB64(data) };
    });
  }

  /** Sobre → objeto. Rechaza (OperationError) si la clave no es la buena. */
  function unseal(envelope, key) {
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(envelope.iv) }, key, fromB64(envelope.data))
      .then(function (plain) { return JSON.parse(new TextDecoder().decode(plain)); });
  }

  /** Abre un sobre con una contraseña. Devuelve el objeto o null si no es la buena. */
  function openWithPassword(envelope, password) {
    const salt = fromB64(envelope.salt);
    let key = null;
    return deriveKey(password, salt, Number(envelope.iter) || KDF_ITER)
      .then(function (k) { key = k; return unseal(envelope, k); })
      .then(function (obj) { return { obj: obj, key: key, salt: salt }; })
      .catch(function () { return null; });
  }

  function remember(key, salt) {
    cryptoKey = key;
    cryptoSalt = salt;
    return seal({ ok: true }, key, salt).then(function (env) { verifier = env; });
  }

  function isEncrypted() { return !!cryptoKey; }
  function isLocked() { return !!lockedEnvelope; }

  /** Desbloquea los datos al arrancar. true si la contraseña era la buena. */
  function unlock(password) {
    if (!lockedEnvelope) return Promise.resolve(true);
    return openWithPassword(lockedEnvelope, password).then(function (res) {
      if (!res) return false;
      return remember(res.key, res.salt).then(function () {
        const incoming = Math.floor(Number(res.obj && res.obj.version)) || 1;
        state = cleanState(res.obj);
        // Como en load(): lo de una versión más nueva se ve, pero no se pisa.
        if (incoming > VERSION) block('newer');
        else migrate(incoming);
        // Lo guardado es justo lo que se acaba de abrir: ya es la copia.
        sealedText = JSON.stringify(lockedEnvelope);
        lockedEnvelope = null;
        lastError = blocked ? { type: blocked } : null;
        return true;
      });
    });
  }

  /** ¿Es esta la contraseña actual? Para cambiarla o quitarla. */
  function checkPassword(password) {
    if (!verifier) return Promise.resolve(false);
    return openWithPassword(verifier, password).then(function (res) { return !!res; });
  }

  /** Una escritura que tiene que haber salido bien, o error (cuota llena…). */
  function mustSave() {
    return Promise.resolve(save(true)).then(function (ok) {
      if (!ok) throw new Error('no se pudo guardar (¿espacio lleno?)');
    });
  }

  /**
   * Pone o cambia la contraseña y vuelve a guardar todo cifrado con ella.
   * Si la escritura falla, se vuelve a la clave anterior: lo guardado sigue
   * siendo lo de antes, y la memoria tiene que decir lo mismo.
   */
  function setPassword(password) {
    const prev = { key: cryptoKey, salt: cryptoSalt, verifier: verifier, sealed: sealedText };
    const salt = crypto.getRandomValues(new Uint8Array(16));
    return deriveKey(password, salt, KDF_ITER)
      .then(function (key) { return remember(key, salt); })
      .then(mustSave)
      .catch(function (err) {
        cryptoKey = prev.key; cryptoSalt = prev.salt; verifier = prev.verifier; sealedText = prev.sealed;
        throw err;
      });
  }

  /** Quita la contraseña: los datos vuelven a guardarse sin cifrar. */
  function removePassword() {
    const prev = { key: cryptoKey, salt: cryptoSalt, verifier: verifier, sealed: sealedText };
    cryptoKey = null;
    cryptoSalt = null;
    verifier = null;
    sealedText = null;
    return mustSave().catch(function (err) {
      cryptoKey = prev.key; cryptoSalt = prev.salt; verifier = prev.verifier; sealedText = prev.sealed;
      throw err;
    });
  }

  /* ── Copias de rescate ────────────────────────────────────
     Lo que no se puede abrir y no se debe perder: el sobre cifrado de
     "He olvidado la contraseña" (por si la recuerdas) y unos datos que
     llegaron dañados. Se descargan desde Ajustes como copia normal. ── */

  const RESCUE_KEY = 'vidaDigital.rescue';
  const MAX_RESCUES = 3;

  function readRescues() {
    try {
      const list = JSON.parse(localStorage.getItem(RESCUE_KEY) || '[]');
      return Array.isArray(list) ? list.filter(function (r) { return r && typeof r.text === 'string'; }) : [];
    } catch (e) { return []; }
  }

  /** Guarda uno más (los más viejos se caen a partir de tres). true si cupo. */
  function addRescue(kind, text) {
    const list = readRescues();
    list.unshift({ kind: kind, date: U.todayKey(), text: text });
    try {
      localStorage.setItem(RESCUE_KEY, JSON.stringify(list.slice(0, MAX_RESCUES)));
      return true;
    } catch (e) {
      return false;
    }
  }

  /** [{ kind: 'locked' | 'corrupt', date, text }], más reciente primero. */
  function getRescues() {
    const list = readRescues();
    // Los datos dañados de versiones anteriores, en su clave de siempre.
    try {
      const old = localStorage.getItem(BACKUP_KEY);
      if (old) list.push({ kind: 'corrupt', date: null, text: old, legacy: true });
    } catch (e) { /* sin acceso */ }
    // El que no cupo: sigue en su sitio, sin tocar, hasta que se borre aquí.
    if (damagedText) list.push({ kind: 'corrupt', date: null, text: damagedText, inPlace: true });
    return list;
  }

  function removeRescue(index) {
    const list = getRescues();
    const item = list[index];
    if (!item) return;
    if (item.inPlace) {
      unblock();
      save(true);                    // ahora sí: lo de esta sesión ocupa su lugar
      emit('settings');
      return;
    }
    try {
      if (item.legacy) localStorage.removeItem(BACKUP_KEY);
      else localStorage.setItem(RESCUE_KEY, JSON.stringify(readRescues().filter(function (r, i) { return i !== index; })));
    } catch (e) { /* sin acceso */ }
    emit('settings');
  }

  /**
   * "He olvidado la contraseña": se empieza de cero, pero el sobre cifrado
   * se guarda en las copias de rescate (Ajustes) por si un día la recuerdas.
   * Si no cabe, no se borra nada: devuelve false y la app lo dice.
   */
  function forgetAndReset() {
    if (lockedEnvelope && !addRescue('locked', JSON.stringify(lockedEnvelope))) return false;
    lockedEnvelope = null;
    cryptoKey = null;
    cryptoSalt = null;
    verifier = null;
    sealedText = null;
    lastError = null;
    state = defaultState();
    save(true);
    return true;
  }

  /**
   * Espera a que esté todo escrito (también lo cifrado, que va por detrás).
   * Antes de recargar la página: si no, el último cambio podría perderse.
   */
  function flush() {
    return Promise.resolve(save(true)).then(function () { return writeChain; });
  }

  /**
   * El texto de la copia, al momento (sin promesas: se llama desde el toque
   * de un botón que va a compartir). Cifrada si hay contraseña.
   * { text, fresh }: `fresh` es false si hay un cambio aún sin cifrar (el
   * último medio segundo); entonces `text` es la copia anterior o null.
   */
  function exportNow() {
    if (!state) return { text: null, fresh: false };
    if (!cryptoKey) return { text: JSON.stringify(state, null, 2), fresh: true };
    return { text: sealedText, fresh: !!sealedText && !scheduleWrite.pending() && sealsPending === 0 };
  }

  /* ── Carga y guardado ─────────────────────────────────────── */

  function block(reason) { blocked = reason; writable = false; }

  function unblock() {
    if (!blocked) return;
    blocked = null;
    damagedText = null;
    lastError = null;
    writable = true;
  }

  /** null, 'newer' o 'damaged': por qué no se está guardando nada. */
  function getBlocked() { return blocked; }

  function load() {
    lastError = null;
    let raw = null;

    try {
      raw = localStorage.getItem(KEY);
    } catch (err) {
      // Safari en privado, cookies bloqueadas: la app sigue en memoria.
      console.warn('localStorage no accesible:', err);
      lastError = { type: 'unavailable' };
      writable = false;
      state = defaultState();
      return state;
    }

    if (!raw) {
      state = defaultState();
      save();
      return state;
    }

    try {
      const parsed = JSON.parse(raw);

      // Cifrado: no hay estado hasta que se escriba la contraseña. Nada se
      // guarda mientras tanto (writeNow lo comprueba).
      if (isEnvelope(parsed)) {
        lockedEnvelope = parsed;
        state = null;
        lastError = { type: cryptoAvailable() ? 'locked' : 'nocrypto' };
        return null;
      }

      const incoming = Math.floor(Number(parsed && parsed.version)) || 1;
      state = cleanState(parsed);

      // Datos de una versión más nueva de la app (una copia en caché vieja
      // abriendo datos ya actualizados): el saneado tiraría lo que no
      // conoce. Se enseñan pero no se guarda nada hasta actualizar.
      if (incoming > VERSION) {
        block('newer');
        lastError = { type: 'newer' };
        return state;
      }

      migrate(incoming);
      save();
    } catch (err) {
      console.error('Datos corruptos en localStorage:', err);
      state = defaultState();
      // Se conserva el original en las copias de rescate (Ajustes). Si no
      // cabe, no se guarda nada encima: se queda donde está hasta que lo
      // descargues y lo borres tú.
      if (addRescue('corrupt', raw)) {
        lastError = { type: 'corrupt' };
        save();
      } else {
        damagedText = raw;
        block('damaged');
        lastError = { type: 'damaged' };
      }
    }
    return state;
  }

  /** Esquema de datos de esta versión: app.js rechaza copias más nuevas. */
  function schemaVersion() { return VERSION; }

  function writeText(text) {
    try {
      localStorage.setItem(KEY, text);
      return true;
    } catch (err) {
      console.error('No se pudo guardar:', err);
      lastError = { type: err.name === 'QuotaExceededError' ? 'quota' : 'write' };
      emit('error', lastError);
      return false;
    }
  }

  /**
   * Sin contraseña, escribe al momento. Con ella, cifrar es asíncrono: las
   * escrituras se encadenan para que una más antigua no pise a una más
   * nueva. Devuelve true o una promesa de true/false.
   */
  function writeNow() {
    if (!writable || !state) return false;     // bloqueada: no hay nada que guardar
    if (stale) return false;                   // otra ventana guardó después: no pisarla
    if (!cryptoKey) {
      // Sin cifrar es al momento, salvo que haya un cifrado en marcha: ese
      // terminaría después y pisaría esta escritura más nueva.
      const text = JSON.stringify(state);
      if (!sealsPending) return writeText(text);
      writeChain = writeChain.then(function () { return writeText(text); });
      return writeChain;
    }

    const snapshot = JSON.parse(JSON.stringify(state));
    const key = cryptoKey;
    const salt = cryptoSalt;
    sealsPending++;
    writeChain = writeChain
      .then(function () { return seal(snapshot, key, salt); })
      .then(function (env) {
        const text = JSON.stringify(env);
        // Si entretanto se quitó la contraseña, este sobre ya no vale como copia.
        if (cryptoKey === key) sealedText = text;
        return writeText(text);
      })
      .catch(function (err) {
        console.error('No se pudo cifrar:', err);
        lastError = { type: 'write' };
        emit('error', lastError);
        return false;
      })
      .then(function (ok) { sealsPending--; return ok; });
    return writeChain;
  }

  // Escribir en el buscador o guardar varias cosas seguidas genera ráfagas:
  // se agrupan para no serializar todo el estado en cada una.
  const scheduleWrite = U.debounce(writeNow, 180);

  function save(immediate) {
    if (immediate) { scheduleWrite.cancel(); return writeNow(); }
    scheduleWrite();
    return true;
  }

  // Cerrar la pestaña con una escritura pendiente perdería el último cambio.
  // Con cifrado la escritura es asíncrona y `pagehide` puede no esperarla:
  // por eso también se guarda al pasar a segundo plano, que en el móvil
  // llega antes (cambiar de app, bloquear la pantalla).
  window.addEventListener('pagehide', function () { save(true); });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') save(true);
  });

  /* ── Otra ventana ─────────────────────────────────────────
     La app instalada y una pestaña de Chrome comparten el mismo
     localStorage. Si la otra guarda, lo que hay en memoria aquí es viejo:
     guardarlo borraría lo de la otra. Desde ese momento no se escribe nada
     y app.js pide recargar. El evento `storage` solo llega a las OTRAS
     ventanas, nunca a la que escribió. ─────────────────────── */

  let stale = false;

  window.addEventListener('storage', function (e) {
    if (e.key !== KEY && e.key !== null) return;     // null = localStorage.clear()
    if (stale) return;
    scheduleWrite.cancel();
    stale = true;
    emit('external');
  });

  function isStale() { return stale; }

  /* Tope de localStorage por origen en Chrome, Firefox y Safari: 5 MiB,
     contados en caracteres. El origen es alexlobar.github.io entero, así
     que se reparte con las demás apps publicadas ahí. */
  const STORAGE_MAX = 5 * 1024 * 1024;

  /**
   * Cuánto ocupa el almacenamiento, en caracteres (≈ bytes). Se mide el
   * estado en memoria y no lo escrito, para que una escritura pendiente no
   * falsee la cifra. `others` es lo de otras apps del mismo origen.
   */
  function storageUse() {
    // Cifrado ocupa un tercio más (base64): se cuenta para no quedarse corto.
    let mine = KEY.length + Math.round(JSON.stringify(state).length * (cryptoKey ? 1.34 : 1));
    let others = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k === KEY) continue;
        const size = k.length + (localStorage.getItem(k) || '').length;
        if (k === BACKUP_KEY || k === RESCUE_KEY) mine += size;
        else others += size;
      }
    } catch (e) { /* sin acceso al almacenamiento: solo cuenta el estado */ }
    return { mine: mine, others: others, max: STORAGE_MAX };
  }

  /* ── Suscripción ──────────────────────────────────────────── */

  function subscribe(fn) {
    listeners.push(fn);
    return function () {
      listeners = listeners.filter(function (l) { return l !== fn; });
    };
  }

  function emit(event, payload) {
    listeners.forEach(function (fn) {
      try { fn(event, payload); } catch (err) { console.error('Listener falló:', err); }
    });
  }

  /** Un cambio más en los datos desde la última copia. */
  function countChange(n) {
    if (state) state.settings.unsaved = Math.min(99999, (state.settings.unsaved || 0) + (n || 1));
  }

  /** Persiste y avisa. Los cambios en los datos (no los ajustes) cuentan para «sin copia». */
  function commit(event, payload) {
    if (event === 'items') countChange(1);
    save();
    emit(event || 'change', payload);
  }

  /* ── Lectura ──────────────────────────────────────────────── */

  function getState() { return state; }
  function getSettings() { return state.settings; }
  function getLastError() { return lastError; }

  function getItems(kindId) { return state[kindId].slice(); }

  function getItem(kindId, id) {
    return state[kindId].filter(function (it) { return it.id === id; })[0] || null;
  }

  /** "subs:subs_abc" → { kind, item }, o null si ya no existe. */
  function resolveLink(key) {
    const parts = String(key).split(':');
    if (!state[parts[0]]) return null;
    const item = getItem(parts[0], parts[1]);
    return item ? { kind: parts[0], item: item } : null;
  }

  /**
   * Todo lo enlazado con un elemento, en los dos sentidos: lo que apunta
   * él y lo que le apunta a él. Así enlazar desde la cuenta o desde la
   * suscripción da lo mismo, y no hay que mantener dos copias al día.
   */
  function getLinked(kindId, id) {
    const self = kindId + ':' + id;
    const item = getItem(kindId, id);
    const keys = item && item.links ? item.links.slice() : [];
    U.KINDS.forEach(function (kind) {
      state[kind.id].forEach(function (other) {
        if (other.links && other.links.indexOf(self) >= 0) {
          const k = kind.id + ':' + other.id;
          if (keys.indexOf(k) < 0) keys.push(k);
        }
      });
    });
    return keys.map(resolveLink).filter(Boolean);
  }

  /* ── Escritura ────────────────────────────────────────────── */

  /**
   * Crea (sin `id`) o actualiza (con `id`). Pasa por el saneado, así que
   * lo que llegue del formulario no puede dejar un elemento a medias.
   * Devuelve el elemento guardado o null si no era válido.
   */
  function saveItem(kindId, data) {
    const kind = U.kindById(kindId);
    const list = state[kindId];
    const today = U.todayKey();

    let index = -1;
    if (data.id) {
      for (let i = 0; i < list.length; i++) if (list[i].id === data.id) { index = i; break; }
    }
    const prev = index >= 0 ? list[index] : null;
    if (!prev && list.length >= MAX_ITEMS) return null;

    // Lo enlazado ANTES de guardar, en los dos sentidos: para saber qué
    // enlaces ha quitado el formulario.
    const before = prev ? getLinked(kindId, prev.id).map(function (l) { return l.kind + ':' + l.item.id; }) : [];

    const item = cleanItem(kind, Object.assign({}, prev, data, {
      id: prev ? prev.id : U.uid(kindId),
      createdAt: prev ? prev.createdAt : today,
      updatedAt: today
    }));
    if (!item) return null;
    // Espacio de la nube: la fecha en que lo mediste, para «hace 3 meses».
    if (typeof item.storageUsed === 'number' && (!prev || prev.storageUsed !== item.storageUsed)) item.storageAt = today;

    if (prev) list[index] = item;
    else list.push(item);

    // El formulario manda la lista completa de enlaces, en los dos
    // sentidos. Lo que QUITASTE y estaba guardado en el otro elemento se
    // borra allí también; si no, getLinked lo seguiría enseñando. Solo lo
    // quitado: nada que el formulario no haya tocado se borra del otro lado.
    if (Array.isArray(data.links)) {
      const self = kindId + ':' + item.id;
      const wanted = data.links;
      item.links = item.links.filter(function (k) { return k !== self; });
      before.forEach(function (key) {
        if (wanted.indexOf(key) >= 0) return;
        const ref = resolveLink(key);
        if (ref && ref.item.links) ref.item.links = ref.item.links.filter(function (k) { return k !== self; });
      });
    }

    commit('items', { kind: kindId });
    return item;
  }

  /**
   * Cambia varios elementos de una sección en un solo guardado. `patchOf`
   * recibe cada elemento y devuelve qué cambia en él. Devuelve, por cada
   * uno que ha cambiado de verdad, { id, patch } con lo que había: con eso
   * mismo se deshace, sin pisar lo que se haya tocado después.
   */
  function updateMany(kindId, ids, patchOf) {
    const kind = U.kindById(kindId);
    const list = state[kindId];
    const today = U.todayKey();
    const changed = [];
    list.forEach(function (it, i) {
      if (ids.indexOf(it.id) < 0) return;
      const patch = patchOf(it) || {};
      const next = cleanItem(kind, Object.assign({}, it, patch, { id: it.id, updatedAt: today }));
      if (!next) return;
      const back = {};
      Object.keys(patch).forEach(function (k) {
        if (JSON.stringify(next[k]) !== JSON.stringify(it[k])) back[k] = it[k];
      });
      if (!Object.keys(back).length) return;
      list[i] = next;
      changed.push({ id: it.id, patch: back });
    });
    if (!changed.length) return changed;
    if (changed.length > 1) countChange(changed.length - 1);   // commit cuenta el otro
    commit('items', { kind: kindId });
    return changed;
  }

  /** Quita un elemento y devuelve lo necesario para deshacerlo. */
  function removeItem(kindId, id) {
    const list = state[kindId];
    for (let i = 0; i < list.length; i++) {
      if (list[i].id !== id) continue;
      const item = list.splice(i, 1)[0];
      commit('items', { kind: kindId });
      return { kind: kindId, item: item, index: i };
    }
    return null;
  }

  function restoreItem(removed) {
    if (!removed || getItem(removed.kind, removed.item.id)) return;
    const list = state[removed.kind];
    list.splice(Math.min(removed.index, list.length), 0, removed.item);
    commit('items', { kind: removed.kind });
  }

  /**
   * Para el siguiente cambio de móvil (apps) u ordenador (programs): todo
   * lo que se pasó vuelve a "Pendiente". Lo de "No la paso" se queda.
   */
  function resetMigration(kindId) {
    const today = U.todayKey();
    state[kindId].forEach(function (a) {
      if (a.migration === 'no' || a.migration === 'pendiente') return;
      a.migration = 'pendiente';
      a.updatedAt = today;
    });
    commit('items', { kind: kindId });
  }

  /**
   * Archivar no borra: el elemento deja de contar (gasto, avisos,
   * progreso) y pasa al final de su lista, plegado. Se puede recuperar.
   */
  function setArchived(kindId, id, archived) {
    const item = getItem(kindId, id);
    if (!item) return null;
    item.archived = !!archived;
    item.updatedAt = U.todayKey();
    commit('items', { kind: kindId });
    return item;
  }

  /**
   * Importación en bloque (desde Excel). Si en la misma sección ya hay un
   * elemento con el mismo nombre, se completa con lo que traiga la fila
   * (las celdas vacías no borran nada); si no, se crea. Un solo guardado.
   */
  function importItems(entries) {
    const today = U.todayKey();
    let added = 0;
    let updated = 0;
    let full = 0;              // filas que no entran porque la sección está llena
    // Cada elemento que ya existía se completa una sola vez, y nunca se
    // empareja con uno creado en esta misma importación: dos filas "Gmail"
    // (personal y trabajo) son dos cuentas, no una pisada por la otra.
    const touched = Object.create(null);

    /**
     * ¿Con qué elemento de antes va esta fila? Primero por Id (lo trae el
     * CSV exportado); si no, por nombre, y si hay varios con ese nombre,
     * por usuario o cuenta. Varios y nada que los distinga → el primero
     * que esta importación no haya tocado aún, en orden.
     */
    function match(e, list, existing) {
      if (e.id) {
        for (let i = 0; i < existing; i++) if (list[i].id === e.id) return touched[e.kind + i] ? -1 : i;
      }
      const name = U.plain(e.data.name);
      const who = U.plain(e.data.user || e.data.account || '');
      const same = [];
      for (let i = 0; i < existing; i++) {
        if (!touched[e.kind + i] && U.plain(list[i].name) === name) same.push(i);
      }
      if (!same.length) return -1;
      if (who) {
        const exact = same.filter(function (i) { return U.plain(list[i].user || list[i].account || '') === who; });
        if (exact.length) return exact[0];
        // Mismo nombre pero otro usuario: es otra cuenta, no la misma.
        if (same.every(function (i) { return list[i].user || list[i].account; })) return -1;
      }
      return same[0];
    }

    const existing = Object.create(null);
    U.KINDS.forEach(function (k) { existing[k.id] = state[k.id].length; });

    entries.forEach(function (e) {
      const kind = U.kindById(e.kind);
      const list = state[e.kind];
      const index = match(e, list, existing[e.kind]);
      if (index >= 0) touched[e.kind + index] = true;

      if (index >= 0) {
        const merged = Object.assign({}, list[index]);
        Object.keys(e.data).forEach(function (k) {
          // El nombre ya coincide: se queda como lo escribiste tú, no
          // como venga en la hoja ("netflix" no pisa a "Netflix").
          if (k === 'name') return;
          const v = e.data[k];
          if (v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)) merged[k] = v;
        });
        merged.updatedAt = today;
        const item = cleanItem(kind, merged);
        if (item) { list[index] = item; updated++; }
      } else if (list.length < MAX_ITEMS) {
        const item = cleanItem(kind, Object.assign({}, e.data, { id: U.uid(e.kind), createdAt: today, updatedAt: today }));
        if (item) { list.push(item); added++; }
      } else {
        full++;
      }
    });

    countChange(added + updated);
    save(true);
    emit('replace');
    return { added: added, updated: updated, full: full };
  }

  function setSetting(key, value) {
    const patch = {};
    patch[key] = value;
    // Pasa por el saneado completo: un valor que no está en el catálogo
    // vuelve a su valor por defecto en vez de colarse en los datos.
    state.settings = cleanState({ settings: Object.assign({}, state.settings, patch) }).settings;
    commit('settings');
  }

  /** Modo enseñar. Es lo único que se guarda mientras está encendido. */
  function setShowMode(on) {
    state.settings.showMode = !!on;
    commit('replace');
  }

  /** Con el modo enseñar encendido, una función que escribe no hace nada. */
  function guarded(fn, none) {
    return function () {
      if (state && state.settings.showMode) return none === undefined ? null : none;
      return fn.apply(null, arguments);
    };
  }

  function markExported() {
    state.settings.lastExport = U.todayKey();
    state.settings.unsaved = 0;
    commit('settings');
  }

  /**
   * «¿La usas?»: apunta la respuesta del mes (o la quita con null). Un «sí»
   * también cuenta como revisada: si la usas, sigue valiendo.
   */
  function setUsage(kindId, id, month, value) {
    const item = getItem(kindId, id);
    if (!item || !/^\d{4}-\d{2}$/.test(month)) return;
    const usage = Object.assign({}, item.usage);
    if (value === 'si' || value === 'no') usage[month] = value;
    else delete usage[month];
    item.usage = cleanUsage(usage);
    if (value === 'si') item.reviewedAt = U.todayKey();
    commit('items', { kind: kindId });
  }

  /** Revisión trimestral: "sigue igual" sin tocar nada más del elemento. */
  function markReviewed(kindId, id) {
    const item = getItem(kindId, id);
    if (!item) return;
    item.reviewedAt = U.todayKey();
    commit('items', { kind: kindId });
  }

  /* Tarjetas (list 'homeCards') y secciones ('homeSections') del Resumen. */

  /** Sube (dir -1) o baja (dir 1) un elemento un puesto. */
  function moveLayout(list, id, dir) {
    const order = state.settings[list].order.slice();
    const i = order.indexOf(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= order.length) return;
    order[i] = order[j];
    order[j] = id;
    setSetting(list, { order: order, hidden: state.settings[list].hidden });
  }

  function toggleLayout(list, id) {
    const hidden = state.settings[list].hidden.slice();
    const i = hidden.indexOf(id);
    if (i >= 0) hidden.splice(i, 1);
    else hidden.push(id);
    setSetting(list, { order: state.settings[list].order, hidden: hidden });
  }

  /** Importar una copia: misma puerta que la carga, saneado y migraciones. */
  function replaceState(raw) {
    const incoming = Math.floor(Number(raw && raw.version)) || 1;
    // La fecha de la última copia es de este navegador, no de la copia.
    const lastExport = state.settings.lastExport;
    const unsaved = state.settings.unsaved;
    state = cleanState(raw);
    migrate(incoming);
    state.settings.lastExport = lastExport;
    state.settings.showMode = false;      // es de este aparato, no de la copia
    // Lo de este navegador ha cambiado entero: cuenta como cambio sin copia.
    state.settings.unsaved = Math.min(99999, unsaved + 1);
    save(true);
    emit('replace');
  }

  /** Borrar todo: datos, contraseña y copias de rescate. Se empieza de cero, sin cifrar. */
  function reset() {
    cryptoKey = null;
    cryptoSalt = null;
    verifier = null;
    sealedText = null;
    try {
      localStorage.removeItem(BACKUP_KEY);
      localStorage.removeItem(RESCUE_KEY);
    } catch (e) { /* sin acceso */ }
    unblock();
    state = defaultState();
    save(true);
    emit('replace');
  }

  return {
    load: load, save: save, flush: flush, subscribe: subscribe, isStale: isStale, schemaVersion: schemaVersion,
    getRescues: getRescues, removeRescue: removeRescue, getBlocked: getBlocked, MAX_ITEMS: MAX_ITEMS,
    isEncrypted: isEncrypted, isLocked: isLocked, cryptoAvailable: cryptoAvailable, isEnvelope: isEnvelope,
    unlock: unlock, checkPassword: checkPassword, setPassword: setPassword, removePassword: removePassword,
    forgetAndReset: forgetAndReset, exportNow: exportNow, openBackup: openWithPassword,
    moveLayout: guarded(moveLayout), toggleLayout: guarded(toggleLayout),
    getState: getState, getSettings: getSettings, getLastError: getLastError,
    getItems: getItems, getItem: getItem, getLinked: getLinked, resolveLink: resolveLink,
    saveItem: guarded(saveItem), removeItem: guarded(removeItem), restoreItem: guarded(restoreItem),
    updateMany: guarded(updateMany, []), setShowMode: setShowMode,
    resetMigration: guarded(resetMigration), setArchived: guarded(setArchived),
    importItems: guarded(importItems, { added: 0, updated: 0, full: 0 }),
    setSetting: guarded(setSetting), markExported: guarded(markExported), markReviewed: guarded(markReviewed),
    setUsage: guarded(setUsage), replaceState: guarded(replaceState), reset: guarded(reset),
    storageUse: storageUse,
    KEY: KEY, BACKUP_KEY: BACKUP_KEY, BACKUP_DAYS: BACKUP_DAYS
  };
})();
