/*! Access Toolbar 1.1.1 - one script, any website.
 *  <script src="/access-toolbar.js" data-color="#36176b" data-side="right" defer></script>
 *  Options (all optional):
 *    data-color    one dark hex colour for all buttons; leave out for colour-coded groups
 *    data-side     launcher corner: right | left
 *    data-place    where the bar opens on desktop: top | bottom
 *    data-label    launcher label, default "Accessibility tools"
 *    data-hide     comma list of tools to leave out, e.g. "noise,dictionary"
 *    data-open     "true" opens the bar on a visitor's first visit
 *  JavaScript: AccessToolbar.open() .close() .toggle() .run('ruler') .reset()
 *  Site glossary: window.AccessToolbarConfig = { glossary: { retrofit: 'Upgrading an existing building.' } }
 */
(function () {
'use strict';
if (window.AccessToolbar) return;
var me = document.currentScript, ds = (me && me.dataset) || {};
var cfg = Object.assign({ color: '', side: 'right', place: 'top', label: 'Accessibility tools', hide: '', open: '', glossary: {} }, ds, window.AccessToolbarConfig || {});
if (!/^#[0-9a-f]{3,8}$/i.test(cfg.color)) cfg.color = '';
var hidden = String(cfg.hide).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
var base = me && me.src ? me.src.replace(/[^/]*$/, '') : '';
var root = document.documentElement, doc = document;
var KEY = 'access-toolbar-2';
var touchOnly = matchMedia('(hover: none)').matches;
var phone = matchMedia('(max-width: 700px)');
var BLANK = { size: 0, font: '', line: 0, letter: 0, word: 0, theme: '', custom: null, mono: false, ruler: false, rulerMarks: false, rulerColor: '#000000', rulerSize: 1, rulerOp: 1, mask: false, maskV: false, maskColor: '#000000', maskOp: 0.8, maskSize: 1, cursor: 0, cursorColor: 'black', focus: false, read: true, autoplay: false, float: false, reader: false, width: 0, pause: false, noimg: false, alt: false, dictionary: false, look: '' };
var PREFS = { open: cfg.open === 'true', place: cfg.place, rate: 1, voice: '' };
var S = Object.assign({}, BLANK, PREFS);
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

/* ---------- small helpers ---------- */
function h(tag, attrs) {
  var el = doc.createElement(tag), k;
  for (k in attrs || {}) {
    if (k === 'text') el.textContent = attrs[k];
    else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]);
    else if (attrs[k] !== null && attrs[k] !== false) el.setAttribute(k, attrs[k]);
  }
  for (var i = 2; i < arguments.length; i++) if (arguments[i]) el.append(arguments[i]);
  return el;
}
function sheet(target, css) {
  try { var s = new CSSStyleSheet(); s.replaceSync(css); target.adoptedStyleSheets = target.adoptedStyleSheets.concat(s); }
  catch (e) { var st = doc.createElement('style'); st.textContent = css; (target.head || target).appendChild(st); }
}
function attr(name, on) { if (on) root.setAttribute('data-axt-' + name, on === true ? '' : on); else root.removeAttribute('data-axt-' + name); }
function all(sel) { return Array.prototype.filter.call(doc.body.querySelectorAll(sel), function (e) { return e !== host; }); }
function visible(el) { return el.checkVisibility ? el.checkVisibility({ visibilityProperty: true }) : !!el.getClientRects().length; }
function measuring(fn) { attr('measuring', true); try { return fn(); } finally { attr('measuring', false); } }

/* ---------- catalogue ---------- */
var P = {
  a11y: '<circle cx="12" cy="4.2" r="1.9" fill="currentColor" stroke="none"/><path d="M4.5 8.2c5 1.5 10 1.5 15 0M12 9.3v5M12 14.3l-3 6.4M12 14.3l3 6.4"/>',
  read: '<path d="M4 5h16v11h-8l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
  prev: '<path d="M6 5v14M19 5 9 12l10 7z"/>', back: '<path d="M12 5 3 12l9 7zM21 5l-9 7 9 7z"/>',
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="3.5"/>',
  fwd: '<path d="M12 5l9 7-9 7zM3 5l9 7-9 7z"/>', next: '<path d="M18 5v14M5 5l10 7-10 7z"/>',
  voice: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.500V21M9 21h6"/>',
  noise: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  smaller: '<path d="M3 19 8 6l5 13M4.6 15h6.8M16 12h6"/>', bigger: '<path d="M3 19 8 6l5 13M4.6 15h6.8M16 12h6M19 9v6"/>',
  font: '<path d="M2.5 19 8 5l5.5 14M4.5 14.5h7"/><circle cx="18" cy="15.5" r="3.3"/><path d="M21.3 12v7"/>',
  focus: '<path d="M4 19V5h7M4 12h6" stroke-width="3.600"/><path d="M13 5h8M17 5v14"/>',
  translate: '<path d="M3 6h10M8 4v2M11 6c-1 4-4 7-7 8M5.5 9c1.5 3 3.5 4.500 6 5.500M12 21l4.500-11L21 21M13.700 17.500h5.600"/>',
  theme: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M12 12h9M12 12 5.600 5.600" /><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/>',
  ruler: '<path d="M2 9h20v6H2zM6 9v3M10 9v3M14 9v3M18 9v3"/>',
  cursor: '<path d="M6 3l13 9.500-6 1 3.500 6.500-2.500 1.300L10.600 15 6 19z"/>',
  mask: '<path d="M3 4h18v5H3zM3 15h18v5H3z" fill="currentColor"/><path d="M6 12h12"/>',
  page: '<path d="M6 3h9l4 4v14H6zM9 9h6M9 13h7M9 17h7"/>',
  structure: '<path d="m12 3 9 5-9 5-9-5zM3 12.500l9 5 9-5M3 17l9 5 9-5"/>',
  dictionary: '<path d="M5 4h13v16H6.500A1.500 1.500 0 0 1 5 18.500zM5 18.500A1.500 1.500 0 0 1 6.500 17H18"/><path d="M8.700 14 11.500 7l2.800 7M9.700 11.700h3.600"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.500" r="1.200" fill="currentColor" stroke="none"/>',
  reset: '<path d="M4 4v6h6M4.500 10A8 8 0 1 1 4 13"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.300"/><circle cx="9" cy="17" r="2.300"/>',
  close: '<path d="M5 5l14 14M19 5 5 19"/>', up: '<path d="M5 15l7-7 7 7"/>'
};
function icon(n) { var s = h('span', { 'class': 'i', 'aria-hidden': 'true' }); s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + P[n] + '</svg>'; return s; }
/* id, name, short name, kind (t toggle, p panel, a action), help text, group */
var TOOLS = [
  ['read', 'Text to speech', 'Read', 'p', 'Reads the page aloud. While it is on, choose any text to hear it, with the words highlighted.', 0],
  ['prev', 'Previous paragraph', 'Previous', 'a', 'Goes back one paragraph.', 0],
  ['back', 'Back one sentence', 'Back', 'a', 'Goes back one sentence.', 0],
  ['play', 'Play', 'Play', 'a', 'Starts reading. Choose it again to pause.', 0],
  ['fwd', 'Forward one sentence', 'Forward', 'a', 'Skips one sentence.', 0],
  ['next', 'Next paragraph', 'Next', 'a', 'Skips to the next paragraph.', 0],
  ['noise', 'Focus audio', 'Focus audio', 'p', 'Plays soft background sound to help you concentrate.', 1],
  ['voice', 'Voice control', 'Voice', 'p', 'Lets you use the toolbar by speaking to it.', 1],
  ['smaller', 'Decrease text size', 'Smaller', 'a', 'Makes text smaller.', 1],
  ['font', 'Font options', 'Font', 'p', 'Changes the typeface and the space between lines, letters and words.', 1],
  ['focus', 'Focus text', 'Focus text', 't', 'Makes the first part of every word bold to guide your eye.', 1],
  ['bigger', 'Increase text size', 'Bigger', 'a', 'Makes text bigger, up to double size.', 1],
  ['translate', 'Translation', 'Translate', 'p', 'Translates the page into another language.', 1],
  ['theme', 'Colour theme', 'Colours', 'p', 'Changes background, text and link colours, or shows the page in monochrome.', 1],
  ['ruler', 'Ruler options', 'Ruler', 'p', 'A bar that keeps your place, in the colour and size you choose.', 1],
  ['cursor', 'Cursor options', 'Cursor', 'p', 'Makes the mouse pointer larger, in black or white.', 1],
  ['mask', 'Screen mask options', 'Mask', 'p', 'Covers the screen except for a strip around what you are reading.', 1],
  ['page', 'Page options', 'Page', 'p', 'Pauses movement, hides images, shows image descriptions, or shows plain text.', 1],
  ['structure', 'Page structure', 'Contents', 'p', 'Lists headings, landmarks and links so you can jump to them.', 1],
  ['dictionary', 'Dictionary', 'Dictionary', 't', 'Choose any word to see what it means.', 1],
  ['info', 'Information', 'Guide', 'p', 'Explains every tool.', 1],
  ['reset', 'Reset', 'Reset', 'a', 'Puts the page back as it was.', 1],
  ['settings', 'Toolbar customisation', 'Customise', 'p', 'Changes the colours and position of the toolbar.', 2],
  ['close', 'Close toolbar', 'Close', 'a', 'Closes the bar. Your settings stay on.', 2]
].filter(function (t) { return hidden.indexOf(t[0]) < 0 && !(t[0] === 'cursor' && touchOnly); });
if (hidden.indexOf('read') >= 0) TOOLS = TOOLS.filter(function (t) { return ['prev', 'back', 'play', 'fwd', 'next'].indexOf(t[0]) < 0; });

var THEMES = [
  ['d1', 'White on black', '#000000', '#ffffff', '#ffe14d'], ['d2', 'Yellow on black', '#000000', '#ffe14d', '#ffffff'], ['d3', 'White on green', '#0a4d12', '#ffffff', '#ffe14d'], ['d4', 'White on blue', '#0000c8', '#ffffff', '#ffe14d'], ['d5', 'White on orange', '#a83200', '#ffffff', '#ffe9a8'],
  ['d6', 'Yellow on blue', '#0000a8', '#ffee66', '#ffffff'], ['d7', 'Grey on charcoal', '#33333d', '#d9d9d9', '#ffffff'], ['d8', 'White on grey', '#454545', '#ffffff', '#ffe14d'], ['d9', 'White on purple', '#6d1a80', '#ffffff', '#ffe14d'], ['d10', 'White on maroon', '#6e1414', '#ffffff', '#ffe14d'],
  ['l1', 'Black on cream', '#f7f0d8', '#000000', '#0b3d91'], ['l2', 'Dark grey on light grey', '#d0d0d6', '#222222', '#0b2f75'], ['l3', 'Black on peach', '#ffe3b8', '#000000', '#0b3d91'], ['l4', 'Black on yellow', '#fff200', '#000000', '#0033a0'], ['l5', 'Blue on yellow', '#fff04d', '#0000b4', '#000000'],
  ['l6', 'Red on white', '#ffffff', '#b80000', '#7a0000'], ['l7', 'Brown on white', '#ffffff', '#6b4400', '#4a2f00'], ['l8', 'Green on white', '#ffffff', '#0a6618', '#07470f'], ['l9', 'Blue on white', '#ffffff', '#0000c8', '#00008a'], ['l10', 'Black on white', '#ffffff', '#000000', '#0033cc']];
var SWATCH = [['#000000', 'Black'], ['#002a5c', 'Navy'], ['#006400', 'Green'], ['#8b0000', 'Red'], ['#b84a1a', 'Orange'], ['#333333', 'Grey'], ['#008080', 'Teal'], ['#ffe9c4', 'Cream'], ['#ffeb3b', 'Yellow'], ['#ffffff', 'White']];
var TOOLCOLOR = { read: '#0b7a35', noise: '#0b7a35', voice: '#0b7a35', smaller: '#1f6fb2', font: '#1f6fb2', focus: '#1f6fb2', bigger: '#1f6fb2', translate: '#445566', theme: '#5c5c5c', ruler: '#a84a06', cursor: '#3b4a8f', mask: '#5c5c5c', page: '#0b7363', structure: '#0b7363', dictionary: '#7a3fa0', info: '#c4303b', reset: '#5c5c5c' };
var FONTS = [['', 'Default font', ''], ['lx', 'Lexend', '"AXT Lexend",Verdana,sans-serif'], ['ar', 'Arial', 'Arial,Helvetica,sans-serif'], ['ve', 'Verdana', 'Verdana,Geneva,sans-serif'], ['co', 'Comic Sans MS', '"Comic Sans MS","Comic Sans","Comic Neue",cursive'], ['ge', 'Georgia', 'Georgia,serif'], ['ta', 'Tahoma', 'Tahoma,Verdana,sans-serif'], ['tr', 'Trebuchet', '"Trebuchet MS",Verdana,sans-serif'], ['od', 'Open Dyslexic', '"AXT OpenDyslexic","Comic Sans MS",Verdana,sans-serif'], ['ah', 'Atkinson Hyperlegible', '"AXT Atkinson",Verdana,sans-serif']];
var LANGS = 'af sq am ar hy az eu be bn bs bg ca zh-CN zh-TW hr cs da nl en eo et fil fi fr gl ka de el gu ht ha he hi hu is ig id ga it ja jv kn kk km rw ko ku ky lo lv lt lb mk mg ms ml mt mi mr mn my ne no ny or ps fa pl pt pa ro ru sm gd sr st sn sd si sk sl so es su sw sv tg ta tt te th tr tk uk ur ug uz vi cy xh yi yo zu ak as ay bm bho ceb ckb co doi dv ee fy gn gom haw hmn ilo kri lg ln lus mai nso om qu sa ti ts tn ss ve wo'.split(' ');

/* ---------- styles applied to the page ---------- */
var A = 'html[data-axt-';
sheet(doc, [
  'html[data-axt-measuring] *{transition:none!important}',
  A + 'pad=top]{padding-top:var(--axt-h)!important;scroll-padding-top:calc(var(--axt-h) + 12px)}',
  A + 'pad=bottom]{padding-bottom:var(--axt-h)!important}',
  A + 'font] body,' + A + 'font] body *:not(i[class]):not([class*=icon]):not(pre):not(code){font-family:var(--axt-font)!important}',
  A + 'line] body *{line-height:var(--axt-line)!important}',
  A + 'letter] body *{letter-spacing:var(--axt-letter)!important}',
  A + 'word] body *{word-spacing:var(--axt-word)!important}',
  A + 'theme],' + A + 'theme] body{background:var(--axt-bg)!important;color:var(--axt-fg)!important}',
  A + 'theme] body *{color:var(--axt-fg)!important;border-color:var(--axt-fg)!important;text-shadow:none!important;-webkit-text-fill-color:currentColor!important}',
  A + 'theme] body *:not([data-axt-bg]):not(img):not(video):not(canvas):not(svg):not(svg *){background-color:transparent!important}',
  A + 'theme] body [data-axt-bg]{background-color:var(--axt-bg)!important;background-image:none!important}',
  A + 'theme] body [data-axt-bg] *,' + A + 'theme] body [data-axt-bg]{opacity:1}',
  A + 'theme] body *::before,' + A + 'theme] body *::after{background-color:transparent!important;background-image:none!important;color:inherit!important}',
  A + 'theme] body svg text{fill:var(--axt-fg)!important}',
  A + 'theme] body a[href],' + A + 'theme] body a[href] *{color:var(--axt-link)!important;text-decoration:underline!important}',
  A + 'theme] body button,' + A + 'theme] body input,' + A + 'theme] body select,' + A + 'theme] body textarea,' + A + 'theme] body [role=button]{border:2px solid var(--axt-fg)!important}',
  A + 'cursor],' + A + 'cursor] *{cursor:var(--axt-cursor),auto!important}',
  A + 'dictionary] body *{cursor:help}',
  A + 'mono]{filter:grayscale(1)!important}',
  A + 'pause] body *,' + A + 'pause] body *::before,' + A + 'pause] body *::after{animation-play-state:paused!important;transition:none!important;scroll-behavior:auto!important}',
  A + 'noimg] body img,' + A + 'noimg] body picture,' + A + 'noimg] body video,' + A + 'noimg] body [data-axt-img]{visibility:hidden!important}',
  'axt-ft{display:inline}axt-b{font-weight:800!important}',
  'axt-alt{display:block;box-sizing:border-box;max-width:100%;background:#fffbe6!important;color:#111!important;border:2px solid #111!important;padding:6px 10px;font:600 15px/1.4 Arial,sans-serif;text-align:start}',
  A + 'side]{padding-right:350px!important}',
  '[data-axt-cur]{outline:3px solid #ffb000!important;outline-offset:3px!important}',
  '::highlight(axt-s){background-color:#ffe98a;color:#111}',
  '::highlight(axt-w){background-color:#ff9d2e;color:#111}',
  A + 'reader] body>*:not(#axt-reader){display:none!important}',
  A + 'reader] body{display:block!important;overflow:auto!important;height:auto!important;background:#fff;color:#161616;margin:0!important;padding:0!important}',
  '#axt-reader{box-sizing:border-box;max-width:44rem;margin:0 auto;padding:40px 20px 120px;font:1.125rem/1.65 Verdana,Geneva,sans-serif;text-align:start;overflow-wrap:anywhere}',
  '#axt-reader h1{font-size:2rem;line-height:1.2}#axt-reader h2{font-size:1.5rem;line-height:1.25}#axt-reader h3{font-size:1.2rem}#axt-reader table{border-collapse:collapse;width:100%}#axt-reader td,#axt-reader th{border:1px solid;padding:6px 8px;text-align:start}#axt-reader a{color:#0b3d91}',
  A + 'width]:not([data-axt-reader]) body{max-width:var(--axt-width)!important;margin-left:auto!important;margin-right:auto!important}',
  A + 'width] #axt-reader{max-width:var(--axt-width)!important}',
  '@media print{access-toolbar{display:none!important}}'
].join('\n'));

/* ---------- shell ---------- */
var host = doc.createElement('access-toolbar');
var sh = host.attachShadow({ mode: 'open' });
host.style.setProperty('--c', cfg.color || '#5b2a86');
sheet(sh, [
  ':host{all:initial;display:block;position:fixed;inset:0 auto auto 0;width:0;height:0;overflow:visible;z-index:2147483647;color-scheme:dark;--bg:#04141f;--tx:#fff;--bd:#fff;--btn:#fff;--hov:#12303f}',
  ':host([look=light]){color-scheme:light;--bg:#fff;--tx:#10202b;--bd:#10202b;--hov:#e6eef3}',
  ':host([look^=hc]){--bg:#000;--tx:#fff;--bd:#fff;--hov:#333}',
  ':host([look=hc-yellow]) .b{background:#ffe600!important;color:#000;border-color:#ffe600}:host([look=hc-light]) .b{background:#fff!important;color:#000;border-color:#fff}:host([look=hc-dark]) .b{background:#000!important;color:#fff;border-color:#fff}',
  '*{box-sizing:border-box;min-width:0}',
  '[hidden]{display:none!important}',
  'button,input,select{font:inherit;color:inherit;margin:0}',
  'button{cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}',
  '.f{font:16px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:var(--tx);letter-spacing:normal;text-align:start}',
  ':focus-visible{outline:3px solid #fff;box-shadow:0 0 0 6px #000;outline-offset:0;position:relative;z-index:2}',
  '.launch{position:fixed;z-index:2147483600;bottom:calc(18px + env(safe-area-inset-bottom,0px));width:58px;height:58px;border:3px solid #fff;border-radius:50%;background:var(--c);color:#fff;display:grid;place-items:center;box-shadow:0 2px 8px rgba(0,0,0,.4)}',
  '.launch.right{right:calc(18px + env(safe-area-inset-right,0px))}.launch.left{left:calc(18px + env(safe-area-inset-left,0px))}',
  '.launch .i svg{width:34px;height:34px}',
  '.i{display:block;line-height:0}.i svg{width:24px;height:24px}',
  '.bar{position:fixed;z-index:2147483600;left:0;right:0;background:var(--bg);border:0 solid #8a98a3;padding:6px max(10px,env(safe-area-inset-left,0px));display:flex;flex-wrap:wrap;gap:5px}',
  '.bar.top{top:0;border-bottom-width:1px;padding-top:calc(6px + env(safe-area-inset-top,0px));box-shadow:0 2px 10px rgba(0,0,0,.16)}',
  '.bar.bottom{bottom:0;border-top-width:1px;padding-bottom:calc(6px + env(safe-area-inset-bottom,0px));box-shadow:0 -2px 10px rgba(0,0,0,.16)}',
  '.g{display:contents}','.g.player,.g.end{display:flex;gap:5px}','.g.player{gap:0;border:1px solid var(--bd);border-radius:6px}','.g.player .b{background:transparent;border-color:transparent;color:var(--tx);height:42px;width:42px}',':host(:not([look^=hc])) .g.end .b{background:transparent;border-color:transparent;color:var(--tx)}','.g.end{margin-left:auto}','.g.player.float{position:fixed;z-index:2147483620;background:var(--bg);cursor:move;padding:0 10px;touch-action:none}','.num{position:absolute;bottom:-6px;right:-6px;min-width:20px;height:20px;border-radius:10px;background:#fff;color:#000;font:700 13px/20px Arial,sans-serif;text-align:center}','.skip{position:absolute;left:-9999px}.skip:focus{position:static;min-height:44px;padding:6px 12px;background:#fff;color:#000;border:2px solid #000;border-radius:6px}',
  '.b{width:44px;height:44px;border:2px solid rgba(255,255,255,.75);border-radius:6px;background:var(--c);color:#fff;display:grid;place-items:center;padding:0;position:relative}',
  '.b:hover{filter:brightness(1.35)}',
  '.b[aria-pressed=true],.b[aria-expanded=true]{border-color:#ffd633!important;box-shadow:inset 0 -5px 0 #ffd633;filter:none}',
  '.b[data-set]::after{content:"";position:absolute;top:-5px;right:-5px;width:13px;height:13px;border-radius:50%;background:#ffd633;border:2px solid #17131f}',
  '.b .l{display:none}',
  '.tip{position:fixed;z-index:2147483640;background:#17131f;color:#fff;padding:4px 9px;border-radius:4px;font-size:14px;pointer-events:none;white-space:nowrap}',
  '.more{display:none}',
  '.panel{position:fixed;z-index:2147483630;width:min(380px,calc(100vw - 20px));overflow:auto;background:var(--bg);color:var(--tx);border:2px solid var(--bd);border-radius:8px;box-shadow:0 8px 30px rgba(0,0,0,.28);padding:14px 16px 18px;overscroll-behavior:contain}',
  '.ph{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}',
  '.ph h2{font-size:18px;margin:0}',
  '.x{width:44px;height:44px;border:0;background:none;display:grid;place-items:center;border-radius:6px;flex:none}',
  '.panel.side{left:auto!important;right:0!important;bottom:0!important;width:350px;border-radius:0;max-height:none!important}','.panel :focus-visible{outline-color:#ffd633;box-shadow:0 0 0 5px #000}','.chk{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;font-weight:600;cursor:pointer}.chk input{width:26px;height:26px;accent-color:#ffd633;flex:none}','.step{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;text-align:center}.step button{width:44px;height:44px;border:2px solid var(--bd);border-radius:50%;background:transparent;font-size:22px}','.sw{display:grid;grid-template-columns:repeat(5,44px);gap:8px;justify-content:space-between}.sw button{width:44px;height:44px;border-radius:50%;border:2px solid var(--bd);padding:0;font-weight:700;font-size:18px}.sw button[aria-pressed=true]{outline:3px solid #ffd633;outline-offset:2px}',
  '.panel p{margin:8px 0}',
  '.lab{font-weight:600;margin:14px 0 6px;display:block}',
  '.opts{display:grid;gap:6px;grid-template-columns:repeat(2,minmax(0,1fr))}',
  '.o{min-height:44px;border:2px solid #8d98a0;border-radius:6px;background:transparent;padding:6px 10px;text-align:start;overflow-wrap:anywhere}',
  '.o:hover{border-color:#ffd633}',
  '.o[aria-pressed=true]{border-color:#ffd633;box-shadow:inset 0 0 0 2px #ffd633;font-weight:700}',
  '.list{display:grid;gap:2px;max-height:300px;overflow:auto;border-top:1px solid #8d98a0;margin-top:8px}',
  '.list button,.list a{display:block;width:100%;border:0;background:none;text-align:start;padding:10px 6px;min-height:44px;color:inherit;border-bottom:1px solid #8d98a0;overflow-wrap:anywhere}',
  '.list button:hover,.list a:hover{background:var(--hov)}',
  'input[type=search],select{width:100%;min-height:44px;border:2px solid #8d8698;border-radius:6px;padding:6px 10px;background:#fff;color:#111;font-size:16px}',
  'input[type=range]{width:100%;height:44px;accent-color:#ffd633}',
  'input[type=color]{width:100%;height:44px;border:2px solid #8d8698;border-radius:6px;background:#fff;padding:3px}',
  '.three{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;font-size:14px}',
  'dl{margin:0}dt{font-weight:700;margin-top:12px;display:flex;gap:8px;align-items:center}dt .i svg{width:20px;height:20px}dd{margin:2px 0 0}',
  '.go{display:block;min-height:44px;padding:10px 14px;background:transparent;color:var(--tx);border:2px solid var(--bd);border-radius:22px;text-align:center;font-weight:600;text-decoration:none;width:100%;margin-top:10px}',
  '.rule,.m1,.m2,.v1,.v2{position:fixed;pointer-events:none;z-index:2147483500}',
  '.rule,.m1,.m2{left:0;right:0}.v1,.v2{top:0;bottom:0}.m1{top:0}.m2{bottom:0}.v1{left:0}.v2{right:0}',
  '.rule.marks{background-image:repeating-linear-gradient(90deg,#999 0 2px,transparent 2px 40px)!important}',
  '.say{position:fixed;z-index:2147483640;left:50%;transform:translateX(-50%);bottom:calc(90px + env(safe-area-inset-bottom,0px));background:#17131f;color:#fff;padding:10px 16px;border-radius:6px;max-width:calc(100vw - 32px)}',
  '@media(max-width:700px){',
  '.bar{top:auto!important;bottom:0!important;border-width:1px 0 0;border-radius:12px 12px 0 0;padding:8px max(10px,env(safe-area-inset-left,0px)) calc(8px + env(safe-area-inset-bottom,0px));display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;box-shadow:0 -3px 16px rgba(0,0,0,.3);max-height:72vh;overflow:auto}',
  '.g{display:contents}',
  '.b{width:100%;height:60px;padding:4px 1px;align-content:center;gap:2px}',
  '.b .l{display:block;font-size:12px;line-height:1.1;text-align:center;overflow-wrap:normal}',
  '.b .i svg{width:22px;height:22px}',
  '.more{display:grid}',
  '.bar:not(.all) .b:not(.key){display:none}',
  '.tip{display:none}',
  '.g.player:not(.float),.g.end{display:contents}','.g.player:not(.float) .b{width:100%;height:60px}','.panel,.panel.side{left:8px!important;right:8px!important;top:auto!important;width:auto;max-height:58vh!important}',
  '}',
  '@media(max-width:340px){.bar.all{grid-template-columns:repeat(4,minmax(0,1fr))}}',
  '@media(forced-colors:active){.b,.launch,.o{border:2px solid ButtonText}.b[aria-pressed=true]{outline:3px solid Highlight}}'
].join('\n'));
var ui = h('div', { 'class': 'f' });
var launch = h('button', { 'class': 'launch ' + (cfg.side === 'left' ? 'left' : 'right'), type: 'button', 'aria-label': cfg.label, 'aria-expanded': 'false', onclick: function () { open(true); } }, icon('a11y'));
var bar = h('div', { 'class': 'bar', role: 'region', 'aria-label': cfg.label, hidden: '' });
var panel = h('div', { 'class': 'panel', role: 'dialog', hidden: '' });
var tip = h('div', { 'class': 'tip', 'aria-hidden': 'true', hidden: '' });
var say = h('div', { 'class': 'say', hidden: '' });
var live = h('div', { role: 'status', style: 'position:fixed;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)' });
var rule = h('div', { 'class': 'rule', hidden: '' }), m1 = h('div', { 'class': 'm1', hidden: '' }), m2 = h('div', { 'class': 'm2', hidden: '' });
var v1 = h('div', { 'class': 'v1', hidden: '' }), v2 = h('div', { 'class': 'v2', hidden: '' });
var btn = {};
var KEYTOOLS = ['play', 'smaller', 'bigger', 'close'];
var groups = [0, 1, 2].map(function () { return h('div', { 'class': 'g' }); });
var player = h('div', { 'class': 'g player', role: 'group', 'aria-label': 'Player controls' });
groups[2].className = 'g end';
TOOLS.forEach(function (t) {
  var b = btn[t[0]] = h('button', { type: 'button', 'class': 'b' + (KEYTOOLS.indexOf(t[0]) >= 0 ? ' key' : ''), 'data-id': t[0], 'aria-label': t[1], onclick: function () { run(t[0]); } }, icon(t[0]), h('span', { 'class': 'l', 'aria-hidden': 'true', text: t[2] }));
  if (t[3] === 't') b.setAttribute('aria-pressed', 'false');
  if (t[3] === 'p') b.setAttribute('aria-expanded', 'false');
  function showTip() {
    if (phone.matches || touchOnly) return;
    tip.textContent = b.getAttribute('aria-label'); tip.hidden = false;
    var r = b.getBoundingClientRect(), w = tip.offsetWidth;
    tip.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px';
    tip.style.top = (S.place === 'bottom' ? r.top - tip.offsetHeight - 8 : r.bottom + 8) + 'px';
  }
  b.addEventListener('pointerenter', showTip); b.addEventListener('focus', function () { if (b.matches(':focus-visible')) showTip(); });
  b.addEventListener('pointerleave', hideTip); b.addEventListener('blur', hideTip);
  if (!cfg.color && TOOLCOLOR[t[0]]) b.style.background = TOOLCOLOR[t[0]];
  (/^(prev|back|play|fwd|next)$/.test(t[0]) ? player : groups[t[5]]).append(b);
});
function hideTip() { tip.hidden = true; }
var more = h('button', { type: 'button', 'class': 'b key more', 'aria-label': 'All tools', 'aria-expanded': 'false', onclick: function () { expand(!bar.classList.contains('all')); } }, icon('up'), h('span', { 'class': 'l', 'aria-hidden': 'true', text: 'All tools' }));
bar.append(h('button', { type: 'button', 'class': 'skip', text: 'Skip toolbar to main content', onclick: function () { var m = doc.querySelector('main,[role=main],h1'); if (m) { if (!m.hasAttribute('tabindex')) m.setAttribute('tabindex', '-1'); m.focus(); } } }), more); groups.forEach(function (g, i) { bar.append(g); if (!i) bar.append(player); });
function expand(on) { bar.classList.toggle('all', on); more.setAttribute('aria-expanded', String(on)); more.querySelector('svg').style.transform = on ? 'rotate(180deg)' : ''; layout(); }
ui.append(m1, m2, v1, v2, rule, launch, bar, panel, tip, say, live); sh.append(ui);

var sayT;
function tell(msg) { live.textContent = msg; say.textContent = msg; say.hidden = false; clearTimeout(sayT); sayT = setTimeout(function () { say.hidden = true; }, 3200); }

/* ---------- stay above popups: top layer, and inside any modal dialog (everything outside one is inert) ---------- */
function place(force) {
  var d = doc.querySelectorAll('dialog[open]'), home = root;
  for (var i = d.length - 1; i >= 0; i--) { try { if (d[i].matches(':modal')) { home = d[i]; break; } } catch (e) {} }
  if (host.parentNode === home && !force) return;
  if (host.parentNode !== home) home.append(host);
  if (host.showPopover) { host.popover = 'manual'; try { if (host.matches(':popover-open')) host.hidePopover(); host.showPopover(); } catch (e) {} }
}
var popWatch = new MutationObserver(function () { place(); });
doc.addEventListener('toggle', function (e) { if (e.target !== host && e.newState === 'open') place(true); }, true);

/* ---------- bar position: keep it off the site's own header ---------- */
var moved = new Map();
function restore(map) { map.forEach(function (o, el) { o.forEach(function (p) { if (p[1]) el.style.setProperty(p[0], p[1], p[2]); else el.style.removeProperty(p[0]); }); if (!el.getAttribute('style')) el.removeAttribute('style'); }); map.clear(); }
function keep(map, el, props) { map.set(el, props.map(function (p) { return [p, el.style.getPropertyValue(p), el.style.getPropertyPriority(p)]; })); }
function layout() {
  bar.className = 'bar ' + S.place + (bar.classList.contains('all') ? ' all' : '');
  restore(moved);
  if (!S.open) { attr('pad', false); return; }
  var atTop = S.place === 'top' && !phone.matches, hgt = bar.offsetHeight;
  if (phone.matches && bar.classList.contains('all')) { expandPad(hgt); return; }
  root.style.setProperty('--axt-h', hgt + 'px');
  attr('pad', atTop ? 'top' : 'bottom');
  if (!atTop) return;
  measuring(function () {
    var bodyStatic = getComputedStyle(doc.body).position === 'static';
    all('*').map(function (el) {
      var c = getComputedStyle(el), t = parseFloat(c.top);
      if (isNaN(t) || t >= hgt || t < -1) return null;
      if (c.position === 'fixed' || c.position === 'sticky' || (c.position === 'absolute' && el.offsetParent === doc.body && bodyStatic)) return [el, t];
      return null;
    }).filter(Boolean).forEach(function (x) { keep(moved, x[0], ['top']); x[0].style.setProperty('top', x[1] + hgt + 'px', 'important'); });
  });
}
function expandPad() { root.style.setProperty('--axt-h', '84px'); attr('pad', 'bottom'); }

/* ---------- text size ---------- */
var sized = new Map();
function applySize() {
  restore(sized);
  if (!S.size) return;
  var k = 1 + S.size * 0.125;
  measuring(function () {
    all('*').filter(function (el) {
      if (el.closest('svg,script,style,noscript')) return false;
      if (/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(el.tagName)) return true;
      for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.data.trim()) return true;
      return false;
    }).map(function (el) { var c = getComputedStyle(el); return [el, parseFloat(c.fontSize), parseFloat(c.lineHeight)]; })
      .forEach(function (m) {
        keep(sized, m[0], ['font-size', 'line-height']);
        m[0].style.setProperty('font-size', (m[1] * k).toFixed(2) + 'px', 'important');
        if (m[2] && !S.line) m[0].style.setProperty('line-height', Math.max(1.05, m[2] / m[1]).toFixed(3), 'important');
      });
  });
}

/* ---------- focus text: first part of each word in bold ---------- */
var bold = [];
function unbold() { bold.forEach(function (x) { if (x[0].parentNode) x[0].replaceWith(x[1]); }); bold = []; }
function applyFocus() {
  unbold();
  if (!S.focus) return;
  var tw = doc.createTreeWalker(doc.body, 4, { acceptNode: function (n) { return n.data.trim() && n.parentElement && !n.parentElement.closest('script,style,noscript,svg,code,pre,textarea,select,option,template,access-toolbar,[contenteditable]') ? 1 : 2; } }), n, list = [];
  while ((n = tw.nextNode())) list.push(n);
  list.forEach(function (t) {
    var w = h('axt-ft');
    t.data.split(/([\p{L}\p{N}\p{M}]+)/u).forEach(function (part, i) {
      if (!part) return;
      if (i % 2 === 0) { w.append(part); return; }
      var c = Array.from(part), k = Math.ceil(c.length / 2);
      w.append(h('axt-b', { text: c.slice(0, k).join('') }), c.slice(k).join(''));
    });
    t.replaceWith(w); bold.push([w, t]);
  });
}

/* ---------- page options ---------- */
var stopped = [];
function applyPage() {
  attr('pause', S.pause); attr('noimg', S.noimg); attr('mono', S.mono);
  if (S.pause) all('video,audio').forEach(function (v) { if (!v.paused) { v.pause(); stopped.push(v); } });
  else { stopped.forEach(function (v) { try { v.play().catch(function () {}); } catch (e) {} }); stopped = []; }
  all('[data-axt-img]').forEach(function (e) { e.removeAttribute('data-axt-img'); });
  if (S.noimg) all('*').forEach(function (e) { if (!e.textContent.trim() && getComputedStyle(e).backgroundImage.indexOf('url(') >= 0) e.setAttribute('data-axt-img', ''); });
  all('axt-alt').forEach(function (e) { e.remove(); });
  if (S.alt) all('img').forEach(function (i) { if (i.getClientRects().length && i.alt.trim()) i.after(h('axt-alt', { text: 'Image: ' + i.alt })); });
}

/* ---------- colour theme ---------- */
function alpha(c) { if (c === 'transparent') return 0; var m = /^rgba\(.*,\s*([\d.]+)\)$|\/\s*([\d.]+)\)$/.exec(c); return m ? parseFloat(m[1] || m[2]) : 1; }
function applyTheme() {
  attr('theme', false);
  var t = S.theme === 'custom' ? S.custom && ['custom', '', S.custom.bg, S.custom.fg, S.custom.link] : THEMES.filter(function (x) { return x[0] === S.theme; })[0];
  all('[data-axt-bg]').forEach(function (el) { el.removeAttribute('data-axt-bg'); });
  if (!t) return;
  measuring(function () {
    all('*').filter(function (el) {
      if (/^(IMG|VIDEO|CANVAS|IFRAME)$/.test(el.tagName) || el.closest('svg')) return false;
      var c = getComputedStyle(el); return alpha(c.backgroundColor) >= 0.5 || c.backgroundImage !== 'none';
    }).forEach(function (el) { el.setAttribute('data-axt-bg', ''); });
  });
  root.style.setProperty('--axt-bg', t[2]); root.style.setProperty('--axt-fg', t[3]); root.style.setProperty('--axt-link', t[4]);
  attr('theme', t[0]);
}

/* ---------- fonts and spacing ---------- */
var fontsWanted;
function loadFonts() {
  if (fontsWanted) return fontsWanted;
  return (fontsWanted = new Promise(function (ok) {
    var s = h('script', { src: base + 'access-toolbar-fonts.js' });
    s.onload = function () {
      var F = window.AccessToolbarFonts || {};
      [['AXT Lexend', F.lx], ['AXT Atkinson', F.ah], ['AXT OpenDyslexic', F.od]].forEach(function (f) { if (f[1]) { var ff = new FontFace(f[0], 'url(data:font/woff2;base64,' + f[1] + ')'); doc.fonts.add(ff); ff.load().catch(function () {}); } });
      ok();
    };
    s.onerror = function () { tell('That font could not be loaded, so a similar one is shown.'); ok(); };
    doc.head.append(s);
  }));
}
function applyFont() {
  var f = FONTS.filter(function (x) { return x[0] === S.font; })[0];
  if (f && f[0]) { root.style.setProperty('--axt-font', f[2]); if (/^(ah|od|lx)$/.test(f[0])) loadFonts(); }
  attr('font', S.font);
  root.style.setProperty('--axt-line', S.line || ''); attr('line', S.line);
  root.style.setProperty('--axt-letter', S.letter + 'em'); attr('letter', S.letter);
  root.style.setProperty('--axt-word', S.word + 'em'); attr('word', S.word);
}

/* ---------- cursor, page width, text-only view ---------- */
var CURSORS = [[0, 'Normal'], [32, 'Small'], [48, 'Medium'], [72, 'Large'], [110, 'X-Large']];
function applyCursor() {
  if (S.cursor) {
    var f = S.cursorColor === 'white' ? ['#fff', '#000'] : ['#000', '#fff'];
    root.style.setProperty('--axt-cursor', 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + S.cursor + '" height="' + S.cursor + '" viewBox="0 0 48 48"><path d="M4 3v36l9-8 6 14 7-3-6-14h13z" fill="' + f[0] + '" stroke="' + f[1] + '" stroke-width="3" stroke-linejoin="round"/></svg>') + '") ' + Math.round(S.cursor / 12) + ' ' + Math.round(S.cursor / 16));
  }
  attr('cursor', S.cursor ? 'on' : false);
}
function applyWidth() { root.style.setProperty('--axt-width', S.width + '%'); attr('width', S.width); }
function applyReader() {
  var old = doc.getElementById('axt-reader');
  if (!S.reader) { if (old) old.remove(); attr('reader', false); return; }
  if (old) return;
  var src = doc.querySelector('main,[role=main]') || doc.querySelector('article') || doc.body;
  var out = h('div', { id: 'axt-reader' });
  var KEEP = /^(H[1-6]|P|UL|OL|LI|BLOCKQUOTE|PRE|TABLE|THEAD|TBODY|TR|TH|TD|DL|DT|DD|FIGCAPTION|A|STRONG|EM|B|I|CODE|BR|LABEL|SUMMARY)$/;
  var INLINE = /^(A|STRONG|EM|B|I|CODE|BR|SPAN|SMALL|SUB|SUP|ABBR|MARK|TIME|LABEL|Q|CITE)$/;
  (function walk(from, to) {
    var para = null;
    from.childNodes.forEach(function (n) {
      if (n.nodeType === 3) {
        if (!n.data.trim() && !to.lastChild) return;
        var block = to === out;
        if (block && n.data.trim()) { if (!para) { para = h('p'); to.append(para); } para.append(n.data); }
        else if (!block) to.append(n.data);
        return;
      }
      if (n.nodeType !== 1 || /^(SCRIPT|STYLE|NOSCRIPT|SVG|NAV|FOOTER|ASIDE|FORM|IFRAME|BUTTON|INPUT|SELECT|TEXTAREA|TEMPLATE|VIDEO|AUDIO|CANVAS)$/i.test(n.tagName)) return;
      if (n.getAttribute('aria-hidden') === 'true' || !visible(n)) return;
      if (n.tagName === 'IMG') { if (n.alt) { to.append(h(to === out ? 'p' : 'span', { text: '[Image: ' + n.alt + ']' })); } return; }
      var dest = to;
      if (to !== out && to.lastChild && INLINE.test(n.tagName) && n.tagName !== 'BR' && getComputedStyle(n).display.indexOf('inline') !== 0) to.append(' ');
      if (KEEP.test(n.tagName)) {
        dest = h(n.tagName.toLowerCase());
        if (n.tagName === 'A' && /^(https?:|mailto:|tel:|#|\/)/.test(n.getAttribute('href') || '')) dest.href = n.href;
        if (INLINE.test(n.tagName) && to === out) { if (!para) { para = h('p'); to.append(para); } para.append(dest); }
        else { if (!INLINE.test(n.tagName)) para = null; to.append(dest); }
      } else if (INLINE.test(n.tagName) && to === out) { if (!para) { para = h('p'); to.append(para); } dest = para; }
      else if (!INLINE.test(n.tagName)) { para = null; if (to !== out && to.lastChild) to.append(' '); }
      walk(n, dest);
    });
  })(src, out);
  Array.prototype.slice.call(out.querySelectorAll('p,li,h1,h2,h3,h4,h5,h6,a')).forEach(function (e) { if (!e.textContent.trim()) e.remove(); });
  if (!out.textContent.trim()) { S.reader = false; tell('This page has no text to show on its own.'); return; }
  doc.body.append(out); attr('reader', true); scrollTo(0, 0);
}

/* ---------- ruler and mask ---------- */
var py = innerHeight * 0.45, px = innerWidth / 2;
function guides() {
  rule.hidden = !S.ruler; m1.hidden = m2.hidden = !S.mask; v1.hidden = v2.hidden = !S.maskV;
  var hgt = 12 + S.rulerSize * 12, hb = 70 + S.maskSize * 70, wb = 160 + S.maskSize * 120;
  rule.style.cssText = 'height:' + hgt + 'px;top:' + Math.min(innerHeight - hgt, py + 14) + 'px;background-color:' + S.rulerColor + ';opacity:' + S.rulerOp + ';outline:1px solid #888';
  rule.classList.toggle('marks', S.rulerMarks);
  [[m1, 'height', py - hb / 2], [m2, 'height', innerHeight - py - hb / 2], [v1, 'width', px - wb / 2], [v2, 'width', innerWidth - px - wb / 2]].forEach(function (g) { g[0].style.cssText = g[1] + ':' + Math.max(0, g[2]) + 'px;background:' + S.maskColor + ';opacity:' + S.maskOp; });
}
function blockOf(el) { while (el && el !== doc.body) { var d = getComputedStyle(el).display; if (d.indexOf('inline') !== 0 && d !== 'contents') return el; el = el.parentElement; } return null; }
function point(x, y) { if (S.ruler || S.mask || S.maskV) { py = y; px = x; guides(); } }
addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') point(e.clientX, e.clientY); }, { passive: true });
['touchstart', 'touchmove'].forEach(function (n) { addEventListener(n, function (e) { if (e.composedPath().indexOf(host) >= 0) return; var t = e.touches[0]; if (t) point(t.clientX, t.clientY); }, { passive: true }); });
addEventListener('focusin', function (e) { if (!e.target.getBoundingClientRect || e.target === host || !e.target.matches(':focus-visible')) return; var r = e.target.getBoundingClientRect(); point(r.left + r.width / 2, r.top + r.height / 2); });

/* ---------- read aloud ---------- */
var TTS = { ok: 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window, list: [], i: -1, on: false, id: 0, utt: null };
function collect() {
  var blocks = [], cur = null, tw = doc.createTreeWalker(doc.body, 5, { acceptNode: function (n) {
    if (n.nodeType === 1) return /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|SELECT|TEMPLATE|IFRAME)$/i.test(n.tagName) || n.tagName.toLowerCase() === 'svg' || n === host || n.getAttribute('aria-hidden') === 'true' || !visible(n) && getComputedStyle(n).display !== 'contents' ? 2 : n.tagName === 'IMG' && n.alt ? 1 : 3;
    return n.data.trim() ? 1 : 3;
  } }), n;
  while ((n = tw.nextNode())) {
    if (n.nodeType === 1) { cur = null; blocks.push({ el: n, text: n.alt, nodes: [] }); continue; }
    var el = blockOf(n.parentElement) || doc.body;
    if (!cur || cur.el !== el) { cur = { el: el, text: '', nodes: [] }; blocks.push(cur); }
    if (n.previousSibling && n.previousSibling.nodeName === 'BR') cur.text += ' ';
    cur.nodes.push({ n: n, at: cur.text.length }); cur.text += n.data;
  }
  TTS.list = [];
  blocks.forEach(function (b) {
    var parts = [], m, re = /[^.!?。！？]+(?:[.!?。！？]+(?=\s|$)|[.!?]+|$)[\s]*/g;
    if (window.Intl && Intl.Segmenter) { Array.from(new Intl.Segmenter(doc.documentElement.lang || 'en', { granularity: 'sentence' }).segment(b.text)).forEach(function (s) { parts.push([s.index, s.segment]); }); }
    else while ((m = re.exec(b.text))) parts.push([m.index, m[0]]);
    parts = parts.reduce(function (a, q) { var l = a[a.length - 1]; if (l && /\b(No|Nos|Mr|Mrs|Ms|Dr|St|vs|e\.g|i\.e|etc|Ltd)\.\s*$/.test(l[1])) l[1] += q[1]; else a.push(q); return a; }, []);
    parts.forEach(function (p) {
      var at = p[0], s = p[1];
      while (s.length > 200) { var cut = Math.max(s.lastIndexOf(', ', 200), s.lastIndexOf('; ', 200)); if (cut < 40) cut = s.lastIndexOf(' ', 200); if (cut < 1) cut = 200; TTS.list.push({ b: b, s: at, t: s.slice(0, cut + 1) }); at += cut + 1; s = s.slice(cut + 1); }
      if (s.trim()) TTS.list.push({ b: b, s: at, t: s });
    });
  });
}
function rangeFor(b, s, e) {
  var r = doc.createRange(), set = false;
  b.nodes.forEach(function (x) {
    var len = x.n.data.length, end = x.at + len;
    if (!set && s < end) { r.setStart(x.n, Math.max(0, Math.min(len, s - x.at))); set = true; }
    if (set && e > x.at) r.setEnd(x.n, Math.max(0, Math.min(len, e - x.at)));
  });
  return set ? r : null;
}
function mark(c, s, len) {
  var hl = window.CSS && CSS.highlights && window.Highlight;
  all('[data-axt-cur]').forEach(function (e) { e.removeAttribute('data-axt-cur'); });
  if (hl) { CSS.highlights.delete('axt-w'); if (s === undefined) CSS.highlights.delete('axt-s'); }
  if (!c) return;
  try {
    if (!hl || !c.b.nodes.length) { c.b.el.setAttribute('data-axt-cur', ''); return; }
    var whole = rangeFor(c.b, c.s, c.s + c.t.trimEnd().length);
    if (whole) CSS.highlights.set('axt-s', new Highlight(whole));
    if (s !== undefined) { var w = rangeFor(c.b, c.s + s, c.s + s + len); if (w) CSS.highlights.set('axt-w', new Highlight(w)); }
  } catch (e) {}
}
function speak(i) {
  if (!TTS.ok) { tell('Read aloud is not available in this browser.'); return; }
  if (i < 0) i = 0;
  if (i >= TTS.list.length) { stop(true); tell('End of page.'); return; }
  var c = TTS.list[i], id = ++TTS.id, busy = speechSynthesis.speaking || speechSynthesis.pending;
  TTS.i = i; TTS.on = true; paint();
  speechSynthesis.cancel();
  var u = TTS.utt = new SpeechSynthesisUtterance(c.t.trim()), lead = c.t.length - c.t.trimStart().length;
  var lg = c.b.el.closest('[lang]'); u.lang = (lg && lg.lang) || navigator.language; u.rate = S.rate;
  var v = S.voice && speechSynthesis.getVoices().filter(function (x) { return x.voiceURI === S.voice; })[0]; if (v) { u.voice = v; }
  u.onend = function () { if (id === TTS.id && TTS.on) speak(i + 1); };
  u.onerror = function (e) { if (id !== TTS.id || e.error === 'canceled' || e.error === 'interrupted') return; stop(); tell(e.error === 'not-allowed' ? 'Choose Play to start reading.' : 'This device has no voice available for reading aloud.'); };
  u.onboundary = function (e) { if (id === TTS.id && e.name !== 'sentence') mark(c, lead + e.charIndex, e.charLength || (/^\S+/.exec(u.text.slice(e.charIndex)) || [''])[0].length); };
  mark(c);
  var r = c.b.el.getBoundingClientRect(), topEdge = S.open && S.place === 'top' && !phone.matches ? bar.offsetHeight : 0;
  if (r.top < topEdge || r.top > innerHeight * 0.75) c.b.el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  if (busy) setTimeout(function () { if (id === TTS.id) speechSynthesis.speak(u); }, 60); else speechSynthesis.speak(u);
}
function stop(forget) { TTS.on = false; TTS.id++; if (TTS.ok) speechSynthesis.cancel(); if (forget) { TTS.i = -1; mark(null); } paint(); }
function play() {
  if (TTS.on) { stop(); return; }
  if (TTS.i >= 0 && TTS.list[TTS.i] && TTS.list[TTS.i].b.el.isConnected) { speak(TTS.i); return; }
  collect();
  var edge = S.place === 'top' && !phone.matches ? bar.offsetHeight : 0;
  var main = scrollY < 200 && doc.querySelector('main,[role=main],h1');
  var first = TTS.list.findIndex(function (c) { if (main) return main.contains(c.b.el); var r = c.b.el.getBoundingClientRect(); return r.bottom > edge + 4; });
  speak(Math.max(0, first));
}
function hop(dir, para) {
  if (!TTS.list.length || TTS.i < 0) { play(); return; }
  var i = TTS.i, b = TTS.list[i] && TTS.list[i].b;
  if (!para) i += dir;
  else if (dir > 0) while (TTS.list[i] && TTS.list[i].b === b) i++;
  else { while (i > 0 && TTS.list[i].b === b) i--; var pb = TTS.list[i].b; while (i > 0 && TTS.list[i - 1].b === pb) i--; }
  speak(i);
}
addEventListener('pagehide', function () { if (TTS.ok) speechSynthesis.cancel(); });
function caret(x, y) {
  if (doc.caretPositionFromPoint) { var p = doc.caretPositionFromPoint(x, y); return p && p.offsetNode.nodeType === 3 ? [p.offsetNode, p.offset] : null; }
  if (doc.caretRangeFromPoint) { var r = doc.caretRangeFromPoint(x, y); return r && r.startContainer.nodeType === 3 ? [r.startContainer, r.startOffset] : null; }
  return null;
}
addEventListener('click', function (e) {
  if (e.composedPath().indexOf(host) >= 0) return;
  if (!panel.hidden && !S.dictionary) closePanel(true);
  if (!S.open || (!S.read && !S.dictionary)) return;
  var c = caret(e.clientX, e.clientY);
  if (S.dictionary) { if (!c) return; e.preventDefault(); e.stopPropagation(); lookUp(wordAt(c)); return; }
  if (e.target.closest('a[href],button,input,select,textarea,label,summary,[role=button],video,audio')) return;
  collect();
  var i = -1;
  if (c) TTS.list.forEach(function (q, k) { q.b.nodes.forEach(function (x) { if (x.n === c[0] && q.s <= x.at + c[1]) i = k; }); });
  if (i < 0) i = TTS.list.findIndex(function (q) { return e.target.contains(q.b.el) && e.target !== doc.body && e.target !== root; });
  if (i >= 0) speak(i);
}, true);

/* ---------- dictionary ---------- */
function wordAt(c) {
  var t = c[0].data, s = c[1], e = c[1], ok = /[\p{L}\p{M}'’-]/u;
  while (s > 0 && ok.test(t[s - 1])) s--; while (e < t.length && ok.test(t[e])) e++;
  return t.slice(s, e).replace(/^['’-]+|['’-]+$/g, '').replace(/['’]s$/, '');
}
var lookN = 0;
function lookUp(w) {
  if (!w) return;
  var n = ++lookN, key = w.toLowerCase(), own = (cfg.glossary || {})[key];
  var body = showPanel('dictionary', w);
  if (own) { body.append(h('p', { text: own }), h('p', { text: 'From this site’s glossary' })); }
  else {
    var wait = h('p', { text: 'Looking up…' }); body.append(wait);
    fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(key)).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) {
      if (n !== lookN) return; wait.remove();
      (d[0].meanings || []).slice(0, 3).forEach(function (m) { body.append(h('span', { 'class': 'lab', text: m.partOfSpeech })); m.definitions.slice(0, 2).forEach(function (x) { body.append(h('p', { text: x.definition })); }); });
    }).catch(function (er) { if (n === lookN) wait.textContent = er === 404 ? 'No definition found for this word.' : 'The dictionary could not be reached from this page.'; });
  }
  panel.append(h('a', { 'class': 'go', target: '_blank', rel: 'noopener noreferrer', href: 'https://en.wiktionary.org/wiki/' + encodeURIComponent(key), text: 'Open in Wiktionary' }));
  live.textContent = 'Definition of ' + w;
}

/* ---------- focus audio ---------- */
var AC, node, noiseKind = '', gain, vol = 0.25;
function noise(kind) {
  if (node) { node.stop(); node = null; }
  noiseKind = kind; paint();
  if (!kind) return;
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { noiseKind = ''; paint(); tell('Sound is not available here.'); return; }
  AC.resume();
  var len = AC.sampleRate * 6, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0), last = 0, b0 = 0, b1 = 0, b2 = 0, peak = 0, i;
  for (i = 0; i < len; i++) {
    var w = Math.random() * 2 - 1;
    if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last; }
    else if (kind === 'pink') { b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0526; d[i] = b0 + b1 + b2 + w * 0.1848; }
    else d[i] = w;
    peak = Math.max(peak, Math.abs(d[i]));
  }
  for (i = 0; i < len; i++) d[i] /= peak;
  node = AC.createBufferSource(); node.buffer = buf; node.loop = true;
  gain = AC.createGain(); gain.gain.value = vol; node.connect(gain).connect(AC.destination); node.start();
}

/* ---------- translation ---------- */
var originals = new Map(), langWas = null, trN = 0;
function langName(code) { try { return new Intl.DisplayNames([code], { type: 'language' }).of(code); } catch (e) { return code; } }
function langEn(code) { try { return new Intl.DisplayNames(['en'], { type: 'language' }).of(code); } catch (e) { return code; } }
function untranslate() { trN++; if (bold.length) { S.focus = false; unbold(); paint(); } originals.forEach(function (t, n) { n.data = t; }); originals.clear(); if (langWas) { root.lang = langWas[0]; root.dir = langWas[1]; langWas = null; } stop(true); }
function googleLink(code) { return 'https://translate.google.com/translate?sl=auto&tl=' + encodeURIComponent(code) + '&u=' + encodeURIComponent(location.href); }
async function translate(code, body) {
  var note = h('p', { role: 'status', text: 'Preparing ' + langEn(code) + '…' });
  body.replaceChildren(h('button', { type: 'button', 'class': 'go', text: 'Back to languages', onclick: function () { run('translate'); run('translate'); } }), note);
  var link = h('a', { 'class': 'go', target: '_blank', rel: 'noopener noreferrer', href: googleLink(code), text: 'Open in Google Translate instead' });
  body.append(link);
  var from = (langWas ? langWas[0] : root.lang || 'en').split('-')[0], to = code === 'zh-CN' ? 'zh' : code === 'zh-TW' ? 'zh-Hant' : code;
  if (to === from) { untranslate(); note.textContent = 'The page is in its original language.'; return; }
  try {
    if (!('Translator' in window)) throw 0;
    var pair = { sourceLanguage: from, targetLanguage: to };
    if ((await window.Translator.availability(pair)) === 'unavailable') throw 0;
    untranslate(); var mine = trN;
    note.textContent = 'Preparing ' + langEn(code) + '. The first time, your browser fetches a language pack, which can take a minute.';
    var tr = await new Promise(function (ok, no) {
      var idle; function wait() { clearTimeout(idle); idle = setTimeout(function () { no(new Error('slow')); }, 25000); } wait();
      window.Translator.create({ sourceLanguage: from, targetLanguage: to, monitor: function (m) { m.addEventListener('downloadprogress', function (e) { wait(); note.textContent = 'Fetching ' + langEn(code) + ' language pack: ' + Math.round(e.loaded * 100) + '%'; }); } }).then(function (t) { clearTimeout(idle); ok(t); }, function (e) { clearTimeout(idle); no(e); });
    });
    if (mine !== trN) return;
    note.textContent = 'Translating…';
    var tw = doc.createTreeWalker(doc.body, 4, { acceptNode: function (n) { return n.data.trim() && n.parentElement && !n.parentElement.closest('script,style,noscript,svg,code,pre,textarea') ? 1 : 2; } }), n, list = [];
    while ((n = tw.nextNode())) list.push(n);
    langWas = [root.lang, root.dir];
    for (var i = 0; i < list.length; i++) {
      var raw = list[i].data, out = await tr.translate(raw.trim());
      if (mine !== trN) return;
      originals.set(list[i], raw);
      list[i].data = raw.match(/^\s*/)[0] + out + raw.match(/\s*$/)[0];
    }
    root.lang = code; root.dir = /^(ar|fa|he|ur|ps|sd|ug|yi)/.test(code) ? 'rtl' : 'ltr';
    link.remove();
    note.textContent = 'Page translated to ' + langEn(code) + '.';
    body.append(h('button', { type: 'button', 'class': 'go', text: 'Show original', onclick: function () { untranslate(); run('translate'); } }));
  } catch (e) {
    var local = !/^https?:$/.test(location.protocol) || /^(localhost|127\.|192\.168\.|10\.|.*\.local$)/.test(location.hostname);
    note.textContent = local ? 'This page is not on a public address yet, so Google Translate cannot open it. On a live site it opens here.' : 'This browser cannot translate inside the page, so it opens in Google Translate.';
    link.textContent = 'Open in Google Translate';
  }
}

/* ---------- panels ---------- */
var shown = '';
function closePanel(quiet) { if (!shown) return; var b = btn[shown]; panel.hidden = true; shown = ''; attr('side', false); paint(); if (!quiet && b) b.focus(); }
function showPanel(id, title) {
  shown = id; panel.hidden = false; panel.replaceChildren(); panel.setAttribute('aria-label', title);
  var body = h('div');
  panel.append(h('div', { 'class': 'ph' }, h('h2', { text: title }), h('button', { type: 'button', 'class': 'x', 'aria-label': 'Close ' + title, onclick: function () { closePanel(); } }, icon('close'))), body);
  paint(); placePanel();
  return body;
}
function placePanel() {
  if (panel.hidden) return;
  var side = /^(structure|settings)$/.test(shown) && !phone.matches;
  panel.classList.toggle('side', side); attr('side', side);
  var r = btn[shown].getBoundingClientRect(), br = bar.getBoundingClientRect(), w = panel.offsetWidth;
  panel.style.left = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2)) + 'px';
  if (phone.matches || S.place === 'bottom') { panel.style.top = 'auto'; panel.style.bottom = (bar.hidden ? 12 : innerHeight - br.top + 8) + 'px'; panel.style.maxHeight = Math.max(160, br.top - 24) + 'px'; }
  else { panel.style.bottom = 'auto'; panel.style.top = br.bottom + 8 + 'px'; panel.style.maxHeight = Math.max(200, innerHeight - br.bottom - 24) + 'px'; }
}
function options(list, get, set) {
  var box = h('div', { 'class': 'opts' });
  list.forEach(function (o) {
    var b = h('button', { type: 'button', 'class': 'o', 'aria-pressed': String(get() === o[0]), text: o[1], onclick: function () { set(o[0]); Array.prototype.forEach.call(box.children, function (c, k) { c.setAttribute('aria-pressed', String(get() === list[k][0])); }); } });
    if (o.style) b.style.cssText = o.style;
    box.append(b);
  });
  return box;
}
function label(t) { return h('span', { 'class': 'lab', text: t }); }
function pick(key, fn) { return [function () { return S[key]; }, function (v) { S[key] = v; fn(); if (key !== 'place') refresh(); save(); paint(); }]; }
function check(text, key, fn) {
  var c = h('input', { type: 'checkbox', onchange: function () { S[key] = c.checked; if (fn) fn(); save(); paint(); } }); c.checked = !!S[key];
  return h('label', { 'class': 'chk' }, h('span', { text: text }), c);
}
function stepper(text, key, min, max, step, fmt, fn) {
  var out = h('span', { role: 'status' });
  function go(d) { if (d) { S[key] = Math.round(Math.max(min, Math.min(max, S[key] + d * step)) * 100) / 100; fn(); save(); paint(); } out.textContent = fmt(S[key]); }
  go(0);
  return h('div', {}, label(text), h('div', { 'class': 'step' }, h('button', { type: 'button', 'aria-label': 'Decrease ' + text, text: '\u2212', onclick: function () { go(-1); } }), out, h('button', { type: 'button', 'aria-label': 'Increase ' + text, text: '+', onclick: function () { go(1); } })));
}
function swatches(list, key, fn) {
  var box = h('div', { 'class': 'sw' });
  list.forEach(function (o) {
    var b = h('button', { type: 'button', 'aria-label': o[1], title: o[1], 'aria-pressed': String(S[key] === o[0]), text: o[2] ? 'A' : '', onclick: function () { S[key] = o[0]; fn(); save(); paint(); Array.prototype.forEach.call(box.children, function (c, k) { c.setAttribute('aria-pressed', String(S[key] === list[k][0])); }); } });
    b.style.background = o[2] || o[0]; if (o[3]) b.style.color = o[3];
    box.append(b);
  });
  return box;
}
function pct(v) { return Math.round(v * 100) + '%'; }
function back(b, id, keys, fn) { b.append(h('button', { type: 'button', 'class': 'go', text: 'Reset to default', onclick: function () { keys.forEach(function (k) { S[k] = BLANK[k]; }); fn(); save(); var n = showPanel(id, TOOLS.filter(function (t) { return t[0] === id; })[0][1]); PANELS[id](n); placePanel(); } })); }
function quiet(fn) { watch.disconnect(); fn(); watch.observe(doc.body, { childList: true, subtree: true }); }
var PANELS = {
  read: function (b) {
    b.append(check('Text to speech (on/off)', 'read', function () { if (!S.read) stop(true); }), check('Play automatically', 'autoplay', function () { if (S.autoplay && !TTS.on) play(); }), check('Movable player controls', 'float', floatPlayer),
      stepper('Reading speed', 'rate', 0.5, 2, 0.1, function (v) { return v.toFixed(1); }, function () { if (TTS.on) speak(TTS.i); }));
    if (TTS.ok) {
      var sel = h('select', { 'aria-label': 'Reading voice', onchange: function (e) { S.voice = e.target.value; save(); if (TTS.on) speak(TTS.i); } }, h('option', { value: '', text: 'Automatic' }));
      speechSynthesis.getVoices().forEach(function (v) { sel.append(h('option', { value: v.voiceURI, text: v.name + ' (' + v.lang + ')' })); });
      sel.value = S.voice; b.append(label('Voice'), sel);
    }
    b.append(label('Keyboard controls'), h('p', { text: 'Play or pause: Ctrl + Alt + P. Stop: Ctrl + Alt + S. While reading, Ctrl + Right and Ctrl + Left move between sentences. Ctrl + Shift + arrows move the floating player.' }));
  },
  noise: function (b) {
    b.append(options([['', 'Off'], ['brown', 'Focus'], ['pink', 'Deeper reading']], function () { return noiseKind; }, noise), label('Volume'),
      h('input', { type: 'range', min: '0', max: '0.6', step: '0.02', value: vol, 'aria-label': 'Volume', oninput: function (e) { vol = +e.target.value; if (gain) gain.gain.value = vol; } }));
  },
  voice: function (b) {
    var Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Rec) { b.append(h('p', { text: 'This browser does not support voice control. Chrome, Edge and Safari do.' })); return; }
    var c = h('input', { type: 'checkbox', onchange: function () { listen(c.checked); } }); c.checked = listening;
    b.append(h('label', { 'class': 'chk' }, h('span', { text: 'Voice control (on/off)' }), c),
      h('p', { text: 'Say a tool\u2019s name, such as \u201cruler\u201d or \u201cincrease text size\u201d, or say \u201cclick\u201d, \u201cselect\u201d or \u201cpress\u201d and the number shown on a button.' }),
      h('p', { text: 'It works on the toolbar only, not the page. Your browser may send the sound to its maker to recognise the words.' }));
  },
  font: function (b) {
    loadFonts();
    function row(t, key, vals) { var p = pick(key, applyFont); b.append(label(t), options(vals, p[0], p[1])); }
    b.append(stepper('Line height', 'line', 0, 3, 0.5, function (v) { return v ? String(v) : 'Default'; }, function () { if (S.line === 0.5) S.line = 1.5; else if (S.line === 1) S.line = 0; applyFont(); refresh(); }),
      stepper('Character spacing', 'letter', 0, 0.3, 0.05, function (v) { return v ? pct(v) : 'Default'; }, function () { applyFont(); }),
      stepper('Word spacing', 'word', 0, 0.6, 0.1, function (v) { return v ? pct(v) : 'Default'; }, function () { applyFont(); }));
    row('Select font', 'font', FONTS.map(function (f) { var o = [f[0], f[1]]; if (f[2]) o.style = 'font-family:' + f[2] + (f[0] === 'od' ? ';font-size:12px' : ''); return o; }));
    back(b, 'font', ['line', 'letter', 'word', 'font'], function () { applyFont(); refresh(); });
  },
  theme: function (b) {
    b.append(check('Monochrome', 'mono', applyPage), label('Dark'), swatches(THEMES.slice(0, 10), 'theme', refresh), label('Light'), swatches(THEMES.slice(10), 'theme', refresh), label('Your own colours'));
    var c = S.custom || { bg: '#fff7cc', fg: '#141414', link: '#0b3d91' }, row = h('div', { 'class': 'three' });
    [['bg', 'Background'], ['fg', 'Text'], ['link', 'Links']].forEach(function (k) {
      row.append(h('label', {}, k[1], h('input', { type: 'color', value: c[k[0]], onchange: function (e) { c[k[0]] = e.target.value; S.custom = Object.assign({}, c); S.theme = 'custom'; refresh(); save(); paint(); } })));
    });
    b.append(row); back(b, 'theme', ['theme', 'custom', 'mono'], function () { applyPage(); refresh(); });
  },
  ruler: function (b) {
    b.append(check('Ruler', 'ruler', guides), check('Markings', 'rulerMarks', guides), label('Select colour'), swatches(SWATCH, 'rulerColor', guides),
      stepper('Size', 'rulerSize', 1, 6, 1, String, guides), stepper('Opacity level', 'rulerOp', 0.2, 1, 0.1, pct, guides),
      label('Controls'), h('p', { text: 'Move the mouse, drag a finger, or press Shift + up and down arrows.' }));
    back(b, 'ruler', ['ruler', 'rulerMarks', 'rulerColor', 'rulerSize', 'rulerOp'], guides);
  },
  cursor: function (b) {
    var p = pick('cursor', applyCursor), q = pick('cursorColor', applyCursor);
    b.append(label('Cursor size'), options(CURSORS, p[0], p[1]), label('Cursor colour'), options([['white', 'White'], ['black', 'Black']], q[0], q[1]));
    back(b, 'cursor', ['cursor', 'cursorColor'], applyCursor);
  },
  mask: function (b) {
    b.append(check('Horizontal', 'mask', guides), check('Vertical', 'maskV', guides), label('Select colour'), swatches(SWATCH, 'maskColor', guides),
      stepper('Opacity level', 'maskOp', 0.2, 1, 0.1, pct, guides), stepper('Window size', 'maskSize', 1, 6, 1, String, guides),
      label('Controls'), h('p', { text: 'Move the mouse, drag a finger, or press Shift + arrow keys.' }));
    back(b, 'mask', ['mask', 'maskV', 'maskColor', 'maskOp', 'maskSize'], guides);
  },
  page: function (b) {
    function run1() { quiet(applyPage); }
    var q = pick('width', applyWidth);
    b.append(check('Pause animations and video', 'pause', run1), check('Hide images', 'noimg', run1), check('View image description', 'alt', run1), check('Plain text mode', 'reader', function () { applyReader(); refresh(); }),
      label('Text area'), options([[45, 'Small'], [60, 'Medium'], [80, 'Large'], [0, 'Full page']], q[0], q[1]));
    back(b, 'page', ['pause', 'noimg', 'alt', 'reader', 'width'], function () { applyReader(); applyWidth(); quiet(applyPage); refresh(); });
  },
  structure: function (b) {
    var list = h('div', { 'class': 'list' });
    function fill(kind) {
      list.replaceChildren();
      var els = all(kind === 'h' ? 'h1,h2,h3,h4,h5,h6' : kind === 'l' ? 'a[href]' : 'header,nav,main,aside,footer,[role=banner],[role=navigation],[role=main],[role=search],[role=contentinfo]').filter(function (e) { return visible(e) && (kind === 'm' || e.textContent.trim()); });
      els.forEach(function (e) {
        var t = kind === 'm' ? (e.getAttribute('aria-label') ? e.getAttribute('aria-label') + ' ' : '') + '(' + (e.getAttribute('role') || e.tagName.toLowerCase()) + ')' : e.textContent.trim().replace(/\s+/g, ' ').slice(0, 110);
        var x = h('button', { type: 'button', text: t, onclick: function () {
          closePanel(true); e.scrollIntoView({ block: 'start' });
          if (!e.hasAttribute('tabindex') && kind !== 'l') e.setAttribute('tabindex', '-1');
          e.focus({ preventScroll: true });
        } });
        if (kind === 'h') x.style.paddingInlineStart = 6 + (+e.tagName[1] - 1) * 16 + 'px';
        list.append(x);
      });
      if (!els.length) list.append(h('p', { text: 'None on this page.' }));
    }
    var kind = 'h';
    b.append(options([['h', 'Headings'], ['m', 'Landmarks'], ['l', 'Links']], function () { return kind; }, function (k) { kind = k; fill(k); }), list); fill('h');
  },
  translate: function (b) {
    var list = h('div', { 'class': 'list' });
    function fill(q) {
      list.replaceChildren();
      LANGS.map(function (c) { return [c, langName(c), langEn(c)]; }).sort(function (x, y) { return x[2].localeCompare(y[2]); })
        .filter(function (l) { return (l[1] + ' ' + l[2]).toLowerCase().indexOf(q.toLowerCase()) >= 0; })
        .forEach(function (l) { list.append(h('button', { type: 'button', text: l[2] + (l[1] !== l[2] ? ' – ' + l[1] : ''), onclick: function () { translate(l[0], b); } })); });
      if (!list.children.length) list.append(h('p', { text: 'No language matches.' }));
    }
    if (originals.size) b.append(h('button', { type: 'button', 'class': 'go', text: 'Show original', onclick: function () { untranslate(); closePanel(); } }));
    b.append(h('input', { type: 'search', placeholder: 'Search languages', 'aria-label': 'Search languages', oninput: function (e) { fill(e.target.value); } }), list); fill('');
  },
  settings: function (b) {
    var p = pick('place', function () { layout(); placePanel(); }), q = pick('look', applyLook);
    b.append(h('p', { text: 'Change the toolbar colour and button contrast to find what works best for you.' }), label('Toolbar colours'), options([['', 'Dark'], ['light', 'Light'], ['hc-yellow', 'High contrast (yellow)'], ['hc-light', 'High contrast (light)'], ['hc-dark', 'High contrast (dark)']], q[0], q[1]));
    if (!phone.matches) b.append(label('Toolbar position'), options([['top', 'Top'], ['bottom', 'Bottom']], p[0], p[1]));
    back(b, 'settings', ['look'], applyLook);
  },
  info: function (b) {
    b.append(h('p', { text: 'Your choices are saved on this device for this website. Keyboard: Alt + Shift + A opens or closes the toolbar, Esc closes a panel.' }));
    var d = h('dl'); TOOLS.forEach(function (t) { d.append(h('dt', {}, icon(t[0]), t[1]), h('dd', { text: t[4] })); }); b.append(d);
  }
};

/* ---------- toolbar look, floating player, voice control ---------- */
function applyLook() { if (S.look) host.setAttribute('look', S.look); else host.removeAttribute('look'); }
var fx = 40, fy = 160;
function movePlayer(dx, dy) { fx = Math.max(0, Math.min(innerWidth - player.offsetWidth, fx + dx)); fy = Math.max(0, Math.min(innerHeight - player.offsetHeight, fy + dy)); player.style.left = fx + 'px'; player.style.top = fy + 'px'; }
function floatPlayer() {
  player.classList.toggle('float', S.float);
  if (S.float) { player.hidden = !S.open; ui.insertBefore(player, panel); movePlayer(0, 0); }
  else { player.hidden = false; player.style.left = player.style.top = ''; groups[0].after(player); }
  layout(); placePanel();
}
var drag = null;
player.addEventListener('pointerdown', function (e) { if (S.float && e.target === player) { drag = [e.clientX, e.clientY]; player.setPointerCapture(e.pointerId); } });
player.addEventListener('pointermove', function (e) { if (drag) { movePlayer(e.clientX - drag[0], e.clientY - drag[1]); drag = [e.clientX, e.clientY]; } });
player.addEventListener('pointerup', function () { drag = null; });
var rec = null, listening = false;
var WORDNUM = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
function heard(t) {
  t = t.toLowerCase().replace(/[^\p{L}\p{N} -]/gu, '').replace(/color/g, 'colour').trim();
  var m = /\b(?:click|select|press)\s+([a-z0-9 -]+)/.exec(t), n = 0;
  if (m) { n = parseInt(m[1], 10) || WORDNUM.indexOf(m[1].trim()); var tw = /^twenty[ -](\w+)/.exec(m[1]); if (tw) n = 20 + WORDNUM.indexOf(tw[1]); }
  if (n > 0 && TOOLS[n - 1]) { run(TOOLS[n - 1][0]); return; }
  var hit = TOOLS.filter(function (x) { return t.indexOf(x[1].toLowerCase()) >= 0 || t === x[2].toLowerCase() || t === x[0]; }).sort(function (a, c) { return c[1].length - a[1].length; })[0] || (/\b(pause|stop)\b/.test(t) && TOOLS.filter(function (x) { return x[0] === 'play'; })[0]);
  if (hit) run(hit[0]); else tell('Heard \u201c' + t + '\u201d. Say a tool name or number.');
}
function numbers(on) { TOOLS.forEach(function (t, i) { var o = btn[t[0]].querySelector('.num'); if (o) o.remove(); if (on) btn[t[0]].append(h('span', { 'class': 'num', 'aria-hidden': 'true', text: i + 1 })); }); }
function listen(on) {
  var Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  listening = !!(on && Rec); numbers(listening); paint();
  if (rec) { rec.onend = null; try { rec.abort(); } catch (e) {} rec = null; }
  if (!listening) return;
  rec = new Rec(); rec.continuous = true; rec.lang = navigator.language;
  rec.onresult = function (e) { for (var i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) heard(e.results[i][0].transcript); };
  rec.onerror = function (e) { if (e.error === 'no-speech' || e.error === 'aborted') return; listen(false); tell(e.error === 'not-allowed' ? 'Voice control needs permission to use the microphone.' : 'Voice control is not available here.'); };
  rec.onend = function () { if (listening) setTimeout(function () { if (listening && rec) try { rec.start(); } catch (e) {} }, 400); };
  try { rec.start(); } catch (e) { listen(false); }
}

/* ---------- run ---------- */
function paint() {
  TOOLS.forEach(function (t) {
    var b = btn[t[0]], id = t[0];
    if (t[3] === 't') b.setAttribute('aria-pressed', String(!!S[id]));
    if (t[3] === 'p') b.setAttribute('aria-expanded', String(shown === id));
    var set = { font: S.font || S.line || S.letter || S.word, theme: S.theme || S.mono, cursor: S.cursor, ruler: S.ruler, mask: S.mask || S.maskV, voice: listening, page: S.reader || S.width || S.pause || S.noimg || S.alt, bigger: S.size > 0, smaller: S.size < 0, noise: noiseKind, translate: originals.size }[id];
    if (set) b.setAttribute('data-set', ''); else b.removeAttribute('data-set');
  });
  if (btn.play && btn.play.dataset.on !== String(TTS.on)) {
    btn.play.dataset.on = String(TTS.on); btn.play.setAttribute('aria-label', TTS.on ? 'Pause' : 'Play');
    btn.play.replaceChild(icon(TTS.on ? 'pause' : 'play'), btn.play.firstChild); btn.play.querySelector('.l').textContent = TTS.on ? 'Pause' : 'Play';
  }
}
function refresh() { watch.disconnect(); unbold(); applyTheme(); applySize(); applyFocus(); layout(); watch.observe(doc.body, { childList: true, subtree: true }); }
var late, watch = new MutationObserver(function () { clearTimeout(late); late = setTimeout(function () { if (S.size || S.theme || S.open || S.focus) refresh(); if (S.alt || S.noimg || S.pause) quiet(applyPage); }, 350); });
function run(id) {
  var t = TOOLS.filter(function (x) { return x[0] === id; })[0];
  if (!t) return;
  hideTip();
  if (t[3] === 'p') {
    if (!S.open) open(true);
    if (shown === id) { closePanel(); return; }
    if (phone.matches) expand(false);
    var body = showPanel(id, t[1]); PANELS[id](body); placePanel();
    panel.querySelector('.ph button').focus({ preventScroll: true });
    return;
  }
  closePanel(true);
  if (t[3] === 't') {
    S[id] = !S[id];
    if (id === 'focus') { refresh(); tell('Focus text ' + (S.focus ? 'on' : 'off')); }
    else if (S[id] && id === 'dictionary') tell('Dictionary is on. Choose any word.');
    else live.textContent = t[1] + (S[id] ? ' on' : ' off');
    attr('dictionary', S.dictionary); guides();
    if (phone.matches) expand(false);
  }
  else if (id === 'play') play();
  else if (id === 'back') hop(-1); else if (id === 'fwd') hop(1);
  else if (id === 'prev') hop(-1, true); else if (id === 'next') hop(1, true);
  else if (id === 'bigger' || id === 'smaller') { S.size = Math.max(-2, Math.min(8, S.size + (id === 'bigger' ? 1 : -1))); refresh(); tell('Text size ' + Math.round(100 + S.size * 12.5) + '%'); }
  else if (id === 'reset') reset();
  else if (id === 'close') open(false);
  save(); paint();
}
function applyAll() { applyFont(); applyCursor(); applyWidth(); applyReader(); attr('dictionary', S.dictionary); guides(); applyLook(); floatPlayer(); quiet(applyPage); refresh(); paint(); }
function reset() {
  closePanel(true); stop(true); noise(''); listen(false); untranslate(); Object.assign(S, BLANK, { rate: 1, voice: '' }); applyAll(); save(); tell('Everything is back to normal.');
}
function open(on) {
  S.open = on; bar.hidden = !on; launch.hidden = on; launch.setAttribute('aria-expanded', String(on));
  if (!on) { closePanel(true); stop(true); noise(''); listen(false); hideTip(); }
  if (S.float) player.hidden = !on;
  layout(); save();
  if (on) (phone.matches ? more : bar.querySelector('.g .b')).focus({ preventScroll: true }); else launch.focus({ preventScroll: true });
}
addEventListener('keydown', function (e) {
  if (e.altKey && e.shiftKey && e.code === 'KeyA') { e.preventDefault(); open(!S.open); }
  else if (e.key === 'Escape') { if (shown) closePanel(); }
  else if (!S.open) return;
  else if (e.ctrlKey && e.altKey && e.code === 'KeyP') { e.preventDefault(); play(); }
  else if (e.ctrlKey && e.altKey && e.code === 'KeyS') { e.preventDefault(); stop(true); }
  else if (/^Arrow/.test(e.key) && !(e.target.closest && e.target.closest('input,textarea,select,[contenteditable]'))) {
    var dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, dy = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (e.ctrlKey && e.shiftKey && S.float) { e.preventDefault(); movePlayer(dx * 20, dy * 20); }
    else if (e.ctrlKey && TTS.on && dx) { e.preventDefault(); hop(dx); }
    else if (e.shiftKey && !e.ctrlKey && (S.ruler || S.mask || S.maskV)) { e.preventDefault(); py = Math.max(0, Math.min(innerHeight, py + dy * 24)); px = Math.max(0, Math.min(innerWidth, px + dx * 24)); guides(); }
  }
});
var rz, lastW = innerWidth;
addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (innerWidth !== lastW) { lastW = innerWidth; refresh(); } guides(); placePanel(); }, 150); });

function start() {
  place(true);
  popWatch.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
  bar.hidden = !S.open; launch.hidden = S.open;
  applyAll();
  if (TTS.ok) speechSynthesis.getVoices();
}
window.AccessToolbar = { version: '1.1.1', open: function () { open(true); }, close: function () { open(false); }, toggle: function () { open(!S.open); }, run: run, reset: reset };
if (doc.body && doc.readyState !== 'loading') start(); else doc.addEventListener('DOMContentLoaded', start);
})();
