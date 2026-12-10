/* Personal link: REVE Office (Residents › Resident link) opens this site as
   …/resident/#k=CODE. The code carries the resident's first name, unit, floor
   and the unit's outline on the site map, lightly scrambled with RES_LINK_KEY
   (the same key as in REVE Office). Nothing personal is stored in this repo,
   and browsers never send the part after # to the server. It's kept on this
   device so it stays while moving between tabs; "Not you?" clears it. */
const ME_ = (function () {
'use strict';
const RES_LINK_KEY = 'reve-resident-v1', STORE = 'reve-resident-me';
function decode(code) {
  try {
    const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/')), key = new TextEncoder().encode(RES_LINK_KEY);
    const bytes = Uint8Array.from(bin, (c, i) => c.charCodeAt(0) ^ key[i % key.length]);
    const o = JSON.parse(new TextDecoder().decode(bytes));
    if (!o || o.v !== 1) return null;
    const str = (v, n) => v == null ? '' : String(v).slice(0, n || 60);
    return { n: str(o.n, 40), u: str(o.u, 8), f: +o.f || 0, p: Array.isArray(o.p) ? o.p.filter(q => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite)) : null,
      a: str(o.a), mb: str(o.mb, 10), sq: str(o.sq, 10), fp: str(o.fp, 12), bb: str(o.bb, 12), vw: str(o.vw, 30), bl: str(o.bl, 20),
      im: /^[A-Za-z0-9-]{1,40}$/.test(o.im || '') ? o.im : '', mi: /^\d{4}-\d{2}-\d{2}$/.test(o.mi || '') ? o.mi : '',
      at: /^\d{4}-\d{2}-\d{2}$/.test(o.at || '') ? o.at : '', rq: Array.isArray(o.rq) ? o.rq.filter(x => ['lease', 'ins', 'pay'].includes(x)) : [] };
  } catch (e) { return null; }
}
// The code lives only in this tab's address (#page&k=CODE): each tab keeps
// its own resident through refreshes, and the address bar is the shareable
// link. Nothing is saved on the device, so the plain site (…/resident/ or
// #home) never shows anyone's name. (Removes the copy older versions saved.)
try { localStorage.removeItem(STORE); } catch (e) {}
let me = null, code = '';
const m = location.hash.match(/[#&]k=([A-Za-z0-9_-]+)/);
if (m && (me = decode(m[1]))) code = m[1];
const tabOf = h => { const t = String(h || '').replace(/^#/, '').split('&')[0]; return /^k=/.test(t) ? '' : t; };
function keep() { if (code && !/[#&]k=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search + '#' + (tabOf(location.hash) || 'home') + '&k=' + code); }
if (code) keep();
else if (m) history.replaceState(null, '', location.pathname + location.search + '#home');
function clear() { code = ''; location.replace(location.pathname + location.search + '#home'); location.reload(); }
// A short id for this link (not the name), for the resident's own
// checkmarks on this device.
let h = 2166136261; for (const c of code) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
return me ? Object.assign(me, { clear, keep, tabOf, key: (h >>> 0).toString(36) }) : { tabOf, keep() {}, none: true };
})();
const ME = ME_.none ? null : ME_;
const tabOf = ME_.tabOf;

/* Door Access tab: the Door Devices map, read live from the Door Devices site
   (reveboulder.github.io/doordevices — data.json, photos.json and photos/), so
   updates there show here too. Adapted from that site's site.js. */
const DoorMap = (function () {
'use strict';
const BASE = window.DOOR_BASE || '../doordevices/';
const abs = src => /^(https?:)?\/\//.test(src) || src.startsWith('/') ? src : BASE + src;
const VIEWS = [{ kind: 'wide', label: 'Wide' }, { kind: '', label: 'Standard' }, { kind: 'device', label: 'Device' }];
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const kindKey = k => k || 'std';
let DATA = null, EXTRA = {}, level = '1', query = '', byId = {}, lvName = {};

/* ---------- data ---------- */
function photosOf(d) {
  const ov = EXTRA[d.id] || {};
  return VIEWS.map(v => {
    const o = ov[kindKey(v.kind)];
    if (o && o.removed) return null;
    if (o && o.src) return { kind: v.kind, label: v.label, src: abs(o.src), w: o.w, h: o.h };
    const p = (d.photos || []).find(x => (x.kind || '') === v.kind);
    return p ? Object.assign({}, p, { label: v.label, src: abs(p.src) }) : null;
  }).filter(Boolean);
}
async function load() {
  const [data, extra] = await Promise.all([
    fetch(BASE + 'data.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.json()),
    fetch(BASE + 'photos.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : {}).catch(() => ({}))
  ]);
  DATA = data; EXTRA = extra || {};
  const st = document.createElement('style'); st.textContent = DATA.mapCss || ''; document.head.appendChild(st);
  byId = Object.fromEntries(DATA.devices.map(d => [d.id, d]));
  lvName = Object.fromEntries(DATA.levels.map(l => [l.id, l.name]));
  level = myLevel() || DATA.levels[0].id;
  $('upd').textContent = DATA.updated;
  render();
}

/* ---------- your home (personal link) ---------- */
const ORD = ['', '1st', '2nd', '3rd', '4th'];
// Floors 1 and 2 are on the map; a 3rd/4th-floor home is shown on the 2nd
// floor (the same footprint), labelled with its own floor.
function myLevel() {
  if (!ME || !ME.u || !DATA) return '';
  const has = id => DATA.levels.some(l => l.id === id);
  if (ME.f === 1 && has('1')) return '1';
  if (ME.f >= 2 && has('2')) return '2';
  const l = DATA.levels.find(l => l.svg.includes('data-unit="' + ME.u + '"'));
  return l ? l.id : '';
}
function markMine() {
  if (!ME || !ME.u || level !== myLevel()) return;
  const svg = $('map').querySelector('svg'); if (!svg) return;
  const g = svg.querySelector('[data-unit="' + CSS.escape(ME.u) + '"]');
  const onMap = g && (ME.f === 0 || ME.f === +level);
  let pts = null;
  if (onMap) {
    g.classList.add('my-unit');
    const pg = g.querySelector('polygon');
    if (pg) pts = pg.getAttribute('points').trim().split(/\s+/).map(q => q.split(',').map(Number));
  } else if (ME.p && ME.p.length > 2) {
    pts = ME.p;
    svg.insertAdjacentHTML('beforeend', '<g class="my-unit my-unit-ov"><polygon points="' + pts.map(q => q.join(',')).join(' ') + '"></polygon></g>');
  }
  if (!pts) return;
  const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, top = Math.min(...ys);
  const label = 'Your home' + (onMap ? '' : ' · Apt ' + ME.u + (ORD[ME.f] ? ' (' + ORD[ME.f] + ' floor)' : ''));
  const w = label.length * 6.6 + 16, y = Math.max(160, top - 30);
  svg.insertAdjacentHTML('beforeend', '<g class="my-tag" aria-hidden="true"><rect x="' + (cx - w / 2) + '" y="' + y + '" width="' + w + '" height="20" rx="10"></rect><path d="M' + (cx - 5) + ',' + (y + 20) + ' L' + cx + ',' + (y + 26) + ' L' + (cx + 5) + ',' + (y + 20) + 'Z"></path><text x="' + cx + '" y="' + (y + 14) + '">' + esc(label) + '</text></g>');
}

/* ---------- map, list, search ---------- */
const matches = d => !!query && d.name.toLowerCase().includes(query);
const shortName = l => l.id === '1' ? '1' : l.id === '2' ? '2' : l.id;
function render() {
  $('floors').innerHTML = '<span class="floors-lbl">Floor</span>' + DATA.levels.map(l => '<button type="button" class="fl' + (l.id === level ? ' active' : '') + '" data-lv="' + l.id + '" title="' + esc(l.name) + '" aria-label="' + esc(l.name) + '" aria-pressed="' + (l.id === level) + '">' + esc(shortName(l)) + '</button>').join('');
  const L = DATA.levels.find(l => l.id === level);
  $('map').innerHTML = '<svg viewBox="20 150 1120 760" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(L.name) + '">' + L.svg + '</svg>';
  $('map').querySelectorAll('[data-door]').forEach(g => {
    const d = byId[g.dataset.door]; if (!d) return;
    g.classList.toggle('has-photo', photosOf(d).length > 0);
    if (query) g.classList.add(matches(d) ? 'match' : 'dim');
    g.insertAdjacentHTML('beforeend', '<title>' + esc(d.name) + '</title>');
  });
  markMine();
  if ($('mapStage').classList.contains('fit')) fitSize();
  const hits = DATA.devices.filter(matches);
  $('note').innerHTML = query ? hits.length + ' match' + (hits.length === 1 ? '' : 'es') + DATA.levels.filter(l => l.id !== level && hits.some(d => d.level === l.id)).map(l => ' · <button type="button" class="chip" data-lv="' + l.id + '">' + hits.filter(d => d.level === l.id).length + ' on ' + esc(l.name) + '</button>').join('') : '';
  $('list').innerHTML = DATA.groups.map(g => {
    const items = DATA.devices.filter(d => d.group === g.id && (!query || matches(d)));
    if (!items.length) return '';
    return '<div class="grp">' + esc(g.label) + '</div>' + items.map(d => '<button type="button" class="item' + (matches(d) ? ' match' : '') + '" data-dev="' + esc(d.id) + '">' + esc(d.name) + (d.level !== level ? ' <span class="lvl">' + esc(lvName[d.level]) + '</span>' : '') + (photosOf(d).length ? '<span class="cam" aria-label="Has photos">📷</span>' : '') + '</button>').join('');
  }).join('') || '<div class="na">No devices match.</div>';
}
// Center: fit the whole floor on screen and scroll it into view.
function fitSize() {
  const svg = $('map').querySelector('svg'); if (!svg) return;
  const availH = window.innerHeight - 24 - 18, availW = $('map').clientWidth - 18;
  svg.style.width = Math.max(220, Math.min(availW, availH * 1120 / 760)) + 'px';
}
function fit() {
  $('mapStage').classList.add('fit'); fitSize();
  $('map').scrollLeft = 0;
  const r = $('mapStage').getBoundingClientRect();
  window.scrollTo({ top: Math.max(0, window.scrollY + r.top - Math.max(12, (window.innerHeight - r.height) / 2)), behavior: 'smooth' });
}
addEventListener('resize', () => { if ($('mapStage').classList.contains('fit')) fitSize(); layout(); });

$('tab-door').addEventListener('click', e => {
  const lv = e.target.closest('[data-lv]'); if (lv) { level = lv.dataset.lv; render(); return; }
  const dot = e.target.closest('[data-door]'); if (dot) { openView(dot.dataset.door); return; }
  const it = e.target.closest('[data-dev]'); if (it) { const d = byId[it.dataset.dev]; if (d.level !== level) { level = d.level; render(); } openView(d.id); return; }
  const ch = e.target.closest('[data-stage]'); if (ch && V) { goTo(+ch.dataset.stage); return; }
  if (e.target.closest('[data-replay]') && V) { replay(); return; }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeView(); }
  const dot = e.target.closest && e.target.closest('[data-door]');
  if (dot && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openView(dot.dataset.door); }
});
$('q').addEventListener('input', e => { query = e.target.value.trim().toLowerCase(); render(); });
$('centerBtn').addEventListener('click', fit);
$('vClose').onclick = () => closeView();
$('view').addEventListener('click', e => { if (e.target.id === 'view') closeView(); });

/* ---------- photo viewer: Wide -> Standard -> Device zoom ---------- */
let V = null, vtoken = 0, openId = null;
const fitBox = (w, h, W, H) => { const s = Math.min(W / w, H / h); return { x: (W - w * s) / 2, y: (H - h * s) / 2, w: w * s, h: h * s }; };
function box(d, A, B) {
  const s = (d.zoom || {})[kindKey(A.kind) + '>' + kindKey(B.kind)];
  const custom = EXTRA[d.id] && (EXTRA[d.id][kindKey(A.kind)] || EXTRA[d.id][kindKey(B.kind)]);
  if (s && !custom) return { x: s[0], y: s[1], w: s[2], h: s[3] };
  const aspect = (B.w / B.h) / (A.w / A.h); let w = 0.45, h = w / aspect; if (h > 0.9) { h = 0.9; w = h * aspect; }
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}
function layout() {
  if (!V) return;
  const body = $('vBody'), ref = V.st.find(s => s.kind === '') || V.st[V.st.length - 1];
  const W = body.clientWidth - 28, H = Math.max(220, Math.min(W * ref.h / ref.w, innerHeight - 190));
  const stage = body.querySelector('.stage'); if (!stage) return;
  stage.style.width = W + 'px'; stage.style.height = H + 'px';
  V.st.forEach((s, i) => { s.r = fitBox(s.w, s.h, W, H); Object.assign(s.el.style, { left: s.r.x + 'px', top: s.r.y + 'px', width: s.r.w + 'px', height: s.r.h + 'px', transform: 'none', opacity: i === V.cur ? 1 : 0 }); s.el.getAnimations().forEach(a => a.cancel()); });
  chips();
}
function chips() {
  $('vChips').innerHTML = V && V.st.length > 1 ? V.st.map((s, i) => '<button type="button" class="chip' + (i === V.cur ? ' active' : '') + '" data-stage="' + i + '">' + esc(s.label) + '</button>').join('') + '<button type="button" class="chip" data-replay="1">↻ Replay</button>' : '';
}
async function step(from, to) {
  const v = V, A = v.st[from], B = v.st[to], fwd = to > from, outer = fwd ? A : B, inner = fwd ? B : A, bx = box(v.d, outer, inner);
  const s = inner.r.w / (bx.w * outer.r.w), tx = inner.r.x - outer.r.x - s * bx.x * outer.r.w, ty = inner.r.y - outer.r.y - s * bx.y * outer.r.h;
  const t = 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')';
  const quick = matchMedia('(prefers-reduced-motion: reduce)').matches, zm = quick ? 1 : 1400, fd = quick ? 1 : 520;
  outer.el.style.transformOrigin = '0 0'; outer.el.style.opacity = 1;
  let z, f;
  if (fwd) { z = outer.el.animate([{ transform: 'none' }, { transform: t }], { duration: zm, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' }); f = inner.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: fd, delay: Math.max(0, zm - fd * .8), easing: 'ease-out', fill: 'forwards' }); }
  else { f = inner.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fd, easing: 'ease-in', fill: 'forwards' }); z = outer.el.animate([{ transform: t }, { transform: 'none' }], { duration: zm, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' }); }
  await Promise.all([z.finished, f.finished]).catch(() => {});
  if (V !== v) return;   // closed or switched while animating
  v.cur = to; v.st.forEach((x, i) => { x.el.getAnimations().forEach(a => a.cancel()); x.el.style.transform = 'none'; x.el.style.opacity = i === to ? 1 : 0; });
  chips();
}
async function goTo(target, tk) {
  if (!V || V.busy) return; V.busy = true; const my = tk || vtoken;
  try { while (V && V.cur !== target && my === vtoken) { await step(V.cur, V.cur + (target > V.cur ? 1 : -1)); if (V && V.cur !== target) await new Promise(r => setTimeout(r, 350)); } } finally { if (V) V.busy = false; }
}
async function replay() { if (!V || V.busy) return; const last = V.st.length - 1; await goTo(0); setTimeout(() => goTo(last), 300); }
function openView(id) {
  const d = byId[id]; if (!d) return;
  openId = id;
  const g = DATA.groups.find(x => x.id === d.group);
  $('vName').textContent = d.name;
  $('vWhere').textContent = g && g.label.indexOf(lvName[d.level]) >= 0 ? g.label : (g ? g.label + ' · ' : '') + lvName[d.level];
  $('view').classList.add('open'); $('view').setAttribute('aria-hidden', 'false');
  const my = ++vtoken; V = null; $('vChips').innerHTML = '';
  const photos = photosOf(d);
  if (!photos.length) { $('vBody').innerHTML = '<div class="na">No photo for this device yet. Its location is shown on the map.</div>'; return; }
  $('vBody').innerHTML = '<div class="stage"></div>';
  const stage = $('vBody').querySelector('.stage');
  const st = photos.map(p => Object.assign({}, p));
  let left = st.length;
  st.forEach(s => { s.el = new Image(); s.el.alt = d.name + ' — ' + s.label; s.el.onload = s.el.onerror = () => { if (--left === 0 && my === vtoken) start(); }; s.el.src = s.src; stage.appendChild(s.el); });
  function start() { V = { d, st, cur: 0, busy: false }; layout(); setTimeout(() => goTo(st.length - 1, my), 500); }
}
function closeView() { vtoken++; V = null; openId = null; $('view').classList.remove('open'); $('view').setAttribute('aria-hidden', 'true'); }

let started = false;
function start() {
  if (started) return; started = true;
  load().catch(err => { started = false; $('map').innerHTML = '<div class="na">The map couldn\'t load (' + esc(err.message || err) + '). Refresh to try again.</div>'; });
}
return { start, close: closeView };
})();

/* REVE Boulder — Resident Guide: tabs (shareable #links), print, copy codes. */
(function () {
'use strict';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const tabs = [...document.querySelectorAll('.tab')];
const ids = tabs.map(t => t.id.replace(/^tab-/, ''));
function show(id, focus) {
  if (!ids.includes(id)) id = 'home';
  tabs.forEach(t => t.classList.toggle('on', t.id === 'tab-' + id));
  document.querySelectorAll('.tab-btn').forEach(b => { if (b.dataset.tab === id) { b.setAttribute('aria-current', 'page'); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } else b.removeAttribute('aria-current'); });
  document.body.classList.toggle('on-home', id === 'home');
  const t = document.getElementById('tab-' + id);
  document.title = (t.dataset.title ? t.dataset.title + ' — ' : '') + 'REVE Boulder Resident Guide';
  if (id === 'door' && typeof DoorMap !== 'undefined') DoorMap.start();
  if (id !== 'door' && typeof DoorMap !== 'undefined') DoorMap.close();
  if (focus) window.scrollTo({ top: 0 });
}
// Print the PDF itself: load it in a hidden frame and open the print dialog;
// where the browser won't print a PDF from a frame (some phones), open it.
function printDoc(src) {
  let f = document.getElementById('printFrame');
  if (f) f.remove();
  f = document.createElement('iframe');
  f.id = 'printFrame'; f.title = 'Print'; f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;';
  const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  if (mobile) { window.open(src, '_blank', 'noopener'); return; }
  f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (x) { window.open(src, '_blank', 'noopener'); } };
  f.src = src;
  document.body.appendChild(f);
}
window.addEventListener('hashchange', () => { ME_.keep(); show(tabOf(location.hash), true); });
document.addEventListener('click', e => {
  const cp = e.target.closest('[data-copy]');
  if (cp) {
    const v = cp.dataset.copy, done = () => { const o = cp.textContent; cp.textContent = 'Copied'; setTimeout(() => { cp.textContent = o; }, 1400); };
    if (navigator.clipboard) navigator.clipboard.writeText(v).then(done, () => {}); else done();
    return;
  }
  const pd = e.target.closest('[data-print-doc]');
  if (pd) { printDoc(pd.dataset.printDoc); return; }

});
// Personal link: "Hello, NAME", their address and mailbox, move-in
// requirements still open, My Apartment, and where their home is.
const FLOOR_PLAN_BASE = window.FLOOR_PLAN_BASE || 'floorplans/';
const fmtDate = iso => { const d = new Date(iso + 'T00:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }); };
const fullAddress = () => ME && ME.a ? ME.a + (ME.u ? ', Apt ' + ME.u : '') + ', Boulder, CO 80301' : '';
function todayIso() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
const REQS = {
  lease: { t: 'Sign your lease', d: 'Your lease is sent by email from Blue Moon. All parties sign and return it before move-in.' },
  ins: { t: 'Proof of renter\u2019s insurance', d: 'At least $100,000 personal liability, with R\u00caVE Boulder listed as \u201cAdditional Interest\u201d (PO Box 115009, Carrollton, TX 75011). Send the proof to the leasing office.',
    links: () => [['Email the leasing office', 'mailto:reve@northcoastliving.com?subject=' + encodeURIComponent('Renter\u2019s insurance' + (ME.u ? ' - Apt ' + ME.u : ''))], ['Get a policy (RealCoverage)', 'https://www.realcoverage.com/', true]] },
  pay: { t: 'Pay your move-in balance', d: 'Pay online with Bilt, or bring a cashier\u2019s check or money order to the office.', links: () => [['Go to Payments', '#payments']] }
};
/* Move-in requirements. The link says which were still open on the day it
   was made (ME.rq; ME.at = that day). The resident checks off the rest
   themselves (saved on their device only), since the link never changes.
   All three done: a small "complete" card that opens when tapped. After
   the move-in date: gone. */
const REQ_KEYS = ['lease', 'ins', 'pay'], REQ_STORE = 'reve-req-';
let reqOpen = null;
function reqMine() { try { return JSON.parse(localStorage.getItem(REQ_STORE + ME.key) || '{}') || {}; } catch (e) { return {}; } }
function reqSave(v) { try { localStorage.setItem(REQ_STORE + ME.key, JSON.stringify(v)); } catch (e) {} }
function renderRequirements() {
  const box = document.getElementById('reqFlag');
  if (!box || !ME || !ME.at) return;
  if (ME.mi && todayIso() > ME.mi) { box.hidden = true; box.innerHTML = ''; return; }   // only before move-in
  const mine = reqMine(), office = k => !ME.rq.includes(k), done = k => office(k) || !!mine[k];
  const left = REQ_KEYS.filter(k => !done(k)), allDone = !left.length;
  if (reqOpen === null) reqOpen = !allDone;
  box.hidden = false;
  box.classList.toggle('complete', allDone);
  box.classList.toggle('collapsed', !reqOpen);
  const when = ME.mi ? ' (' + esc(fmtDate(ME.mi)) + ')' : '';
  if (!reqOpen) {
    box.innerHTML = '<button type="button" class="req-mini" data-req-toggle aria-expanded="false"><svg class="i"><use href="#i-check"/></svg><span><b>Move-in requirements complete</b>' + when + '</span><span class="req-show">Show</span></button>';
    return;
  }
  box.innerHTML = '<div class="req-head"><svg class="i"><use href="#' + (allDone ? 'i-check' : 'i-sos') + '"/></svg><span>' + (allDone ? '<b>Move-in requirements complete' + when + '</b>'
      : '<b>Requirements before move-in' + when + ':</b> ' + left.map(k => esc(REQS[k].t)).join(' &middot; ')) + '</span>'
      + (allDone ? '<button type="button" class="req-hide" data-req-toggle aria-expanded="true">Hide</button>' : '') + '</div>'
    + '<ul class="req-list">' + REQ_KEYS.map(k => { const r = REQS[k], L = !done(k) && r.links ? r.links() : [];
      return '<li class="' + (done(k) ? 'done' : '') + '"><label class="req-check"><input type="checkbox" data-req="' + k + '"' + (done(k) ? ' checked' : '') + (office(k) ? ' disabled' : '') + '><b>' + esc(r.t) + '</b></label>'
        + '<span class="req-d">' + (office(k) ? 'Confirmed by the leasing office.' : esc(r.d)) + '</span>'
        + (L.length ? '<span class="req-links">' + L.map(([t, h, ext]) => '<a class="btn small" href="' + esc(h) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' + esc(t) + (ext ? ' <svg class="i"><use href="#i-ext"/></svg>' : ' &rarr;') + '</a>').join('') + '</span>' : '') + '</li>'; }).join('') + '</ul>'
    + '<p class="req-asof">' + (allDone ? 'All set for move-in.' : 'Check off each item when it&rsquo;s done (saved on this device).') + ' Status from the leasing office as of ' + esc(fmtDate(ME.at)) + '.</p>';
}
document.addEventListener('change', e => {
  const cb = e.target.closest('#reqFlag [data-req]');
  if (!cb || !ME) return;
  const mine = reqMine(); mine[cb.dataset.req] = cb.checked; reqSave(mine);
  const allDone = REQ_KEYS.every(k => !ME.rq.includes(k) || mine[k]);
  if (allDone) reqOpen = false;
  renderRequirements();
});
document.addEventListener('click', e => {
  if (!e.target.closest('#reqFlag [data-req-toggle]')) return;
  reqOpen = !reqOpen; renderRequirements();
});
function renderApartment() {
  const box = document.getElementById('aptBody');
  if (!box || !ME || !ME.u) return;
  const ord = ['', '1st', '2nd', '3rd', '4th'][ME.f] || '';
  const rows = [['Address', fullAddress()], ['Mailbox', ME.mb ? '#' + ME.mb : ''], ['Floor plan', ME.fp], ['Bed / Bath', ME.bb ? ME.bb.replace(/\s*\/\s*/, ' bed / ') + ' bath' : ''], ['Size', ME.sq ? Number(ME.sq).toLocaleString('en-US') + ' sq ft' : ''], ['Floor', [ord && ord + ' floor', ME.bl].filter(Boolean).join(' \u00b7 ')], ['View', ME.vw], ['Move-in', ME.mi ? fmtDate(ME.mi) : '']].filter(r => r[1]);
  const img = ME.im ? FLOOR_PLAN_BASE + encodeURIComponent(ME.im) + '.jpg' : '';
  box.innerHTML = '<div class="apt-grid"><div class="card apt-info"><p class="kicker">Apartment ' + esc(ME.u) + '</p><dl>' + rows.map(([k, v]) => '<dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd>').join('') + '</dl>'
    + '<a class="btn small" href="#door">See it on the Door Access map &rarr;</a></div>'
    + (img ? '<figure class="card apt-plan"><a href="' + esc(img) + '" target="_blank" rel="noopener" title="Open the floor plan full size"><img src="' + esc(img) + '" alt="Floor plan ' + esc(ME.fp || '') + ' for apartment ' + esc(ME.u) + '" onerror="this.closest(\'figure\').classList.add(\'none\')"></a><figcaption>Floor plan ' + esc(ME.fp || '') + ' &middot; <a href="' + esc(img) + '" target="_blank" rel="noopener">Open full size</a> &middot; <a href="' + esc(img) + '" download="REVE-Apt-' + esc(ME.u) + '-floor-plan.jpg">Download</a></figcaption><p class="na">The floor plan image isn\u2019t available right now. Ask the leasing office for a copy.</p></figure>'
      : '<div class="card apt-plan"><p class="na">Ask the leasing office for a copy of your floor plan.</p></div>') + '</div>';
  document.getElementById('aptGeneric').hidden = true;
  const pill = document.querySelector('#tab-apartment .hero .pill');
  if (pill) pill.innerHTML = '<p class="eyebrow">Your home at R&Ecirc;VE</p><h2>Apartment ' + esc(ME.u) + '</h2>';
}
if (ME) {
  const hero = document.querySelector('#tab-home .hero .pill');
  if (hero && ME.n) hero.innerHTML = '<div class="pill-l"><p class="eyebrow">Welcome home' + (ME.u ? ' &middot; Apt ' + esc(ME.u) : '') + '</p><h2>Hello, ' + esc(ME.n) + '</h2></div>'
    + (ME.a || ME.mb ? '<div class="pill-r">' + (ME.a ? '<span class="addr">' + esc(ME.a) + (ME.u ? ', Apt ' + esc(ME.u) : '') + '<br>Boulder, CO 80301</span>' : '') + (ME.mb ? '<span class="mbox">Mailbox #' + esc(ME.mb) + '</span>' : '') + '</div>' : '');
  if (hero) hero.classList.add('me-pill');
  renderRequirements();
  renderApartment();
  const me = document.getElementById('meBar');
  if (me) {
    me.hidden = false;
    me.querySelector('[data-me-text]').innerHTML = ME.u ? 'Your apartment, <b>' + esc(ME.u) + '</b>, is highlighted on the <a href="#door">Door Access</a> map.' : 'This guide was shared with you by the REVE leasing office.';
    me.querySelector('[data-me-clear]').addEventListener('click', () => { if (confirm('Open the Resident Guide without the personal greeting?')) ME.clear(); });
  }
  const leg = document.querySelector('#tab-door .legend .me-leg');
  if (leg && ME.u) leg.hidden = false;
  const dn = document.getElementById('doorMe');
  if (dn && ME.u) { dn.hidden = false; dn.innerHTML = 'Your home, <b>Apt ' + esc(ME.u) + '</b>, is highlighted in orange' + (ME.f >= 3 ? ' (shown over the 2nd floor; it\'s on the ' + (['', '', '', '3rd', '4th'][ME.f]) + ' floor, same spot)' : '') + '.'; }
}
show(tabOf(location.hash) || 'home');
})();
