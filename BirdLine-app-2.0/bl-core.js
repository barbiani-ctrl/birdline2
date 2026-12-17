/* =======================================================================
   BirdLine — modulo dati comune (window.BL)
   Usato da Home (dashboard, statistiche, calendario), Impostazioni, Paco e
   dalle pagine delle categorie (cestino). Legge i dati già salvati dalle
   categorie senza cambiarne il formato:
     nido_allevamento_v2_<categoria>     animali (history, pesoLog, pastiLog)
     birdline_calendar_data_<categoria>  cure e note per giorno
     birdline_birthdays_v1_<categoria>   compleanni
   Dati nuovi, tutti in localStorage:
     birdline_cat_prefs      colore, icona e visibilità delle categorie
     birdline_favorites      animali preferiti
     birdline_trash          cestino (30 giorni)
     birdline_notif_prefs    quali notifiche ricevere
     birdline_reminders      promemoria programmabili
     birdline_goals          obiettivi personali
     birdline_usage          categorie aperte più spesso (collegamenti rapidi)
   ======================================================================= */
(function () {
  'use strict';
  if (window.BL) return;

  // colori: palette categorica verificata (ordine fisso, mai ciclato)
  var PALETTE = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
  var CATS = [
    { key: 'cani',         title: 'Cani',         page: 'index-cani.html',         legacy: 'cani_gatti',       tipo: 'adulto', color: PALETTE[0], icon: 'dog' },
    { key: 'gatti',        title: 'Gatti',        page: 'index-gatti.html',        legacy: 'cani_gatti',       tipo: 'pullo',  color: PALETTE[1], icon: 'cat' },
    { key: 'rettili',      title: 'Rettili',      page: 'index-rettili.html',      legacy: 'rettili_roditori', tipo: 'adulto', color: PALETTE[2], icon: 'lizard' },
    { key: 'roditori',     title: 'Roditori',     page: 'index-roditori.html',     legacy: 'rettili_roditori', tipo: 'pullo',  color: PALETTE[3], icon: 'mouse' },
    { key: 'volatili',     title: 'Volatili',     page: 'index-volatili.html',     color: PALETTE[4], icon: 'bird' },
    { key: 'pesci',        title: 'Pesci',        page: 'index-pesci.html',        color: PALETTE[5], icon: 'fish' },
    { key: 'invertebrati', title: 'Invertebrati', page: 'index-invertebrati.html', color: PALETTE[6], icon: 'butterfly' }
  ];
  var CAT_ICONS = ['dog', 'cat', 'lizard', 'turtle', 'mouse', 'bird', 'parrot', 'fish', 'butterfly', 'spider', 'shrimp', 'paw', 'feather', 'leaf'];
  var TYPES = {
    animal: { label: 'Animali aggiunti', one: 'Nuovo animale', icon: 'paw' },
    peso:   { label: 'Pesate',           one: 'Pesata',        icon: 'scale' },
    pasto:  { label: 'Pasti',            one: 'Pasto',         icon: 'bowl' },
    cura:   { label: 'Cure fatte',       one: 'Cura fatta',    icon: 'pill' },
    nota:   { label: 'Note',             one: 'Nota',          icon: 'pencil' }
  };
  var DAY = 864e5;

  /* ---------- utilità ---------- */
  function get(k, def) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : def; } catch (e) { return def; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function pad(n) { return String(n).padStart(2, '0'); }
  function dk(d) { d = new Date(d); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function atOf(key, hhmm) {
    var p = String(key).split('-').map(Number), h = String(hhmm || '12:00').split(':').map(Number);
    return new Date(p[0], p[1] - 1, p[2], h[0] || 0, h[1] || 0).getTime();
  }
  function startOfDay(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function emit(name) { try { document.dispatchEvent(new CustomEvent(name)); } catch (e) {} }
  var T = function (s) { return window.BL_I18N ? window.BL_I18N.t(s) : s; };

  /* ---------- categorie: colore, icona, nascosta ---------- */
  var PREFS_KEY = 'birdline_cat_prefs';
  function cat(key) {
    var base = CATS.filter(function (c) { return c.key === key; })[0];
    if (!base) return null;
    var p = (get(PREFS_KEY, {}) || {})[key] || {};
    return Object.assign({}, base, {
      color: p.color || base.color, icon: p.icon || base.icon, hidden: !!p.hidden,
      defColor: base.color, defIcon: base.icon
    });
  }
  function cats(all) { return CATS.map(function (c) { return cat(c.key); }).filter(function (c) { return all || !c.hidden; }); }
  function setCatPref(key, patch) {
    var all = get(PREFS_KEY, {}) || {};
    all[key] = Object.assign({}, all[key] || {}, patch);
    set(PREFS_KEY, all); emit('bl:change');
  }
  function catOfPage(path) {
    var f = String(path || location.pathname).split('/').pop();
    return CATS.filter(function (c) { return c.page === f; })[0] || null;
  }

  /* ---------- animali di tutte le categorie ---------- */
  var cloud = null;   // contenuto del cloud (impostato dalla Home per chi usa un altro dispositivo)
  function storageKey(k) { return 'nido_allevamento_v2_' + k; }
  function historyOf(c) {
    var p = get(storageKey(c.key), null);
    var hist = p ? (p.history || []) : null;
    if (!hist && cloud && cloud[c.key]) hist = cloud[c.key].history || [];
    if (!hist && c.legacy) {
      var lp = get(storageKey(c.legacy), null) || (cloud ? cloud[c.legacy] : null);
      if (lp) hist = (lp.history || []).filter(function (h) { return (h.tipo || 'adulto') === c.tipo; });
    }
    return hist || [];
  }
  function animalKey(c, h) { return c.key + ':' + (h.id != null ? h.id : h.createdAt); }
  function animals() {
    var out = [];
    cats(true).forEach(function (c) {
      historyOf(c).forEach(function (h) { out.push(Object.assign({}, h, { _cat: c, _key: animalKey(c, h) })); });
    });
    return out;
  }
  function lastWeight(a) { var l = a.pesoLog || []; return l.length ? l[l.length - 1] : null; }

  // data e ora di un pasto: i pasti nuovi hanno ts, i vecchi solo data (gg/mm/aaaa) e orario
  function pastoTs(p) {
    if (p.ts) return p.ts;
    var d = String(p.date || ''), m;
    var hm = String(p.orario || '12:00').split(':').map(Number);
    if ((m = d.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/))) return new Date(+m[3], +m[2] - 1, +m[1], hm[0] || 0, hm[1] || 0).getTime();
    if ((m = d.match(/^(\d{4})-(\d{2})-(\d{2})/))) return new Date(+m[1], +m[2] - 1, +m[3], hm[0] || 0, hm[1] || 0).getTime();
    return null;
  }

  function calendarOf(c) { return get('birdline_calendar_data_' + c.key, {}) || {}; }
  function birthdaysOf(c) { return get('birdline_birthdays_v1_' + c.key, {}) || {}; }

  /* ---------- attività registrate (per dashboard, statistiche e Paco) ---------- */
  function activities() {
    var ev = [];
    cats(true).forEach(function (c) {
      historyOf(c).forEach(function (h) {
        var name = h.label || h.nome || T('Senza nome'), key = animalKey(c, h);
        if (h.createdAt) ev.push({ type: 'animal', ts: h.createdAt, cat: c, name: name, key: key, text: name + (h.species ? ' · ' + h.species : '') });
        (h.pesoLog || []).forEach(function (p) { if (p.ts) ev.push({ type: 'peso', ts: p.ts, cat: c, name: name, key: key, text: name + ' · ' + p.value }); });
        (h.pastiLog || []).forEach(function (p) {
          var ts = pastoTs(p);
          if (ts) ev.push({ type: 'pasto', ts: ts, cat: c, name: name, key: key, text: name + (p.ml ? ' · ' + p.ml + ' ml' : '') });
        });
      });
      var cal = calendarOf(c);
      Object.keys(cal).forEach(function (k) {
        var d = cal[k] || {};
        (d.treatments || []).forEach(function (t) {
          if (t.checked) ev.push({ type: 'cura', ts: atOf(k, t.time), cat: c, name: t.name, text: t.name + (t.dosage ? ' · ' + t.dosage : '') });
        });
        (d.notes || []).forEach(function (n) { ev.push({ type: 'nota', ts: atOf(k, n.alarm), cat: c, name: '', text: String(n.text || '').slice(0, 120) }); });
      });
    });
    return ev.sort(function (a, b) { return b.ts - a.ts; });
  }

  /* ---------- periodi: settimana (da lunedì), mese, anno ---------- */
  function periodRange(kind, offset) {
    offset = offset || 0;
    var now = new Date(), s, e, label;
    var lang = document.documentElement.lang || 'it';
    if (kind === 'week') {
      s = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) + offset * 7);
      e = new Date(s.getFullYear(), s.getMonth(), s.getDate() + 7);
      var last = new Date(e.getTime() - DAY);
      label = s.toLocaleDateString(lang, { day: 'numeric', month: 'short' }) + ' – ' + last.toLocaleDateString(lang, { day: 'numeric', month: 'short', year: 'numeric' });
    } else if (kind === 'year') {
      s = new Date(now.getFullYear() + offset, 0, 1); e = new Date(s.getFullYear() + 1, 0, 1);
      label = String(s.getFullYear());
    } else {
      s = new Date(now.getFullYear(), now.getMonth() + offset, 1); e = new Date(s.getFullYear(), s.getMonth() + 1, 1);
      label = s.toLocaleDateString(lang, { month: 'long', year: 'numeric' });
    }
    return { kind: kind, start: s.getTime(), end: e.getTime(), label: label };
  }
  function countIn(ev, r, filter) {
    return ev.filter(function (a) { return a.ts >= r.start && a.ts < r.end && (!filter || filter(a)); }).length;
  }

  /* ---------- preferiti ---------- */
  var FAV_KEY = 'birdline_favorites';
  function favs() { var f = get(FAV_KEY, null) || {}; return { animals: f.animals || [] }; }
  function isFav(key) { return favs().animals.indexOf(key) >= 0; }
  function toggleFav(key) {
    var f = favs(), i = f.animals.indexOf(key);
    if (i >= 0) f.animals.splice(i, 1); else f.animals.unshift(key);
    set(FAV_KEY, f); emit('bl:change');
    return i < 0;
  }

  /* ---------- cestino ---------- */
  var TRASH_KEY = 'birdline_trash', TRASH_DAYS = 30, TRASH_MAX = 60;
  function trash() {
    var list = get(TRASH_KEY, []) || [], now = Date.now();
    var keep = list.filter(function (t) { return now - t.deletedAt < TRASH_DAYS * DAY; });
    if (keep.length !== list.length) set(TRASH_KEY, keep);
    return keep;
  }
  function trashAdd(entry) {
    var list = trash();
    entry.id = uid(); entry.deletedAt = Date.now();
    list.unshift(entry);
    list = list.slice(0, TRASH_MAX);
    if (!set(TRASH_KEY, list)) {
      // memoria piena: tolgo le foto dalle copie nel cestino e riprovo
      list.forEach(function (t) { if (t.item && t.item.photo) { t.item = Object.assign({}, t.item); delete t.item.photo; t.noPhoto = true; } });
      if (!set(TRASH_KEY, list)) set(TRASH_KEY, list.slice(0, 15));
    }
    emit('bl:change');
  }
  function trashLabel(t) {
    var c = cat(t.cat), it = t.item || {};
    if (t.type === 'animal') return { icon: c ? c.icon : 'paw', title: it.label || it.nome || T('Senza nome'), sub: (c ? T(c.title) : '') + (it.species ? ' · ' + it.species : '') };
    if (t.type === 'cura') return { icon: 'pill', title: it.name || T('Cura'), sub: (c ? T(c.title) : '') + ' · ' + fmtDay(t.dateKey) };
    return { icon: 'pencil', title: String(it.text || '').slice(0, 60), sub: (c ? T(c.title) : '') + ' · ' + fmtDay(t.dateKey) };
  }
  function trashRemove(id) { set(TRASH_KEY, trash().filter(function (t) { return t.id !== id; })); emit('bl:change'); }
  function trashEmpty() { set(TRASH_KEY, []); emit('bl:change'); }
  function trashRestore(id) {
    var t = trash().filter(function (x) { return x.id === id; })[0];
    if (!t) return Promise.resolve(false);
    var ok = true;
    if (t.type === 'animal') {
      var k = storageKey(t.cat), p = get(k, null) || { history: [] };
      p.history = p.history || [];
      var it = Object.assign({}, t.item);
      var same = p.history.some(function (h) { return h.id === it.id && h.createdAt === it.createdAt; });
      if (!same) {
        var maxId = p.history.reduce(function (m, h) { return Math.max(m, +h.id || 0); }, 0);
        if (p.history.some(function (h) { return h.id === it.id; })) it.id = maxId + 1;
        p.uidCounter = Math.max(p.uidCounter || 1, (+it.id || 0) + 1, maxId + 2);
        p.history.push(it);
        ok = set(k, p);
      }
      if (ok) cloudRestore(t.cat, it);
    } else {
      var ck = 'birdline_calendar_data_' + t.cat, cal = get(ck, {}) || {};
      var day = cal[t.dateKey] = cal[t.dateKey] || {};
      var arr = t.type === 'cura' ? (day.treatments = day.treatments || []) : (day.notes = day.notes || []);
      if (!arr.some(function (x) { return x.id === t.item.id; })) arr.push(t.item);
      ok = set(ck, cal);
    }
    if (ok) trashRemove(id);
    return Promise.resolve(ok);
  }
  // con un account: rimetto l'animale anche nella sezione della categoria sul cloud
  async function cloudRestore(catKey, item) {
    try {
      var sb = window.supabase; if (!sb || !sb.auth || !sb.from) return;
      var u = await sb.auth.getUser(); var user = u && u.data && u.data.user; if (!user) return;
      var r = await sb.from('user_data').select('content').eq('user_id', user.id).maybeSingle();
      var content = r && r.data && r.data.content;
      if (!content || !content.__multiApp) return;     // formato vecchio: ci pensa la categoria al prossimo salvataggio
      var sec = content[catKey]; if (!sec) return;
      sec.history = sec.history || [];
      if (sec.history.some(function (h) { return h.id === item.id && h.createdAt === item.createdAt; })) return;
      sec.history.push(item);
      sec.uidCounter = Math.max(sec.uidCounter || 1, (+item.id || 0) + 1);
      await sb.from('user_data').upsert({ user_id: user.id, content: content, updated_at: new Date() }, { onConflict: 'user_id' });
    } catch (e) { console.warn('Ripristino sul cloud non riuscito:', e); }
  }

  /* ---------- notifiche: preferenze e invio ---------- */
  var NOTIF_KEY = 'birdline_notif_prefs';
  var NOTIF_TYPES = [
    { key: 'calendar',  label: 'Cure e note del calendario' },
    { key: 'birthdays', label: 'Compleanni' },
    { key: 'reminders', label: 'Promemoria programmati' },
    { key: 'timer',     label: 'Timer promemoria' },
    { key: 'summary',   label: 'Riepilogo del giorno' },
    { key: 'tips',      label: 'Suggerimenti di Paco' }
  ];
  function notifPrefs() {
    var p = get(NOTIF_KEY, {}) || {}, out = {};
    NOTIF_TYPES.forEach(function (t) { out[t.key] = p[t.key] !== false; });
    return out;
  }
  function setNotifPref(key, on) { var p = get(NOTIF_KEY, {}) || {}; p[key] = !!on; set(NOTIF_KEY, p); emit('bl:change'); }
  function notify(kind, title, body, tag, url) {
    if (kind && !notifPrefs()[kind]) return Promise.resolve(false);
    if (!('Notification' in window) || Notification.permission !== 'granted') return Promise.resolve(false);
    var opts = { body: body || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: tag || ('bl-' + Date.now()), vibrate: [200, 100, 200], data: { url: url || 'home.html' } };
    var viaSW = navigator.serviceWorker ? navigator.serviceWorker.getRegistration().then(function (reg) {
      return reg && reg.showNotification ? reg.showNotification(title, opts).then(function () { return true; }) : false;
    }).catch(function () { return false; }) : Promise.resolve(false);
    return viaSW.then(function (ok) { if (ok) return true; try { new Notification(title, opts); return true; } catch (e) { return false; } });
  }

  /* ---------- promemoria programmabili ---------- */
  var REM_KEY = 'birdline_reminders';
  var REPEATS = { none: 'Una volta', day: 'Ogni giorno', week: 'Ogni settimana', month: 'Ogni mese', year: 'Ogni anno' };
  function reminders() { return get(REM_KEY, []) || []; }
  function saveReminders(l) { set(REM_KEY, l); emit('bl:change'); schedulePush(); }
  function addReminder(r) { var l = reminders(); r.id = uid(); r.created = Date.now(); l.push(r); saveReminders(l); return r; }
  function removeReminder(id) { saveReminders(reminders().filter(function (r) { return r.id !== id; })); }
  function stepDate(t, rep, n) {
    var d = new Date(t);
    if (rep === 'day') d.setDate(d.getDate() + n);
    else if (rep === 'week') d.setDate(d.getDate() + 7 * n);
    else if (rep === 'month') d.setMonth(d.getMonth() + n);
    else if (rep === 'year') d.setFullYear(d.getFullYear() + n);
    return d.getTime();
  }
  // tutte le volte che il promemoria scatta tra a e b
  function occurrences(r, a, b) {
    var out = [];
    if (!r.repeat || r.repeat === 'none') { if (r.at >= a && r.at < b) out.push(r.at); return out; }
    var n = 0, t = r.at;
    if (r.repeat === 'day' && a > t) n = Math.max(0, Math.floor((a - t) / DAY) - 1);
    if (r.repeat === 'week' && a > t) n = Math.max(0, Math.floor((a - t) / (7 * DAY)) - 1);
    for (var i = 0; i < 1000; i++, n++) {
      t = stepDate(r.at, r.repeat, n);
      if (t >= b) break;
      if (t >= a) out.push(t);
    }
    return out;
  }
  function nextOccurrence(r, from) { var o = occurrences(r, from, from + 400 * DAY); return o.length ? o[0] : null; }
  var FIRED_KEY = 'birdline_rem_fired';
  function checkReminders() {
    var fired = get(FIRED_KEY, {}) || {}, now = Date.now(), changed = false;
    reminders().forEach(function (r) {
      occurrences(r, now - 6 * 3600e3, now + 1).forEach(function (t) {
        var id = r.id + '@' + t;
        if (fired[id]) return;
        fired[id] = now; changed = true;
        var c = r.cat ? cat(r.cat) : null;
        notify('reminders', 'BirdLine · ' + r.title, (c ? T(c.title) + ' · ' : '') + (r.note || T('Promemoria programmato')), 'rem-' + id, 'home.html#cal');
      });
    });
    if (changed) {
      Object.keys(fired).forEach(function (k) { if (now - fired[k] > 60 * DAY) delete fired[k]; });
      set(FIRED_KEY, fired);
    }
  }
  // notifiche ad app chiusa (se le notifiche push sono configurate in config.js)
  var pushT = null;
  function schedulePush() { clearTimeout(pushT); pushT = setTimeout(pushSync, 1500); }
  function b64ToBytes(s) {
    var p = '='.repeat((4 - s.length % 4) % 4), b = (s + p).replace(/-/g, '+').replace(/_/g, '/');
    return Uint8Array.from(atob(b), function (c) { return c.charCodeAt(0); });
  }
  async function pushSync() {
    try {
      var CFG = window.BL_CONFIG || {}, sb = window.supabase;
      if (!CFG.vapidPublicKey || !sb || !sb.auth || !('serviceWorker' in navigator) || !('PushManager' in window)) return;
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      var u = await sb.auth.getUser(); var user = u && u.data && u.data.user; if (!user) return;
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(CFG.vapidPublicKey) });
      await sb.from('bl_push_subs').upsert({ endpoint: sub.endpoint, user_id: user.id, sub: sub.toJSON() }, { onConflict: 'endpoint' });
      await sb.from('bl_reminders').delete().eq('user_id', user.id).eq('app', 'promemoria').eq('sent', false);
      if (!notifPrefs().reminders) return;
      var now = Date.now(), rows = [];
      reminders().forEach(function (r) {
        occurrences(r, now + 30e3, now + 60 * DAY).slice(0, 30).forEach(function (t) {
          rows.push({ user_id: user.id, id: 'rem-' + r.id + '-' + t, app: 'promemoria', fire_at: new Date(t).toISOString(),
            title: 'BirdLine · ' + r.title, body: r.note || 'Promemoria programmato', url: 'home.html#cal' });
        });
      });
      if (rows.length) await sb.from('bl_reminders').upsert(rows.slice(0, 200), { onConflict: 'user_id,id', ignoreDuplicates: true });
    } catch (e) { console.warn('Promemoria ad app chiusa non programmati:', e); }
  }

  /* ---------- agenda: cosa c'è in programma (per dashboard e Paco) ---------- */
  function agenda(fromTs, toTs) {
    var out = [], y0 = new Date(fromTs).getFullYear(), y1 = new Date(toTs).getFullYear();
    cats(true).forEach(function (c) {
      var cal = calendarOf(c);
      Object.keys(cal).forEach(function (k) {
        var t0 = atOf(k, '00:00');
        if (t0 < startOfDay(fromTs) || t0 >= toTs) return;
        var d = cal[k] || {};
        (d.treatments || []).forEach(function (t) {
          if (!t.checked) out.push({ kind: 'cura', ts: atOf(k, t.time || '09:00'), allDay: !t.time, icon: 'pill', cat: c, title: t.name, sub: t.dosage || '', href: c.page + '#calendario' });
        });
        (d.notes || []).forEach(function (n) {
          out.push({ kind: 'nota', ts: atOf(k, n.alarm || '09:00'), allDay: !n.alarm, icon: 'pencil', cat: c, title: String(n.text || '').slice(0, 80), sub: '', href: c.page + '#calendario' });
        });
      });
      var bd = birthdaysOf(c);
      Object.keys(bd).forEach(function (md) {
        var p = md.split('-').map(Number);
        for (var y = y0; y <= y1; y++) {
          var t = new Date(y, p[0] - 1, p[1], 9).getTime();
          if (t < startOfDay(fromTs) || t >= toTs) continue;
          (bd[md] || []).forEach(function (b) { out.push({ kind: 'compleanno', ts: t, allDay: true, icon: 'cake', cat: c, title: T('Compleanno di') + ' ' + (b.name || ''), sub: b.species || '', href: c.page + '#calendario' }); });
        }
      });
    });
    reminders().forEach(function (r) {
      var c = r.cat ? cat(r.cat) : null;
      occurrences(r, startOfDay(fromTs), toTs).forEach(function (t) {
        out.push({ kind: 'promemoria', ts: t, icon: 'bell', cat: c, title: r.title, sub: r.note || T(REPEATS[r.repeat || 'none']), href: 'home.html#cal', remId: r.id });
      });
    });
    var tm = get('birdline_timer_home', null);
    if (tm && !tm.fired && tm.target >= fromTs && tm.target < toTs) out.push({ kind: 'timer', ts: tm.target, icon: 'timer', cat: null, title: T('Timer promemoria'), sub: tm.label || '', href: 'home.html#cal' });
    return out.sort(function (a, b) { return a.ts - b.ts; });
  }

  /* ---------- obiettivi personali ---------- */
  var GOALS_KEY = 'birdline_goals';
  var GOAL_TYPES = { peso: 'pesate', pasto: 'pasti', cura: 'cure', animal: 'nuovi animali', any: 'attività' };
  function goals() { return get(GOALS_KEY, []) || []; }
  function addGoal(g) { var l = goals(); g.id = uid(); g.created = Date.now(); l.push(g); set(GOALS_KEY, l); emit('bl:change'); return g; }
  function removeGoal(id) { set(GOALS_KEY, goals().filter(function (g) { return g.id !== id; })); emit('bl:change'); }
  function goalLabel(g) {
    var c = g.cat ? cat(g.cat) : null;
    return g.target + ' ' + T(GOAL_TYPES[g.type] || 'attività') + ' ' + T(g.period === 'week' ? 'a settimana' : 'al mese') + (c ? ' · ' + T(c.title) : '');
  }
  function goalProgress(g, ev) {
    ev = ev || activities();
    var r = periodRange(g.period === 'week' ? 'week' : 'month', 0);
    var done = countIn(ev, r, function (a) { return (g.type === 'any' || a.type === g.type) && (!g.cat || a.cat.key === g.cat); });
    var elapsed = Math.min(1, (Date.now() - r.start) / (r.end - r.start));
    return { done: done, target: g.target, pct: Math.min(100, Math.round(done / Math.max(1, g.target) * 100)), elapsed: elapsed, range: r };
  }

  /* ---------- suggerimenti automatici (Paco) ---------- */
  function insights() {
    var out = [], all = animals(), ev = activities(), now = Date.now();
    var inStr = all.filter(function (a) { return !a.venduto; });
    if (!all.length) {
      out.push({ level: 'info', icon: 'plus', text: T('Inizia aggiungendo il tuo primo animale: premi + nella barra in basso.'), href: 'hub.html' });
      return out;
    }
    // cure di oggi non ancora fatte e cure passate dimenticate
    var today = agenda(startOfDay(now), startOfDay(now) + DAY).filter(function (x) { return x.kind === 'cura'; });
    if (today.length) out.push({ level: 'warn', icon: 'pill', text: today.length === 1 ? 'Oggi hai 1 cura da fare: ' + today[0].title + '.' : 'Oggi hai ' + today.length + ' cure da fare.', href: today[0].href });
    var late = agenda(startOfDay(now) - 7 * DAY, startOfDay(now)).filter(function (x) { return x.kind === 'cura'; });
    if (late.length) out.push({ level: 'warn', icon: 'warning', text: late.length + (late.length === 1 ? ' cura degli ultimi 7 giorni non è segnata come fatta.' : ' cure degli ultimi 7 giorni non sono segnate come fatte.'), href: late[0].href });
    // animali in struttura non pesati da più di 7 giorni
    var stale = inStr.filter(function (a) { var w = lastWeight(a); return !w || !w.ts || now - w.ts > 7 * DAY; });
    if (stale.length) {
      var names = stale.slice(0, 3).map(function (a) { return a.label || a.nome || T('Senza nome'); }).join(', ');
      out.push({ level: 'info', icon: 'scale', text: stale.length + (stale.length === 1 ? ' animale non viene pesato' : ' animali non vengono pesati') + ' da più di 7 giorni (' + names + (stale.length > 3 ? '…' : '') + '). Pesarli spesso aiuta a notare subito un calo.' });
    }
    // compleanni dei prossimi 7 giorni
    var bd = agenda(startOfDay(now), startOfDay(now) + 7 * DAY).filter(function (x) { return x.kind === 'compleanno'; });
    if (bd.length) out.push({ level: 'ok', icon: 'cake', text: bd[0].title + ' ' + (startOfDay(bd[0].ts) === startOfDay(now) ? 'è oggi!' : 'il ' + new Date(bd[0].ts).toLocaleDateString(document.documentElement.lang || 'it', { day: 'numeric', month: 'long' }) + '.') });
    // obiettivi in ritardo o raggiunti
    goals().forEach(function (g) {
      var p = goalProgress(g, ev);
      if (p.done >= g.target) out.push({ level: 'ok', icon: 'check', text: 'Obiettivo raggiunto: ' + goalLabel(g) + '. Ottimo lavoro!' });
      else if (p.elapsed > .3 && p.done / g.target < p.elapsed - .2) out.push({ level: 'info', icon: 'stats', text: 'Sei un po\' indietro con l\'obiettivo «' + goalLabel(g) + '»: ' + p.done + ' su ' + g.target + '.' });
    });
    // andamento: questa settimana rispetto alla precedente
    var w0 = countIn(ev, periodRange('week', 0)), w1 = countIn(ev, periodRange('week', -1));
    var dayOfWeek = ((new Date().getDay() + 6) % 7) + 1;
    if (w1 >= 5 && dayOfWeek >= 5 && w0 < w1 * 0.6) out.push({ level: 'info', icon: 'stats', text: 'Questa settimana hai registrato meno attività del solito (' + w0 + ' contro ' + w1 + ' della settimana scorsa). Ricordati di segnare pesate e pasti.' });
    else if (w1 >= 3 && w0 > w1 * 1.3) out.push({ level: 'ok', icon: 'stats', text: 'Ottimo ritmo: questa settimana ' + w0 + ' attività, più della settimana scorsa (' + w1 + ').' });
    // piccoli senza pasti nelle ultime 24 ore (categorie con "pullo"/giovani)
    var young = inStr.filter(function (a) { return a.tipo === 'pullo' && a._cat.key === 'volatili' && (a.pastiLog || []).length; })
      .filter(function (a) { var l = a.pastiLog[a.pastiLog.length - 1], t = pastoTs(l); return t && now - t > DAY; });
    if (young.length) out.push({ level: 'warn', icon: 'bowl', text: young.length + (young.length === 1 ? ' pullo non ha pasti registrati' : ' pulli non hanno pasti registrati') + ' nelle ultime 24 ore.' });
    // categorie mai usate: si possono nascondere
    var unused = cats(false).filter(function (c) { return !all.some(function (a) { return a._cat.key === c.key; }); });
    if (unused.length >= 3) out.push({ level: 'info', icon: 'gear', text: 'Non usi ' + unused.length + ' categorie: puoi nasconderle dalle Impostazioni → Categorie.' });
    // nessun obiettivo
    if (!goals().length && ev.length >= 10) out.push({ level: 'info', icon: 'sparkle', text: 'Prova a fissare un obiettivo personale (es. 10 pesate a settimana) dalla Home.' });
    return out;
  }

  /* ---------- riepiloghi automatici ---------- */
  function topCat(ev, r) {
    var cnt = {};
    ev.forEach(function (a) { if (a.ts >= r.start && a.ts < r.end) cnt[a.cat.key] = (cnt[a.cat.key] || 0) + 1; });
    var best = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; })[0];
    return best ? { cat: cat(best), n: cnt[best] } : null;
  }
  function pct(a, b) { if (!b) return a ? '+100%' : '0%'; var p = Math.round((a - b) / b * 100); return (p > 0 ? '+' : '') + p + '%'; }
  function summary(kind) {
    kind = kind || 'week';
    var ev = activities(), all = animals(), r = periodRange(kind, 0), prev = periodRange(kind, -1);
    var n = countIn(ev, r), np = countIn(ev, prev);
    var by = {}; Object.keys(TYPES).forEach(function (k) { by[k] = countIn(ev, r, function (a) { return a.type === k; }); });
    var name = { week: 'Questa settimana', month: 'Questo mese', year: 'Quest\'anno' }[kind];
    var prevName = { week: 'alla settimana scorsa', month: 'al mese scorso', year: 'all\'anno scorso' }[kind];
    var h = '<b>' + name + '</b> (' + esc(r.label) + '): <b>' + n + '</b> attività registrate (' + pct(n, np) + ' rispetto ' + prevName + ', ' + np + ').';
    var parts = Object.keys(TYPES).filter(function (k) { return by[k]; }).map(function (k) { return by[k] + ' ' + T(TYPES[k].label).toLowerCase(); });
    if (parts.length) h += '<br>• ' + parts.join(' · ');
    var tc = topCat(ev, r);
    if (tc) h += '<br>• Categoria più attiva: <b>' + esc(T(tc.cat.title)) + '</b> (' + tc.n + ')';
    var inS = all.filter(function (a) { return !a.venduto; }).length;
    h += '<br>• Animali salvati: <b>' + all.length + '</b>, di cui ' + inS + ' in struttura';
    var ag = agenda(Date.now(), Date.now() + 7 * DAY).length;
    if (ag) h += '<br>• Nei prossimi 7 giorni hai <b>' + ag + '</b> impegni in calendario';
    return h;
  }

  /* ---------- analisi delle statistiche ---------- */
  function analysis() {
    var ev = activities(), all = animals();
    if (!ev.length) return 'Non ho ancora dati da analizzare: salva qualche animale e registra pesate o pasti, poi chiedimelo di nuovo.';
    var m0 = periodRange('month', 0), m1 = periodRange('month', -1);
    var a0 = countIn(ev, m0), a1 = countIn(ev, m1);
    var h = '<b>Analisi dei tuoi dati</b><br>• Questo mese ' + a0 + ' attività, il mese scorso ' + a1 + ' (' + pct(a0, a1) + ').';
    var per = cats(true).map(function (c) { return { c: c, n: all.filter(function (a) { return a._cat.key === c.key; }).length }; }).filter(function (x) { return x.n; })
      .sort(function (a, b) { return b.n - a.n; });
    if (per.length) h += '<br>• Animali per categoria: ' + per.map(function (x) { return esc(T(x.c.title)) + ' ' + x.n; }).join(', ') + '.';
    // tipo di attività più frequente negli ultimi 30 giorni
    var r30 = { start: Date.now() - 30 * DAY, end: Date.now() + 1 }, best = null, bn = 0;
    Object.keys(TYPES).forEach(function (k) { var c = countIn(ev, r30, function (a) { return a.type === k; }); if (c > bn) { bn = c; best = k; } });
    if (best) h += '<br>• Negli ultimi 30 giorni l\'attività più frequente sono le ' + T(TYPES[best].label).toLowerCase() + ' (' + bn + ').';
    // giorno della settimana più attivo
    var dow = [0, 0, 0, 0, 0, 0, 0];
    ev.forEach(function (a) { dow[new Date(a.ts).getDay()]++; });
    var bd = dow.indexOf(Math.max.apply(null, dow));
    h += '<br>• Il giorno in cui registri di più è il ' + new Date(2024, 0, 7 + bd).toLocaleDateString(document.documentElement.lang || 'it', { weekday: 'long' }) + '.';
    // pesi in calo
    var drops = all.filter(function (a) {
      var l = (a.pesoLog || []).filter(function (p) { return !isNaN(parseFloat(p.value)); });
      if (l.length < 2) return false;
      var x = parseFloat(l[l.length - 2].value), y = parseFloat(l[l.length - 1].value);
      return y < x * 0.95;
    });
    if (drops.length) h += '<br>• Attenzione: ' + drops.slice(0, 3).map(function (a) { return esc(a.label || a.nome); }).join(', ') + (drops.length === 1 ? ' ha' : ' hanno') + ' perso più del 5% di peso nell\'ultima pesata.';
    var ins = insights().filter(function (i) { return i.level !== 'ok'; }).slice(0, 3);
    if (ins.length) h += '<br><br><b>Cosa puoi migliorare</b><br>' + ins.map(function (i) { return '• ' + esc(i.text); }).join('<br>');
    return h;
  }

  /* ---------- domande e risposte sui propri dati ---------- */
  function findAnimal(t) {
    var all = animals(), best = null;
    all.forEach(function (a) {
      var n = norm(a.label || a.nome);
      if (n.length >= 2 && new RegExp('(^|[^a-z0-9])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9]|$)').test(t)) {
        if (!best || n.length > norm(best.label || best.nome).length) best = a;
      }
    });
    return best;
  }
  function periodFromText(t) {
    if (/\boggi\b/.test(t)) return { start: startOfDay(Date.now()), end: startOfDay(Date.now()) + DAY, label: 'oggi' };
    if (/\bieri\b/.test(t)) return { start: startOfDay(Date.now()) - DAY, end: startOfDay(Date.now()), label: 'ieri' };
    if (/settiman/.test(t)) { var w = periodRange('week', /scors|passat/.test(t) ? -1 : 0); w.label = /scors|passat/.test(t) ? 'la settimana scorsa' : 'questa settimana'; return w; }
    if (/\bmese\b/.test(t)) { var m = periodRange('month', /scors|passat/.test(t) ? -1 : 0); m.label = /scors|passat/.test(t) ? 'il mese scorso' : 'questo mese'; return m; }
    if (/\banno\b/.test(t)) { var y = periodRange('year', /scors|passat/.test(t) ? -1 : 0); y.label = /scors|passat/.test(t) ? 'l\'anno scorso' : 'quest\'anno'; return y; }
    return null;
  }
  function animalCard(a) {
    var w = lastWeight(a), l = a.pastiLog || [], pa = l.length ? l[l.length - 1] : null;
    var h = '<b>' + esc(a.label || a.nome) + '</b> (' + esc(T(a._cat.title)) + (a.species ? ', ' + esc(a.species) : '') + ')';
    h += '<br>• Stato: ' + (a.venduto ? 'non più in struttura' : 'in struttura');
    if (w) {
      h += '<br>• Ultimo peso: <b>' + esc(w.value) + '</b>' + (w.ts ? ' il ' + new Date(w.ts).toLocaleDateString('it-IT') : '');
      var ws = (a.pesoLog || []).filter(function (p) { return !isNaN(parseFloat(p.value)); });
      if (ws.length >= 2) {
        var d = parseFloat(ws[ws.length - 1].value) - parseFloat(ws[ws.length - 2].value);
        h += ' (' + (d >= 0 ? '+' : '') + (Math.round(d * 10) / 10) + ' rispetto alla pesata precedente)';
      }
    } else h += '<br>• Nessuna pesata registrata';
    if (pa) h += '<br>• Ultimo pasto: ' + esc(pa.ml || '') + ' ml' + (pa.date ? ' il ' + esc(pa.date) : '') + (pa.orario ? ' alle ' + esc(pa.orario) : '');
    h += '<br>• Pesate: ' + (a.pesoLog || []).length + ' · Pasti: ' + l.length;
    if (a.note) h += '<br>• Note: ' + esc(String(a.note).slice(0, 140));
    return h;
  }
  function agendaHtml(items, empty) {
    if (!items.length) return empty;
    var lang = document.documentElement.lang || 'it';
    return items.slice(0, 8).map(function (x) {
      var d = new Date(x.ts);
      return '• ' + d.toLocaleDateString(lang, { weekday: 'short', day: 'numeric', month: 'short' }) + (x.allDay ? '' : ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())) +
        ' — <b>' + esc(x.title) + '</b>' + (x.cat ? ' (' + esc(T(x.cat.title)) + ')' : '');
    }).join('<br>') + (items.length > 8 ? '<br>…e altri ' + (items.length - 8) : '');
  }
  function answer(raw) {
    var t = norm(raw);
    if (!t) return null;
    // domande su come si usa l'app: le lascio alle risposte di Paco sull'app
    var howTo = /\bcome (si |faccio|posso|aggiung|inserisc|registr|impost|attiv|modific|cancell|elimin|esport|install|cre[oa]|ricev|cerc|usa)|\bdove (trovo|si|e|sono)|\bsi fa\b|funziona|\bposso\b/.test(t);
    var notApp = !howTo;
    // riepiloghi
    if (/riepilog|riassun|resocont|com.e andat|sommario/.test(t)) {
      return { html: summary(/\banno\b/.test(t) ? 'year' : /\bmese\b/.test(t) ? 'month' : 'week'), data: true };
    }
    // analisi delle statistiche
    if (/analizz|analisi|statistic|andamento|tendenz|grafic/.test(t) && notApp) return { html: analysis(), data: true };
    // consigli di gestione (non i consigli sui prodotti)
    if (/consigl|miglior|suggerim|suggeris|cosa posso fare|ottimizz/.test(t) && !/prodott|mangiar|cibo|aliment|pappa|mangime/.test(t)) {
      var ins = insights();
      return { data: true, html: ins.length ? '<b>I miei suggerimenti per te</b><br>' + ins.map(function (i) { return '• ' + esc(i.text); }).join('<br>') : 'Tutto in ordine! Non ho suggerimenti particolari: continua così. Squaak!' };
    }
    // obiettivi
    if (/obiettiv|traguard/.test(t) && notApp) {
      var gl = goals(), ev0 = activities();
      return { data: true, html: gl.length ? '<b>I tuoi obiettivi</b><br>' + gl.map(function (g) { var p = goalProgress(g, ev0); return '• ' + esc(goalLabel(g)) + ': ' + p.done + '/' + g.target + ' (' + p.pct + '%)'; }).join('<br>')
        : 'Non hai ancora obiettivi. Puoi crearne uno nella Home, sezione <b>Obiettivi</b>.' };
    }
    // agenda: cosa devo fare / promemoria / impegni
    if ((/cosa devo|da fare|impegn|in programma|scadenz|agenda/.test(t) || (/promemoria|cure|medicin|visite/.test(t) && /oggi|domani|settiman|prossim|quali|ho\b/.test(t))) && notApp) {
      var now = Date.now(), from = startOfDay(now), to = from + 7 * DAY, lbl = 'nei prossimi 7 giorni';
      if (/oggi/.test(t)) { to = from + DAY; lbl = 'oggi'; }
      else if (/domani/.test(t)) { from += DAY; to = from + DAY; lbl = 'domani'; }
      var ag = agenda(from, to);
      return { data: true, html: '<b>In programma ' + lbl + '</b><br>' + agendaHtml(ag, 'Niente in programma ' + lbl + '. Squaak!') };
    }
    if (/compleann/.test(t) && notApp) {
      var b = agenda(startOfDay(Date.now()), startOfDay(Date.now()) + 60 * DAY).filter(function (x) { return x.kind === 'compleanno'; });
      return { data: true, html: '<b>Prossimi compleanni</b><br>' + agendaHtml(b, 'Nessun compleanno nei prossimi 60 giorni.') };
    }
    // un animale per nome
    var a = findAnimal(t);
    if (a && notApp) return { data: true, html: animalCard(a) };
    // da pesare
    if (/non (sono )?(stati )?pesat|da pesare|non pes/.test(t)) {
      var st = animals().filter(function (x) { if (x.venduto) return false; var w = lastWeight(x); return !w || !w.ts || Date.now() - w.ts > 7 * DAY; });
      return { data: true, html: st.length ? '<b>Da pesare</b> (nessuna pesata negli ultimi 7 giorni):<br>' + st.slice(0, 12).map(function (x) { return '• ' + esc(x.label || x.nome) + ' (' + esc(T(x._cat.title)) + ')'; }).join('<br>') : 'Tutti gli animali in struttura sono stati pesati negli ultimi 7 giorni. Bravo!' };
    }
    // quanti / quante
    if (/quant[ieao]|numero di|totale/.test(t) && notApp) {
      var all = animals(), ev = activities(), pr = periodFromText(t);
      var c = cats(true).filter(function (x) { return t.indexOf(norm(x.title)) >= 0 || t.indexOf(norm(x.title).replace(/i$/, 'o')) >= 0 || t.indexOf(norm(x.title).replace(/i$/, 'e')) >= 0; })[0];
      var inCat = function (x) { return !c || x.cat ? (!c || x.cat.key === c.key) : true; };
      var cl = c ? ' (' + esc(T(c.title)) + ')' : '';
      var typ = /pesat|pes[io]\b/.test(t) ? 'peso' : /pasti|pasto|pappe|mangiat/.test(t) ? 'pasto' : /cure|medicin|trattament/.test(t) ? 'cura' : /\bnote\b/.test(t) ? 'nota' : /attivit/.test(t) ? 'any' : null;
      if (typ) {
        var r = pr || { start: 0, end: Date.now() + 1, label: 'in totale' };
        var n = countIn(ev, r, function (x) { return (typ === 'any' || x.type === typ) && (!c || x.cat.key === c.key); });
        var what = typ === 'any' ? 'attività' : T(TYPES[typ].label).toLowerCase();
        return { data: true, html: 'Hai registrato <b>' + n + '</b> ' + what + cl + ' ' + r.label + '.' };
      }
      var list = all.filter(function (x) { return !c || x._cat.key === c.key; });
      if (pr) {
        var nn = list.filter(function (x) { return x.createdAt >= pr.start && x.createdAt < pr.end; }).length;
        return { data: true, html: 'Hai aggiunto <b>' + nn + '</b> animali' + cl + ' ' + pr.label + '.' };
      }
      var inS = list.filter(function (x) { return !x.venduto; }).length;
      if (/struttura|present|ancora/.test(t)) return { data: true, html: 'In struttura hai <b>' + inS + '</b> animali' + cl + '.' };
      if (/vendut|ceduti|non piu/.test(t)) return { data: true, html: 'Non più in struttura: <b>' + (list.length - inS) + '</b> animali' + cl + '.' };
      if (/animal|esemplar|cani|gatti|rettili|roditori|volatili|uccelli|pesci|invertebrati|ne ho|ho\b/.test(t) && (c || /animal|esemplar|ne ho/.test(t))) {
        var h = 'Hai <b>' + list.length + '</b> animali salvati' + cl + ', di cui <b>' + inS + '</b> in struttura.';
        if (!c && list.length) {
          var per = cats(true).map(function (x) { return [x, all.filter(function (y) { return y._cat.key === x.key; }).length]; }).filter(function (x) { return x[1]; });
          h += '<br>' + per.map(function (x) { return '• ' + esc(T(x[0].title)) + ': ' + x[1]; }).join('<br>');
        }
        return { data: true, html: h };
      }
    }
    return null;
  }
  // breve contesto per l'intelligenza artificiale di Paco (nessun dato personale identificativo)
  function aiContext() {
    try {
      var all = animals(), ev = activities(), w = periodRange('week', 0), m = periodRange('month', 0);
      var per = cats(true).map(function (c) { var n = all.filter(function (a) { return a._cat.key === c.key; }).length; return n ? c.title + ': ' + n : ''; }).filter(Boolean).join(', ');
      return 'Animali salvati: ' + all.length + ' (' + all.filter(function (a) { return !a.venduto; }).length + ' in struttura). Per categoria: ' + (per || 'nessuno') +
        '. Attività questa settimana: ' + countIn(ev, w) + ', questo mese: ' + countIn(ev, m) + '. Impegni nei prossimi 7 giorni: ' + agenda(Date.now(), Date.now() + 7 * DAY).length +
        '. Suggerimenti: ' + insights().slice(0, 4).map(function (i) { return i.text; }).join(' | ');
    } catch (e) { return ''; }
  }

  /* ---------- categorie più usate (collegamenti rapidi) ---------- */
  var USAGE_KEY = 'birdline_usage';
  function trackVisit() {
    var c = catOfPage(); if (!c) return;
    var u = get(USAGE_KEY, {}) || {}; u[c.key] = (u[c.key] || 0) + 1; set(USAGE_KEY, u);
  }
  function topCats(n) {
    var u = get(USAGE_KEY, {}) || {}, all = animals();
    return cats(false).map(function (c) { return { c: c, s: (u[c.key] || 0) * 3 + all.filter(function (a) { return a._cat.key === c.key; }).length }; })
      .filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; }).slice(0, n || 3).map(function (x) { return x.c; });
  }

  /* ---------- formati ---------- */
  function fmtDay(key) { if (!key) return ''; var p = String(key).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : key; }
  function fmtRel(ts) {
    var d = Date.now() - ts, lang = document.documentElement.lang || 'it';
    if (d < 0) return new Date(ts).toLocaleDateString(lang, { day: 'numeric', month: 'short' });
    if (d < 60e3) return T('adesso');
    if (d < 3600e3) return Math.round(d / 60e3) + ' min';
    if (startOfDay(ts) === startOfDay(Date.now())) return T('oggi') + ' ' + pad(new Date(ts).getHours()) + ':' + pad(new Date(ts).getMinutes());
    if (startOfDay(ts) === startOfDay(Date.now()) - DAY) return T('ieri');
    return new Date(ts).toLocaleDateString(lang, { day: 'numeric', month: 'short' });
  }
  function icon(name, cls) {
    if (!window.BL_ICONS || !window.BL_ICONS.svg[name]) return '';
    return '<svg class="bl-ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + window.BL_ICONS.svg[name] + '</svg>';
  }

  window.BL = {
    PALETTE: PALETTE, CAT_ICONS: CAT_ICONS, TYPES: TYPES, REPEATS: REPEATS, GOAL_TYPES: GOAL_TYPES, NOTIF_TYPES: NOTIF_TYPES, DAY: DAY,
    cat: cat, cats: cats, setCatPref: setCatPref, catOfPage: catOfPage,
    setCloud: function (c) { cloud = c; }, animals: animals, lastWeight: lastWeight, pastoTs: pastoTs, activities: activities,
    periodRange: periodRange, countIn: countIn,
    favs: favs, isFav: isFav, toggleFav: toggleFav,
    trash: trash, trashAdd: trashAdd, trashRemove: trashRemove, trashEmpty: trashEmpty, trashRestore: trashRestore, trashLabel: trashLabel,
    notifPrefs: notifPrefs, setNotifPref: setNotifPref, notify: notify,
    reminders: reminders, addReminder: addReminder, removeReminder: removeReminder, occurrences: occurrences, nextOccurrence: nextOccurrence, pushSync: pushSync,
    agenda: agenda, goals: goals, addGoal: addGoal, removeGoal: removeGoal, goalLabel: goalLabel, goalProgress: goalProgress,
    insights: insights, summary: summary, analysis: analysis, answer: answer, aiContext: aiContext,
    trackVisit: trackVisit, topCats: topCats, fmtRel: fmtRel, fmtDay: fmtDay, dk: dk, esc: esc, icon: icon, norm: norm
  };

  /* ---------- avvio: visite, promemoria e riepilogo del giorno ---------- */
  function dailySummary() {
    var key = 'birdline_summary_day', today = dk(Date.now());
    if (get(key, '') === today || new Date().getHours() < 8) return;
    if (!('Notification' in window) || Notification.permission !== 'granted' || !notifPrefs().summary) return;
    var items = agenda(startOfDay(Date.now()), startOfDay(Date.now()) + DAY);
    var tips = notifPrefs().tips ? insights().filter(function (i) { return i.level === 'warn'; }) : [];
    if (!items.length && !tips.length) { set(key, today); return; }
    var body = (items.length ? items.length + ' ' + (items.length === 1 ? 'impegno' : 'impegni') + ' oggi' : '') + (tips.length ? (items.length ? ' · ' : '') + tips[0].text : '');
    notify('summary', 'BirdLine · Riepilogo di oggi', body, 'summary-' + today, 'home.html');
    set(key, today);
  }
  function start() {
    trackVisit();
    checkReminders(); dailySummary();
    setInterval(checkReminders, 30000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { checkReminders(); dailySummary(); } });
    setTimeout(pushSync, 5000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
