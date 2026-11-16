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

    state.devices.forEach(function (d) {
      if (!d.warrantyUntil || d.warrantyUntil < today || d.warrantyUntil > until) return;
      if (d.status === 'vendido') return;
      out.push({ date: d.warrantyUntil, kind: 'devices', item: d, text: 'Se acaba la garantía' });
    });

    return out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  }

  /**
   * Cuentas sin verificación en dos pasos; las importantes, primero. Las
   * borradas no cuentan; las que vas a borrar sí, porque aún existen.
   */
  function security(state) {
    state = live(state);
    const alive = state.accounts.filter(function (a) { return a.status !== 'borrada'; });
    const without = alive.filter(function (a) { return a.twofa === 'no'; });
    return {
      total: alive.length,
      without: without.length,
      important: without.filter(function (a) { return a.important; })
    };
  }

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
   * { charge: 'none' | 'never' | 'late' | 'soon' | 'ok', due, days, idle, idleDays }
   * `days` = días hasta que toque cargar (negativos si ya tocó).
   */
  function deviceStatus(d, today) {
    const out = { charge: 'none', due: null, days: null, idle: false, idleDays: null };
    if (d.status === 'vendido' || d.status === 'roto') return out;

    const freq = U.byId(U.CHARGE_FREQ, d.chargeEvery);
    if (freq && freq.days) {
      if (!d.lastCharged) out.charge = 'never';
      else {
        out.due = U.addDaysKey(d.lastCharged, freq.days);
        out.days = U.daysBetween(today, out.due);
        out.charge = out.days < 0 ? 'late' : out.days <= SOON_DAYS ? 'soon' : 'ok';
      }
    }
    if (d.lastUsed) {
      out.idleDays = U.daysBetween(d.lastUsed, today);
      out.idle = out.idleDays > IDLE_DAYS;
    }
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

  return {
    myAmount: myAmount, monthly: monthly, nextCharge: nextCharge, nextExpiry: nextExpiry,
    totals: totals, upcoming: upcoming, security: security, cleanup: cleanup, migration: migration,
    copyStatus: copyStatus, copies: copies, live: live,
    deviceStatus: deviceStatus, deviceCare: deviceCare, IDLE_DAYS: IDLE_DAYS,
    inTrial: inTrial, trialDays: trialDays, trials: trials,
    stored: stored, emails: emails, emailIn: emailIn,
    reviewQueue: reviewQueue, lastTouch: lastTouch, REVIEW_DAYS: REVIEW_DAYS
  };
})();
