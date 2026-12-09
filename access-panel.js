/*! Access Panel 1.0.0 - compact display preferences for any website or web app.
 *  <script src="/access-panel.js" data-label="Accessibility" data-side="left" defer></script>
 *  One button opens a small panel with: Text size, High contrast, Reading spacing, Reset and Close.
 *  Options (all optional):
 *    data-label       name of the button and panel; default "Accessibility" (e.g. "Display preferences" in a dashboard)
 *    data-side        corner for the button: left | right; default left
 *    data-offset      extra space in px under the button, to keep it clear of a sticky footer or Save bar; default 0
 *    data-color       one dark hex colour for the button and selected options; default #1d3b6f
 *    data-logo        address of a square image to show on the button instead of the accessibility icon
 *    data-show-label  "true" shows the name as text on the button, next to the icon
 *  JavaScript: AccessPanel.open() .close() .toggle() .reset() .get() .set({ size: 0|1|2, contrast: true|false, spacing: true|false })
 *  Event: document receives "accesspanel:change" (detail: { size, contrast, spacing }) after every change.
 *  Settings are kept in this browser only (localStorage). Nothing is sent anywhere.
 *  Reset and every other control change only the display. They never touch form fields or unsaved work.
 *  Use this or access-toolbar.js on a page, not both.
 */
(function () {
'use strict';
if (window.AccessPanel) return;
var me = document.currentScript, ds = (me && me.dataset) || {};
var cfg = Object.assign({ label: 'Accessibility', side: 'left', offset: '0', color: '', logo: '', showLabel: '' }, ds, window.AccessPanelConfig || {});
if (!/^#[0-9a-f]{3,8}$/i.test(cfg.color)) cfg.color = '#1d3b6f';
if (!/^(https:\/\/|\/|\.|[\w-]+[\/.]|data:image\/)/i.test(cfg.logo)) cfg.logo = '';
var side = cfg.side === 'right' ? 'right' : 'left';
var offset = Math.max(0, Math.min(400, parseInt(cfg.offset, 10) || 0));
var showLabel = String(cfg.showLabel) === 'true';
var doc = document, root = doc.documentElement, KEY = 'access-panel-1';
var SIZES = [['Standard', 1], ['Large', 1.25], ['Extra large', 1.5]];
var BLANK = { size: 0, contrast: false, spacing: false };
var S = Object.assign({}, BLANK);
function merge(o) {
  o = o || {};
  if ([0, 1, 2].indexOf(o.size) >= 0) S.size = o.size;
  if (typeof o.contrast === 'boolean') S.contrast = o.contrast;
  if (typeof o.spacing === 'boolean') S.spacing = o.spacing;
}
function load() { try { merge(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {} }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
load();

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
function flag(name, on) { if (on) root.setAttribute('data-acp-' + name, ''); else root.removeAttribute('data-acp-' + name); }
var P = {
  a11y: '<circle cx="12" cy="4.2" r="1.9" fill="currentColor" stroke="none"/><path d="M4.5 8.2c5 1.5 10 1.5 15 0M12 9.3v5M12 14.3l-3 6.4M12 14.3l3 6.4"/>',
  size: '<path d="M2 19 6.5 8l4.5 11M3.6 15.5h5.8"/><path d="M12 19 17 5l5 14M13.8 14.5h6.4"/>',
  contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/>',
  spacing: '<path d="M10 6h11M10 12h11M10 18h11M4 5v14M2 7l2-2 2 2M2 17l2 2 2-2"/>',
  reset: '<path d="M4 4v6h6M4.5 10A8 8 0 1 1 4 13"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>'
};
function icon(n) { var s = h('span', { 'class': 'i', 'aria-hidden': 'true' }); s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false">' + P[n] + '</svg>'; return s; }

/* ---------- styles applied to the page ---------- */
var X = ':not(access-panel)', C = 'html[data-acp-contrast] ';
var pageCss = h('style', { id: 'access-panel-page' });
pageCss.textContent = [
  'html[data-acp-measuring] *{transition:none!important}',
  /* When the browser scrolls to a focused or linked item, stop above the floating button (WCAG 2.4.11).
     Zero specificity, so a site's own scroll-padding wins. */
  ':where(html){scroll-padding-bottom:' + (84 + offset) + 'px}',
  /* Reading spacing: the WCAG 1.4.12 text-spacing values */
  'html[data-acp-spacing] body *' + X + '{line-height:1.8!important;letter-spacing:.12em!important;word-spacing:.16em!important}',
  'html[data-acp-spacing] body :is(p,li,dd,blockquote)' + X + '{margin-bottom:2em!important}',
  /* High contrast: white text on black, yellow links, white borders */
  'html[data-acp-contrast]{color-scheme:dark}',
  'html[data-acp-contrast],' + C + 'body{background:#000!important;color:#fff!important}',
  C + 'body *' + X + '{color:#fff!important;border-color:#fff!important;text-shadow:none!important;-webkit-text-fill-color:currentColor!important}',
  C + 'body *' + X + ':not([data-acp-bg]):not(img):not(video):not(canvas):not(iframe):not(svg):not(svg *){background-color:transparent!important}',
  C + 'body [data-acp-bg]{background-color:#000!important;background-image:none!important}',
  C + 'body *::before,' + C + 'body *::after{background-color:transparent!important;color:inherit!important}',
  C + 'body svg text{fill:#fff!important}',
  C + 'body a[href],' + C + 'body a[href] *{color:#ffe14d!important;text-decoration:underline!important}',
  C + 'body :is(button,input,select,textarea,[role=button],[role=textbox],[role=combobox])' + X + '{border:2px solid #fff!important}',
  C + 'body ::placeholder{color:#d0d0d0!important;-webkit-text-fill-color:#d0d0d0!important;opacity:1!important}',
  C + 'body :focus-visible{outline:3px solid #ffe14d!important;outline-offset:2px!important}',
  /* Chip-style options (a hidden checkbox or radio styled through the element after it): every background is
     black in high contrast, so mark the selected ones in yellow */
  C + 'body :is(input[type=checkbox],input[type=radio]):checked+*' + X + '{outline:3px solid #ffe14d!important;outline-offset:2px!important;color:#ffe14d!important;font-weight:700!important}',
  '@media print{access-panel{display:none!important}}'
].join('\n');

/* ---------- text size: scales text only, so the layout can reflow ---------- */
var sized = new Map();
function restoreSize() {
  sized.forEach(function (v, el) { el.style.setProperty('font-size', v[0], v[1]); el.style.setProperty('line-height', v[2], v[3]); });
  sized.clear();
}
function applySize() {
  restoreSize();
  var k = SIZES[S.size][1];
  if (k === 1 || !doc.body) return;
  root.setAttribute('data-acp-measuring', '');
  try {
    Array.prototype.filter.call(doc.body.querySelectorAll('*'), function (el) {
      if (el === host || el.closest('svg,script,style,noscript,template')) return false;
      if (/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(el.tagName)) return true;
      for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.data.trim()) return true;
      return false;
    }).map(function (el) { var c = getComputedStyle(el); return [el, parseFloat(c.fontSize), parseFloat(c.lineHeight)]; })
      .forEach(function (m) {
        var st = m[0].style;
        sized.set(m[0], [st.getPropertyValue('font-size'), st.getPropertyPriority('font-size'), st.getPropertyValue('line-height'), st.getPropertyPriority('line-height')]);
        if (m[1]) st.setProperty('font-size', (m[1] * k).toFixed(2) + 'px', 'important');
        if (m[1] && m[2] && !S.spacing) st.setProperty('line-height', Math.max(1.05, m[2] / m[1]).toFixed(3), 'important');
      });
  } finally { root.removeAttribute('data-acp-measuring'); }
}

/* ---------- high contrast: marks elements that paint their own background ---------- */
function alpha(c) { if (c === 'transparent') return 0; var m = /^rgba\(.*,\s*([\d.]+)\)$|\/\s*([\d.]+)\)$/.exec(c); return m ? parseFloat(m[1] || m[2]) : 1; }
function applyContrast() {
  flag('contrast', false);
  Array.prototype.forEach.call(doc.querySelectorAll('[data-acp-bg]'), function (el) { el.removeAttribute('data-acp-bg'); });
  if (!S.contrast || !doc.body) return;
  Array.prototype.filter.call(doc.body.querySelectorAll('*'), function (el) {
    if (el === host || /^(IMG|VIDEO|CANVAS|IFRAME)$/.test(el.tagName) || el.closest('svg')) return false;
    var c = getComputedStyle(el); return alpha(c.backgroundColor) >= 0.5 || c.backgroundImage !== 'none';
  }).forEach(function (el) { el.setAttribute('data-acp-bg', ''); });
  flag('contrast', true);
}

function applyPage() {
  flag('spacing', S.spacing);
  applyContrast();
  applySize();
  host.setAttribute('size', S.size);
}

/* ---------- the button and panel ---------- */
var host = doc.createElement('access-panel');
var sh = host.attachShadow({ mode: 'open' });
host.style.setProperty('--c', cfg.color);
host.style.setProperty('--off', offset + 'px');
sh.append(h('style', { text: [
  ':host{all:initial!important}',
  ':host{display:block!important;position:fixed!important;top:0!important;left:0!important;width:0!important;height:0!important;overflow:visible!important;z-index:2147483000!important}',
  '*{box-sizing:border-box}',
  '[hidden]{display:none!important}',
  '.f{font:16px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#0b0c0c;letter-spacing:normal;word-spacing:normal;text-align:start}',
  ':host([size="1"]) .f{font-size:18px}:host([size="2"]) .f{font-size:20px}',
  'button{font:inherit;color:inherit;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}',
  'button:focus-visible{outline:3px solid #ffdd00;outline-offset:0;box-shadow:0 0 0 6px #0b0c0c;position:relative;z-index:1}',
  '.i{display:block;line-height:0;flex:none}.i svg{width:1.4em;height:1.4em}',
  '.launch{position:fixed;bottom:calc(16px + var(--off) + env(safe-area-inset-bottom,0px));min-width:52px;height:52px;border:2px solid #fff;border-radius:26px;background:var(--c);color:#fff;display:flex;align-items:center;justify-content:center;gap:8px;padding:0 9px;box-shadow:0 2px 8px rgba(0,0,0,.35);font-weight:600;font-size:16px}',
  '.launch.left{left:calc(16px + env(safe-area-inset-left,0px))}.launch.right{right:calc(16px + env(safe-area-inset-right,0px))}',
  '.launch.text{padding:0 18px 0 12px}',
  '.launch .i svg{width:30px;height:30px}.launch img{width:34px;height:34px;object-fit:contain;border-radius:50%}',
  '.launch[data-set]::after{content:"";position:absolute;top:-3px;' + (side === 'left' ? 'right' : 'left') + ':-3px;width:14px;height:14px;border-radius:50%;background:#ffdd00;border:2px solid #0b0c0c}',
  '.panel{position:fixed;bottom:calc(80px + var(--off) + env(safe-area-inset-bottom,0px));width:min(22em,calc(100vw - 24px));max-height:calc(100vh - 100px - var(--off));overflow:auto;overscroll-behavior:contain;background:#fff;border:2px solid #0b0c0c;border-radius:10px;box-shadow:0 8px 28px rgba(0,0,0,.3);padding:16px}',
  '.panel.left{left:calc(12px + env(safe-area-inset-left,0px))}.panel.right{right:calc(12px + env(safe-area-inset-right,0px))}',
  'h2{font-size:1.2em;line-height:1.25;margin:0 0 14px}',
  '.lab{display:flex;align-items:center;gap:8px;font-weight:700;margin:0 0 8px}',
  '.sizes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:0 0 14px}',
  '.sizes button{min-height:3.4em;border:2px solid #505a5f;border-radius:6px;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:4px 2px;line-height:1.1;text-align:center}',
  '.sizes .a{font-weight:700;line-height:1}.sizes .t{font-size:.8em}',
  '.sizes button[aria-pressed=true]{background:var(--c);border-color:var(--c);color:#fff;font-weight:700;box-shadow:inset 0 0 0 2px #fff}',
  '.row{display:flex;align-items:center;gap:10px;width:100%;min-height:3.2em;margin:0 0 8px;padding:6px 10px;border:2px solid #505a5f;border-radius:6px;background:#fff;text-align:start}',
  '.row .n{flex:1;font-weight:600}',
  '.st{display:inline-flex;align-items:center;gap:6px;font-size:.85em;font-weight:700;min-width:4.2em;justify-content:flex-end}',
  '.sw{position:relative;width:42px;height:24px;border-radius:12px;border:2px solid #505a5f;background:#fff;flex:none}',
  '.sw::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#505a5f}',
  '.row[aria-checked=true]{border-color:var(--c)}',
  '.row[aria-checked=true] .sw{background:var(--c);border-color:var(--c)}.row[aria-checked=true] .sw::after{left:20px;background:#fff}',
  '.acts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}',
  '.acts button{min-height:3em;border:2px solid #0b0c0c;border-radius:1.5em;background:#fff;font-weight:600;display:flex;align-items:center;justify-content:center;gap:6px;padding:4px 10px}',
  '.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}',
  '@media(max-width:600px){.panel.left,.panel.right{left:8px;right:8px;width:auto;max-height:calc(100vh - 96px - var(--off))}}',
  '@media(forced-colors:active){.launch,.sizes button,.row,.acts button,.panel{border-color:ButtonText}.sizes button[aria-pressed=true]{outline:3px solid Highlight;outline-offset:-6px}.sw::after{background:ButtonText}.row[aria-checked=true] .sw::after{background:Highlight}}'
].join('\n') }));

var ui = h('div', { 'class': 'f' });
var launch = h('button', { type: 'button', 'class': 'launch ' + side + (showLabel ? ' text' : ''), 'aria-expanded': 'false', 'aria-controls': 'acp-panel', 'aria-label': showLabel ? null : cfg.label, onclick: function () { toggle(); } },
  cfg.logo ? h('img', { src: cfg.logo, alt: '' }) : icon('a11y'), showLabel ? h('span', { text: cfg.label }) : null);
var panel = h('div', { 'class': 'panel ' + side, id: 'acp-panel', role: 'dialog', 'aria-labelledby': 'acp-title', hidden: '' });
var live = h('div', { 'class': 'sr', role: 'status' });

var sizeBtns = SIZES.map(function (s, i) {
  return h('button', { type: 'button', 'aria-pressed': 'false', onclick: function () { S.size = i; commit(); } },
    h('span', { 'class': 'a', 'aria-hidden': 'true', text: 'A', style: 'font-size:' + (1 + i * 0.3) + 'em' }), h('span', { 'class': 't', text: s[0] }));
});
function switchRow(id, name) {
  var st = h('span', { 'class': 'st', 'aria-hidden': 'true' }, h('span', { 'class': 'v', text: 'Off' }), h('span', { 'class': 'sw' }));
  return h('button', { type: 'button', role: 'switch', 'aria-checked': 'false', 'class': 'row', onclick: function () { S[id] = !S[id]; commit(); } }, icon(id), h('span', { 'class': 'n', text: name }), st);
}
var contrastRow = switchRow('contrast', 'High contrast');
var spacingRow = switchRow('spacing', 'Reading spacing');
var resetBtn = h('button', { type: 'button', onclick: function () { S = Object.assign({}, BLANK); commit(); say('Display settings reset to standard.'); } }, icon('reset'), h('span', { text: 'Reset' }));
var closeBtn = h('button', { type: 'button', onclick: function () { close(true); } }, icon('close'), h('span', { text: 'Close' }));

panel.append(
  h('h2', { id: 'acp-title', text: cfg.label }),
  h('div', { role: 'group', 'aria-labelledby': 'acp-size' }, h('p', { 'class': 'lab', id: 'acp-size', 'aria-hidden': 'true' }, icon('size'), 'Text size'), h('div', { 'class': 'sizes' }, sizeBtns[0], sizeBtns[1], sizeBtns[2])),
  contrastRow, spacingRow,
  h('div', { 'class': 'acts' }, resetBtn, closeBtn)
);
ui.append(launch, panel, live);
sh.append(ui);

function sync() {
  sizeBtns.forEach(function (b, i) { b.setAttribute('aria-pressed', String(S.size === i)); });
  [[contrastRow, S.contrast], [spacingRow, S.spacing]].forEach(function (r) { r[0].setAttribute('aria-checked', String(r[1])); r[0].querySelector('.v').textContent = r[1] ? 'On' : 'Off'; });
  if (S.size || S.contrast || S.spacing) launch.setAttribute('data-set', ''); else launch.removeAttribute('data-set');
}
var sayTimer;
function say(t) { live.textContent = ''; clearTimeout(sayTimer); sayTimer = setTimeout(function () { live.textContent = t; }, 60); }
function commit(quiet) {
  if (!quiet) save();
  applyPage(); sync();
  doc.dispatchEvent(new CustomEvent('accesspanel:change', { detail: Object.assign({}, S) }));
}
function isOpen() { return !panel.hidden; }
function open() {
  panel.hidden = false; launch.setAttribute('aria-expanded', 'true');
  sizeBtns[S.size].focus();
}
function close(returnFocus) {
  if (!isOpen()) return;
  panel.hidden = true; launch.setAttribute('aria-expanded', 'false');
  if (returnFocus) launch.focus();
}
function toggle() { if (isOpen()) close(true); else open(); }

ui.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) { e.preventDefault(); close(true); } });
panel.addEventListener('focusout', function (e) { if (e.relatedTarget && !sh.contains(e.relatedTarget)) close(false); });
doc.addEventListener('pointerdown', function (e) { if (isOpen() && e.composedPath().indexOf(host) < 0) close(false); }, true);
/* Keep the focused item clear of the floating button (WCAG 2.4.11). scroll-padding covers most cases, but a
   visually hidden checkbox inside a styled chip is only 1px, so the browser scrolls that into view and the chip
   itself can end under the button. Measure what is actually seen and nudge the page up if it touches the button. */
function seenBox(el) {
  var r = el.getBoundingClientRect();
  if (r.width > 4 && r.height > 4) return r;
  var vis = (el.labels && el.labels[0]) || el.nextElementSibling || el.parentElement;
  return vis ? vis.getBoundingClientRect() : r;
}
doc.addEventListener('focusin', function (e) {
  var el = e.target;
  if (!el || el === host || !el.getBoundingClientRect) return;
  requestAnimationFrame(function () {
    if (doc.activeElement !== el) return;
    var r = seenBox(el), b = launch.getBoundingClientRect(), gap = 12;
    var across = r.left < b.right + gap && r.right > b.left - gap;
    var under = r.bottom > b.top - gap && r.top < b.bottom;
    var room = b.top - gap - r.height;            /* only when the item fits above the button */
    if (across && under && room > 0) window.scrollBy({ top: r.bottom - (b.top - gap), behavior: 'instant' });
  });
}, true);
addEventListener('storage', function (e) { if (e.key === KEY) { S = Object.assign({}, BLANK); load(); commit(true); } });

/* Re-apply when the page adds or replaces content, e.g. a new step in a web app. */
var late, watch = new MutationObserver(function () {
  if (!host.isConnected) doc.body.append(host);
  if (!S.size && !S.contrast) return;
  clearTimeout(late); late = setTimeout(applyPage, 300);
});

function start() {
  (doc.head || root).append(pageCss);
  doc.body.append(host);
  commit(true);
  watch.observe(doc.body, { childList: true, subtree: true });
}
if (doc.body) start(); else doc.addEventListener('DOMContentLoaded', start);

window.AccessPanel = {
  open: open,
  close: function () { close(true); },
  toggle: toggle,
  reset: function () { S = Object.assign({}, BLANK); commit(); },
  get: function () { return Object.assign({}, S); },
  set: function (o) { merge(o); commit(); }
};
})();
