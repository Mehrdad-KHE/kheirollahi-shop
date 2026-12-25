'use strict';
// Numbers, words, prices and the one place where data is read and saved.
// An online store takes over by replacing DB; no page and no rule in engine.js needs to change.
const VERSION = 3, MIN = 60000, DAY = 1440 * MIN, TEHRAN = 210 * MIN; // Iran keeps one time the whole year
let KEY = 'paint-shop.v3'; // connected to the shop's own store, a page keeps its last look under another name (net.js)
let memory = null; // where the browser gives no storage (some private pages), the sample lives as long as the window
const DB = {
  read() { try { return JSON.parse(localStorage.getItem(KEY)) || (memory && JSON.parse(memory)); } catch { return memory && JSON.parse(memory); } },
  write(v) { const t = JSON.stringify(v); try { localStorage.setItem(KEY, t); memory = null; return true; } catch { memory = t; return false; } },
  watch(run) { addEventListener('storage', e => (e.key === KEY || e.key === null) && run()); }
};
let S = null; // everything the shop knows; filled by load()
const now = () => Date.now() + (S ? S.offset : 0); // the sample has its own clock, so a viewer can move it forward

// Written out by hand, so a server without Persian number formats gives the same words.
const fa = n => { const [a, b] = String(Math.abs(Number(n))).split('.'); return (Number(n) < 0 ? '−' : '') + (a.replace(/\B(?=(\d{3})+$)/g, '٬') + (b ? '٫' + b : '')).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]); }, plain = n => fa(n).replace(/٬/g, ''), money = n => fa(n) + ' تومان';
const thousand = n => n % 1000 ? money(n) : fa(n / 1000) + ' هزار تومان';
const latin = s => String(s).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const persian = s => String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
// SHA-256, short and plain, so codes are never kept as they were typed, neither on a phone nor on the server.
const scramble = text => {
  const b = [...unescape(encodeURIComponent(text))].map(c => c.charCodeAt()), n = b.length * 8, K = [], H = [], rot = (x, k) => x >>> k | x << 32 - k, frac = x => (x - Math.floor(x)) * 4294967296 | 0; for (let p = 2; K.length < 64; p++) { let ok = true; for (let i = 2; i * i <= p; i++) if (p % i === 0) { ok = false; break; } if (ok) { if (H.length < 8) H.push(frac(Math.sqrt(p))); K.push(frac(Math.cbrt(p))); } }
  b.push(128); while (b.length % 64 !== 56) b.push(0); for (let i = 7; i >= 0; i--) b.push(Math.floor(n / 256 ** i) & 255);
  for (let o = 0; o < b.length; o += 64) { const w = []; for (let i = 0; i < 64; i++) w[i] = i < 16 ? b[o + i * 4] << 24 | b[o + i * 4 + 1] << 16 | b[o + i * 4 + 2] << 8 | b[o + i * 4 + 3] : (rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ w[i - 2] >>> 10) + w[i - 7] + (rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ w[i - 15] >>> 3) + w[i - 16] | 0;
    let [A, B, C, D, E, F, G, I] = H; for (let i = 0; i < 64; i++) { const x = I + (rot(E, 6) ^ rot(E, 11) ^ rot(E, 25)) + (E & F ^ ~E & G) + K[i] + w[i] | 0, y = (rot(A, 2) ^ rot(A, 13) ^ rot(A, 22)) + (A & B ^ A & C ^ B & C) | 0; I = G; G = F; F = E; E = D + x | 0; D = C; C = B; B = A; A = x + y | 0; } [A, B, C, D, E, F, G, I].forEach((v, i) => { H[i] = H[i] + v | 0; }); }
  return H.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const IR = o => new Intl.DateTimeFormat('fa-IR', {timeZone: 'Asia/Tehran', ...o});
const hour = t => IR({hour: '2-digit', minute: '2-digit'}).format(t), dayKey = t => new Date(t + TEHRAN).toISOString().slice(0, 10);
const date = t => IR({weekday: 'long', day: 'numeric', month: 'long'}).format(t), shortDate = t => IR({day: 'numeric', month: 'long'}).format(t);
const day = t => dayKey(t) === dayKey(now()) ? 'امروز' : dayKey(t) === dayKey(now() - DAY) ? 'دیروز' : date(t);
const tidyPhone = s => latin(s).replace(/[^\d+]/g, '').replace(/^(\+98|0098|98(?=9\d{9}$))/, '0').replace(/^9(?=\d{9}$)/, '09'), isMobile = s => /^09\d{9}$/.test(tidyPhone(s));
const wide = cm => `${fa(Math.floor(cm / 100))}٫${persian(String(cm % 100).padStart(2, '0'))}`;
const span = cm => [cm >= 100 && fa(Math.floor(cm / 100)) + ' متر', cm % 100 && fa(cm % 100) + ' سانت'].filter(Boolean).join(' و ') || 'هیچی';

// ---------- Goods: every pack has its own price; mesh has one for a square metre ----------
const ITEMS = GOODS.flatMap(s => s.groups.flatMap(g => g.items)), PACKS = new Map(ITEMS.flatMap(i => (i.packs || []).map(v => [v.id, {v, i}]))), MESHITEM = ITEMS.find(i => i.mesh);
for (const {v} of PACKS.values()) v.base = v.price; for (const k of MESHITEM.kinds) k.base = k[2];
const isMeshKey = id => String(id).startsWith('mesh-'), listPrice = id => isMeshKey(id) ? MESHITEM.kinds.find(k => 'mesh-' + k[0] === id).base : PACKS.get(id).v.base;
// null: this one has no price yet. It waits red on Davood's page, and customers don't see it.
const priceOf = id => S && id in S.set.price ? S.set.price[id] : listPrice(id);
// How many are left. No number means "there is some": the site sells it without counting. 0 means none.
const left = id => S?.stock[id]?.n ?? Infinity, isOut = id => left(id) <= 0, isLow = id => { const s = S.stock[id]; return !!s && s.n != null && s.n <= s.point; };
// Goods Davood has added himself stand in their group, at the place he chose.
function putAdded() {
  for (const g of GOODS.flatMap(s => s.groups)) g.items = g.items.filter(i => !i.added); for (const i of ITEMS.filter(i => i.added)) for (const v of i.packs) PACKS.delete(v.id); ITEMS.splice(0, ITEMS.length, ...ITEMS.filter(i => !i.added));
  for (const a of S.added) { const g = GOODS[a.tab].groups[a.group], v = {id: a.id, short: 1, label: a.label, size: 1, price: a.price, base: a.price, image: a.id}, i = {key: a.id, name: a.name, en: a.name, color: '#1d2b63', packs: [v], added: true}; g.items.splice(a.at, 0, i); ITEMS.push(i); PACKS.set(a.id, {v, i}); }
}
function applyPrices() {
  putAdded(); for (const i of ITEMS) if (i.packs) { for (const v of i.packs) { v.price = priceOf(v.id); v.none = v.price == null; v.off = v.none || isOut(v.id); } i.none = i.packs.every(v => v.none); i.out = i.packs.every(v => v.off); }
  for (const k of MESHITEM.kinds) k[2] = priceOf('mesh-' + k[0]);
}
const thousands = n => Math.round(n / 1000) * 1000, meshMetre = (kind, width) => thousands(priceOf('mesh-' + kind) * width / 100), metres = (metre, cut) => thousands(metre * cut / 100);
const meshWords = (width, cut) => `عرض ${span(width)}، طول ${span(cut)}`;
// A line of an order keeps the name, price and width of its moment, whatever Davood changes later.
const packLine = (id, q) => { const {v, i} = PACKS.get(id); return {id, key: i.key, name: i.name, label: v.label, size: v.size, unit: i.unit, q, price: v.price, image: v.image, color: i.color}; };
const meshLine = ({kind, width, cut}) => { const metre = meshMetre(kind, width); return {id: `mesh-${kind}-${width}`, key: 'mesh', kind, width, cut, metre, name: 'توریِ ' + fa(kind), label: meshWords(width, cut), q: 1, price: metres(metre, cut), image: 'mesh', color: '#8b8f6a'}; };
const sizeWord = (n, unit) => unit === 'لیتر' && n === 4 ? 'گالنی' : fa(n);
const howLine = l => l.cut ? l.label : `${fa(l.q)} تا ${l.label}`;
function weight(lines) { const t = {}; for (const l of lines) if (l.unit) t[l.unit] = (t[l.unit] || 0) + l.size * l.q; return Object.entries(t).map(([u, n]) => `${fa(n)} ${u}`).join(' و '); }
const packWords = lines => { const t = new Map(); for (const l of lines) { const k = l.cut ? 'تیکه توری' : l.label; t.set(k, (t.get(k) || 0) + l.q); } return [...t].map(([l, q]) => `${fa(q)} ${l === 'تیکه توری' ? '' : 'تا '}${l}`).join('، '); };
