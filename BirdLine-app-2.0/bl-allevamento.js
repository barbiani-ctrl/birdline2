/* =======================================================================
   BirdLine — allevamento (window.BLA)
   Usato da Statistiche (home.html), Allevamento (allevamento.html) e
   Scheda animale (scheda.html). Richiede bl-core.js (window.BL).
     - consanguineità: coefficiente di Wright calcolato dall'albero genealogico
       (padre, madre e nonni scritti nella scheda; un genitore che è anche un
       animale salvato viene riconosciuto dal nome o dall'anello/microchip)
     - coppie e covate/cucciolate, con promemoria automatici
     - registro di carico e scarico
     - codici QR per le etichette (generatore incluso, funziona anche offline)
   Dati nuovi, in localStorage (inclusi in Impostazioni → Esporta dati):
     birdline_pairs           coppie con le loro covate/cucciolate
     birdline_register        movimenti del registro di carico e scarico
     birdline_register_meta   intestazione del registro (allevamento, codice)
   ======================================================================= */
(function () {
  'use strict';
  if (window.BLA || !window.BL) return;
  var BL = window.BL, esc = BL.esc, norm = BL.norm, DAY = 864e5;
  var T = function (s) { return window.BL_I18N ? window.BL_I18N.t(s) : s; };
  function get(k, def) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : def; } catch (e) { return def; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function emit() { try { document.dispatchEvent(new CustomEvent('bl:change')); } catch (e) {} }
  function tsOf(dateStr, hhmm) {
    var p = String(dateStr || '').split('-').map(Number); if (p.length !== 3 || !p[0]) return null;
    var h = String(hhmm || '09:00').split(':').map(Number);
    return new Date(p[0], p[1] - 1, p[2], h[0] || 0, h[1] || 0).getTime();
  }
  function fmtDate(s) { var t = typeof s === 'number' ? s : tsOf(s); return t ? new Date(t).toLocaleDateString(document.documentElement.lang || 'it', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; }

  /* ---------- dati comuni di un animale, uguali per tutte le categorie ---------- */
  function nameOf(a) { return (a && (a.label || a.nome)) || T('Senza nome'); }
  function sexOf(a) {
    var s = String((a && (a.genere || (a.cites && a.cites.sesso))) || '').toLowerCase();
    return /^m/.test(s) ? 'M' : /^f/.test(s) ? 'F' : '';
  }
  function sexSymbol(a) { var s = sexOf(a); return s === 'M' ? '♂' : s === 'F' ? '♀' : ''; }
  function codeOf(a) {
    var c = (a && a.cites) || {};
    if (c.anelloInamovibile) return { k: 'Anello', v: c.anelloInamovibile };
    if (c.anelloRiconoscimento) return { k: 'Anello', v: c.anelloRiconoscimento };
    if (c.microchip) return { k: 'Microchip', v: c.microchip };
    if (c.rna) return { k: 'RNA', v: c.rna };
    return null;
  }
  function birthOf(a) { return (a && (a.dataNascita || (a.cites && a.cites.dataNascita) || (a.annoNascita ? String(a.annoNascita) : ''))) || ''; }
  function speciesOf(a) { return (a && (a.species || (a.cites && (a.cites.nomeComune || a.cites.nomeScientifico)))) || ''; }
  function isGeneric(n) { return !n || /^esemplare\s*#?\s*\d+$/.test(n) || n === norm(T('Senza nome')); }
  function tokensOf(a) {
    var out = [], n = norm(a.label || a.nome), c = a.cites || {};
    if (!isGeneric(n)) out.push(n);
    if (a.nome && norm(a.nome) !== n && !isGeneric(norm(a.nome))) out.push(norm(a.nome));
    ['anelloInamovibile', 'anelloRiconoscimento', 'microchip', 'rna'].forEach(function (k) { var v = norm(c[k]); if (v) out.push(v); });
    return out;
  }

  /* =====================================================================
     CONSANGUINEITÀ
     Ogni animale e ogni nome scritto nell'albero diventa un "nodo" con padre
     e madre. Il coefficiente di consanguineità (F) di un figlio è la parentela
     (kinship) tra i suoi genitori:
       kin(X, X) = ½ (1 + F(X))
       kin(X, Y) = ½ (kin(padre X, Y) + kin(madre X, Y))   con X il più "giovane"
     ===================================================================== */
  function pedigree(catKey) {
    var list = BL.animals().filter(function (a) { return !catKey || catKey === 'all' || a._cat.key === catKey; });
    var idx = {}, nodes = {};
    list.forEach(function (a) {
      tokensOf(a).forEach(function (t) {
        var k = a._cat.key + '|' + t;
        if (!(k in idx)) idx[k] = a._key; else if (idx[k] !== a._key) idx[k] = null;   // nome uguale per due animali: ambiguo
      });
    });
    function node(id, name, animal) {
      if (!nodes[id]) nodes[id] = { id: id, name: name, sire: null, dam: null, animal: animal || null, own: false };
      return nodes[id];
    }
    function resolve(cat, txt, selfKey) {
      var n = norm(txt); if (!n) return null;
      var k = idx[cat + '|' + n];
      if (k && k !== selfKey) return k;
      return 'txt:' + cat + '|' + n;
    }
    list.forEach(function (a) { node(a._key, nameOf(a), a); });
    // 1) genitori scritti nella scheda di ogni animale
    list.forEach(function (a) {
      var c = a.cites || {}, me = nodes[a._key], cat = a._cat.key;
      var s = resolve(cat, c.padre, a._key), d = resolve(cat, c.madre, a._key);
      var gp = c.nonnoPaterno || c.nonnaPaterna, gm = c.nonnoMaterno || c.nonnaMaterna;
      if (!s && gp) s = 'anon:' + a._key + ':p';   // padre non scritto ma nonni paterni sì
      if (!d && gm) d = 'anon:' + a._key + ':m';
      if (s) { node(s, c.padre ? String(c.padre).trim() : T('Padre di') + ' ' + nameOf(a)); me.sire = s; }
      if (d) { node(d, c.madre ? String(c.madre).trim() : T('Madre di') + ' ' + nameOf(a)); me.dam = d; }
      if (s || d) me.own = true;
    });
    // 2) nonni: diventano padre e madre del genitore, se il genitore non ha già i suoi
    list.forEach(function (a) {
      var c = a.cites || {}, me = nodes[a._key], cat = a._cat.key;
      [[me.sire, c.nonnoPaterno, c.nonnaPaterna], [me.dam, c.nonnoMaterno, c.nonnaMaterna]].forEach(function (x) {
        var p = x[0] && nodes[x[0]]; if (!p || p.own) return;
        var gs = resolve(cat, x[1], p.id), gd = resolve(cat, x[2], p.id);
        if (gs && !p.sire && gs !== p.id) { node(gs, String(x[1]).trim()); p.sire = gs; }
        if (gd && !p.dam && gd !== p.id) { node(gd, String(x[2]).trim()); p.dam = gd; }
      });
    });

    var depthMemo = {};
    function depth(id, lv) {
      if (!id || !nodes[id]) return 0;
      if (id in depthMemo) return depthMemo[id];
      if ((lv || 0) > 40) return 0;               // dati in cerchio (es. un animale indicato come proprio nonno)
      depthMemo[id] = 0;
      var n = nodes[id], d = (n.sire || n.dam) ? 1 + Math.max(depth(n.sire, (lv || 0) + 1), depth(n.dam, (lv || 0) + 1)) : 0;
      return (depthMemo[id] = d);
    }
    var kinMemo = {}, calls = 0;
    function kin(x, y, lv) {
      if (!x || !y || !nodes[x] || !nodes[y]) return 0;
      lv = lv || 0; if (lv > 60 || ++calls > 200000) return 0;
      var key = x < y ? x + '§' + y : y + '§' + x;
      if (key in kinMemo) return kinMemo[key];
      kinMemo[key] = 0;
      var r;
      if (x === y) { var n = nodes[x]; r = 0.5 * (1 + kin(n.sire, n.dam, lv + 1)); }
      else {
        if (depth(x) < depth(y)) { var t = x; x = y; y = t; }
        var m = nodes[x]; r = 0.5 * (kin(m.sire, y, lv + 1) + kin(m.dam, y, lv + 1));
      }
      return (kinMemo[key] = r);
    }
    function ancestors(id) {
      var out = {}, stack = [[id, 0]];
      while (stack.length) {
        var it = stack.pop(), n = nodes[it[0]]; if (!n || it[1] > 12) continue;
        [n.sire, n.dam].forEach(function (p) { if (p && !(p in out)) { out[p] = it[1] + 1; stack.push([p, it[1] + 1]); } });
      }
      return out;
    }
    function common(x, y) {
      if (!x || !y) return [];
      var ax = ancestors(x), ay = ancestors(y); ax[x] = 0; ay[y] = 0;
      var both = Object.keys(ax).filter(function (k) { return k in ay; });
      // tengo solo gli antenati comuni più vicini (non quelli già "dentro" un altro antenato comune)
      var near = both.filter(function (k) {
        return !both.some(function (o) { return o !== k && nodes[o] && (nodes[o].sire === k || nodes[o].dam === k); });
      });
      return near.map(function (k) { return { id: k, name: nodes[k].name, animal: nodes[k].animal, gx: ax[k], gy: ay[k] }; });
    }
    return {
      animals: list, nodes: nodes,
      hasParents: function (key) { var n = nodes[key]; return !!(n && (n.sire || n.dam)); },
      coi: function (key) { var n = nodes[key]; return n ? kin(n.sire, n.dam) : 0; },
      pair: function (k1, k2) {
        if (!k1 || !k2 || k1 === k2) return null;
        var f = kin(k1, k2);
        return { coi: f, level: level(f), common: common(k1, k2) };
      },
      parentsOf: function (key) { var n = nodes[key]; return n ? { sire: n.sire && nodes[n.sire], dam: n.dam && nodes[n.dam] } : null; }
    };
  }
  var LEVELS = [
    { min: 0.25,   key: 'vhigh', label: 'Molto alta', color: '#ec4647', hint: 'come tra fratelli pieni o tra genitore e figlio' },
    { min: 0.125,  key: 'high',  label: 'Alta',       color: '#f47230', hint: 'come tra mezzi fratelli o tra zio e nipote' },
    { min: 0.0625, key: 'mid',   label: 'Media',      color: '#f2a600', hint: 'come tra cugini primi' },
    { min: 1e-9,   key: 'low',   label: 'Bassa',      color: '#257de0', hint: 'parentela lontana' },
    { min: -1,     key: 'none',  label: 'Nessuna',    color: '#00b894', hint: 'nessun antenato comune nei dati inseriti' }
  ];
  function level(f) { for (var i = 0; i < LEVELS.length; i++) if (f >= LEVELS[i].min) return LEVELS[i]; return LEVELS[LEVELS.length - 1]; }
  function pct(f) { var p = f * 100; return (p === 0 ? '0' : p < 10 ? p.toLocaleString('it-IT', { maximumFractionDigits: 2 }) : p.toLocaleString('it-IT', { maximumFractionDigits: 1 })) + '%'; }
  function badge(f) { var l = level(f); return '<span class="bla-lv" style="--c:' + l.color + '">' + esc(T(l.label)) + ' · ' + pct(f) + '</span>'; }
  function pairResultHtml(r, nm1, nm2) {
    if (!r) return '<p class="muted">' + esc(T('Scegli due animali diversi.')) + '</p>';
    var l = r.level, h = '<div class="bla-res" style="--c:' + l.color + '"><b>' + pct(r.coi) + '</b><div><strong>' + esc(T('Consanguineità dei figli')) + ': ' + esc(T(l.label)) + '</strong>' +
      '<small>' + esc(T(l.hint)) + '</small></div></div>';
    if (r.common.length) {
      h += '<p class="muted" style="margin-top:8px">' + esc(T('Antenati in comune')) + ': ' + r.common.slice(0, 6).map(function (c) {
        return '<b>' + esc(c.name) + '</b>' + (c.gx === 0 || c.gy === 0 ? ' (' + esc(T('è genitore o antenato diretto dell\'altro')) + ')' : '');
      }).join(', ') + (r.common.length > 6 ? '…' : '') + '</p>';
    }
    if (r.coi >= 0.125) h += '<p class="bla-warn">⚠️ ' + esc(T('Sconsigliato: i figli rischiano più facilmente difetti, minore fertilità e salute più fragile. Se puoi, scegli un partner non imparentato.')) + '</p>';
    else if (r.coi >= 0.0625) h += '<p class="bla-warn mid">' + esc(T('Accettabile solo per fissare un carattere, e non per più generazioni di seguito.')) + '</p>';
    return h;
  }

  /* ---------- statistiche: card della consanguineità (Home → Statistiche) ---------- */
  var STATS_CSS = '.bla-sum{font-size:.9rem;color:var(--em-text-2);margin:0 0 10px;line-height:1.6}.bla-sum b{color:var(--em-text);font-weight:600}' +
    '.bla-lv{display:inline-block;font-size:.7rem;font-weight:600;padding:2px 8px;border-radius:999px;color:var(--c);background:color-mix(in srgb,var(--c) 13%,transparent);white-space:nowrap}' +
    '.bla-res{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:10px;background:color-mix(in srgb,var(--c) 10%,transparent);border-inline-start:4px solid var(--c)}' +
    '.bla-res b{font-size:1.6rem;font-weight:600;color:var(--c);font-variant-numeric:tabular-nums;min-width:4.2ch}' +
    '.bla-res strong{display:block;font-size:.88rem}.bla-res small{display:block;color:var(--em-text-2);font-size:.76rem}' +
    '.bla-warn{font-size:.8rem;color:#b8403c;background:rgba(236,70,71,.08);padding:8px 10px;border-radius:9px;margin:8px 0 0}.bla-warn.mid{color:#8a6200;background:rgba(242,166,0,.10)}' +
    '.bla-pick{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}.bla-pick label{display:flex;flex-direction:column;gap:3px;font-size:.74rem;color:var(--em-text-2);font-weight:500}' +
    '.bla-pick .full{grid-column:1/-1}.bla-pick select{padding:9px 10px;border-radius:9px;border:1px solid var(--em-border);background:var(--em-white);color:var(--em-text);font:15px var(--em-font);width:100%;min-width:0}' +
    '.bla-top{display:flex;flex-direction:column}.bla-top a{display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid var(--em-border);font-size:.85rem;color:inherit;text-decoration:none}' +
    '.bla-top a:first-child{border-top:none}.bla-top a span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bla-top small{color:var(--em-text-2)}';
  function injectCss() { if (document.getElementById('blaCss')) return; var s = document.createElement('style'); s.id = 'blaCss'; s.textContent = STATS_CSS; document.head.appendChild(s); }

  var statsCat = null;
  function statsHtml(catKey) {
    injectCss();
    var ped = pedigree(catKey);
    var live = ped.animals.filter(function (a) { return !a.venduto; });
    var known = live.filter(function (a) { return ped.hasParents(a._key); });
    var rows = known.map(function (a) { return { a: a, f: ped.coi(a._key) }; }).sort(function (x, y) { return y.f - x.f; });
    var avg = rows.length ? rows.reduce(function (s, r) { return s + r.f; }, 0) / rows.length : 0;
    var inbred = rows.filter(function (r) { return r.f > 1e-9; });
    var h = '<div class="card bla-card"><h2>🧬 ' + esc(T('Consanguineità')) + '</h2>';
    if (!live.length) return h + '<p class="muted">' + esc(T('Nessun animale in struttura in questa categoria.')) + '</p></div>';
    if (!known.length) {
      h += '<p class="muted">' + esc(T('Compila padre, madre e nonni nella sezione «Albero genealogico» della scheda di ogni animale: qui vedrai quanto sono imparentati.')) + '</p>';
    } else {
      h += '<p class="bla-sum">' + esc(T('Albero genealogico compilato per')) + ' <b>' + known.length + '</b> ' + esc(T('animali su')) + ' ' + live.length + '. ' +
        (inbred.length ? '<b>' + inbred.length + '</b> ' + esc(T(inbred.length === 1 ? 'è consanguineo' : 'sono consanguinei')) + ' (' + esc(T('media')) + ' ' + pct(avg) + ').'
          : esc(T('Nessuno è consanguineo.'))) + '</p>';
      if (inbred.length) {
        h += '<h2 style="font-size:.88rem;margin:6px 0 4px">' + esc(T('Più consanguinei')) + '</h2><div class="bla-top">' + inbred.slice(0, 8).map(function (r) {
          return '<a href="scheda.html?a=' + encodeURIComponent(r.a._key) + '"><span><b>' + esc(nameOf(r.a)) + '</b> <small>' + esc(T(r.a._cat.title)) + (speciesOf(r.a) ? ' · ' + esc(speciesOf(r.a)) : '') + '</small></span>' + badge(r.f) + '</a>';
        }).join('') + '</div>';
      }
    }
    h += '</div>';
    // verifica di una coppia prima di accoppiarla
    var cats = BL.cats(true).filter(function (c) { return ped.animals.some(function (a) { return a._cat.key === c.key && !a.venduto; }); });
    if (catKey && catKey !== 'all') statsCat = catKey;
    if (!statsCat || !cats.some(function (c) { return c.key === statsCat; })) statsCat = cats.length ? cats[0].key : null;
    h += '<div class="card bla-card" id="blaPair"><h2>💞 ' + esc(T('Verifica una coppia prima di accoppiarla')) + '</h2>' + pairPicker(catKey === 'all' ? null : catKey) +
      '<div id="blaPairRes"><p class="muted">' + esc(T('Scegli un maschio e una femmina: ti dico quanto sarebbero consanguinei i loro figli.')) + '</p></div>' +
      '<p class="hint">' + esc(T('Il calcolo usa padre, madre e nonni scritti nell\'albero genealogico. Se il genitore è un animale salvato in BirdLine, scrivi il suo nome o il numero di anello/microchip: così l\'app risale anche ai suoi genitori.')) + '</p></div>';
    return h;
  }
  function animalOptions(catKey, sex, sel) {
    var list = BL.animals().filter(function (a) { return a._cat.key === catKey && !a.venduto && (sexOf(a) === sex || !sexOf(a)); })
      .sort(function (a, b) { return nameOf(a).localeCompare(nameOf(b), 'it'); });
    // testo corto: sul telefono la casella è metà schermo e "— scegli il maschio —" restava tagliato (il ♂/♀ è già nell'etichetta sopra)
    return '<option value="">' + esc(T('Scegli…')) + '</option>' + list.map(function (a) {
      var c = codeOf(a);
      return '<option value="' + esc(a._key) + '"' + (a._key === sel ? ' selected' : '') + '>' + esc(nameOf(a)) + (c ? ' · ' + esc(c.v) : '') + (sexOf(a) ? '' : ' (' + esc(T('sesso non indicato')) + ')') + '</option>';
    }).join('');
  }
  function pairPicker(fixedCat) {
    var cats = BL.cats(true).filter(function (c) { return BL.animals().some(function (a) { return a._cat.key === c.key && !a.venduto; }); });
    var ck = fixedCat || statsCat || (cats[0] && cats[0].key);
    if (!ck) return '<p class="muted">' + esc(T('Nessun animale in struttura.')) + '</p>';
    return '<div class="bla-pick">' + (fixedCat ? '' : '<label class="full">' + esc(T('Categoria')) + '<select id="blaPc">' + cats.map(function (c) { return '<option value="' + c.key + '"' + (c.key === ck ? ' selected' : '') + '>' + esc(T(c.title)) + '</option>'; }).join('') + '</select></label>') +
      '<label>♂ ' + esc(T('Maschio')) + '<select id="blaPm" data-cat="' + ck + '">' + animalOptions(ck, 'M') + '</select></label>' +
      '<label>♀ ' + esc(T('Femmina')) + '<select id="blaPf">' + animalOptions(ck, 'F') + '</select></label></div>';
  }
  function bindStats(root) {
    var box = root.querySelector('#blaPair'); if (!box) return;
    var pc = box.querySelector('#blaPc'), pm = box.querySelector('#blaPm'), pf = box.querySelector('#blaPf'), res = box.querySelector('#blaPairRes');
    if (!pm) return;
    var calc = function () {
      if (!pm.value || !pf.value) return;
      var ck = pm.dataset.cat, ped = pedigree(ck), opt = function (s) { return s.options[s.selectedIndex].text; };
      res.innerHTML = pairResultHtml(ped.pair(pm.value, pf.value), opt(pm), opt(pf));
    };
    if (pc) pc.onchange = function () { statsCat = pc.value; pm.dataset.cat = pc.value; pm.innerHTML = animalOptions(pc.value, 'M'); pf.innerHTML = animalOptions(pc.value, 'F'); calc(); };
    pm.onchange = calc; pf.onchange = calc;
  }

  /* =====================================================================
     COPPIE E COVATE / CUCCIOLATE
     ===================================================================== */
  var BREED = {
    volatili:     { unit: 'Covata',     units: 'Covate',      start: 'Deposizione del primo uovo', count: 'Uova deposte', fertile: 'Uova fertili', born: 'Schiusi', weaned: 'Svezzati', days: 18, due: 'Schiusa prevista', check: { day: 7, label: 'Speratura delle uova' }, dayLbl: 'Giorni di cova' },
    rettili:      { unit: 'Covata',     units: 'Covate',      start: 'Deposizione', count: 'Uova deposte', fertile: 'Uova fertili', born: 'Schiusi', weaned: 'Primo pasto fatto', days: 60, due: 'Schiusa prevista', check: { day: 14, label: 'Controllo delle uova in incubatrice' }, dayLbl: 'Giorni di incubazione' },
    cani:         { unit: 'Cucciolata', units: 'Cucciolate',  start: 'Accoppiamento', count: 'Cuccioli nati', fertile: null, born: 'Nati vivi', weaned: 'Svezzati', days: 63, due: 'Parto previsto', check: { day: 28, label: 'Ecografia di gravidanza' }, dayLbl: 'Giorni di gestazione' },
    gatti:        { unit: 'Cucciolata', units: 'Cucciolate',  start: 'Accoppiamento', count: 'Cuccioli nati', fertile: null, born: 'Nati vivi', weaned: 'Svezzati', days: 65, due: 'Parto previsto', check: { day: 21, label: 'Ecografia di gravidanza' }, dayLbl: 'Giorni di gestazione' },
    roditori:     { unit: 'Cucciolata', units: 'Cucciolate',  start: 'Accoppiamento', count: 'Piccoli nati', fertile: null, born: 'Nati vivi', weaned: 'Svezzati', days: 21, due: 'Parto previsto', check: { day: 17, label: 'Preparare il nido e separare il maschio' }, dayLbl: 'Giorni di gestazione' },
    pesci:        { unit: 'Deposizione', units: 'Deposizioni', start: 'Deposizione', count: 'Uova (stima)', fertile: 'Uova fertili', born: 'Avannotti nati', weaned: 'Avannotti svezzati', days: 4, due: 'Schiusa prevista', check: null, dayLbl: 'Giorni alla schiusa' },
    invertebrati: { unit: 'Covata',     units: 'Covate',      start: 'Deposizione / ooteca', count: 'Uova (stima)', fertile: 'Uova fertili', born: 'Nati', weaned: 'Arrivati a adulti', days: 30, due: 'Schiusa prevista', check: null, dayLbl: 'Giorni alla schiusa' }
  };
  function breed(catKey) { return BREED[catKey] || BREED.volatili; }
  var PAIRS_KEY = 'birdline_pairs';
  function pairs() { return get(PAIRS_KEY, []) || []; }
  function savePairs(l) { set(PAIRS_KEY, l); emit(); }
  function pairName(p) { return (p.maleName || '?') + ' × ' + (p.femaleName || '?'); }
  function addPair(p) { var l = pairs(); p.id = uid(); p.created = Date.now(); p.active = true; p.clutches = []; l.unshift(p); savePairs(l); return p; }
  function updatePair(id, patch) { var l = pairs(); l.forEach(function (p) { if (p.id === id) Object.assign(p, patch); }); savePairs(l); }
  function removePair(id) {
    var p = pairs().filter(function (x) { return x.id === id; })[0];
    if (p) (p.clutches || []).forEach(dropReminders);
    savePairs(pairs().filter(function (x) { return x.id !== id; }));
  }
  function dropReminders(c) { (c.remIds || []).forEach(function (r) { try { BL.removeReminder(r); } catch (e) {} }); c.remIds = []; }
  function makeReminders(p, c) {
    var b = breed(p.cat), st = tsOf(c.start); if (!st) return [];
    var out = [], now = Date.now(), who = pairName(p);
    var due = st + (+c.days || b.days) * DAY;
    if (b.check && b.check.day < (+c.days || b.days)) {
      var ct = st + b.check.day * DAY;
      if (ct > now) out.push(BL.addReminder({ title: T(b.check.label) + ' · ' + who, at: ct, repeat: 'none', cat: p.cat, note: T(b.unit) + ' ' + T('del') + ' ' + fmtDate(c.start) }).id);
    }
    if (due > now) out.push(BL.addReminder({ title: T(b.due) + ' · ' + who, at: due, repeat: 'none', cat: p.cat, note: T(b.unit) + ' ' + T('del') + ' ' + fmtDate(c.start) + (c.count ? ' · ' + c.count + ' ' + T(b.count).toLowerCase() : '') }).id);
    return out;
  }
  function addClutch(pairId, c) {
    var l = pairs(), p = l.filter(function (x) { return x.id === pairId; })[0]; if (!p) return null;
    c.id = uid(); c.created = Date.now(); c.days = +c.days || breed(p.cat).days;
    c.remIds = makeReminders(p, c);
    p.clutches = p.clutches || []; p.clutches.unshift(c);
    savePairs(l); return c;
  }
  function updateClutch(pairId, cid, patch) {
    var l = pairs(), p = l.filter(function (x) { return x.id === pairId; })[0]; if (!p) return;
    (p.clutches || []).forEach(function (c) {
      if (c.id !== cid) return;
      var dateChanged = (patch.start != null && patch.start !== c.start) || (patch.days != null && +patch.days !== +c.days);
      Object.assign(c, patch);
      if (dateChanged) { dropReminders(c); c.remIds = makeReminders(p, c); }
    });
    savePairs(l);
  }
  function removeClutch(pairId, cid) {
    var l = pairs(), p = l.filter(function (x) { return x.id === pairId; })[0]; if (!p) return;
    p.clutches = (p.clutches || []).filter(function (c) { if (c.id === cid) { dropReminders(c); return false; } return true; });
    savePairs(l);
  }
  function clutchDue(p, c) { var st = tsOf(c.start); return st ? st + (+c.days || breed(p.cat).days) * DAY : null; }
  function num(v) { var n = parseInt(v, 10); return isNaN(n) ? null : n; }
  // percentuali: fertilità (fertili/deposte), schiusa (nati/fertili o nati/deposte), svezzamento (svezzati/nati)
  function rates(list, catKey) {
    var b = breed(catKey), s = { n: list.length, count: 0, fertile: 0, born: 0, weaned: 0, nf: 0, nb: 0, nw: 0 };
    list.forEach(function (c) {
      var cnt = num(c.count), fe = num(c.fertile), bo = num(c.born), we = num(c.weaned);
      if (cnt != null) s.count += cnt;
      if (b.fertile && fe != null && cnt != null) { s.fertile += fe; s.nf += cnt; }
      if (bo != null) { s.born += bo; s.nb += (b.fertile && fe != null ? fe : cnt != null ? cnt : bo); }
      if (we != null && bo != null) { s.weaned += we; s.nw += bo; }
    });
    s.fertPct = s.nf ? s.fertile / s.nf : null;
    s.hatchPct = s.nb ? s.born / s.nb : null;
    s.weanPct = s.nw ? s.weaned / s.nw : null;
    return s;
  }
  function upcoming(days) {
    var now = Date.now(), to = now + (days || 14) * DAY, out = [];
    pairs().forEach(function (p) {
      if (p.active === false) return;
      (p.clutches || []).forEach(function (c) {
        if (num(c.born) != null) return;
        var d = clutchDue(p, c); if (d && d >= now - 3 * DAY && d < to) out.push({ pair: p, clutch: c, due: d });
      });
    });
    return out.sort(function (a, b) { return a.due - b.due; });
  }

  /* =====================================================================
     REGISTRO DI CARICO E SCARICO
     ===================================================================== */
  var REG_KEY = 'birdline_register', META_KEY = 'birdline_register_meta';
  var REASONS = {
    in:  ['Nascita in allevamento', 'Acquisto', 'Cessione ricevuta', 'Ritorno', 'Altro'],
    out: ['Vendita', 'Cessione', 'Decesso', 'Smarrimento / fuga', 'Altro']
  };
  function regEntries() { return get(REG_KEY, []) || []; }
  function saveReg(l) { set(REG_KEY, l); emit(); }
  function snapshot(a) {
    if (!a) return {};
    var c = codeOf(a);
    return { name: nameOf(a), species: speciesOf(a), sex: sexOf(a), code: c ? c.k + ' ' + c.v : '', cat: a._cat.key, birth: birthOf(a) };
  }
  function addReg(e) { var l = regEntries(); e.id = uid(); e.created = Date.now(); l.push(e); saveReg(l); return e; }
  function updateReg(id, patch) { var l = regEntries(); l.forEach(function (e) { if (e.id === id) Object.assign(e, patch); }); saveReg(l); }
  function removeReg(id) { saveReg(regEntries().filter(function (e) { return e.id !== id; })); }
  function regMeta() { return get(META_KEY, {}) || {}; }
  function setRegMeta(m) { set(META_KEY, m); }
  // righe del registro: movimenti scritti a mano + ingressi automatici (data di registrazione in BirdLine)
  // + uscite da completare (animali segnati come non più in struttura senza un movimento di uscita)
  function registerRows() {
    var all = BL.animals(), man = regEntries(), byKey = {};
    all.forEach(function (a) { byKey[a._key] = a; });
    var rows = man.map(function (e) {
      var a = e.key && byKey[e.key];
      return Object.assign({}, snapshot(a), e, { manual: true, live: !!a });
    });
    all.forEach(function (a) {
      var mine = man.filter(function (e) { return e.key === a._key; });
      if (!mine.some(function (e) { return e.dir === 'in'; }) && a.createdAt) {
        rows.push(Object.assign(snapshot(a), { key: a._key, dir: 'in', reason: 'Inserito in BirdLine', date: BL.dk(a.createdAt), auto: true, live: true }));
      }
      if (a.venduto && !mine.some(function (e) { return e.dir === 'out'; })) {
        rows.push(Object.assign(snapshot(a), { key: a._key, dir: 'out', reason: '', date: '', missing: true, live: true }));
      }
    });
    return rows.sort(function (x, y) {
      var a = x.date || '9999', b = y.date || '9999';
      return a < b ? -1 : a > b ? 1 : (x.dir === y.dir ? 0 : x.dir === 'in' ? -1 : 1);
    });
  }

  /* =====================================================================
     CODICE QR (byte, correzione errori M, versioni 1-40)
     Implementazione dello standard ISO/IEC 18004 scritta per BirdLine.
     ===================================================================== */
  var QR = (function () {
    var ECC_M = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
    var BLK_M = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];
    function rawModules(v) {
      var r = (16 * v + 128) * v + 64;
      if (v >= 2) { var na = Math.floor(v / 7) + 2; r -= (25 * na - 10) * na - 55; if (v >= 7) r -= 36; }
      return r;
    }
    function dataCodewords(v) { return Math.floor(rawModules(v) / 8) - ECC_M[v] * BLK_M[v]; }
    function gmul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 0xFF; }
    function rsDivisor(deg) {
      var r = []; for (var i = 0; i < deg - 1; i++) r.push(0); r.push(1);
      var root = 1;
      for (i = 0; i < deg; i++) {
        for (var j = 0; j < r.length; j++) { r[j] = gmul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; }
        root = gmul(root, 2);
      }
      return r;
    }
    function rsRemainder(data, div) {
      var r = div.map(function () { return 0; });
      data.forEach(function (b) { var f = b ^ r.shift(); r.push(0); div.forEach(function (c, i) { r[i] ^= gmul(c, f); }); });
      return r;
    }
    function utf8(s) { var out = [], e = unescape(encodeURIComponent(s)); for (var i = 0; i < e.length; i++) out.push(e.charCodeAt(i)); return out; }
    function alignPos(v) {
      if (v === 1) return [];
      var na = Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (na * 2 - 2)) * 2, r = [6];
      for (var p = v * 4 + 10; r.length < na; p -= step) r.splice(1, 0, p);
      return r;
    }
    function encode(text) {
      var bytes = utf8(text), ver = 0;
      for (var v = 1; v <= 40; v++) {
        var need = 4 + (v <= 9 ? 8 : 16) + bytes.length * 8;
        if (need <= dataCodewords(v) * 8) { ver = v; break; }
      }
      if (!ver) throw new Error('Testo troppo lungo per un codice QR');
      // bit dei dati
      var bits = [];
      function put(val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
      put(4, 4); put(bytes.length, ver <= 9 ? 8 : 16); bytes.forEach(function (b) { put(b, 8); });
      var cap = dataCodewords(ver) * 8;
      put(0, Math.min(4, cap - bits.length));
      put(0, (8 - bits.length % 8) % 8);
      for (var pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) put(pad, 8);
      var data = [];
      for (var i = 0; i < bits.length; i += 8) { var b = 0; for (var j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b); }
      // blocchi con correzione d'errore e interlacciamento
      var nb = BLK_M[ver], ecl = ECC_M[ver], raw = Math.floor(rawModules(ver) / 8);
      var nShort = nb - raw % nb, shortLen = Math.floor(raw / nb), div = rsDivisor(ecl), blocks = [], k = 0;
      for (i = 0; i < nb; i++) {
        var dat = data.slice(k, k + shortLen - ecl + (i < nShort ? 0 : 1)); k += dat.length;
        var ecc = rsRemainder(dat, div);
        if (i < nShort) dat.push(0);
        blocks.push(dat.concat(ecc));
      }
      var cw = [];
      for (i = 0; i < blocks[0].length; i++) for (j = 0; j < blocks.length; j++) if (i !== shortLen - ecl || j >= nShort) cw.push(blocks[j][i]);

      var size = ver * 4 + 17, mod = [], fn = [];
      for (i = 0; i < size; i++) { mod.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
      function setF(x, y, d) { mod[y][x] = d; fn[y][x] = true; }
      for (i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
      [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
        for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
          var d = Math.max(Math.abs(dx), Math.abs(dy)), x = c[0] + dx, y = c[1] + dy;
          if (x >= 0 && x < size && y >= 0 && y < size) setF(x, y, d !== 2 && d !== 4);
        }
      });
      var ap = alignPos(ver), na = ap.length;
      for (i = 0; i < na; i++) for (j = 0; j < na; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) continue;
        for (var ay = -2; ay <= 2; ay++) for (var ax = -2; ax <= 2; ax++) setF(ap[i] + ax, ap[j] + ay, Math.max(Math.abs(ax), Math.abs(ay)) !== 1);
      }
      function drawFormat(mask) {
        var d = (0 << 3) | mask, rem = d;   // livello M = 00
        for (var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
        var fb = ((d << 10) | rem) ^ 0x5412, bit = function (i) { return ((fb >>> i) & 1) !== 0; };
        for (i = 0; i <= 5; i++) setF(8, i, bit(i));
        setF(8, 7, bit(6)); setF(8, 8, bit(7)); setF(7, 8, bit(8));
        for (i = 9; i < 15; i++) setF(14 - i, 8, bit(i));
        for (i = 0; i < 8; i++) setF(size - 1 - i, 8, bit(i));
        for (i = 8; i < 15; i++) setF(8, size - 15 + i, bit(i));
        setF(8, size - 8, true);
      }
      drawFormat(0);   // riserva le posizioni
      if (ver >= 7) {
        var rem = ver; for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
        var vb = (ver << 12) | rem;
        for (i = 0; i < 18; i++) { var c = ((vb >>> i) & 1) !== 0, a = size - 11 + i % 3, bb = Math.floor(i / 3); setF(a, bb, c); setF(bb, a, c); }
      }
      // moduli dei dati a zig-zag
      var bi = 0;
      for (var right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (var vert = 0; vert < size; vert++) for (j = 0; j < 2; j++) {
          var x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
          if (!fn[y][x] && bi < cw.length * 8) { mod[y][x] = ((cw[bi >>> 3] >>> (7 - (bi & 7))) & 1) !== 0; bi++; }
        }
      }
      function maskFn(m, x, y) {
        switch (m) {
          case 0: return (x + y) % 2 === 0; case 1: return y % 2 === 0; case 2: return x % 3 === 0; case 3: return (x + y) % 3 === 0;
          case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; case 5: return x * y % 2 + x * y % 3 === 0;
          case 6: return (x * y % 2 + x * y % 3) % 2 === 0; default: return ((x + y) % 2 + x * y % 3) % 2 === 0;
        }
      }
      function applyMask(m) { for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) if (!fn[y][x] && maskFn(m, x, y)) mod[y][x] = !mod[y][x]; }
      function penalty() {
        var p = 0, x, y, run, dark = 0;
        for (y = 0; y < size; y++) for (run = 1, x = 1; x <= size; x++) {
          if (x < size && mod[y][x] === mod[y][x - 1]) run++; else { if (run >= 5) p += run - 2; run = 1; }
        }
        for (x = 0; x < size; x++) for (run = 1, y = 1; y <= size; y++) {
          if (y < size && mod[y][x] === mod[y - 1][x]) run++; else { if (run >= 5) p += run - 2; run = 1; }
        }
        for (y = 0; y < size - 1; y++) for (x = 0; x < size - 1; x++) { var c = mod[y][x]; if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) p += 3; }
        // finder-like: 1011101 con 4 chiari da un lato
        var pat = function (a) { return a.join('') === '10111010000' || a.join('') === '00001011101'; };
        for (y = 0; y < size; y++) for (x = 0; x + 11 <= size; x++) { var r = []; for (var k2 = 0; k2 < 11; k2++) r.push(mod[y][x + k2] ? 1 : 0); if (pat(r)) p += 40; }
        for (x = 0; x < size; x++) for (y = 0; y + 11 <= size; y++) { var cc = []; for (var k3 = 0; k3 < 11; k3++) cc.push(mod[y + k3][x] ? 1 : 0); if (pat(cc)) p += 40; }
        for (y = 0; y < size; y++) for (x = 0; x < size; x++) if (mod[y][x]) dark++;
        var total = size * size; p += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
        return p;
      }
      var best = 0, bestP = Infinity;
      for (var m = 0; m < 8; m++) { applyMask(m); drawFormat(m); var pp = penalty(); if (pp < bestP) { bestP = pp; best = m; } applyMask(m); }
      applyMask(best); drawFormat(best);
      return { size: size, modules: mod, version: ver };
    }
    function svg(text, px) {
      var q = encode(text), b = 4, n = q.size + b * 2, d = '';
      for (var y = 0; y < q.size; y++) for (var x = 0; x < q.size; x++) if (q.modules[y][x]) d += 'M' + (x + b) + ',' + (y + b) + 'h1v1h-1z';
      return '<svg class="bla-qr" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '"' + (px ? ' width="' + px + '" height="' + px + '"' : '') +
        ' shape-rendering="crispEdges" role="img" aria-label="QR"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
    }
    return { encode: encode, svg: svg };
  })();

  // indirizzo della scheda: lo stesso sito da cui si stampa (es. https://birdline.netlify.app/scheda.html?a=...)
  function cardUrl(key) {
    var base = location.href.split('#')[0].split('?')[0].replace(/[^/]*$/, '');
    return base + 'scheda.html?a=' + encodeURIComponent(key);
  }

  window.BLA = {
    nameOf: nameOf, sexOf: sexOf, sexSymbol: sexSymbol, codeOf: codeOf, birthOf: birthOf, speciesOf: speciesOf, fmtDate: fmtDate, tsOf: tsOf,
    pedigree: pedigree, level: level, LEVELS: LEVELS, pct: pct, badge: badge, pairResultHtml: pairResultHtml, injectCss: injectCss,
    statsHtml: statsHtml, bindStats: bindStats, animalOptions: animalOptions,
    BREED: BREED, breed: breed, pairs: pairs, pairName: pairName, addPair: addPair, updatePair: updatePair, removePair: removePair,
    addClutch: addClutch, updateClutch: updateClutch, removeClutch: removeClutch, clutchDue: clutchDue, rates: rates, upcoming: upcoming,
    REASONS: REASONS, regEntries: regEntries, addReg: addReg, updateReg: updateReg, removeReg: removeReg, registerRows: registerRows,
    regMeta: regMeta, setRegMeta: setRegMeta, snapshot: snapshot,
    qr: QR, cardUrl: cardUrl
  };
})();
