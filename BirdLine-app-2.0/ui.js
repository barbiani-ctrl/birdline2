/* =======================================================================
   BirdLine — interfaccia comune a tutte le pagine
   - lingua (italiano predefinito + en, es, fr, de, pt, ar, zh)
   - rotellina ⚙️ sempre in alto a destra e pannello Impostazioni
   - tema chiaro/scuro, dimensione testo, backup, esci, info, cancella dati
   Va incluso nel <head> di ogni pagina:  <script src="ui.js"></script>
   Le traduzioni stanno in lang/<codice>.js
   ======================================================================= */
(function () {
  'use strict';

  var APP_VERSION = '2.0';
  var LANG_KEY = 'birdline_lang';
  var THEME_KEY = 'birdline_theme';      // 'light' | 'dark' | 'auto'
  var SIZE_KEY = 'birdline_textsize';    // 'normal' | 'large' | 'xlarge'
  var SKIP_KEY = 'birdline_skip_auth';
  var SITE_URL = 'https://www.lavolieradibarbiani.it';

  var LANGS = [
    { code: 'it', name: 'Italiano', flag: '🇮🇹' },
    { code: 'en', name: 'English', flag: '🇬🇧' },
    { code: 'es', name: 'Español', flag: '🇪🇸' },
    { code: 'fr', name: 'Français', flag: '🇫🇷' },
    { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
    { code: 'pt', name: 'Português', flag: '🇵🇹' },
    { code: 'ar', name: 'العربية', flag: '🇸🇦' },
    { code: 'zh', name: '中文', flag: '🇨🇳' }
  ];

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }

  var lang = lsGet(LANG_KEY) || 'it';
  if (!LANGS.some(function (l) { return l.code === lang; })) lang = 'it';

  var html = document.documentElement;
  html.setAttribute('lang', lang);
  if (lang === 'ar') html.setAttribute('dir', 'rtl');

  /* ---------------- tema e dimensione testo (subito, senza sfarfallio) ---------------- */
  function applyPrefs() {
    var theme = lsGet(THEME_KEY) || 'light';
    var dark = theme === 'dark' || (theme === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    html.classList.toggle('bl-dark', !!dark);
    var size = lsGet(SIZE_KEY) || 'normal';
    html.classList.remove('bl-size-large', 'bl-size-xlarge');
    if (size === 'large') html.classList.add('bl-size-large');
    if (size === 'xlarge') html.classList.add('bl-size-xlarge');
  }
  applyPrefs();

  var css = '' +
    'html.bl-dark{filter:invert(1) hue-rotate(180deg);background:#fff;}' +
    'html.bl-dark img,html.bl-dark video,html.bl-dark canvas,html.bl-dark .bl-keep{filter:invert(1) hue-rotate(180deg);}' +
    'html.bl-dark img.brand-logo,html.bl-dark .logo img.main,html.bl-dark .authgate-logo img:first-child,html.bl-dark #splashScreen img,html.bl-dark img[src*="birdline-"]{filter:none;}' +
    // logo La Voliera: sfondo trasparente, nel tema scuro un leggero alone chiaro rende leggibile la scritta blu
    'html.bl-dark img[src*="voliera-logo"]{filter:invert(1) hue-rotate(180deg) drop-shadow(0 0 1.5px rgba(255,255,255,.85));background:transparent!important;}' +
    'html.bl-size-large body{zoom:1.12;}' +
    'html.bl-size-xlarge body{zoom:1.25;}' +
    '#blTopBar{position:fixed;top:10px;right:12px;z-index:2147483000;display:flex;align-items:center;gap:8px;flex-direction:row;}' +
    'html[dir=rtl] #blTopBar{right:auto;left:12px;}' +
    // icone a linea al posto delle emoji: prendono il colore del testo
    '.bl-ic{display:inline-block;width:1.2em;height:1.2em;vertical-align:-.24em;fill:none;stroke:currentColor;stroke-width:2;' +
      'stroke-linecap:round;stroke-linejoin:round;flex-shrink:0;overflow:visible;}' +
    '#blTopBar > *{flex-shrink:0;}' +
    '#blTopBar.bl-auth{position:absolute;}' +
    '.topbar{padding-inline-end:calc(var(--bl-bar-w,110px) + 22px) !important;}' +
    '#blTopBar #backHomeBtn{position:static !important;top:auto !important;right:auto !important;width:40px !important;height:40px !important;}' +
    '#blGear{width:44px;height:44px;border-radius:50%;border:1px solid rgba(139,158,232,.35);background:#fff;' +
      'box-shadow:0 4px 12px rgba(43,47,119,.25);font-size:22px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;transition:transform .25s;}' +
    '#blGear:hover{transform:rotate(30deg);}' +
    '#blLangPick{height:40px;border-radius:20px;border:1px solid rgba(139,158,232,.35);background:#fff;color:#2b2f77;font:700 14px system-ui,sans-serif;' +
      'padding:0 10px;box-shadow:0 4px 12px rgba(43,47,119,.18);cursor:pointer;max-width:160px;}' +
    '#blSetOverlay{position:fixed;inset:0;z-index:2147483600;background:rgba(30,33,70,.45);display:none;align-items:flex-start;justify-content:center;padding:16px;overflow-y:auto;}' +
    '#blSetOverlay.open{display:flex;}' +
    '#blSetBox{background:#fff;color:#2b2f45;width:100%;max-width:460px;border-radius:20px;box-shadow:0 20px 50px rgba(0,0,0,.25);margin:40px 0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:15px;}' +
    '#blSetBox header{display:flex;align-items:center;justify-content:space-between;padding:16px 18px;border-bottom:1px solid #eceefa;}' +
    '#blSetBox header h3{margin:0;font-size:18px;}' +
    '#blSetBox header button{border:none;background:#f1f2fb;border-radius:50%;width:34px;height:34px;font-size:16px;cursor:pointer;}' +
    '#blSetBox section{padding:14px 18px;border-bottom:1px solid #f1f2fb;}' +
    '#blSetBox section:last-child{border-bottom:none;}' +
    '#blSetBox h4{margin:0 0 10px;font-size:14px;color:#2b2f77;}' +
    '#blSetBox .row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px;}' +
    '#blSetBox .row:last-child{margin-bottom:0;}' +
    '#blSetBox select{padding:8px 10px;border-radius:10px;border:1.5px solid #d9dcf3;background:#f8f9ff;font-size:14px;color:inherit;}' +
    '#blSetBox .seg{display:flex;gap:6px;flex-wrap:wrap;}' +
    '#blSetBox .seg button,#blSetBox .btn{border:1.5px solid #d9dcf3;background:#f8f9ff;color:#2b2f77;border-radius:10px;padding:8px 12px;font-weight:700;font-size:13px;cursor:pointer;}' +
    '#blSetBox .seg button.on{background:#6b81da;border-color:#6b81da;color:#fff;}' +
    '#blSetBox .btn.primary{background:#2b2f77;border-color:#2b2f77;color:#fff;}' +
    '#blSetBox .btn.danger{background:#fff;border-color:#ee5f5a;color:#d75a56;}' +
    '#blSetBox .note{font-size:12.5px;color:#7a7f9e;margin:6px 0 0;line-height:1.45;}' +
    '#blSetBox .doc-t{width:100%;text-align:start;margin-bottom:6px;}' +
    '#blSetBox .doc-c{white-space:pre-wrap;font-size:13px;line-height:1.5;background:#fafbff;border:1px solid #eceefa;border-radius:10px;padding:10px 12px;max-height:260px;overflow-y:auto;margin-bottom:8px;}' +
    '#blSetBox a{color:#5C6FC2;font-weight:700;}' +
    /* notifiche, categorie e cestino */
    '#blSetBox .sw{position:relative;width:42px;height:24px;flex-shrink:0;}' +
    '#blSetBox .sw input{opacity:0;width:100%;height:100%;margin:0;position:absolute;inset:0;cursor:pointer;z-index:1;}' +
    '#blSetBox .sw i{position:absolute;inset:0;border-radius:999px;background:#d9dcf3;transition:background .2s;}' +
    '#blSetBox .sw i:after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2);transition:transform .2s;}' +
    '#blSetBox .sw input:checked+i{background:#6b81da;}' +
    '#blSetBox .sw input:checked+i:after{transform:translateX(18px);}' +
    '#blSetBox .sw input:focus-visible+i{box-shadow:0 0 0 3px rgba(107,129,218,.35);}' +
    '#blSetBox .nstate{font-size:12.5px;font-weight:700;padding:3px 9px;border-radius:999px;background:#f1f2fb;color:#2b2f77;}' +
    '#blSetBox .nstate.ok{background:rgba(76,140,85,.14);color:#2f6b38;}' +
    '#blSetBox .nstate.no{background:rgba(238,95,90,.12);color:#b8403c;}' +
    '#blSetBox .catrow{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid #f1f2fb;flex-wrap:wrap;}' +
    '#blSetBox .catrow:first-of-type{border-top:none;}' +
    '#blSetBox .catrow.off .cname{opacity:.45;text-decoration:line-through;}' +
    '#blSetBox .cic{width:34px;height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center;color:#fff;flex-shrink:0;}' +
    '#blSetBox .cic .bl-ic{width:20px;height:20px;vertical-align:0;}' +
    '#blSetBox .cname{flex:1;min-width:80px;font-weight:700;}' +
    '#blSetBox .ccols{display:flex;gap:5px;flex-wrap:wrap;width:100%;padding-left:44px;}' +
    '#blSetBox .ccol{width:24px;height:24px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #d9dcf3;cursor:pointer;padding:0;}' +
    '#blSetBox .ccol.on{box-shadow:0 0 0 2px #2b2f45;}' +
    '#blSetBox .cicons{display:flex;gap:4px;flex-wrap:wrap;width:100%;padding-left:44px;}' +
    '#blSetBox .cicons button{width:32px;height:32px;border-radius:9px;border:1.5px solid #d9dcf3;background:#f8f9ff;color:#2b2f77;cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center;}' +
    '#blSetBox .cicons button.on{background:#2b2f77;border-color:#2b2f77;color:#fff;}' +
    '#blSetBox .cicons .bl-ic{vertical-align:0;}' +
    '#blSetBox .cedit{border:none;background:none;color:#5C6FC2;font-weight:700;font-size:12.5px;cursor:pointer;padding:4px;}' +
    '#blSetBox .trow{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid #f1f2fb;}' +
    '#blSetBox .trow:first-of-type{border-top:none;}' +
    '#blSetBox .trow .tx{flex:1;min-width:0;}' +
    '#blSetBox .trow .tx b{display:block;font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
    '#blSetBox .trow .tx small{display:block;font-size:12px;color:#7a7f9e;}' +
    '#blSetBox .trow .btn{padding:6px 9px;font-size:12px;}' +
    '#blSetBox .tlist{max-height:300px;overflow-y:auto;}' +
    '#blSetMsg{font-size:13px;font-weight:700;margin-top:8px;min-height:1em;}' +
    '@media(max-width:640px){#blTopBar{top:6px;right:6px;gap:6px;}html[dir=rtl] #blTopBar{left:6px;}#blGear{width:40px;height:40px;font-size:20px;}#blLangPick{height:36px;}}';
  var st = document.createElement('style');
  st.id = 'blUiStyle';
  st.textContent = css;
  (document.head || html).appendChild(st);

  /* ---------------- ICONE al posto delle emoji ----------------
     Icone a linea (24x24, tratto arrotondato) nello stile del foglio icone BirdLine.
     Ogni emoji scritta nelle pagine viene sostituita dalla sua icona; dove un'icona
     non si può mettere (menu a tendina, titoli, avvisi, notifiche) l'emoji viene tolta. */
  var ICON_SVG = {
    home: '<path d="M3 11.5 12 3.5l9 8"/><path d="M5.5 9.8V20h4.5v-4.5a2 2 0 0 1 4 0V20h4.5V9.8"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4.5 7.5 7.5 5.5 7.5-5.5"/><path d="m4.5 17.5 5-4.5M19.5 17.5l-5-4.5"/>',
    phone: '<path d="M6.5 3.5 9 6.2c.5.6.5 1.4 0 2L7.8 9.4a12 12 0 0 0 6.8 6.8l1.2-1.2c.6-.5 1.4-.5 2 0l2.7 2.5c.6.6.6 1.5 0 2.1l-1.2 1.2c-1 1-2.6 1.3-3.9.7A20 20 0 0 1 4.3 10.4c-.6-1.3-.3-2.9.7-3.9z"/>',
    warning: '<path d="M10.3 4.3 2.7 17.6a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4.5"/><path d="M12 17.3v.1"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.3 15.3 5.2 5.2"/>',
    stats: '<path d="M3 20.5h18"/><rect x="5" y="13.5" width="3" height="4.5" rx=".6"/><rect x="10.5" y="11" width="3" height="7" rx=".6"/><rect x="16" y="9" width="3" height="9" rx=".6"/><path d="M4 9.5c5-1.3 9-3.3 13-6.3"/><path d="M14 3h3.5v3.5"/>',
    timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M10 2.8h4M12 2.8V6"/><path d="m18.2 6.8 1.5-1.5"/><path d="m12 13.5 3-3"/><circle cx="12" cy="13.5" r="1.1"/>',
    clock: '<circle cx="12" cy="12" r="8.8"/><path d="M12 7v5l3.2 2"/>',
    gear: '<circle cx="12" cy="12" r="6.2"/><circle cx="12" cy="12" r="2.6"/><path d="M12 3.3v2M12 18.7v2M3.3 12h2M18.7 12h2M5.9 5.9l1.4 1.4M16.7 16.7l1.4 1.4M5.9 18.1l1.4-1.4M16.7 7.3l1.4-1.4" stroke-width="3.4"/>',
    parrot: '<path d="M17.4 5.1c1.8-.6 3.6.7 3.6 2.6 0 1-.5 1.9-1.3 2.4"/><path d="M19 8.3c.4.5.9.7 1.4.6"/><path d="M17.4 5.1c-.8-.4-1.7-.6-2.6-.6-2.8 0-4.9 2.2-5.4 5L8.3 15 5 21l4.2-3.2 1.6.8 1.6-2.4c3-1.1 5.1-3.8 5.1-7"/><path d="M11.2 11c1.6 1.2 2.4 3.1 1.9 5.4"/><path d="M12.6 18.5v2.3M14.4 18v2.3"/><circle cx="15.8" cy="7.3" r=".6"/>',
    globe: '<circle cx="12" cy="12" r="8.8"/><path d="M3.2 12h17.6M4.6 7.5h14.8M4.6 16.5h14.8"/><path d="M12 3.2c2.4 2.4 3.6 5.4 3.6 8.8s-1.2 6.4-3.6 8.8c-2.4-2.4-3.6-5.4-3.6-8.8S9.6 5.6 12 3.2z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c0-3.6 3.3-6 7.5-6s7.5 2.4 7.5 6z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    moon: '<path d="M19.8 14.6A8 8 0 1 1 9.4 4.2a6.4 6.4 0 0 0 10.4 10.4z"/>',
    share: '<path d="M12.5 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-5"/><path d="M9 14.5c0-4 3-6.5 7.5-6.5H20"/><path d="m17 5 3 3-3 3"/>',
    download: '<path d="M12 3.5v11.5"/><path d="m7 10.5 5 5 5-5"/><path d="M4.5 20h15"/>',
    info: '<circle cx="12" cy="12" r="8.8"/><path d="M10.8 11H12v6M10.3 17h3.4"/><path d="M12 7.6v.1"/>',
    trash: '<path d="M4 6.5h16"/><path d="M9.5 6.5V4.3h5v2.2"/><path d="m6 6.5 1 13a1.6 1.6 0 0 0 1.6 1.5h6.8a1.6 1.6 0 0 0 1.6-1.5l1-13"/><path d="M10 10.5v7M14 10.5v7"/>',
    dog: '<path d="M8 6.5c1.5-1 3.5-1.5 5.5-1.2 1.6.2 2.8 1 3.6 2.2l.5.8h1.6c1 0 1.8.8 1.8 1.8v.6c0 1.3-1 2.3-2.3 2.3h-2.2c-1 0-1.6.7-2 1.6-.9 2-2.6 3.2-4.5 3.4V21"/><path d="M8 6.5C5.5 7.3 3.6 9.7 3.4 12.4c-.1 1.5 1 2.6 2.4 2.4 1.6-.3 2.5-2 2.9-4.2"/><path d="M13.4 9.3v.1M20.6 9.9v.1" stroke-width="2.6"/><path d="M17.3 13.6c.6.5 1.5.7 2.3.5"/>',
    cat: '<path d="m5 4.2 3.4 3.6a9.3 9.3 0 0 1 7.2 0L19 4.2l.9 6.6A8 7.4 0 1 1 4.1 10.8z"/><path d="M9.3 12.6v.1M14.7 12.6v.1"/><path d="M11 15h2l-1 1z"/><path d="M12 16c0 1-1 1.6-2 1.4M12 16c0 1 1 1.6 2 1.4"/>',
    lizard: '<ellipse cx="17.6" cy="5.4" rx="2.4" ry="2" transform="rotate(35 17.6 5.4)"/><path d="M15.8 7c-1 1.2-1.6 2.6-2.2 4.2-.7 2-1.8 3.8-3.6 5.2-1.6 1.2-3.4 1.8-4.6 1.4-.9-.3-1-1.3-.2-1.8.6-.4 1.4-.3 1.6.3"/><path d="m14.8 9.2 2.6 1 .6 1.3M17.4 10.2l1.3-.3M13.9 9.6l-2.4-1.2-.4-1.3M11.5 8.4l-1.3.2M12.2 13.6l2.2 1.4.2 1.3M14.4 15l1.3-.2M11.3 14.4l-2.4-.6-.9-1M8.9 13.8l-1 .7"/>',
    turtle: '<path d="M4 15.5a8 6.8 0 0 1 16 0z"/><path d="M20 14c1.1 0 2-.7 2-1.8s-.9-1.8-2-1.4"/><path d="M6.5 15.5V18M17 15.5V18"/><path d="m8.5 11.6 2.5 1.4h2l2.5-1.4M12 9v4"/>',
    mouse: '<path d="M5 18h8.7a4.4 4.4 0 0 0 4.2-3.2l.3-1.2c1.6-.3 2.8-1.1 2.8-2 0-1-1.6-2.1-3.8-2.6A6.3 6.3 0 0 0 7 11.3c-1.6 1.3-2.3 3.1-2 4.7"/><circle cx="11.3" cy="7.3" r="2.2"/><path d="M16.2 10.6v.1"/><path d="M5 18c-1.8 0-2.8 1-2 2.2.9 1 3 .3 5.2.3"/><path d="M10.5 18c0-1.5 1-2.5 2.3-2.6"/>',
    bird: '<path d="M16.4 6.6a2.8 2.8 0 0 1 4.4 1.4l1.7.7-1.7.7c-.4 4.8-4 8.1-8.8 8.1H8.5L4 20.5"/><path d="M16.4 6.6c-1.5 1-2 3-2.5 5.5-2-.3-4-1.5-5.4-3.5-.9 3.6.4 6.6 3.5 8"/><path d="M18.6 8v.1"/><path d="M11.2 17.5v3M13.8 17.5v3"/>',
    fish: '<path d="M6.5 12c2.5-4 6-5.6 9-5.6 3.5 0 5.6 3.1 6 5.6-.4 2.5-2.5 5.6-6 5.6-3 0-6.5-1.6-9-5.6z"/><path d="M6.5 12 3 8.5v7z"/><path d="M17.6 10.9v.1"/><path d="M14.8 9.5c.8 1.6.8 3.4 0 5"/>',
    butterfly: '<path d="M12 8.5v11"/><path d="m12 8.5-2-4.5M12 8.5l2-4.5"/><path d="M11 10C9 6.4 5.6 4.8 3.9 5.7c-1.6 1-.9 4.5 2.1 6.3-2.5 1-3 4-1.5 5.3 1.8 1.5 4.8 0 6.5-3"/><path d="M13 10c2-3.6 5.4-5.2 7.1-4.3 1.6 1 .9 4.5-2.1 6.3 2.5 1 3 4 1.5 5.3-1.8 1.5-4.8 0-6.5-3"/>',
    spider: '<ellipse cx="12" cy="14" rx="3" ry="4"/><circle cx="12" cy="7.8" r="2"/><path d="M9.1 11.6 4.5 9V5.5M9 14H3.5M9.2 16.4l-4.7 2.6v2.5M14.9 11.6 19.5 9V5.5M15 14h5.5M14.8 16.4l4.7 2.6v2.5"/>',
    shrimp: '<path d="M18 5c-6 0-11 4-11 9 0 3 2 5 4.5 5 2 0 3-1 3-2.5S13.5 14 12 14"/><path d="M18 5c1.5 0 2.5 1 2.5 2.4S19.2 10 17 10"/><path d="M7.6 17.4 4 19l1.5-3.6"/><path d="m11 9 1.5 2M14 7.6l1 2"/>',
    database: '<ellipse cx="12" cy="5.5" rx="7" ry="2.5"/><path d="M5 5.5v13c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-13"/><path d="M5 9.8c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5M5 14.2c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>',
    book: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z"/><path d="M12 6.5v13"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.5h17"/><path d="M8 3v4M16 3v4"/><path d="M8 13h.01M12 13h.01M16 13h.01M8 16.6h.01M12 16.6h.01M16 16.6h.01" stroke-width="2.6"/>',
    cake: '<path d="M4 20.5h16"/><path d="M5.5 20.5V14a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v6.5"/><path d="M5.5 15.6c1 .9 2.1.9 3.1 0s2.1-.9 3.2 0 2.1.9 3.2 0 2.1-.9 3.5 0"/><path d="M8.5 12V9.6M12 12V9.6M15.5 12V9.6"/><path d="M8.5 7.6c-.7-.6-.7-1.5 0-2.6.7 1.1.7 2 0 2.6zM12 7.6c-.7-.6-.7-1.5 0-2.6.7 1.1.7 2 0 2.6zM15.5 7.6c-.7-.6-.7-1.5 0-2.6.7 1.1.7 2 0 2.6z"/>',
    mailbox: '<path d="M3.5 19v-8a4 4 0 0 1 8 0v8z"/><path d="M7.5 7h9a4 4 0 0 1 4 4v8h-9"/><path d="M14.5 12V4h3v2h-3"/><path d="M11.5 19v2.5M14.5 19v2.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    belloff: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/><path d="m3.5 3.5 17 17"/>',
    check: '<circle cx="12" cy="12" r="8.8"/><path d="m8 12.4 2.8 2.8 5.4-5.6"/>',
    stethoscope: '<path d="M6.5 3.5H5v5a4.5 4.5 0 0 0 9 0v-5h-1.5"/><path d="M9.5 13v2.5a5 5 0 0 0 10 0V13"/><circle cx="19.5" cy="11" r="2"/>',
    pencil: '<path d="M4 20l1-4.5L15.5 5a2 2 0 0 1 2.9 0l.6.6a2 2 0 0 1 0 2.9L8.5 19z"/><path d="m13.5 7 3.5 3.5"/>',
    doc: '<path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-10z"/><path d="M14 3.5v5h5"/><path d="M8.5 13h7M8.5 16.5h5"/>',
    clipboard: '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><rect x="9" y="3" width="6" height="3" rx="1"/><path d="M8.5 11h7M8.5 14.5h7M8.5 18h4"/>',
    scale: '<path d="M12 4v16.5M7.5 20.5h9"/><path d="M5 7h14"/><path d="m5 7-2.5 6a2.8 2.8 0 0 0 5 0zM19 7l-2.5 6a2.8 2.8 0 0 0 5 0z"/>',
    pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    bowl: '<path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0z"/><path d="M9 20h6"/><path d="M9 8c0-1.5 1.5-1.5 1.5-3.5M13.5 8c0-1.5 1.5-1.5 1.5-3.5"/>',
    bottle: '<path d="M8.8 9.5h6.4v10a1.5 1.5 0 0 1-1.5 1.5h-3.4a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M10 9.5V7h4v2.5"/><path d="M11 7l1-3.5 1 3.5"/><path d="M8.8 13.5h3M8.8 16.5h3"/>',
    folder: '<path d="M3.5 7a2 2 0 0 1 2-2H10l2 2.5h6.5a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    pill: '<path d="M10.2 20.1a4.6 4.6 0 0 1-6.5-6.5l9.7-9.7a4.6 4.6 0 0 1 6.5 6.5z"/><path d="m8.6 8.6 6.8 6.8"/>',
    repeat: '<path d="M4 11V9.5a3 3 0 0 1 3-3h12"/><path d="m16 3.5 3 3-3 3"/><path d="M20 13v1.5a3 3 0 0 1-3 3H5"/><path d="m8 20.5-3-3 3-3"/>',
    sparkle: '<path d="M11 3.5c.6 4.2 2.3 5.9 6.5 6.5-4.2.6-5.9 2.3-6.5 6.5-.6-4.2-2.3-5.9-6.5-6.5 4.2-.6 5.9-2.3 6.5-6.5z"/><path d="M18.5 15c.3 1.8 1 2.5 2.6 2.8-1.6.3-2.3 1-2.6 2.7-.3-1.7-1-2.4-2.6-2.7 1.6-.3 2.3-1 2.6-2.8z"/>',
    camera: '<path d="M3.8 8.2a2 2 0 0 1 2-2h2.1L9.4 4h5.2l1.5 2.2h2.1a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5.8a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.8" r="3.6"/>',
    paw: '<path d="M12 12.8c-3 0-5.5 3-5.5 5 0 1.5 1.3 2.3 2.7 2 1-.2 1.8-.6 2.8-.6s1.8.4 2.8.6c1.4.3 2.7-.5 2.7-2 0-2-2.5-5-5.5-5z"/><ellipse cx="6.7" cy="9.6" rx="1.6" ry="2"/><ellipse cx="10" cy="5.8" rx="1.6" ry="2.1"/><ellipse cx="14" cy="5.8" rx="1.6" ry="2.1"/><ellipse cx="17.3" cy="9.6" rx="1.6" ry="2"/>',
    gender: '<circle cx="10" cy="13" r="4.6"/><path d="M13.3 9.7 19 4M15 4h4v4"/><path d="M10 17.6v3.9M8 19.6h4"/>',
    cart: '<path d="M3 4h2.5l2.2 10.5a1.5 1.5 0 0 0 1.5 1.2h8.3a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.3"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>',
    logout: '<path d="M14 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H14"/><path d="M10 12h10.5M17 8.5l3.5 3.5-3.5 3.5"/>',
    key: '<circle cx="8" cy="15.5" r="4"/><path d="M10.9 12.6 19.5 4M16.5 7l2.5 2.5M14.3 9.2l2 2"/>',
    palette: '<path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.3 0 2-1 1.5-2.2-.6-1.4.4-2.8 1.9-2.8H17a3.5 3.5 0 0 0 3.5-3.5c0-4.7-3.8-8.5-8.5-8.5z"/><path d="M7.5 11.5h.01M10 7.8h.01M14.5 7.8h.01M17 11.2h.01" stroke-width="2.6"/>',
    thermo: '<path d="M14 13.6V5a2 2 0 0 0-4 0v8.6a4 4 0 1 0 4 0z"/><path d="M12 9v7"/>',
    drop: '<path d="M12 3.5c3 4 6 7.2 6 10.5a6 6 0 0 1-12 0c0-3.3 3-6.5 6-10.5z"/>',
    feather: '<path d="M20 4C13 4 8 8.5 7 16l-2.5 4.5"/><path d="M20 4c0 7-4.5 12-12 13"/><path d="M8.6 15.4 14 10"/>',
    leaf: '<path d="M5 19C5 11 10 5.5 19.5 5c0 9.5-5.5 14.5-13.5 14.5"/><path d="M5 19c3-4 6-6.5 9.5-8.5"/>',
    smile: '<circle cx="12" cy="12" r="8.8"/><path d="M8.5 14.3c1.8 2 5.2 2 7 0"/><path d="M9 9.6v.1M15 9.6v.1"/>'
  };
  ICON_SVG.star = '<path d="M12 3.6l2.55 5.2 5.7.83-4.13 4.02.98 5.68L12 16.65l-5.1 2.68.98-5.68L3.75 9.63l5.7-.83z"/>';
  ICON_SVG.target = '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.8"/><circle cx="12" cy="12" r="1.3"/>';
  ICON_SVG.arrowr = '<path d="M5 12h13M13 6.5l5.5 5.5-5.5 5.5"/>';
  ICON_SVG.list = '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.6" cy="6.5" r="1"/><circle cx="4.6" cy="12" r="1"/><circle cx="4.6" cy="17.5" r="1"/>';
  ICON_SVG.pie = '<path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12z"/><path d="M15 3.9A8.5 8.5 0 0 1 20.1 9H15z"/>';
  var EMOJI_ICON = {
    '🏠': 'home', '✉': 'mail', '📧': 'mail', '📱': 'phone', '📞': 'phone', '☎': 'phone', '⚠': 'warning', '❗': 'warning',
    '🔍': 'search', '🔎': 'search', '📊': 'stats', '📈': 'stats', '⏱': 'timer', '⏳': 'timer', '⌛': 'timer', '⏰': 'clock',
    '🕐': 'clock', '⚙': 'gear', '🦜': 'parrot', '🪶': 'feather', '🌐': 'globe', '👤': 'user', '☀': 'sun', '🌙': 'moon',
    '📲': 'download', '⬇': 'download', '📤': 'share', '↗': null, 'ℹ': 'info', '🗑': 'trash', '🐕': 'dog', '🐶': 'dog',
    '🐈': 'cat', '🐱': 'cat', '🦎': 'lizard', '🐍': 'lizard', '🐢': 'turtle', '🐭': 'mouse', '🐹': 'mouse', '🐿': 'mouse',
    '🐀': 'mouse', '🐁': 'mouse', '🐦': 'bird', '🐣': 'bird', '🐤': 'bird', '🐥': 'bird', '🕊': 'bird', '🐠': 'fish', '🐡': 'fish',
    '🐟': 'fish', '🦂': 'butterfly', '🦋': 'butterfly', '🐛': 'butterfly', '🕷': 'spider', '🦐': 'shrimp', '🦀': 'shrimp',
    '🐌': 'shrimp', '💾': 'database', '🗄': 'database', '📖': 'book', '📚': 'book', '📅': 'calendar', '📆': 'calendar',
    '🗓': 'calendar', '🎂': 'cake', '🎉': 'sparkle', '📭': 'mailbox', '📬': 'mailbox', '➕': 'plus', '🔔': 'bell',
    '🔕': 'belloff', '✅': 'check', '✔': 'check', '🩺': 'stethoscope', '📝': 'pencil', '✏': 'pencil', '📄': 'doc',
    '📃': 'doc', '📋': 'clipboard', '⚖': 'scale', '📌': 'pin', '📍': 'pin', '🍽': 'bowl', '🥣': 'bowl', '🍼': 'bottle',
    '🗂': 'folder', '📁': 'folder', '📂': 'folder', '💊': 'pill', '💉': 'pill', '🔁': 'repeat', '🔄': 'repeat', '✨': 'sparkle',
    '⭐': 'sparkle', '📷': 'camera', '📸': 'camera', '🐾': 'paw', '⚥': 'gender', '🛒': 'cart', '🚪': 'logout', '🔑': 'key',
    '🔐': 'key', '🎨': 'palette', '🌡': 'thermo', '💧': 'drop', '🌾': 'leaf', '🥬': 'leaf', '🌿': 'leaf', '🍃': 'leaf',
    '😄': 'smile', '😊': 'smile', '🙂': 'smile', '😀': 'smile', '👋': 'smile', '🤔': 'smile', '❤': 'smile', '👍': 'check'
  };
  // simboli tipografici: restano come testo (senza la variante emoji colorata)
  var KEEP_TEXT = { '←': 1, '→': 1, '↩': 1, '↗': 1, '✓': 1, '✕': 1, '✎': 1, '➜': 1, '➤': 1, '▾': 1, '▸': 1, '•': 1, '·': 1, '♂': 1, '♀': 1 };
  var EMOJI_RE = /[\u{1F1E6}-\u{1F1FF}]{2}|[©®‼⁉™ℹ←-⇿⌀-⏿Ⓜ▪-◾☀-➿⤀-⥿⬀-⯿〰〽㊗㊙\u{1F000}-\u{1FAFF}][️⃣\u{1F3FB}-\u{1F3FF}]*(?:‍[☀-➿\u{1F000}-\u{1FAFF}]️?)*/gu;
  var ICON_SKIP_CHARS = /^[©®™←-⇿▪-◾]$/; // ©, ®, frecce e quadratini senza variante emoji: invariati

  function flagLetters(f) {
    var cps = Array.from(f);
    return cps.map(function (c) { return String.fromCharCode(c.codePointAt(0) - 0x1F1E6 + 65); }).join('');
  }
  function emojiBase(m) { return m.replace(/[️⃣\u{1F3FB}-\u{1F3FF}]/gu, '').split('‍')[0]; }
  // per testi dove non si può mettere un'icona: bandiere -> sigla, simboli -> testo, emoji -> via
  function stripEmoji(s) {
    if (s == null) return s;
    s = String(s);
    if (!EMOJI_RE.test(s)) { EMOJI_RE.lastIndex = 0; return s; }
    EMOJI_RE.lastIndex = 0;
    return s.replace(EMOJI_RE, function (m) {
      if (/^[\u{1F1E6}-\u{1F1FF}]{2}$/u.test(m)) return flagLetters(m);
      var b = emojiBase(m);
      if (KEEP_TEXT[b] || (ICON_SKIP_CHARS.test(b) && !EMOJI_ICON[b])) return b;
      return '';
    }).replace(/^\s+/, function (sp) { return sp.indexOf('\n') >= 0 ? sp : ''; }).replace(/ {2,}/g, ' ');
  }
  function iconSvg(name) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'bl-ic bl-ic-' + name);
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.innerHTML = ICON_SVG[name];
    return svg;
  }
  var NO_SVG_PARENT = { OPTION: 1, SELECT: 1, TITLE: 1, TEXTAREA: 1, OPTGROUP: 1, SCRIPT: 1, STYLE: 1, NOSCRIPT: 1 };
  // sostituisce le emoji di un nodo di testo con le icone
  function iconize(n) {
    var v = n.nodeValue, p = n.parentNode;
    if (!v || !p || p.nodeType !== 1) return;
    EMOJI_RE.lastIndex = 0;
    if (!EMOJI_RE.test(v)) { EMOJI_RE.lastIndex = 0; return; }
    EMOJI_RE.lastIndex = 0;
    if (NO_SVG_PARENT[p.tagName] || p.namespaceURI === 'http://www.w3.org/2000/svg' || p.isContentEditable) {
      var sv = stripEmoji(v); if (sv !== v) n.nodeValue = sv; return;
    }
    var frag = document.createDocumentFragment(), last = 0, m, changed = false;
    while ((m = EMOJI_RE.exec(v))) {
      var raw = m[0], b = emojiBase(raw), name = EMOJI_ICON[b], before = v.slice(last, m.index);
      if (/^[\u{1F1E6}-\u{1F1FF}]{2}$/u.test(raw)) { before += flagLetters(raw); name = null; changed = true; }
      else if (KEEP_TEXT[b] || (ICON_SKIP_CHARS.test(b) && !name)) { before += b; name = null; if (raw !== b) changed = true; }
      else changed = true;
      if (before) frag.appendChild(document.createTextNode(before));
      if (name) frag.appendChild(iconSvg(name));
      last = m.index + raw.length;
    }
    if (!changed) return;
    var rest = v.slice(last);
    if (rest) frag.appendChild(document.createTextNode(rest));
    p.replaceChild(frag, n);
  }
  window.BL_ICONS = { svg: ICON_SVG, map: EMOJI_ICON, strip: stripEmoji, make: iconSvg };

  /* ---------------- motore traduzioni ---------------- */
  var DICT = {};      // testo italiano normalizzato -> traduzione
  var PATTERNS = [];  // { re, out } per i testi con {0},{1}...

  function norm(s) { return String(s).replace(/\s+/g, ' ').trim(); }

  function addDict(code, obj) {
    if (code !== lang) return;
    for (var k in obj) {
      if (!Object.prototype.hasOwnProperty.call(obj, k)) continue;
      var nk = norm(k);
      DICT[nk] = obj[k];
      if (/\{\d+\}/.test(nk)) {
        var src = nk.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\\?\{(\d+)\\?\}/g, '{$1}');
        var order = [];
        src = src.replace(/\{(\d+)\}/g, function (_, n) { order.push(+n); return '(.+?)'; });
        try { PATTERNS.push({ re: new RegExp('^' + src + '$'), out: obj[k], order: order }); } catch (e) {}
      }
    }
  }

  function lookup(core) {
    if (Object.prototype.hasOwnProperty.call(DICT, core)) return DICT[core];
    for (var i = 0; i < PATTERNS.length; i++) {
      var m = PATTERNS[i].re.exec(core);
      if (m) {
        var p = PATTERNS[i], vals = {};
        for (var j = 0; j < p.order.length; j++) {
          var v = m[j + 1], tv = Object.prototype.hasOwnProperty.call(DICT, norm(v)) ? DICT[norm(v)] : v;
          vals[p.order[j]] = tv;
        }
        return p.out.replace(/\{(\d+)\}/g, function (_, n) { return vals[n] != null ? vals[n] : ''; });
      }
    }
    return null;
  }

  var SPLIT = /(\n+|:\s+|\.\s+|!\s+|\?\s+|\s+[—–·•→]\s+|\s*\|\s*)/;
  function tr(s) {
    if (lang === 'it' || s == null) return s;
    s = String(s);
    var core = norm(s);
    if (!core || !/[A-Za-zÀ-ÿ]/.test(core)) return s;
    var out = lookup(core);
    if (out == null) {
      // frase composta: traduco i pezzi riconosciuti
      var parts = s.split(SPLIT), any = false;
      if (parts.length > 1) {
        for (var i = 0; i < parts.length; i += 2) {
          var pc = norm(parts[i]);
          if (!pc) continue;
          var sep = parts[i + 1] || '';
          var punct = (sep.match(/^\s*([:.!?])/) || [])[1];
          var t = punct ? lookup(pc + punct) : null;
          if (t != null) { parts[i] = t; parts[i + 1] = sep.replace(/^\s*[:.!?]/, ''); any = true; continue; }
          t = lookup(pc);
          if (t != null) { parts[i] = t; any = true; }
        }
      }
      if (!any) return s;
      out = parts.join('');
    }
    var lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0];
    return lead + out + trail;
  }

  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, CODE: 1, PRE: 0 };
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  var lastSet = new WeakMap();

  function skipEl(el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentNode) {
      if (SKIP_TAGS[e.tagName] || e.isContentEditable || (e.hasAttribute && e.hasAttribute('data-noi18n'))) return true;
    }
    return false;
  }
  function doText(n) {
    var v = n.nodeValue;
    if (!v || !n.parentNode) return;
    if (lastSet.get(n) !== v && !skipEl(n.parentNode)) {
      var t = tr(v);
      if (t !== v) { lastSet.set(n, t); n.nodeValue = t; }
    }
    iconize(n);   // dopo la traduzione: le emoji diventano icone (anche nei testi da non tradurre)
  }
  function doAttrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      if (!el.hasAttribute(a)) continue;
      var v = el.getAttribute(a), mk = '__bl_' + a;
      if (el[mk] === v) continue;
      var t = stripEmoji(skipEl(el) ? v : tr(v));
      el[mk] = t;
      if (t !== v) el.setAttribute(a, t);
    }
    if (el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && el.value) {
      var tv = stripEmoji(tr(el.value)); if (tv !== el.value) el.value = tv;
    }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (SKIP_TAGS[root.tagName]) return; doAttrs(root); }
    var w = document.createTreeWalker(root, 5 /* element + text */, null);
    var n, texts = [];
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) texts.push(n);   // li sistemo dopo: le icone cambiano l'albero
      else if (SKIP_TAGS[n.tagName]) continue;
      else doAttrs(n);
    }
    for (var i = 0; i < texts.length; i++) {
      var p = texts[i].parentNode;
      if (p && !(p.closest && p.closest('script,style,noscript'))) doText(texts[i]);
    }
  }

  function startTranslating() {
    // gira in tutte le lingue: traduce (se serve) e mette le icone al posto delle emoji
    if (document.title) document.title = stripEmoji(tr(document.title));
    walk(document.body);
    var mo = new MutationObserver(function (recs) {
      for (var i = 0; i < recs.length; i++) {
        var r = recs[i];
        if (r.type === 'characterData') doText(r.target);
        else if (r.type === 'attributes') { if (r.target.nodeType === 1 && !skipEl(r.target)) doAttrs(r.target); }
        else for (var j = 0; j < r.addedNodes.length; j++) walk(r.addedNodes[j]);
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    var tt = document.querySelector('title');
    if (tt) new MutationObserver(function () { var t = stripEmoji(tr(document.title)); if (t !== document.title) document.title = t; }).observe(tt, { childList: true });
  }

  // finestre di sistema e notifiche: tradotte e senza emoji
  (function () {
    var _a = window.alert, _c = window.confirm, _p = window.prompt;
    window.alert = function (m) { return _a.call(window, stripEmoji(tr(m))); };
    window.confirm = function (m) { return _c.call(window, stripEmoji(tr(m))); };
    window.prompt = function (m, d) { return _p.call(window, stripEmoji(tr(m)), d); };
    try {
      var SWR = window.ServiceWorkerRegistration;
      if (SWR && SWR.prototype.showNotification) {
        var _sn = SWR.prototype.showNotification;
        SWR.prototype.showNotification = function (title, opts) {
          opts = Object.assign({}, opts || {});
          if (opts.body) opts.body = stripEmoji(tr(opts.body));
          return _sn.call(this, stripEmoji(tr(title)), opts);
        };
      }
    } catch (e) {}
    var _N = window.Notification;
    if (_N) {
      try {
        var NN = function (title, opts) {
          opts = Object.assign({}, opts || {});
          if (opts.body) opts.body = stripEmoji(tr(opts.body));
          return new _N(stripEmoji(tr(title)), opts);
        };
        NN.prototype = _N.prototype;
        Object.defineProperty(NN, 'permission', { get: function () { return _N.permission; } });
        NN.requestPermission = function () { return _N.requestPermission.apply(_N, arguments); };
        window.Notification = NN;
      } catch (e) {}
    }
  })();

  window.BL_I18N = { add: addDict, t: tr, lang: lang, langs: LANGS };
  window.t = window.t || tr;

  // carica il dizionario della lingua scelta (sincrono, prima del contenuto della pagina)
  if (lang !== 'it' && document.readyState === 'loading') {
    document.write('<script src="lang/' + lang + '.js?v=' + APP_VERSION + '"><\/script>');
  }

  /* ---------------- impostazioni ---------------- */
  var T = function (s) { return tr(s); };

  function authInfo() {
    var email = window.currentUserEmail || null, logged = !!email;
    if (!email) {
      try {
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (/^sb-.*-auth-token$/.test(k)) {
            var o = JSON.parse(localStorage.getItem(k));
            if (o && o.user && o.user.email) { email = o.user.email; logged = true; }
            else if (o && o.user && o.user.phone) { email = '+' + String(o.user.phone).replace(/^\+/, ''); logged = true; }
          }
        }
      } catch (e) {}
    }
    return { email: email, logged: logged, skipped: lsGet(SKIP_KEY) === '1' };
  }

  function dataKeys() {
    var out = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (/^(nido_|birdline_)/.test(k) && k !== SKIP_KEY) out.push(k);
      }
    } catch (e) {}
    return out;
  }

  function setMsg(text, ok) {
    var m = document.getElementById('blSetMsg');
    if (!m) return;
    m.textContent = text;
    m.style.color = ok ? '#4C8C55' : '#d75a56';
  }

  function exportBackup() {
    var data = {};
    dataKeys().forEach(function (k) { data[k] = lsGet(k); });
    var payload = { app: 'BirdLine', version: APP_VERSION, created: new Date().toISOString(), data: data };
    var blob = new Blob([JSON.stringify(payload, null, 1)], { type: 'application/json' });
    var a = document.createElement('a');
    var d = new Date();
    a.download = 'birdline-backup-' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '.json';
    a.href = URL.createObjectURL(blob);
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    setMsg(T('Backup scaricato.'), true);
  }

  function clearLocal() {
    if (!confirm('Vuoi cancellare tutti i dati salvati su questo dispositivo? I dati sul cloud (se hai un account) non vengono toccati. Questa azione non si può annullare.')) return;
    var keep = [LANG_KEY, THEME_KEY, SIZE_KEY];
    dataKeys().forEach(function (k) { if (keep.indexOf(k) < 0) lsDel(k); });
    setMsg(T('Dati locali cancellati.'), true);
    setTimeout(function () { location.reload(); }, 900);
  }

  function logout() {
    var done = function () {
      try {
        for (var i = localStorage.length - 1; i >= 0; i--) {
          var k = localStorage.key(i);
          if (/^sb-.*-auth-token$/.test(k)) localStorage.removeItem(k);
        }
      } catch (e) {}
      lsDel(SKIP_KEY);
      location.href = 'index.html';
    };
    try {
      if (window.supabase && window.supabase.auth && window.supabase.auth.signOut) {
        var t = setTimeout(done, 2500);
        window.supabase.auth.signOut().then(function () { clearTimeout(t); done(); }, function () { clearTimeout(t); done(); });
        return;
      }
    } catch (e) {}
    done();
  }

  function setLang(code) {
    lsSet(LANG_KEY, code);
    location.reload();
  }

  /* ---------- Installazione come app (PC e telefono) ---------- */
  var installPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    installPrompt = e;
  });
  window.addEventListener('appinstalled', function () {
    installPrompt = null;
    var ov = document.getElementById('blSetOverlay');
    if (ov && ov.classList.contains('open')) openSettings();
  });
  function isInstalled() {
    return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }
  function isIOS() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function installSection() {
    var h = '<section><h4>📲 Installa app</h4>';
    if (isInstalled()) {
      h += '<p class="note">✅ BirdLine è installata su questo dispositivo.</p>';
    } else if (installPrompt) {
      h += '<div class="row"><span></span><button type="button" class="btn primary" id="blSetInstall">📲 Installa BirdLine</button></div>';
      h += '<p class="note">Funziona su PC e telefono: BirdLine si apre in una sua finestra, come un programma.</p>';
    } else if (isIOS()) {
      h += '<p class="note">Su iPhone/iPad apri BirdLine con Safari, tocca Condividi e poi «Aggiungi alla schermata Home».</p>';
    } else {
      h += '<p class="note">Per installarla apri BirdLine con Chrome o Edge e usa l\'icona di installazione nella barra degli indirizzi (oppure il menu ⋮ → «Installa app»).</p>';
    }
    return h + '</section>';
  }
  function doInstall() {
    if (!installPrompt) return;
    var p = installPrompt;
    installPrompt = null;
    p.prompt();
    p.userChoice.then(function () { openSettings(); }, function () {});
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function langOptions() {
    return LANGS.map(function (l) {
      return '<option value="' + l.code + '"' + (l.code === lang ? ' selected' : '') + '>' + l.code.toUpperCase() + ' · ' + l.name + '</option>';
    }).join('');
  }

  /* ---------- Notifiche, categorie e cestino (dati da bl-core.js) ---------- */
  var catOpen = null; // categoria con colore/icona aperti
  function notifSection() {
    var BL = window.BL, p = BL.notifPrefs();
    var perm = ('Notification' in window) ? Notification.permission : 'unsupported';
    var st = perm === 'granted' ? '<span class="nstate ok">✓ Attive</span>'
      : perm === 'denied' ? '<span class="nstate no">Bloccate</span>'
      : perm === 'unsupported' ? '<span class="nstate no">Non supportate</span>' : '<span class="nstate">Non attive</span>';
    var h = '<section><h4>🔔 Notifiche</h4>';
    h += '<div class="row"><span>Notifiche su questo dispositivo</span>' + st + '</div>';
    if (perm === 'default') h += '<div class="row"><span></span><button type="button" class="btn primary" id="blSetNotifOn">🔔 Attiva notifiche</button></div>';
    if (perm === 'denied') h += '<p class="note">Le notifiche sono bloccate dal browser: riattivale dalle impostazioni del sito (icona del lucchetto accanto all\'indirizzo) o del telefono.</p>';
    h += '<p class="note" style="margin:4px 0 8px">Scegli cosa vuoi ricevere:</p>';
    BL.NOTIF_TYPES.forEach(function (t) {
      h += '<div class="row"><span>' + esc(T(t.label)) + '</span><label class="sw"><input type="checkbox" data-notif="' + t.key + '"' + (p[t.key] ? ' checked' : '') + ' aria-label="' + esc(T(t.label)) + '"><i></i></label></div>';
    });
    if (perm === 'granted') h += '<div class="row"><span></span><button type="button" class="btn" id="blSetNotifTest">Invia una notifica di prova</button></div>';
    return h + '</section>';
  }
  function catSection() {
    var BL = window.BL, h = '<section><h4>🐾 Categorie</h4>';
    h += '<p class="note" style="margin:0 0 6px">Scegli colore e icona di ogni categoria e nascondi quelle che non usi. I dati delle categorie nascoste restano salvati.</p>';
    BL.cats(true).forEach(function (c) {
      h += '<div class="catrow' + (c.hidden ? ' off' : '') + '">' +
        '<span class="cic" style="background:' + c.color + '">' + BL.icon(c.icon) + '</span>' +
        '<span class="cname">' + esc(T(c.title)) + '</span>' +
        '<button type="button" class="cedit" data-cedit="' + c.key + '">' + (catOpen === c.key ? T('Chiudi') : T('Modifica')) + '</button>' +
        '<label class="sw" title="' + esc(T('Visibile')) + '"><input type="checkbox" data-cvis="' + c.key + '"' + (c.hidden ? '' : ' checked') + ' aria-label="' + esc(T('Mostra') + ' ' + T(c.title)) + '"><i></i></label>';
      if (catOpen === c.key) {
        h += '<div class="ccols">' + BL.PALETTE.map(function (col) {
          return '<button type="button" class="ccol' + (col === c.color ? ' on' : '') + '" style="background:' + col + '" data-ccol="' + c.key + '|' + col + '" aria-label="' + esc(T('Colore')) + ' ' + col + '"></button>';
        }).join('') + '</div>';
        h += '<div class="cicons">' + BL.CAT_ICONS.map(function (ic) {
          return '<button type="button" class="' + (ic === c.icon ? 'on' : '') + '" data-cicon="' + c.key + '|' + ic + '" aria-label="' + esc(T('Icona')) + ' ' + ic + '">' + BL.icon(ic) + '</button>';
        }).join('') + '</div>';
      }
      h += '</div>';
    });
    return h + '</section>';
  }
  function trashSection() {
    var BL = window.BL, list = BL.trash();
    var h = '<section><h4>🗑️ Cestino</h4>';
    if (!list.length) return h + '<p class="note" style="margin:0">Il cestino è vuoto. Gli animali, le cure e le note che elimini restano qui per 30 giorni.</p></section>';
    h += '<div class="tlist">';
    list.forEach(function (t) {
      var l = BL.trashLabel(t), days = Math.max(1, 30 - Math.floor((Date.now() - t.deletedAt) / 864e5));
      h += '<div class="trow"><span class="cic" style="background:' + (BL.cat(t.cat) ? BL.cat(t.cat).color : '#6b81da') + '">' + BL.icon(l.icon) + '</span>' +
        '<div class="tx"><b data-noi18n>' + esc(l.title) + '</b><small>' + esc(l.sub) + ' · ' + T('ancora') + ' ' + days + ' ' + T(days === 1 ? 'giorno' : 'giorni') + '</small></div>' +
        '<button type="button" class="btn primary" data-trest="' + t.id + '">' + T('Ripristina') + '</button>' +
        '<button type="button" class="btn danger" data-tdel="' + t.id + '" aria-label="' + esc(T('Elimina per sempre')) + '">✕</button></div>';
    });
    h += '</div><div class="row" style="margin-top:10px"><span class="note" style="margin:0">' + list.length + ' ' + T(list.length === 1 ? 'elemento' : 'elementi') + ' · ' + T('eliminati dopo 30 giorni') + '</span>' +
      '<button type="button" class="btn danger" id="blSetTrashEmpty">' + T('Svuota cestino') + '</button></div>';
    return h + '</section>';
  }
  function bindExtras(box) {
    var BL = window.BL; if (!BL) return;
    var keepScroll = function () { var y = document.getElementById('blSetOverlay').scrollTop; openSettings(); document.getElementById('blSetOverlay').scrollTop = y; };
    var on = box.querySelector('#blSetNotifOn');
    if (on) on.onclick = function () { Notification.requestPermission().then(function () { keepScroll(); BL.pushSync(); }); };
    var test = box.querySelector('#blSetNotifTest');
    if (test) test.onclick = function () { BL.notify(null, 'BirdLine', T('Le notifiche funzionano!'), 'bl-test', 'home.html').then(function (ok) { setMsg(T(ok ? 'Notifica di prova inviata.' : 'Non è stato possibile mostrare la notifica.'), ok); }); };
    box.querySelectorAll('[data-notif]').forEach(function (i) { i.onchange = function () { BL.setNotifPref(i.dataset.notif, i.checked); if (i.dataset.notif === 'reminders') BL.pushSync(); }; });
    box.querySelectorAll('[data-cedit]').forEach(function (b) { b.onclick = function () { catOpen = catOpen === b.dataset.cedit ? null : b.dataset.cedit; keepScroll(); }; });
    box.querySelectorAll('[data-cvis]').forEach(function (i) { i.onchange = function () { BL.setCatPref(i.dataset.cvis, { hidden: !i.checked }); keepScroll(); }; });
    box.querySelectorAll('[data-ccol]').forEach(function (b) { b.onclick = function () { var p = b.dataset.ccol.split('|'); BL.setCatPref(p[0], { color: p[1] }); keepScroll(); }; });
    box.querySelectorAll('[data-cicon]').forEach(function (b) { b.onclick = function () { var p = b.dataset.cicon.split('|'); BL.setCatPref(p[0], { icon: p[1] }); keepScroll(); }; });
    box.querySelectorAll('[data-trest]').forEach(function (b) {
      b.onclick = function () { BL.trashRestore(b.dataset.trest).then(function (ok) { keepScroll(); setMsg(T(ok ? 'Elemento ripristinato.' : 'Memoria piena: impossibile ripristinare.'), ok); }); };
    });
    box.querySelectorAll('[data-tdel]').forEach(function (b) {
      b.onclick = function () { if (confirm('Eliminare per sempre questo elemento? Non si potrà più recuperare.')) { BL.trashRemove(b.dataset.tdel); keepScroll(); } };
    });
    var te = box.querySelector('#blSetTrashEmpty');
    if (te) te.onclick = function () { if (confirm('Svuotare il cestino? Gli elementi verranno eliminati per sempre.')) { BL.trashEmpty(); keepScroll(); } };
  }

  function buildSettings() {
    var a = authInfo();
    var theme = lsGet(THEME_KEY) || 'light';
    var size = lsGet(SIZE_KEY) || 'normal';
    var onLogin = !!document.getElementById('authForm');
    var docs = (typeof SETTINGS_DOCS !== 'undefined' && SETTINGS_DOCS && SETTINGS_DOCS.length) ? SETTINGS_DOCS : null; // eslint-disable-line no-undef

    var h = '';
    h += '<header><h3>⚙️ Impostazioni</h3><button type="button" id="blSetClose" aria-label="Chiudi">✕</button></header>';

    h += '<section><h4>🌐 Lingua</h4><div class="row"><select id="blSetLang" data-noi18n>' + langOptions() + '</select></div></section>';

    h += '<section><h4>👤 Account</h4>';
    if (a.logged) {
      h += '<div class="row"><span>Email account:</span><strong data-noi18n>' + esc(a.email) + '</strong></div>';
      h += '<div class="row"><span></span><button type="button" class="btn danger" id="blSetLogout">🚪 Esci</button></div>';
    } else if (!onLogin) {
      h += '<p class="note">Nessun account collegato: stai usando l\'app senza login, i dati restano solo su questo dispositivo.</p>';
      h += '<div class="row" style="margin-top:8px"><span></span><button type="button" class="btn primary" id="blSetLogout">🔑 Accedi</button></div>';
    } else {
      h += '<p class="note">Accedi o registrati per salvare i dati sul cloud.</p>';
    }
    h += '</section>';

    h += '<section><h4>🎨 Aspetto</h4>';
    h += '<div class="row"><span>Tema</span><div class="seg" id="blSetTheme">' +
      '<button type="button" data-v="light"' + (theme === 'light' ? ' class="on"' : '') + '>☀️ Chiaro</button>' +
      '<button type="button" data-v="dark"' + (theme === 'dark' ? ' class="on"' : '') + '>🌙 Scuro</button>' +
      '<button type="button" data-v="auto"' + (theme === 'auto' ? ' class="on"' : '') + '>🔄 Automatico</button></div></div>';
    h += '<div class="row"><span>Dimensione testo</span><div class="seg" id="blSetSize">' +
      '<button type="button" data-v="normal"' + (size === 'normal' ? ' class="on"' : '') + '>A</button>' +
      '<button type="button" data-v="large"' + (size === 'large' ? ' class="on"' : '') + ' style="font-size:15px">A</button>' +
      '<button type="button" data-v="xlarge"' + (size === 'xlarge' ? ' class="on"' : '') + ' style="font-size:18px">A</button></div></div>';
    h += '</section>';

    if (window.BL) h += notifSection() + catSection() + trashSection();

    h += installSection();

    h += '<section><h4>💾 Esporta i dati</h4>';
    h += '<div class="row"><button type="button" class="btn primary" id="blSetExport">⬇️ Esporta dati</button></div>';
    h += '<p class="note">Scarica in un file una copia di tutti i dati delle categorie presenti su questo dispositivo, da conservare.</p>';
    h += '</section>';

    if (docs) {
      h += '<section><h4>📄 Documenti</h4>';
      docs.forEach(function (d, i) {
        h += '<button type="button" class="btn doc-t" data-doc="' + i + '">📄 ' + esc(d.title) + '</button>' +
          '<div class="doc-c" id="blDoc' + i + '" style="display:none">' + esc(d.content) + '</div>';
      });
      h += '</section>';
    }

    h += '<section><h4>ℹ️ Informazioni</h4>';
    h += '<div class="row"><span>Versione app</span><strong data-noi18n>BirdLine ' + APP_VERSION + '</strong></div>';
    h += '<div class="row"><span>Realizzato da:</span><a href="' + SITE_URL + '" target="_blank" rel="noopener" data-noi18n>La Voliera di Barbiani ↗</a></div>';
    h += '<div class="row" style="margin-top:10px"><span></span><button type="button" class="btn danger" id="blSetClear">🗑️ Cancella dati locali</button></div>';
    h += '<p class="note">Per ogni dubbio sanitario o comportamentale rivolgersi sempre a un medico veterinario esperto.</p>';
    h += '<div id="blSetMsg" role="status"></div>';
    h += '</section>';
    return h;
  }

  function openSettings() {
    var ov = document.getElementById('blSetOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'blSetOverlay';
      ov.innerHTML = '<div id="blSetBox" role="dialog" aria-modal="true"></div>';
      ov.addEventListener('click', function (e) { if (e.target === ov) closeSettings(); });
      document.body.appendChild(ov);
    }
    var box = document.getElementById('blSetBox');
    box.innerHTML = buildSettings();
    box.querySelector('#blSetClose').onclick = closeSettings;
    box.querySelector('#blSetLang').onchange = function () { setLang(this.value); };
    var lo = box.querySelector('#blSetLogout'); if (lo) lo.onclick = logout;
    box.querySelectorAll('#blSetTheme button').forEach(function (b) {
      b.onclick = function () { lsSet(THEME_KEY, b.dataset.v); applyPrefs(); openSettings(); };
    });
    box.querySelectorAll('#blSetSize button').forEach(function (b) {
      b.onclick = function () { lsSet(SIZE_KEY, b.dataset.v); applyPrefs(); openSettings(); };
    });
    box.querySelector('#blSetExport').onclick = exportBackup;
    box.querySelector('#blSetClear').onclick = clearLocal;
    var ib = box.querySelector('#blSetInstall'); if (ib) ib.onclick = doInstall;
    bindExtras(box);
    box.querySelectorAll('[data-doc]').forEach(function (b) {
      b.onclick = function () { var c = document.getElementById('blDoc' + b.dataset.doc); c.style.display = c.style.display === 'none' ? 'block' : 'none'; };
    });
    ov.classList.add('open');
  }
  function closeSettings() {
    var ov = document.getElementById('blSetOverlay');
    if (ov) ov.classList.remove('open');
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSettings(); });

  function buildTopBar() {
    if (document.getElementById('blTopBar')) return;
    var bar = document.createElement('div');
    bar.id = 'blTopBar';

    // pagina di accesso: scelta lingua sempre visibile
    if (document.getElementById('authForm')) {
      var sel = document.createElement('select');
      sel.id = 'blLangPick';
      sel.setAttribute('aria-label', 'Lingua');
      sel.setAttribute('data-noi18n', '');
      sel.innerHTML = langOptions();
      sel.onchange = function () { setLang(sel.value); };
      bar.appendChild(sel);
    }

    // badge utente e freccia "home" delle app: dentro la stessa barra, così non coprono la rotellina
    var user = document.getElementById('user-info-section');
    if (user) bar.appendChild(user);
    var home = document.getElementById('backHomeBtn');
    if (home) bar.appendChild(home);

    // pagina di accesso: solo la lingua; la barra scorre con la pagina
    // così non si sovrappone alle schede Accedi / Registrati
    if (document.getElementById('authForm')) bar.classList.add('bl-auth');
    // niente rotellina in alto: le Impostazioni si aprono dalla barra in basso della Home.
    // In alto a destra resta solo la freccia per tornare indietro.

    // vecchia rotellina e vecchia barra delle app: non servono più
    var oldGear = document.getElementById('btn-settings'); if (oldGear) oldGear.remove();
    var oldBar = document.getElementById('topRightBar'); if (oldBar && !oldBar.children.length) oldBar.remove();

    document.body.appendChild(bar);
    if (lang !== 'it') walk(bar);
    // lascio spazio alla barra nella testata delle app, così non copre i pulsanti
    var fit = function () { html.style.setProperty('--bl-bar-w', bar.offsetWidth + 'px'); };
    fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe(bar);
  }

  // le app chiamano openSettingsModal(): uso il nuovo pannello
  window.openSettingsModal = openSettings;
  window.closeSettingsModal = closeSettings;
  window.BL_openSettings = openSettings;

  function onReady() {
    buildTopBar();
    startTranslating();
    window.openSettingsModal = openSettings;
    window.closeSettingsModal = closeSettings;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onReady);
  else onReady();

  if (window.matchMedia) {
    try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyPrefs); } catch (e) {}
  }
})();
