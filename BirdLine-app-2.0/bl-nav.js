/* =========================================================================
   BirdLine · barra in basso e pubblicità su tutte le schermate
   - La barra in basso è la stessa della Home (Home / Statistiche / + / Calendario / Impostazioni):
     qui la aggiungo alle pagine che non ce l'hanno (scelta categoria, categorie, storico).
   - La pubblicità (La Voliera di Barbiani) resta sempre visibile: nelle categorie c'è già,
     nelle altre pagine la aggiungo io con gli stessi stili.
   ========================================================================= */
(function () {
  'use strict';
  if (window.__blNav) return; window.__blNav = true;

  var PAGE = (location.pathname.split('/').pop() || '').toLowerCase();
  var IS_HUB = PAGE === 'hub.html';

  var ICONS = {
    home: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>',
    stats: '<path d="M3 20.5h18"/><rect x="5" y="13.5" width="3" height="4.5" rx=".6"/><rect x="10.5" y="11" width="3" height="7" rx=".6"/><rect x="16" y="9" width="3" height="9" rx=".6"/><path d="M4 9.5c5-1.3 9-3.3 13-6.3"/><path d="M14 3h3.5v3.5"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.5h17"/><path d="M8 3v4M16 3v4"/><path d="M8 13h.01M12 13h.01M16 13h.01M8 16.6h.01M12 16.6h.01M16 16.6h.01" stroke-width="2.6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'
  };
  function svg(k) { return '<svg class="bl-ic" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[k] + '</svg>'; }
  function t(s) { try { return window.BL_I18N ? window.BL_I18N.t(s) : s; } catch (e) { return s; } }

  /* ---------------------------------------------------------------------
     PUBBLICITÀ · un prodotto a caso dal negozio La Voliera di Barbiani
     Elenco prodotti: prima dalla funzione Supabase «voliera-prodotti» (sempre aggiornato),
     se non c'è da promo-prodotti.json (copia dei prodotti disponibili inclusa nell'app).
     Stesso stile in tutte le pagine; la X la chiude e dopo un minuto ne arriva un'altra.
     --------------------------------------------------------------------- */
  var SHOP = 'https://lavolieradibarbiani.it/';
  var IMG = SHOP + 'sito/wp-content/uploads/';
  var CAT_KEY = 'birdline_promo_catalog';
  var CAT_TTL = 12 * 60 * 60 * 1000;
  var SHOW_MS = 60000;          // ogni prodotto resta un minuto
  var BACK_MS = 60000;          // dopo la X ne arriva un altro tra un minuto
  var PET = '#0f5c6b', PET2 = '#17798a';   // blu petrolio

  var PROMO_CSS = '' +
    '#blPromo{position:fixed;left:16px;bottom:16px;width:280px;max-width:calc(100vw - 32px);z-index:90;overflow:hidden;' +
      'border-radius:14px;color:#fff;background:linear-gradient(140deg,' + PET + ',' + PET2 + ');' +
      'box-shadow:0 10px 26px rgba(15,92,107,.30);font-family:var(--em-font,Inter,system-ui,sans-serif);' +
      'transition:opacity .25s ease,transform .25s ease;}' +
    '#blPromo.hide{display:none;}' +
    '#blPromo.swap{opacity:0;transform:translateY(6px);}' +
    '#blPromo .bp-head{display:flex;align-items:center;justify-content:space-between;padding:6px 6px 0 12px;}' +
    '#blPromo .bp-tag{font-size:.6rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.78);}' +
    '#blPromo .bp-tag b{display:inline-block;margin-right:6px;padding:1px 5px;border-radius:4px;background:rgba(255,255,255,.2);color:#fff;font-size:.56rem;letter-spacing:.05em;}' +
    '#blPromo .bp-x{width:28px;height:28px;border:none;border-radius:8px;background:transparent;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;opacity:.85;}' +
    '#blPromo .bp-x:hover{background:rgba(255,255,255,.16);opacity:1;}' +
    '#blPromo .bp-x:focus-visible{outline:2px solid #fff;outline-offset:1px;}' +
    '#blPromo .bp-x svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;}' +
    '#blPromo .bp-body{display:grid;grid-template-columns:58px 1fr;gap:10px;align-items:center;padding:6px 12px 12px;}' +
    '#blPromo .bp-img{width:58px;height:58px;border-radius:10px;background:#fff center/contain no-repeat;}' +
    '#blPromo .bp-name{margin:0;font-size:.82rem;font-weight:600;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}' +
    '#blPromo .bp-price{margin:3px 0 0;font-size:.8rem;}' +
    '#blPromo .bp-price s{opacity:.7;margin-right:6px;font-size:.74rem;}' +
    '#blPromo .bp-price b{font-weight:800;}' +
    '#blPromo .bp-off{display:inline-block;margin-left:6px;padding:1px 6px;border-radius:6px;background:#fff;color:' + PET + ';font-size:.66rem;font-weight:800;}' +
    '#blPromo .bp-cta{grid-column:1/-1;display:block;text-align:center;text-decoration:none;background:#fff;color:' + PET + ';' +
      'font-size:.8rem;font-weight:700;padding:8px 10px;border-radius:9px;}' +
    '#blPromo .bp-cta:hover{background:#e8f4f6;}#blPromo .bp-short{display:none;}' +
    '#blPromo .bp-price{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '#blPromo .bp-shop{grid-column:1/-1;margin:-4px 0 0;text-align:center;font-size:.66rem;color:rgba(255,255,255,.75);}' +
    /* telefono: una striscia bassa (foto piccola, nome su una riga, prezzo); si tocca tutta per aprire il prodotto */
    '@media(max-width:640px){#blPromo{left:12px;right:80px;width:auto;max-width:none;border-radius:12px;}' +
      '#blPromo .bp-head{position:absolute;top:50%;right:3px;transform:translateY(-50%);padding:0;z-index:2;}#blPromo .bp-tag{display:none;}' +
      '#blPromo .bp-x{width:26px;height:26px;}#blPromo .bp-x svg{width:14px;height:14px;}' +
      '#blPromo .bp-body{grid-template-columns:36px 1fr;gap:8px;padding:6px 34px 6px 7px;}' +
      '#blPromo .bp-img{width:36px;height:36px;border-radius:8px;}' +
      '#blPromo .bp-name{font-size:.74rem;-webkit-line-clamp:1;line-height:1.25;}' +
      '#blPromo .bp-price{font-size:.72rem;margin-top:1px;}' +
      '#blPromo .bp-price::before{content:"AD";display:inline-block;margin-right:6px;padding:0 4px;border-radius:4px;background:rgba(255,255,255,.2);font-size:.56rem;font-weight:700;letter-spacing:.05em;vertical-align:1px;}' +
      '#blPromo .bp-cta{position:absolute;inset:0;z-index:1;padding:0;border-radius:0;background:transparent;font-size:0;color:transparent;}' +
      '#blPromo .bp-cta:hover{background:rgba(255,255,255,.06);}#blPromo .bp-cta:focus-visible{outline:2px solid #fff;outline-offset:-3px;}' +
      '#blPromo .bp-shop,#blPromo .bp-brand{display:none;}#blPromo .bp-off{margin-left:4px;padding:0 4px;}}';

  function euro(c) { return (c / 100).toFixed(2).replace('.', ','); }
  function getCatalog() {
    try {
      var c = JSON.parse(localStorage.getItem(CAT_KEY) || 'null');
      if (c && c.items && c.items.length && Date.now() - c.at < CAT_TTL) return Promise.resolve(c.items);
    } catch (e) {}
    var cfg = window.BL_CONFIG || {};
    var live = cfg.supabaseUrl
      ? fetch(cfg.supabaseUrl.replace(/\/$/, '') + '/functions/v1/voliera-prodotti', { headers: { apikey: cfg.supabaseAnonKey || '' } })
          .then(function (r) { if (!r.ok) throw 0; return r.json(); })
          .then(function (items) {
            if (!Array.isArray(items) || !items.length) throw 0;
            try { localStorage.setItem(CAT_KEY, JSON.stringify({ at: Date.now(), items: items })); } catch (e) {}
            return items;
          })
      : Promise.reject(0);
    return live.catch(function () {
      // funzione non ancora pubblicata: uso la copia inclusa e riprovo tra qualche ora
      return fetch('promo-prodotti.json').then(function (r) { return r.json(); }).then(function (items) {
        try { localStorage.setItem(CAT_KEY, JSON.stringify({ at: Date.now(), items: items })); } catch (e) {}
        return items;
      });
    }).catch(function () { return []; });
  }

  var catalog = [], lastIdx = -1, promoTimer = null;
  function pick() {
    if (!catalog.length) return null;
    var i = Math.floor(Math.random() * catalog.length);
    if (i === lastIdx && catalog.length > 1) i = (i + 1) % catalog.length;
    lastIdx = i;
    return catalog[i];
  }
  function render(box, p) {
    var img = box.querySelector('.bp-img');
    img.style.backgroundImage = p.i ? 'url("' + IMG + p.i + '")' : 'none';
    box.querySelector('.bp-name').textContent = p.n;
    var off = p.r > p.p && p.p > 0 ? Math.round((1 - p.p / p.r) * 100) : 0;
    box.querySelector('.bp-price').innerHTML = p.p > 0
      ? (off ? '<s>€' + euro(p.r) + '</s>' : '') + '<b>€' + euro(p.p) + '</b>' + (off >= 5 ? '<span class="bp-off">-' + off + '%</span>' : '')
      : t('Scopri l\'offerta');
    box.querySelector('.bp-cta').href = SHOP + 'prodotto/' + p.u + '/';
    box.querySelector('.bp-cta').setAttribute('aria-label', t('Scopri il prodotto') + ': ' + p.n);
  }
  function next(box) {
    var p = pick();
    if (!p) { box.classList.add('hide'); return; }
    box.classList.add('swap');
    setTimeout(function () {
      render(box, p);
      box.classList.remove('hide', 'swap');
      box.dispatchEvent(new Event('bl:promo'));
    }, box.classList.contains('hide') ? 0 : 250);
    clearTimeout(promoTimer);
    promoTimer = setTimeout(function () { next(box); }, SHOW_MS);
  }
  function addPromo() {
    var old = document.getElementById('promoPopup');   // la vecchia pubblicità delle categorie: la sostituisco
    if (old) old.remove();
    var box = document.createElement('aside');
    box.id = 'blPromo';
    box.className = 'hide';
    box.setAttribute('aria-label', t('Pubblicità'));
    box.innerHTML =
      '<div class="bp-head"><span class="bp-tag"><b>AD</b>' + t('Pubblicità') + '</span>' +
      '<button type="button" class="bp-x" aria-label="' + t('Chiudi') + '" title="' + t('Chiudi') + '"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
      '<div class="bp-body"><span class="bp-img" aria-hidden="true"></span>' +
      '<div><p class="bp-name"></p><p class="bp-price"></p></div>' +
      '<a class="bp-cta" href="' + SHOP + '" target="_blank" rel="noopener"><span class="bp-long">' + t('Scopri il prodotto') + '</span><span class="bp-short">' + t('Vedi') + '</span></a>' +
      '<p class="bp-shop">La Voliera di Barbiani · lavolieradibarbiani.it</p></div>';
    box.querySelector('.bp-x').onclick = function () {
      box.classList.add('hide');
      box.dispatchEvent(new Event('bl:promo'));
      clearTimeout(promoTimer);
      promoTimer = setTimeout(function () { next(box); }, BACK_MS);
    };
    document.body.appendChild(box);
    // config.js si carica dopo questo file: aspetto un istante prima di leggere l'indirizzo di Supabase
    setTimeout(function () {
      getCatalog().then(function (items) { catalog = items || []; next(box); });
    }, 0);
    return box;
  }

  var css = '' +
    /* barra in basso: identica a quella della Home */
    '#blBottomNav.bl-injected{position:fixed;left:0;right:0;bottom:0;z-index:95;background:rgba(255,255,255,.96);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);' +
      'border-top:1px solid var(--em-border,#e3e7f8);box-shadow:0 -4px 16px rgba(139,158,232,.12);' +
      'display:flex;justify-content:space-around;align-items:flex-end;padding:6px 6px calc(6px + env(safe-area-inset-bottom));}' +
    '#blBottomNav.bl-injected a,#blBottomNav.bl-injected button{flex:1;max-width:110px;display:flex;flex-direction:column;align-items:center;gap:2px;border:none;background:none;' +
      'color:var(--em-text-2,#8891a8);font:500 .68rem var(--em-font,Inter,system-ui,sans-serif);text-decoration:none;cursor:pointer;padding:4px 2px;border-radius:10px;}' +
    '#blBottomNav.bl-injected .ic{font-size:1.35rem;line-height:1.2;opacity:.8;display:flex;align-items:center;justify-content:center;}' +
    '#blBottomNav.bl-injected .ic .bl-ic{width:24px;height:24px;}' +
    '#blBottomNav.bl-injected .on{color:var(--em-eucalyptus,#5c6fc2);font-weight:700;}' +
    '#blBottomNav.bl-injected .plus .ic{width:54px;height:54px;margin-top:-26px;border-radius:50%;background:#ee5f5a;color:#fff;font-size:2rem;font-weight:400;opacity:1;' +
      'box-shadow:0 6px 16px rgba(238,95,90,.40);border:3px solid #fff;}' +
    '#blBottomNav.bl-injected .plus{color:#d75a56;font-weight:700;}' +
    '#blBottomNav.bl-injected a:focus-visible,#blBottomNav.bl-injected button:focus-visible{outline:none;box-shadow:0 0 0 3px rgba(107,129,218,.35);}' +
    /* con una finestra aperta la barra non copre i pulsanti della finestra */
    'body:has(.modal-overlay.open) #blBottomNav.bl-injected,body:has(.modal-overlay.show) #blBottomNav.bl-injected{display:none;}' +
    /* nelle categorie: Salva/Svuota e i messaggi stanno sopra la barra */
    'body.bl-hasnav .action-group{bottom:calc(var(--blnav,64px) + 12px)!important;}' +
    'body.bl-hasnav .toast{bottom:calc(var(--blnav,64px) + 24px)!important;}' +
    '@media print{#blBottomNav,#blPromo,.promo-popup{display:none!important;}}' + PROMO_CSS;

  function addNav() {
    if (document.getElementById('blBottomNav')) return document.getElementById('blBottomNav');
    var nav = document.createElement('nav');
    nav.id = 'blBottomNav';
    nav.className = 'bl-injected';
    nav.setAttribute('aria-label', t('Menu principale'));
    nav.innerHTML =
      '<a href="home.html#home"><span class="ic">' + svg('home') + '</span>' + t('Home') + '</a>' +
      '<a href="home.html#stats"><span class="ic">' + svg('stats') + '</span>' + t('Statistiche') + '</a>' +
      '<a href="hub.html" class="plus' + (IS_HUB ? ' on' : '') + '" aria-label="' + t('Aggiungi: scegli la categoria') + '"><span class="ic">+</span>' + t('Aggiungi') + '</a>' +
      '<a href="home.html#cal"><span class="ic">' + svg('cal') + '</span>' + t('Calendario') + '</a>' +
      '<button type="button" data-bl="settings"><span class="ic">' + svg('gear') + '</span>' + t('Impostazioni') + '</button>';
    nav.querySelector('[data-bl="settings"]').onclick = function () { if (window.BL_openSettings) window.BL_openSettings(); };
    document.body.appendChild(nav);
    return nav;
  }

  var nav, promo;
  function navH() { return nav ? Math.round(window.innerHeight - nav.getBoundingClientRect().top) : 0; }
  function layout() {
    var h = navH();
    document.documentElement.style.setProperty('--blnav', h + 'px');
    if (!promo || document.querySelector('.action-group')) return;   // nelle categorie la sistema app-common.js
    var gap = window.innerWidth <= 640 ? 12 : 16;
    promo.style.bottom = (h + gap) + 'px';
    // spazio in fondo alla pagina: l'ultimo contenuto non resta sotto barra e pubblicità
    var need = h + gap + promo.offsetHeight + 16;
    var cur = parseFloat(getComputedStyle(document.body).paddingBottom) || 0;
    if (cur < need) document.body.style.paddingBottom = need + 'px';
  }

  function init() {
    var st = document.createElement('style'); st.id = 'blNavCss'; st.textContent = css; document.head.appendChild(st);
    nav = addNav();
    document.body.classList.add('bl-hasnav');
    promo = addPromo();
    promo.addEventListener('bl:promo', layout);
    layout();
    window.addEventListener('resize', layout);
    window.addEventListener('load', function () { layout(); setTimeout(layout, 400); });
    // avviso Paco e la disposizione delle categorie che la barra ora c'è
    setTimeout(function () { try { window.dispatchEvent(new Event('resize')); } catch (e) {} }, 0);
  }

  // il file si carica in fondo alla pagina, prima di paco.js: la pagina c'è già
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();
