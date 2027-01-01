/* ============================================================
   calc.js — Cálculos: gasto, próximos cobros y vencimientos,
   seguridad de las cuentas. Funciones puras sobre el estado:
   ni escribe datos ni toca el DOM.
   ============================================================ */
window.VD = window.VD || {};

VD.calc = (function () {
  'use strict';

  const U = VD.utils;

  function periodOf(sub) {
    return U.periodById(sub.period) || U.PERIODS[0];
  }

  /**
   * Lo que pagas tú en cada cobro: tu parte si es compartida, si no el
   * precio entero. Tu parte vacía (null) es "pago todo"; 0 es "me la pagan".
   */
  function myAmount(sub) {
    return sub.myPrice !== null ? sub.myPrice : sub.price;
  }

  /** Lo que te cuesta una suscripción al mes, prorrateado. Las inactivas, 0. */
  function monthly(sub) {
    const amount = myAmount(sub);
    if (!sub.active || !amount) return 0;
    const p = periodOf(sub);
    return p.weeks ? amount * 52 / 12 / p.weeks : amount / p.months;
  }

  /**
   * Siguiente cobro a partir de hoy (incluido). La fecha guardada no se
   * toca: se le suman periodos enteros hasta alcanzar hoy. Se cuenta
   * siempre desde la fecha original y no encadenando, para que un cobro
   * del día 31 que pasa por febrero vuelva al 31 en marzo.
   */
  function nextCharge(sub, today) {
    if (!sub.nextDate) return null;
    if (sub.nextDate >= today) return sub.nextDate;

    const p = periodOf(sub);
    if (p.weeks) {
      const step = 7 * p.weeks;
      return U.addDaysKey(sub.nextDate, Math.ceil(U.daysBetween(sub.nextDate, today) / step) * step);
    }
    for (let k = 1; k < 2400; k++) {
      const key = U.addMonthsKey(sub.nextDate, k * p.months);
      if (key >= today) return key;
    }
    return null;
  }

  /**
   * Fecha de caducidad que importa hoy. Si se renueva sola y ya pasó, la
   * siguiente (un año después); si no, la guardada, aunque esté en el
   * pasado: un dominio caducado es justo lo que hay que ver.
   */
  function nextExpiry(web, today) {
    if (!web.expires) return null;
    if (web.expires >= today || !web.autoRenew) return web.expires;
    for (let k = 1; k < 200; k++) {
      const key = U.addMonthsKey(web.expires, 12 * k);
      if (key >= today) return key;
    }
    return null;
  }

  /**
   * El estado sin lo archivado. Todos los cálculos empiezan por aquí: lo
   * archivado se conserva, pero ya no suma, no avisa ni cuenta en ningún
   * progreso.
   */
  function live(state) {
    const out = {};
    U.KINDS.forEach(function (k) {
      out[k.id] = state[k.id].filter(function (it) { return !it.archived; });
    });
    return out;
  }

  /* ── Pruebas gratis ───────────────────────────────────────
     Una suscripción activa con "fin de la prueba" de hoy en adelante
     está EN PRUEBA: aún no se paga, así que no suma al gasto (se enseña
     aparte, "+ X €/mes si te quedas"). El día que acaba ya cuenta. ── */

  function inTrial(sub, today) {
    return !!(sub.active && sub.trialEnd && sub.trialEnd >= (today || U.todayKey()));
  }

  /** Días que quedan de prueba (0 = acaba hoy), o null si no está en prueba. */
  function trialDays(sub, today) {
    today = today || U.todayKey();
    return inTrial(sub, today) ? U.daysBetween(today, sub.trialEnd) : null;
  }

  /**
   * Todas las pruebas en curso, la que acaba antes primero, y las que
   * acabaron hace menos de una semana y siguen activas: ya te cobran, por
   * si se te pasó darte de baja.
   */
  function trials(state, today) {
    state = live(state);
    const ago = U.addDaysKey(today, -7);
    const running = [];
    const ended = [];
    let month = 0;
    state.subs.forEach(function (s) {
      if (!s.active || !s.trialEnd) return;
      if (s.trialEnd >= today) {
        running.push({ item: s, days: U.daysBetween(today, s.trialEnd), monthly: monthly(s) });
        month += monthly(s);
      } else if (s.trialEnd >= ago) {
        ended.push({ item: s, days: U.daysBetween(today, s.trialEnd), monthly: monthly(s) });
      }
    });
    running.sort(function (a, b) { return a.days - b.days; });
    ended.sort(function (a, b) { return b.days - a.days; });
    return { running: running, ended: ended, month: month };
  }

  /** Gasto total. Los dominios con coste anual se suman prorrateados. */
  function totals(state) {
    state = live(state);
    const today = U.todayKey();
    const byCat = Object.create(null);
    let subsMonth = 0;
    let trialMonth = 0;
    let trialSubs = 0;
    let active = 0;
    let shared = 0;

    state.subs.forEach(function (s) {
      const m = monthly(s);
      if (s.active) active++;
      if (s.active && s.myPrice !== null) shared++;
      if (inTrial(s, today)) {
        trialSubs++;
        trialMonth += m;
        return;
      }
      if (!m) return;
      subsMonth += m;
      byCat[s.category] = (byCat[s.category] || 0) + m;
    });

    // Un dominio que caducó hace más de 60 días y no se renueva solo ya no
    // se paga: deja de sumar (y de avisar, ver upcoming).
    const cutoff = U.addDaysKey(U.todayKey(), -60);
    const websYear = state.webs.reduce(function (sum, w) {
      if (!w.autoRenew && w.expires && w.expires < cutoff) return sum;
      return sum + (w.price || 0);
    }, 0);

    const kind = U.kindById('subs');
    const categories = Object.keys(byCat)
      .map(function (id) { return { cat: U.byId(kind.cats, id), month: byCat[id] }; })
      .sort(function (a, b) { return b.month - a.month; });

    return {
      subsMonth: subsMonth,
      websYear: websYear,
      month: subsMonth + websYear / 12,
      year: subsMonth * 12 + websYear,
      activeSubs: active,
      sharedSubs: shared,
      trialSubs: trialSubs,
      trialMonth: trialMonth,
      categories: categories
    };
  }

  /**
   * Lo que pasa en los próximos `days` días: cobros, renovaciones,
   * caducidades y fin de garantías. Los dominios caducados que no se
   * renuevan solos se enseñan aunque ya hayan pasado (hasta 60 días).
   */
  function upcoming(state, today, days) {
    state = live(state);
    const until = U.addDaysKey(today, days);
    const out = [];

    state.subs.forEach(function (s) {
      if (!s.active) return;

      // La prueba gratis va primero: el aviso sirve antes del cobro, no después.
      if (s.trialEnd && s.trialEnd >= today && s.trialEnd <= until) {
        out.push({ date: s.trialEnd, kind: 'subs', item: s, soon: true, trial: true,
                   text: '🎁 Acaba la prueba gratis' + (myAmount(s) ? ' (luego ' + U.money(myAmount(s)) + ')' : '') +
                         ' · date de baja si no la quieres' });
      }

      const date = nextCharge(s, today);
      if (!date || date > until || date === s.trialEnd) return;
      // Un "próximo cobro" dentro de la prueba no existe: no se cobra.
      if (inTrial(s, today) && date < s.trialEnd) return;
      let text = 'Renovación';
      if (s.price) {
        text = 'Cobro de ' + U.money(s.price);
        if (s.myPrice !== null && s.myPrice !== s.price) text += ' (tu parte ' + U.money(s.myPrice) + ')';
      }
      out.push({ date: date, kind: 'subs', item: s, text: text });
    });

    state.webs.forEach(function (w) {
      const date = nextExpiry(w, today);
      if (!date || date > until || date < U.addDaysKey(today, -60)) return;
      out.push({ date: date, kind: 'webs', item: w, overdue: date < today,
                 text: date < today ? 'Caducó' : w.autoRenew
                   ? 'Se renueva' + (w.price ? ' · ' + U.money(w.price) : '')
                   : 'Caduca: renueva a mano' });
    });

    state.licenses.forEach(function (l) {
      if (!l.expires || l.expires > until || l.expires < U.addDaysKey(today, -30)) return;
      out.push({ date: l.expires, kind: 'licenses', item: l, overdue: l.expires < today,
                 text: l.expires < today ? 'Caducó la licencia' : 'Caduca la licencia' });
    });

    // Documentos: con 3 meses de margen (las citas para renovar tardan),
    // y los caducados hasta un mes después.
    const docsUntil = U.addDaysKey(today, Math.max(days, DOC_DAYS));
    state.docs.forEach(function (doc) {
      if (!doc.expires || doc.expires > docsUntil || doc.expires < U.addDaysKey(today, -30)) return;
      const n = U.daysBetween(today, doc.expires);
      out.push({ date: doc.expires, kind: 'docs', item: doc, overdue: n < 0, soon: n <= 30,
                 text: n < 0 ? 'Caducó: renuévalo' : 'Caduca: pide cita para renovarlo' });
    });

    state.devices.forEach(function (d) {
      if (!d.warrantyUntil || d.warrantyUntil < today || d.warrantyUntil > until) return;
      if (d.status === 'vendido') return;
      out.push({ date: d.warrantyUntil, kind: 'devices', item: d, text: 'Se acaba la garantía' });
    });

    return out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  }

  /** Lo que se cobra de aquí a fin de mes: tu parte, sin las pruebas en curso. */
  function dueThisMonth(state, today) {
    const d = U.fromKey(today);
    const end = U.addDaysKey(today, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate());
    return live(state).subs.reduce(function (t, s) {
      if (!s.active || inTrial(s, today)) return t;
      const next = nextCharge(s, today);
      return next && next <= end ? t + (myAmount(s) || 0) : t;
    }, 0);
  }

  /* ── Inventario ───────────────────────────────────────────
     Cuánto tienes de cada sección y cómo está, en una línea. Primero lo
     que hay que atender; si no hay nada, lo que mejor la describe.
     { count, text, tone: 'ok' | 'warn' | 'danger' | '', money } ── */

  function plural(n, one, more) { return n + ' ' + (n === 1 ? one : more); }

  /** Lo que caduca: [caducado, caduca pronto] y, si no hay nada, `fine`. */
  function expiryRow(list, today, soonDays, words, fine) {
    const soon = U.addDaysKey(today, soonDays);
    const late = list.filter(function (x) { return x.expires && x.expires < today; }).length;
    const near = list.filter(function (x) { return x.expires && x.expires >= today && x.expires <= soon; }).length;
    if (!late && !near) return { text: fine, tone: 'ok' };
    return { text: [late ? plural(late, words[0], words[1]) : '', near ? plural(near, 'caduca pronto', 'caducan pronto') : ''].filter(Boolean).join(' · '),
             tone: late ? 'danger' : 'warn' };
  }

  const DEVICE_WORDS = { uso: ['en uso', 'en uso'], guardado: ['guardado', 'guardados'], prestado: ['prestado', 'prestados'],
                         vendido: ['vendido', 'vendidos'], roto: ['roto', 'rotos'] };

  const INVENTORY = {
    subs: function (list, state, today) {
      const charged = cancels(state, today).filter(function (x) { return x.st.state === 'charged'; }).length;
      const ending = trials(state, today).running.filter(function (x) { return x.days <= 7; }).length;
      const month = list.reduce(function (t, s) { return inTrial(s, today) ? t : t + monthly(s); }, 0);
      return { text: U.money(month) + ' al mes' +
                 (charged ? ' · ' + plural(charged, 'baja sigue activa', 'bajas siguen activas')
                  : ending ? ' · ' + plural(ending, 'prueba acaba pronto', 'pruebas acaban pronto') : ''),
               tone: charged ? 'danger' : ending ? 'warn' : '', money: true };
    },
    accounts: function (list, state, today) {
      const sec = security(state, today);
      if (sec.important.length) return { text: plural(sec.important.length, 'importante', 'importantes') + ' sin verificación', tone: 'danger' };
      if (sec.without) return { text: sec.without + ' sin verificación', tone: 'warn' };
      if (sec.stalePw.length) return { text: plural(sec.stalePw.length, 'contraseña vieja', 'contraseñas viejas'), tone: 'warn' };
      return { text: 'Todas con verificación', tone: 'ok' };
    },
    apps: function (list, state) { return migrationRow(state, 'apps', 'móvil', 'migradas'); },
    programs: function (list, state) { return migrationRow(state, 'programs', 'ordenador', 'migrados'); },
    devices: function (list, state, today) {
      const charge = deviceCare(state, today).toCharge.length;
      const text = U.DEVICE_STATUS.map(function (s) {
        const n = list.filter(function (d) { return d.status === s.id; }).length;
        return n ? plural(n, DEVICE_WORDS[s.id][0], DEVICE_WORDS[s.id][1]) : '';
      }).filter(Boolean).join(', ');
      return { text: text + (charge ? ' · ' + charge + ' por cargar' : ''), tone: charge ? 'warn' : '' };
    },
    licenses: function (list, state, today) { return expiryRow(list, today, 30, ['caducada', 'caducadas'], 'Todas en vigor'); },
    docs: function (list, state, today) { return expiryRow(list, today, DOC_DAYS, ['caducado', 'caducados'], 'Todo en vigor'); },
    copies: function (list, state, today) {
      const cp = copies(state, today);
      const soon = cp.pending.length - cp.late;
      return cp.late ? { text: plural(cp.late, 'atrasada', 'atrasadas'), tone: 'danger' }
           : soon ? { text: plural(soon, 'toca', 'tocan') + ' esta semana', tone: 'warn' }
           : { text: 'Todas al día', tone: 'ok' };
    },
    webs: function (list, state, today) {
      // Las que se renuevan solas no caducan: su fecha es la próxima renovación.
      const row = expiryRow(list.filter(function (w) { return !w.autoRenew; }), today, 30, ['caducada', 'caducadas'], '');
      if (row.text) return row;
      const year = list.reduce(function (t, w) { return t + (w.price || 0); }, 0);
      return year ? { text: U.money(year) + ' al año', tone: '', money: true } : { text: 'Todo en vigor', tone: 'ok' };
    }
  };

  function migrationRow(state, kindId, what, done) {
    const m = migration(state, kindId);
    if (!m.total || !m.done) return { text: 'Cambio de ' + what + ' sin empezar', tone: '' };
    return m.done === m.total ? { text: 'Cambio de ' + what + ' terminado', tone: 'ok' }
                              : { text: m.done + ' de ' + m.total + ' ' + done, tone: '' };
  }

  function inventory(state, today) {
    const L = live(state);
    const out = {};
    U.KINDS.forEach(function (k) {
      const list = L[k.id];
      const row = list.length ? INVENTORY[k.id](list, state, today)
                              : { text: state[k.id].length ? 'Todo archivado' : 'Nada apuntado', tone: '' };
      out[k.id] = { count: list.length, text: row.text, tone: row.tone, money: !!row.money };
    });
    return out;
  }

  /** La fila «Correos» (salen de tus cuentas y suscripciones); null si no hay ninguno. */
  function inventoryEmails(state) {
    const mails = emails(state);
    if (!mails.length) return null;
    const no = mails.filter(function (m) { return m.self && m.self.twofa === 'no'; }).length;
    const lost = mails.filter(function (m) { return !m.self; }).length;
    return { count: mails.length,
             text: no ? no + ' sin verificación' : lost ? lost + ' sin su cuenta apuntada' : 'Todos con verificación',
             tone: no ? 'danger' : lost ? 'warn' : 'ok' };
  }

  /**
   * Cuentas sin verificación en dos pasos; las importantes, primero. Las
   * borradas no cuentan; las que vas a borrar sí, porque aún existen.
   */
  function security(state, today) {
    state = live(state);
    today = today || U.todayKey();
    const alive = state.accounts.filter(function (a) { return a.status !== 'borrada'; });
    const without = alive.filter(function (a) { return a.twofa === 'no'; });
    const yearAgo = U.addDaysKey(today, -PW_DAYS);
    return {
      total: alive.length,
      without: without.length,
      important: without.filter(function (a) { return a.important; }),
      // Importantes con la contraseña cambiada hace más de un año (solo si apuntaste la fecha).
      stalePw: alive.filter(function (a) { return a.important && a.pwChanged && a.pwChanged < yearAgo; })
        .sort(function (a, b) { return a.pwChanged < b.pwChanged ? -1 : 1; })
    };
  }

  const PW_DAYS = 365;   // contraseña de una cuenta importante: un año
  const DOC_DAYS = 90;   // documentos: avisar 3 meses antes

  /* ── Copias de seguridad ──────────────────────────────────
     Cada copia tiene una frecuencia y la fecha de la última vez. Toca
     cuando pasa la frecuencia; sin fecha, nunca se ha hecho (o nunca se
     ha comprobado), que es justo lo que hay que arreglar. ───── */

  const SOON_DAYS = 7;

  /**
   * { state: 'never' | 'late' | 'soon' | 'ok', due, days }
   * `days` son los que faltan hasta que toque (negativos si ya tocó).
   */
  function copyStatus(copy, today) {
    if (!copy.lastDate) return { state: 'never', due: null, days: null };
    const freq = U.byId(U.COPY_FREQ, copy.frequency) || U.COPY_FREQ[0];
    const due = U.addDaysKey(copy.lastDate, freq.days);
    const days = U.daysBetween(today, due);
    return { state: days < 0 ? 'late' : days <= SOON_DAYS ? 'soon' : 'ok', due: due, days: days };
  }

  /** Las que hay que atender, de la más urgente a la menos. */
  function copies(state, today) {
    state = live(state);
    const pending = state.copies
      .map(function (c) { return { item: c, status: copyStatus(c, today) }; })
      .filter(function (x) { return x.status.state !== 'ok'; })
      .sort(function (a, b) {
        // Nunca hechas primero; luego por días que faltan (o que sobran).
        const da = a.status.days === null ? -Infinity : a.status.days;
        const db = b.status.days === null ? -Infinity : b.status.days;
        return da - db;
      });
    return {
      total: state.copies.length,
      late: pending.filter(function (x) { return x.status.state !== 'soon'; }).length,
      pending: pending
    };
  }

  /* ── Cuidado de dispositivos ──────────────────────────────
     Dos preguntas: ¿toca cargarlo? (si tiene aviso de carga) y ¿lo uso?
     (último uso hace más de IDLE_DAYS). Lo vendido o roto no cuenta. ── */

  const IDLE_DAYS = 182;     // seis meses sin usarlo: ¿lo guardas, lo vendes?

  /**
   * Qué se sigue de un dispositivo: { use, charge }. Lo elegido en
   * «Seguimiento de uso y carga»; en Automático, lo que toca a su tipo
   * (U.DEVICE_TRACK_AUTO), más la carga si le pusiste aviso de carga.
   */
  function deviceTrack(d) {
    let mode = d.track && d.track !== 'auto' ? d.track : (U.DEVICE_TRACK_AUTO[d.category] || 'no');
    if ((!d.track || d.track === 'auto') && d.chargeEvery && d.chargeEvery !== 'no') {
      mode = mode === 'uso' || mode === 'ambos' ? 'ambos' : 'carga';
    }
    return { use: mode === 'ambos' || mode === 'uso', charge: mode === 'ambos' || mode === 'carga' };
  }

  /**
   * { charge: 'none' | 'never' | 'late' | 'soon' | 'ok', due, days, idle, idleDays }
   * `days` = días hasta que toque cargar (negativos si ya tocó). Lo que no
   * se sigue (deviceTrack) no avisa: ni carga ni «sin usar».
   */
  function deviceStatus(d, today) {
    const out = { charge: 'none', due: null, days: null, idle: false, idleDays: null };
    if (d.status === 'vendido' || d.status === 'roto') return out;
    const track = deviceTrack(d);

    const freq = track.charge ? U.byId(U.CHARGE_FREQ, d.chargeEvery) : null;
    if (freq && freq.days) {
      if (!d.lastCharged) out.charge = 'never';
      else {
        out.due = U.addDaysKey(d.lastCharged, freq.days);
        out.days = U.daysBetween(today, out.due);
        out.charge = out.days < 0 ? 'late' : out.days <= SOON_DAYS ? 'soon' : 'ok';
      }
    }
    if (track.use && d.lastUsed) {
      out.idleDays = U.daysBetween(d.lastUsed, today);
      out.idle = out.idleDays > IDLE_DAYS;
    }
    return out;
  }

  /**
   * Vida de un dispositivo: { age, life, left, pct, tone, own } en años, o
   * null sin fecha de compra (o si ya no lo tienes). La duración es la
   * tuya o la habitual de su tipo (U.DEVICE_LIFE).
   */
  function deviceLife(d, today) {
    if (d.status === 'vendido' || d.status === 'roto' || !d.purchaseDate || d.purchaseDate > today) return null;
    const life = d.lifeYears || U.DEVICE_LIFE[d.category] || 5;
    const age = U.daysBetween(d.purchaseDate, today) / 365.25;
    const pct = Math.round(age / life * 100);
    return { age: age, life: life, left: life - age, pct: pct, own: !!d.lifeYears,
             tone: age >= life ? 'danger' : pct >= 80 ? 'warn' : 'ok' };
  }

  /** Los dispositivos con vida calculada, del más gastado al menos. */
  function lives(state, today) {
    return live(state).devices.map(function (d) { return { item: d, life: deviceLife(d, today) }; })
      .filter(function (x) { return x.life; })
      .sort(function (a, b) { return b.life.pct - a.life.pct; });
  }

  /* Lo que ya no se usa no merece preguntas. */
  const WORTH = {
    subs: function (x) { return x.active; },
    accounts: function (x) { return x.status === 'uso'; },
    apps: function (x) { return x.migration !== 'no'; },
    programs: function (x) { return x.migration !== 'no'; },
    devices: function (x) { return x.status !== 'vendido' && x.status !== 'roto'; }
  };

  /**
   * Los datos clave sin apuntar: { pending: [{ kind, item, field, key }], total }.
   * `scope` = { kind, id } para preguntar solo por una sección o un elemento.
   * Lo marcado como «No hace falta» no cuenta. Las cuentas importantes, antes.
   */
  function missing(state, scope) {
    const s = scope || {};
    const skip = Object.create(null);
    state.settings.completeSkip.forEach(function (k) { skip[k] = true; });
    const all = live(state);
    const out = { pending: [], total: 0 };
    U.KINDS.forEach(function (kind) {
      if (s.kind && s.kind !== kind.id) return;
      const keys = U.KEY_FIELDS[kind.id] || [];
      const list = all[kind.id].filter(function (it) {
        return (!s.id || s.id === it.id) && (!WORTH[kind.id] || WORTH[kind.id](it));
      }).sort(function (a, b) {
        return ((b.important ? 1 : 0) - (a.important ? 1 : 0)) || a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
      });
      list.forEach(function (it) {
        keys.forEach(function (k) {
          const key = kind.id + ':' + it.id + ':' + k;
          if (skip[key]) return;
          out.total++;
          if (!U.isBlank(k, it[k])) return;
          out.pending.push({ kind: kind.id, item: it, key: key, field: kind.fields.filter(function (f) { return f.key === k; })[0] });
        });
      });
    });
    return out;
  }

  /** Lo que toca cargar (más urgente primero) y lo que lleva tiempo sin usarse. */
  function deviceCare(state, today) {
    state = live(state);
    const rows = state.devices.map(function (d) { return { item: d, status: deviceStatus(d, today) }; });
    const toCharge = rows.filter(function (x) { return ['never', 'late', 'soon'].indexOf(x.status.charge) >= 0; })
      .sort(function (a, b) {
        const da = a.status.days === null ? -Infinity : a.status.days;
        const db = b.status.days === null ? -Infinity : b.status.days;
        return da - db;
      });
    const idle = rows.filter(function (x) { return x.status.idle; })
      .sort(function (a, b) { return b.status.idleDays - a.status.idleDays; });
    return { toCharge: toCharge, idle: idle };
  }

  /**
   * Dispositivos parados en un cajón: guardados, o sin usar más de
   * IDLE_DAYS. Con su valor estimado sumado: lo que podrías sacar
   * vendiéndolos. `all` es el valor de todos los que siguen contigo.
   */
  function stored(state, today) {
    state = live(state);
    const kept = state.devices.filter(function (d) { return d.status !== 'vendido' && d.status !== 'roto'; });
    const items = kept.filter(function (d) {
      return d.status === 'guardado' || deviceStatus(d, today).idle;
    }).sort(function (a, b) { return (b.value || 0) - (a.value || 0); });
    const sum = function (list) { return list.reduce(function (t, d) { return t + (d.value || 0); }, 0); };
    return {
      items: items,
      total: sum(items),
      noValue: items.filter(function (d) { return !d.value; }).length,
      all: sum(kept)
    };
  }

  /* ── Correos ──────────────────────────────────────────────
     Qué arrastra cada email: las cuentas cuyo usuario es ese correo y
     las suscripciones, apps, programas y licencias con ese correo como
     cuenta asociada. Si pierdes el correo, pierdes la forma de
     recuperarlas todas. ───── */

  const EMAIL_RE = /[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[a-z]{2,}/i;

  /** El primer email que aparece en un texto, en minúsculas; '' si no hay. */
  function emailIn(text) {
    const m = typeof text === 'string' ? text.match(EMAIL_RE) : null;
    return m ? m[0].toLowerCase() : '';
  }

  function emails(state) {
    state = live(state);
    const map = Object.create(null);
    const entry = function (email) {
      if (!map[email]) map[email] = { email: email, self: null, deps: [], important: 0 };
      return map[email];
    };

    state.accounts.forEach(function (a) {
      if (a.status === 'borrada') return;
      const email = emailIn(a.user);
      if (!email) return;
      const e = entry(email);
      // La cuenta del propio correo: categoría Correo, o la del dominio
      // ("Gmail" para algo@gmail.com). Esa no "depende": ES el correo.
      const domain = U.plain(email.split('@')[1].split('.')[0]);
      if (!e.self && (a.category === 'correo' || U.plain(a.name).indexOf(domain) >= 0)) {
        e.self = a;
        return;
      }
      e.deps.push({ kind: 'accounts', item: a });
      if (a.important) e.important++;
    });

    ['subs', 'apps', 'programs', 'licenses'].forEach(function (kindId) {
      state[kindId].forEach(function (it) {
        if (kindId === 'subs' && !it.active) return;
        const email = emailIn(it.account);
        if (email) entry(email).deps.push({ kind: kindId, item: it });
      });
    });

    return Object.keys(map).map(function (k) { return map[k]; })
      .filter(function (e) { return e.deps.length > 0 || e.self; })
      .sort(function (a, b) { return b.deps.length - a.deps.length || a.email.localeCompare(b.email); });
  }

  /* ── Cambio de correo ─────────────────────────────────────
     Lo que usa un email: el usuario de las cuentas y la cuenta asociada
     de suscripciones, apps, programas y licencias. ─────────── */

  const EMAIL_FIELDS = { accounts: 'user', subs: 'account', apps: 'account', programs: 'account', licenses: 'account' };

  function emailUsers(state, email) {
    email = String(email || '').trim().toLowerCase();
    if (!email) return [];
    const L = live(state);
    const out = [];
    Object.keys(EMAIL_FIELDS).forEach(function (kindId) {
      const field = EMAIL_FIELDS[kindId];
      L[kindId].forEach(function (it) {
        if (kindId === 'accounts' && it.status === 'borrada') return;
        if (String(it[field] || '').toLowerCase().indexOf(email) >= 0) out.push({ kind: kindId, item: it, field: field });
      });
    });
    return out;
  }

  /* ── Revisión trimestral ──────────────────────────────────
     Lo que lleva más de REVIEW_DAYS sin tocarse ni revisarse: ¿sigue
     igual, lo editas o lo archivas? Lo ya cerrado (cuentas borradas,
     dispositivos vendidos) no hace falta revisarlo. ───── */

  const REVIEW_DAYS = 91;

  function lastTouch(it) {
    return [it.createdAt, it.updatedAt, it.reviewedAt]
      .filter(Boolean).sort().pop() || null;
  }

  function reviewQueue(state, today) {
    state = live(state);
    const limit = U.addDaysKey(today, -REVIEW_DAYS);
    const out = [];
    U.KINDS.forEach(function (k) {
      state[k.id].forEach(function (it) {
        if (k.id === 'accounts' && it.status === 'borrada') return;
        if (k.id === 'devices' && it.status === 'vendido') return;
        const last = lastTouch(it);
        if (last && last <= limit) out.push({ kind: k.id, item: it, last: last });
      });
    });
    // Lo más olvidado primero.
    return out.sort(function (a, b) { return a.last < b.last ? -1 : a.last > b.last ? 1 : 0; });
  }

  /* ── ¿La usas? ────────────────────────────────────────────
     Una respuesta al mes por suscripción activa (item.usage). Dos meses
     seguidos con «no» = sugerencia de baja, con lo que ahorrarías. ── */

  function prevMonth(month) {
    const p = month.split('-').map(Number);
    const d = new Date(p[0], p[1] - 2, 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }

  /** Meses seguidos sin usarla, contando desde este mes (o el anterior si este aún no se ha contestado). */
  function unusedStreak(sub, month) {
    const usage = sub.usage || {};
    let m = usage[month] ? month : prevMonth(month);
    let n = 0;
    while (usage[m] === 'no' && n < 24) { n++; m = prevMonth(m); }
    return n;
  }

  function usage(state, today) {
    state = live(state);
    const month = today.slice(0, 7);
    const subs = state.subs.filter(function (s) { return s.active; });
    const pending = subs.filter(function (s) { return !(s.usage || {})[month]; })
      .sort(function (a, b) { return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }); });
    const idle = subs.map(function (s) { return { item: s, months: unusedStreak(s, month), yearly: monthly(s) * 12 }; })
      .filter(function (x) { return x.months >= 2; })
      .sort(function (a, b) { return b.yearly - a.yearly; });
    return { month: month, pending: pending, idle: idle, total: subs.length,
             saving: idle.reduce(function (t, x) { return t + x.yearly; }, 0) };
  }

  /* ── Salud digital ────────────────────────────────────────
     Una nota de 0 a 100 hecha de seis partes con su peso. Solo cuentan
     las partes que aplican (sin cuentas, no hay verificación que medir).
     Cada cosa pendiente es una tarea con los puntos que sumaría. ───── */

  function health(state, today, settings) {
    const L = live(state);
    const parts = [];
    const tasks = [];
    const alive = L.accounts.filter(function (a) { return a.status !== 'borrada'; });
    const items = U.KINDS.reduce(function (n, k) { return n + L[k.id].length; }, 0);
    if (!items) return null;

    // 1. Verificación en dos pasos (las importantes valen doble).
    if (alive.length) {
      const w = function (a) { return a.important ? 2 : 1; };
      const total = alive.reduce(function (t, a) { return t + w(a); }, 0);
      const ok = alive.filter(function (a) { return a.twofa !== 'no'; }).reduce(function (t, a) { return t + w(a); }, 0);
      parts.push({ id: 'twofa', name: 'Verificación', weight: 30, value: ok / total });
      alive.filter(function (a) { return a.twofa === 'no'; }).forEach(function (a) {
        tasks.push({ part: 'twofa', share: w(a) / total, kind: 'accounts', item: a,
                     text: 'Activa la verificación en dos pasos en ' + a.name });
      });
    }

    // 2. Cómo recuperar las cuentas importantes.
    const important = alive.filter(function (a) { return a.important; });
    if (important.length) {
      const ok = important.filter(function (a) { return a.recovery; }).length;
      parts.push({ id: 'recovery', name: 'Recuperación', weight: 10, value: ok / important.length });
      important.filter(function (a) { return !a.recovery; }).forEach(function (a) {
        tasks.push({ part: 'recovery', share: 1 / important.length, kind: 'accounts', item: a,
                     text: 'Apunta cómo recuperar ' + a.name });
      });
    }

    // 3. Correos: su cuenta apuntada (30 %), con verificación (50 %) y recuperación (20 %).
    const mails = emails(state);
    if (mails.length) {
      let sum = 0;
      mails.forEach(function (m) {
        const self = m.self;
        sum += (self ? 0.3 : 0) + (self && self.twofa !== 'no' ? 0.5 : 0) + (self && self.recovery ? 0.2 : 0);
        if (!self) tasks.push({ part: 'emails', share: 1 / mails.length, action: 'add-accounts',
                                text: 'Apunta la cuenta de tu correo ' + m.email });
        else {
          if (self.twofa === 'no') tasks.push({ part: 'emails', share: 0.5 / mails.length, kind: 'accounts', item: self,
                                                text: 'Protege tu correo ' + m.email + ' con verificación en dos pasos' });
          if (!self.recovery) tasks.push({ part: 'emails', share: 0.2 / mails.length, kind: 'accounts', item: self,
                                           text: 'Apunta cómo recuperar tu correo ' + m.email });
        }
      });
      parts.push({ id: 'emails', name: 'Correos', weight: 20, value: sum / mails.length });
    }

    // 4. Copias de seguridad al día (sin ninguna apuntada, 0: es lo primero).
    if (L.copies.length) {
      const st = L.copies.map(function (c) { return { item: c, s: copyStatus(c, today) }; });
      const ok = st.filter(function (x) { return x.s.state === 'ok' || x.s.state === 'soon'; }).length;
      parts.push({ id: 'copies', name: 'Copias', weight: 20, value: ok / st.length });
      st.filter(function (x) { return x.s.state === 'late' || x.s.state === 'never'; }).forEach(function (x) {
        tasks.push({ part: 'copies', share: 1 / st.length, kind: 'copies', item: x.item,
                     text: (x.item.method === 'auto' ? 'Comprueba la copia «' : 'Haz la copia «') + x.item.name + '»' });
      });
    } else {
      parts.push({ id: 'copies', name: 'Copias', weight: 20, value: 0 });
      tasks.push({ part: 'copies', share: 1, action: 'add-copies', text: 'Apunta tus copias de seguridad (fotos, móvil, documentos)' });
    }

    // 5. Copia de los datos de esta app.
    const last = settings && settings.lastExport;
    const days = last ? U.daysBetween(last, today) : null;
    parts.push({ id: 'export', name: 'Copia de la app', weight: 10, value: days === null ? 0 : days <= 30 ? 1 : days <= 60 ? 0.5 : 0 });
    if (days === null || days > 30) tasks.push({ part: 'export', share: 1, action: 'backup', text: 'Guarda una copia de los datos de esta app' });

    // 6. Revisión trimestral al día.
    const queue = reviewQueue(state, today).length;
    parts.push({ id: 'review', name: 'Revisión', weight: 10, value: 1 - queue / items });
    if (queue) tasks.push({ part: 'review', share: queue / items, action: 'review',
                            text: 'Revisa ' + queue + (queue === 1 ? ' cosa' : ' cosas') + ' sin tocar en 3 meses' });

    const totalW = parts.reduce(function (t, p) { return t + p.weight; }, 0);
    const score = Math.round(parts.reduce(function (t, p) { return t + p.weight * p.value; }, 0) / totalW * 100);
    const weightOf = {};
    parts.forEach(function (p) { weightOf[p.id] = p.weight; });
    tasks.forEach(function (t) { t.gain = Math.max(1, Math.round(weightOf[t.part] * t.share / totalW * 100)); });
    tasks.sort(function (a, b) { return b.gain - a.gain; });
    return { score: score, parts: parts, tasks: tasks };
  }

  /* ── ¿Y si pierdo el móvil? ───────────────────────────────
     Qué depende del teléfono: verificación por SMS (llega a tu número:
     se recupera con un duplicado de la SIM), por app autenticadora (vive
     en el móvil: hacen falta los códigos de respaldo) y la recuperación
     que pasa por el móvil. ─────────────────────────────────── */

  const PHONE_RE = /m[oó]vil|tel[eé]fono|sms|n[uú]mero|whatsapp/i;

  function phoneRisk(state) {
    const L = live(state);
    const alive = L.accounts.filter(function (a) { return a.status !== 'borrada'; });
    const byName = function (a, b) { return (b.important - a.important) || a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }); };
    return {
      sms: alive.filter(function (a) { return a.twofa === 'sms'; }).sort(byName),
      app: alive.filter(function (a) { return a.twofa === 'app'; }).sort(byName),
      recovery: alive.filter(function (a) { return a.twofa !== 'sms' && a.twofa !== 'app' && PHONE_RE.test(a.recovery || ''); }).sort(byName),
      banks: alive.filter(function (a) { return a.category === 'banca'; }).sort(byName),
      phones: L.devices.filter(function (d) { return d.category === 'movil' && d.status !== 'vendido' && d.status !== 'roto'; }),
      authApps: L.apps.filter(function (a) { return /autentica|authenticator|2fa|authy/i.test(a.name + ' ' + (a.transfer || '')); }),
      mails: emails(state)
    };
  }

  /** Cuentas que quieres borrar y las que ya borraste. */
  function cleanup(state) {
    state = live(state);
    return {
      pending: state.accounts.filter(function (a) { return a.status === 'borrar'; }),
      done: state.accounts.filter(function (a) { return a.status === 'borrada'; }).length
    };
  }

  /**
   * Cómo va el cambio de móvil (kindId 'apps') o de ordenador
   * ('programs'). Lo que no se pasa no cuenta en el total: si no, el
   * 100 % sería imposible.
   */
  function migration(state, kindId) {
    state = live(state);
    const counted = state[kindId || 'apps'].filter(function (a) { return a.migration !== 'no'; });
    const left = counted.filter(function (a) { return a.migration !== 'lista'; });
    return {
      total: counted.length,
      done: counted.length - left.length,
      // Las instaladas primero: están a un paso de terminar.
      left: left.sort(function (a, b) {
        if (a.migration !== b.migration) return a.migration === 'instalada' ? -1 : 1;
        return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
      })
    };
  }

  /* ── Bajas en curso ───────────────────────────────────────
     Pediste la baja: ¿llegó la confirmación? ¿Ha pasado el último cobro
     y sigue activa? Al marcarla como dada de baja (pausada), sale. ─── */

  function byName(a, b) {
    return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
  }

  function cancelState(sub, today) {
    if (!sub.cancelAsked || !sub.active) return null;
    if (sub.lastCharge && sub.lastCharge < today) {
      return { state: 'charged', tone: 'danger', order: 0, text: '¿Te han vuelto a cobrar?' };
    }
    if (!sub.cancelConfirmed) return { state: 'waiting', tone: 'warn', order: 1, text: 'Baja sin confirmar' };
    return { state: 'confirmed', tone: 'ok', order: 2, text: 'Baja confirmada' };
  }

  function cancels(state, today) {
    return live(state).subs
      .map(function (s) { return { item: s, st: cancelState(s, today) }; })
      .filter(function (x) { return x.st; })
      .sort(function (a, b) {
        return a.st.order - b.st.order || (a.item.lastCharge || '9').localeCompare(b.item.lastCharge || '9');
      });
  }

  /* ── Espacio en la nube ───────────────────────────────────
     GB usados de cada nube (suscripciones de nube y cuentas con espacio
     gratis), aviso al 90 % y si pagas más de una. ───────────── */

  const CLOUD_FULL = 90;

  /** { used, total, pct, full } o null si no se sabe el total. */
  function storage(it) {
    if (!(it.storageTotal > 0)) return null;
    const known = typeof it.storageUsed === 'number';
    const pct = known ? Math.round(it.storageUsed / it.storageTotal * 100) : null;
    return { used: known ? it.storageUsed : null, total: it.storageTotal, pct: pct, full: pct !== null && pct >= CLOUD_FULL };
  }

  function clouds(state, today) {
    const L = live(state);
    const items = L.subs.filter(function (s) { return s.active && (s.category === 'nube' || storage(s)); })
      .map(function (s) { return { kind: 'subs', item: s, st: storage(s) }; })
      .concat(L.accounts.filter(function (a) { return a.status !== 'borrada' && storage(a); })
        .map(function (a) { return { kind: 'accounts', item: a, st: storage(a) }; }));
    const pctOf = function (x) { return x.st && x.st.pct !== null ? x.st.pct : -1; };
    items.sort(function (a, b) { return pctOf(b) - pctOf(a) || byName(a.item, b.item); });
    const paid = L.subs.filter(function (s) {
      return s.active && s.category === 'nube' && !inTrial(s, today) && (myAmount(s) || 0) > 0;
    }).sort(byName);
    return {
      items: items,
      full: items.filter(function (x) { return x.st && x.st.full; }),
      unknown: items.filter(function (x) { return !x.st || x.st.used === null; }),
      paid: paid,
      paidMonth: paid.reduce(function (s, x) { return s + monthly(x); }, 0)
    };
  }

  /* ── Entras con Google, Apple… ────────────────────────────
     Lo que cae si pierdes una de esas cuentas, y cómo está protegida
     esa cuenta (la tuya de Google, entre tus cuentas). ───────── */

  function signins(state) {
    const L = live(state);
    const alive = L.accounts.filter(function (a) { return a.status !== 'borrada'; });
    return U.PROVIDERS.map(function (p) {
      const accounts = alive.filter(function (a) { return a.signin === p.id; }).sort(byName);
      const apps = L.apps.filter(function (a) { return a.login === p.id && a.migration !== 'no'; }).sort(byName);
      const own = alive.filter(function (a) { return a.signin !== p.id && p.re.test(U.plain(a.name)); })
        .sort(function (a, b) { return (b.important ? 1 : 0) - (a.important ? 1 : 0); })[0] || null;
      return { provider: p, accounts: accounts, apps: apps, total: accounts.length + apps.length, own: own };
    }).filter(function (x) { return x.total; });
  }

  /** Cuentas vivas sin decir cómo entras. */
  function signinUnknown(state) {
    return live(state).accounts.filter(function (a) { return a.status !== 'borrada' && !a.signin; });
  }

  /* ── Mapa de tus datos ────────────────────────────────────
     Dónde están tus fotos, contactos… (lo dices tú en el mapa) y qué
     copias los cubren (por su categoría). De ahí sale la frase. ─── */

  function dataMap(state, today) {
    const L = live(state);
    const map = state.settings.dataMap || {};
    return U.DATA_TYPES.map(function (t) {
      const m = map[t.id] || { where: '', note: '' };
      const copies = L.copies.filter(function (c) { return t.copyCats.indexOf(c.category) >= 0; })
        .map(function (c) { return { item: c, status: copyStatus(c, today) }; });
      const good = copies.filter(function (c) { return c.status.state === 'ok' || c.status.state === 'soon'; });
      const your = 'Tus ' + t.name.toLowerCase();
      let tone = 'muted';
      let text = 'Sin decir dónde están';
      if (m.where === 'no') text = 'No lo usas';
      else if (good.length) { tone = 'ok'; text = 'Con copia al día: ' + good[0].item.name; }
      else if (copies.length) { tone = 'warn'; text = 'Tienen copia, pero está atrasada o sin hacer'; }
      else if (m.where === 'movil') { tone = 'danger'; text = your + ' solo están en el móvil, sin copia'; }
      else if (m.where === 'ordenador') { tone = 'danger'; text = your + ' solo están en el ordenador, sin copia'; }
      else if (m.where === 'disco') { tone = 'warn'; text = 'Solo en un disco: si falla, se pierden'; }
      else if (m.where === 'nube') { tone = 'warn'; text = 'Solo en la nube: si pierdes esa cuenta, se pierden'; }
      else if (m.where === 'varios') { tone = 'ok'; text = 'En varios sitios'; }
      return { type: t, where: m.where, note: m.note, copies: copies, tone: tone, text: text };
    });
  }

  /* ── Limpieza de cuentas ──────────────────────────────────
     Cuentas no importantes que no has revisado ni editado en un año:
     de una en una, «¿la sigues usando?». ───────────────────── */

  const TIDY_DAYS = 365;

  function tidyTouch(a) {
    return [a.reviewedAt, a.editedAt].filter(Boolean).sort().pop() || '';
  }

  function tidyQueue(state, today) {
    const limit = U.addDaysKey(today, -TIDY_DAYS);
    return live(state).accounts.filter(function (a) {
      return a.status === 'uso' && !a.important && tidyTouch(a) < limit;
    }).sort(function (a, b) { return tidyTouch(a).localeCompare(tidyTouch(b)) || byName(a, b); });
  }

  /* ── Antes de un viaje ────────────────────────────────────
     Documentos que caducan antes de volver, lo que hay que llevar y las
     apps de viaje. Lo marcado se guarda en settings.trip.done. ─── */

  const TRIP_DOCS = ['dni', 'pasaporte', 'carnet', 'sanitaria', 'seguro'];
  const TRIP_DEVICES = ['movil', 'portatil', 'tablet', 'reloj', 'audio', 'consola'];

  function trip(state, today) {
    const s = state.settings.trip;
    const L = live(state);
    const back = s.to || s.from || '';
    const docs = L.docs.filter(function (d) { return TRIP_DOCS.indexOf(d.category) >= 0; }).map(function (d) {
      let st;
      if (!d.expires) st = { tone: 'ok', text: 'Sin caducidad' };
      else if (d.expires < today) st = { tone: 'danger', text: 'Caducado desde el ' + U.formatDate(d.expires) };
      else if (back && d.expires < back) st = { tone: 'danger', text: 'Caduca antes de volver: ' + U.formatDate(d.expires) };
      else if (back && s.abroad && d.category === 'pasaporte' && d.expires < U.addMonthsKey(back, 6)) {
        st = { tone: 'warn', text: 'Caduca menos de 6 meses después de volver: hay países que no lo aceptan' };
      } else st = { tone: 'ok', text: 'Válido hasta el ' + U.formatDate(d.expires) };
      return { item: d, st: st };
    }).sort(function (a, b) { return TRIP_DOCS.indexOf(a.item.category) - TRIP_DOCS.indexOf(b.item.category) || byName(a.item, b.item); });
    const devices = L.devices.filter(function (d) {
      return d.status === 'uso' && TRIP_DEVICES.indexOf(d.category) >= 0;
    }).sort(function (a, b) { return TRIP_DEVICES.indexOf(a.category) - TRIP_DEVICES.indexOf(b.category) || byName(a, b); })
      .map(function (d) {
        return { item: d, extras: String(d.accessories || '').split(/\s*(?:,|;|\sy\s)\s*/).map(function (x) { return x.trim(); })
          .filter(Boolean).slice(0, 8) };
      });
    return {
      from: s.from, to: s.to, abroad: s.abroad, done: s.done,
      days: s.from ? U.daysBetween(today, s.from) : null,
      docs: docs, devices: devices,
      apps: L.apps.filter(function (a) { return a.category === 'transporte' && a.migration !== 'no'; }).sort(byName),
      accounts: L.accounts.filter(function (a) { return a.category === 'viajes' && a.status === 'uso'; }).sort(byName)
    };
  }

  return {
    dueThisMonth: dueThisMonth, inventory: inventory, inventoryEmails: inventoryEmails,
    cancelState: cancelState, cancels: cancels, storage: storage, clouds: clouds, CLOUD_FULL: CLOUD_FULL,
    signins: signins, signinUnknown: signinUnknown, dataMap: dataMap, tidyQueue: tidyQueue, TIDY_DAYS: TIDY_DAYS,
    trip: trip,
    myAmount: myAmount, monthly: monthly, nextCharge: nextCharge, nextExpiry: nextExpiry,
    totals: totals, upcoming: upcoming, security: security, cleanup: cleanup, migration: migration,
    copyStatus: copyStatus, copies: copies, live: live,
    deviceStatus: deviceStatus, deviceCare: deviceCare, deviceTrack: deviceTrack, deviceLife: deviceLife, lives: lives, missing: missing, IDLE_DAYS: IDLE_DAYS,
    inTrial: inTrial, trialDays: trialDays, trials: trials,
    stored: stored, emails: emails, emailIn: emailIn,
    reviewQueue: reviewQueue, lastTouch: lastTouch, REVIEW_DAYS: REVIEW_DAYS,
    usage: usage, unusedStreak: unusedStreak, prevMonth: prevMonth, health: health, phoneRisk: phoneRisk,
    emailUsers: emailUsers, PW_DAYS: PW_DAYS, DOC_DAYS: DOC_DAYS
  };
})();
