'use strict';
// The customer's pages: today's prices with the previous order on top, the four groups of goods, and the small "i" of each item.
// Every sentence stands here twice, Persian and English; L() gives the one the customer reads.
const nn = n => en() ? Number(n).toLocaleString('en') : fa(n), tm = n => nn(n) + L(' تومن', ' toman');
const pic = {down: '<path d="M5 9l7 7 7-7"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', tick: '<path d="M4 12.5l5 5.500L20 6.500"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', next: '<path d="M15 5l-7 7 7 7"/>'};
const ico = k => `<svg class="ln" viewBox="0 0 24 24" aria-hidden="true">${pic[k]}</svg>`, img = (f, alt = '') => `<img src="${src(f)}" alt="${alt}">`;
const itemName = i => L(i.name, i.en || i.name), packName = l => en() ? IN_ENGLISH[l] || l : l, lineName = l => l.cut ? L(l.name, 'Mesh ' + l.kind) : en() ? ITEMS.find(i => i.key === l.key)?.en || l.name : l.name;
const long1 = cm => en() ? (cm / 100).toLocaleString('en') + ' m' : span(cm), sizeName = l => l.cut ? L(`عرضِ ${span(l.width)}`, `${long1(l.width)} wide`) : packName(l.label);
const DATE = (t, o) => en() ? new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Tehran', ...o}).format(t) : IR(o).format(t), dayName = t => DATE(t, {weekday: 'long', day: 'numeric', month: 'long'}).replace('،', ''), dayShort = t => dayKey(t) === dayKey(now()) ? L('امروز', 'Today') : DATE(t, {day: 'numeric', month: 'long'});

// ---------- What he has chosen ----------
const kindsOn = () => S.set.mesh.filter(n => !isOut('mesh-' + n)), widthsOn = () => S.set.widths.filter(x => x.on).map(x => x.w);
function meshNow() { const k = kindsOn(), w = widthsOn(); return {kind: k.includes(U.mesh.kind) ? U.mesh.kind : k[0], width: w.includes(U.mesh.width) ? U.mesh.width : w[0], cut: U.mesh.cut}; }
const pieces = () => U.pieces.filter(m => kindsOn().includes(m.kind) && widthsOn().includes(m.width));
const bagLines = () => Object.entries(U.bag).filter(([id, q]) => q > 0 && PACKS.has(id) && !PACKS.get(id).v.off).map(([id, q]) => packLine(id, Math.min(q, left(id)))), myLines = () => [...bagLines(), ...pieces().map(meshLine), ...(U.mesh.cut && kindsOn().length ? [meshLine(meshNow())] : [])];
const linesSum = l => l.reduce((a, x) => a + x.price * x.q, 0), howMany = l => l.reduce((a, x) => a + x.q, 0), roomFor = kind => left('mesh-' + kind) * 100 - pieces().filter(m => m.kind === kind).reduce((a, m) => a + m.cut, 0);
const lastOrder = () => S.orders.filter(o => o.who === U.who && o.paidAt && !o.cancelled && o.doneAt).at(-1), stillThere = l => l.cut ? kindsOn().includes(l.kind) && widthsOn().includes(l.width) && l.cut <= left('mesh-' + l.kind) * 100 : PACKS.has(l.id) && !PACKS.get(l.id).v.off;
const todays = l => l.cut ? meshLine(l) : packLine(l.id, Math.min(l.q, left(l.id)));

// ---------- The page ----------
const myName = () => { const p = person(U.who); return L(called(p), p.en || called(p)); };
const cHead = () => `<header class="c-top"><b>${L('رنگ خیراللهی', 'Kheirollahi Paint')}</b>${U.who ? `<button data-do="mine">${esc(myName())}</button>` : `<button data-do="lang" lang="${en() ? 'fa' : 'en'}">${en() ? 'فارسی' : 'English'}</button>`}</header>`;
const stepper = (data, n, words, more = true) => `<span class="step"><button data-do="less" ${data} aria-label="${L('کمتر', 'Less')}">${ico('minus')}</button><b>${words ?? nn(n)}</b><button data-do="more" ${data} ${more ? '' : 'disabled'} aria-label="${L('بیشتر', 'More')}">${ico('plus')}</button></span>`;
const infoDot = i => `<button class="c-pic" data-do="info" data-key="${i.key}" aria-label="${L('درباره‌ی', 'About')} ${itemName(i)}">${img(i.show || i.packs?.[0].image || 'mesh')}<i lang="en">i</i></button>`;
function row(i) {
  const v = i.packs.find(x => x.id === U.size[i.key] && !x.off) || i.packs.find(x => U.bag[x.id] && !x.off) || i.packs.find(x => !x.off) || i.packs[0], q = Math.min(U.bag[v.id] || 0, left(v.id)), full = q >= left(v.id);
  return `<li class="c-row ${i.out ? 'gone' : ''} ${q ? 'has1' : ''}" data-key="${i.key}">${infoDot({...i, show: v.image})}<h3>${itemName(i)}</h3><p class="c-price">${i.out ? L('تموم شده', 'Sold out') : nn(v.price)}</p>
  ${i.packs.length > 1 ? `<div class="c-sizes" role="group" aria-label="${L('اندازه‌ی', 'Size of')} ${itemName(i)}">${i.packs.map(x => `<button data-do="size" data-key="${i.key}" data-id="${x.id}" aria-pressed="${x === v}" aria-label="${packName(x.label)}${x.off ? L('، تموم شده', ', sold out') : ''}" ${x.off ? 'disabled' : ''}>${i.unit === 'لیتر' && x.size === 4 ? L('گالن', 'gal') : nn(x.short)}${U.bag[x.id] && x !== v && !x.off ? `<i>${nn(U.bag[x.id])}</i>` : ''}</button>`).join('')}</div>${q ? '' : `<small class="c-unit">${packName(i.unit)}</small>`}` : `<p class="c-only">${packName(v.label)}</p>`}
  ${i.out ? '' : q ? stepper(`data-id="${v.id}"`, q, null, !full) : `<button class="c-add" data-do="more" data-id="${v.id}" aria-label="${L(itemName(i) + ' رو بذار تو سبد', 'Add ' + itemName(i))}">${ico('plus')}</button>`}${q && full ? `<p class="c-full">${L('بیشتر از این نداریم', 'That is all we have')}</p>` : ''}</li>`;
}
// Mesh: its number, one of the shop's widths, and as long as the customer wants.
function meshPage() {
  if (!kindsOn().length) return `<p class="c-none">${L('توری تموم شده', 'Mesh is sold out')}</p>`; const {kind, width, cut} = meshNow(), max = roomFor(kind), chosen = pieces();
  return `<section class="c-mesh"><h2><b>${L('توری', 'Mesh')}</b><button class="dot" data-do="info" data-key="mesh" aria-label="${L('درباره‌ی توری', 'About mesh')}" lang="en">i</button><span>${nn(meshMetre(kind, width))} <small>${L('هر متر', 'a metre')}</small></span></h2>
  <h3>${L('شماره‌ش', 'Number')}</h3><div class="c-kinds">${S.set.mesh.map(n => `<button data-do="kind" data-n="${n}" aria-pressed="${n === kind}" ${isOut('mesh-' + n) ? 'disabled' : ''}>${nn(n)}</button>`).join('')}</div>
  <h3>${L('عرضش', 'Width')}</h3><div class="c-wides">${widthsOn().map(w => `<button data-do="width" data-n="${w}" aria-pressed="${w === width}">${en() ? long1(w) : span(w).replace(' سانت', '')}</button>`).join('')}</div>
  <h3>${L('چقدر ببریم؟', 'How long?')}</h3>${U.mesh.exact ? `<label class="c-cm"><input id="cut" inputmode="numeric" autocomplete="off" value="${cut ? L(persian(cut), cut) : ''}" aria-label="${L('طول به سانت', 'Length in centimetres')}"><span>${L('سانت', 'cm')}</span></label>` : stepper('data-id="mesh"', cut, cut ? long1(cut) : L('هنوز هیچی', 'Nothing yet'), cut < max)}
  <button class="c-link" data-do="exact">${U.mesh.exact ? L('با + و − می‌زنم', 'Use + and −') : L('اندازه‌ی دقیقش رو می‌نویسم', 'Type the exact length')}</button>${cut && cut >= max ? `<p class="c-full">${L('بیشتر از این نداریم', 'That is all we have')}</p>` : ''}
  ${roll(kind, width, cut)}${cut ? `<p class="c-sofar"><span>${L('تا این‌جا', 'So far')}</span><b>${tm(meshLine(meshNow()).price)}</b></p><button class="bt pale" data-do="piece"><b>${L('یه تیکه‌ی دیگه هم می‌خوام', 'Add another piece')}</b></button>` : ''}
  ${chosen.length ? `<ul class="c-pieces">${chosen.map((m, n) => `<li><span>${L('توریِ ' + fa(m.kind), 'Mesh ' + m.kind)}<small>${sizeName(meshLine(m))}، ${long1(m.cut)}</small></span><b>${nn(meshLine(m).price)}</b><button data-do="unpiece" data-n="${n}" aria-label="${L('نمی‌خوام', 'Remove')}">${ico('x')}</button></li>`).join('')}</ul>` : ''}</section>`;
}
// The open roll with its two sides marked: width across the roll, length along the way it unrolls. The piece is cut from the free end,
// in true proportion to the width; a piece too long for the picture gets a broken line. Every colour and size of the picture comes from ROLL.
function roll(kind, width, cut) {
  const {cloth: c, piece: q, tube: t, width: W, length: Z, left: x, bottom: y, perCentimetre: s, view} = ROLL, h = width * s, top = y - h, px = cut * s, over = px > q.longest, end = x + Math.max(q.shortest, Math.min(q.longest, px)), to = cut ? end : x + c.length - 24, mid = Math.max(x + 46, (x + to) / 2), n = Math.max(2.4, Math.min(16, 330 / kind));
  const r = t.width / 2, cx = x + c.length + 3, side = cx + r + 14, tx = side + 44, low = y + 20, mark = (d, z) => `<path fill="none" stroke="${z.color}" stroke-width="${ROLL.markThickness}" d="${d}"/>`, words = (z, at, line, v) => `<text fill="${z.color}" x="${at}" y="${line}">${v}</text>`, edge = `stroke="${t.edge}"`, wt = L(W.text, 'Width'), zt = L(Z.text, 'Length');
  return `<svg class="roll" viewBox="${view.join(' ')}" role="img" aria-label="${wt} ${long1(width)}، ${zt} ${cut ? long1(cut) : ''}"><defs><pattern id="net" width="${n}" height="${n}" patternUnits="userSpaceOnUse"><path stroke="${c.thread}" stroke-width=".6" opacity=".7" d="M0 0h${n}M0 0v${n}"/></pattern><linearGradient id="tube">${Object.entries(t.shades).sort((a, b) => a[0] - b[0]).map(([k, v]) => `<stop offset="${k}" stop-color="${v}"/>`).join('')}</linearGradient></defs>
  <rect fill="${c.color}" stroke="${c.line}" x="${x}" y="${top}" width="${c.length}" height="${h}"/>${cut ? `<rect class="cutout" fill="${q.color}" stroke="none" x="${x}" y="${top}" width="${end - x}" height="${h}"/>` : ''}<rect fill="url(#net)" stroke="none" x="${x}" y="${top}" width="${c.length}" height="${h}"/>${cut ? `<path stroke="${Z.color}" stroke-width="2.4" stroke-dasharray="6 5" stroke-linecap="butt" d="M${end} ${top - 9}V${y + 6}"/>` : ''}
  <path fill="url(#tube)" ${edge} d="M${cx - r} ${top}v${h}a${r} 7 0 0 0 ${2 * r} 0v${-h}"/><ellipse fill="${t.top}" ${edge} cx="${cx}" cy="${top}" rx="${r}" ry="7"/><ellipse fill="${t.top}" ${edge} cx="${cx}" cy="${top}" rx="${r * .58}" ry="4"/><ellipse fill="${t.hole}" stroke="none" cx="${cx}" cy="${top}" rx="5" ry="2"/>
  ${mark(`M${side} ${top}V${y}M${side - 5} ${top}h10M${side - 5} ${y}h10`, W)}${words(W, tx, y - h / 2 - 5, wt)}${words(W, tx, y - h / 2 + 18, en() ? long1(width) : `${wide(width)} ${W.unit}`)}
  ${mark(over ? `M${x} ${low}H97M106 ${low}H${to}M94 ${low + 7}l6-14M103 ${low + 7}l6-14M${x} ${low - 5}v10M${to} ${low - 5}v10` : `M${x} ${low}H${to}M${x} ${low - 5}v10M${to} ${low - 5}v10`, Z)}${words(Z, mid, y + 47, cut ? `${zt} ${long1(cut)}` : L(Z.empty, 'As long as you want'))}</svg>`;
}
// The previous order at today's price: one press puts the same goods into the basket. What has run out is shown pale and left out.
function lastCard() {
  const o = lastOrder(); if (!o || myLines().length && !U.again) return ''; const can = o.lines.filter(stillThere); if (!can.length) return '';
  return `<section class="c-last"><h2>${L('سفارشِ قبلی', 'Previous order')}<small>${dayShort(o.at)}</small></h2><ul>${o.lines.slice(0, 3).map(l => `<li class="${stillThere(l) ? '' : 'gone'}"><span>${img(l.image)}<i>${l.cut ? '' : nn(l.q)}</i></span><b>${lineName(l)}</b><small>${stillThere(l) ? l.cut ? long1(l.cut) : packName(l.label).replace(/^(قوطیِ|سطلِ|دبه‌ی) /, '') : L('تموم شده', 'Sold out')}</small></li>`).join('')}</ul>
  <button class="c-same" data-do="again"><b>${L('همون سفارشِ قبلی', 'Same order again')}</b><span>${tm(linesSum(can.map(todays)))}</span></button></section>`;
}
// Something of his that is under way, or an answer that has come: one green line on top.
function newsLine() {
  if (!U.who) return ''; const l = S.orders.filter(o => o.who === U.who && o.paidAt && !o.doneAt && !o.cancelled), a = S.msgs.filter(m => m.who === U.who && m.answer && !m.seen).at(-1);
  return (a ? `<button class="c-news" data-do="help"><b>${L('جوابت اومد', 'You have an answer')}</b><small>${esc(a.answer.text)}</small>${ico('next')}</button>` : '') + (l.length ? `<button class="c-news" ${l.length > 1 ? 'data-do="mine"' : `data-do="see" data-id="${l[0].id}"`}><b>${l.length > 1 ? L(`${fa(l.length)} تا سفارشت تو راهه`, `${l.length} orders under way`) : L('سفارشت کجاست؟', 'Your order')}</b><small>${l.length > 1 ? L('ببین هر کدوم کجاست', 'See where they are') : state(l[0])}</small>${ico('next')}</button>` : '');
}
const TABS = GOODS.map(s => s.name);
function goodsOf() { if (U.tab === 2) return meshPage(); const l = GOODS[U.tab].groups.filter(g => !g.band || g.band === U.sheen).flatMap(g => g.items.filter(i => !i.none && (!i.only || i.only === U.sheen))); return `<ul class="c-list">${l.map(row).join('')}</ul>`; }
const priceList = () => `${cHead()}${newsLine()}<div class="c-today"><h1>${L('قیمتِ امروز', "Today's prices")}</h1><p>${dayName(now())}<small>${L('قیمت‌ها نمونه‌ست', 'Sample prices')}</small></p></div>${U.who ? lastCard() : ''}
  <div class="c-stick"><nav class="c-tabs">${TABS.map((t, n) => `<button data-do="tab" data-t="${n}" aria-pressed="${U.tab === n}">${packName(t)}</button>`).join('')}</nav>${U.tab ? '' : `<div class="c-sheen">${[['gloss', 'براق'], ['matt', 'مات']].map(([k, t]) => `<button class="${k}" data-do="sheen" data-n="${k}" aria-pressed="${U.sheen === k}">${packName(t)}</button>`).join('')}</div>`}</div>
  <div class="c-goods">${goodsOf()}</div><button class="bt pale c-need" data-do="help"><b>${L('چیزِ دیگه‌ای لازم داری؟', 'Need something else?')}</b></button>${basketBar()}`;
const basketBar = () => { const l = myLines(); return l.length ? `<div class="c-bar"><button class="bt go" data-do="basket"><b>${L('سبد خرید', 'Basket')}<i>${nn(howMany(l))}</i></b><span>${nn(linesSum(l))}</span></button></div>` : ''; };
// The small "i": what this is, over the list.
function infoSheet() {
  const i = ITEMS.find(x => x.key === U.info); if (!i) return ''; const [what, use, goes, keep1] = INFO[i.key.split('-')[0]] || [['', ''], ['', ''], ['', ''], ['', '']], k = en() ? 1 : 0, v = i.packs && (i.packs.find(x => x.id === U.size[i.key]) || i.packs.find(x => !x.off) || i.packs[0]);
  const rows = [[L('به چه کار میاد', 'What it is for'), use[k]], [L('اندازه‌ها', 'Sizes'), i.mesh ? L(`عرضِ ${widthsOn().map(span).join(' و ')}، هر طولی`, `${widthsOn().map(long1).join(' or ')} wide, any length`) : i.packs.map(x => i.unit === 'کیلو' ? L(fa(x.size), x.size) : packName(x.label)).join(L('، ', ', ')) + (i.unit === 'کیلو' ? L(' کیلویی', ' kg') : '')], [L('به چی می‌خوره', 'Goes with'), goes[k]], [L('نگهداری', 'Keeping'), keep1[k]]].filter(r => r[1]);
  return `<div class="c-over" data-do="closeInfo"></div><section class="c-sheet" role="dialog" aria-label="${itemName(i)}"><button class="c-x" data-do="closeInfo" aria-label="${L('ببند', 'Close')}">${ico('x')}</button><div class="c-who">${img(v?.image || 'mesh')}<p><b>${itemName(i)}</b><small>${what[k]}</small></p></div><dl>${rows.map(([h, t]) => `<div><dt>${h}</dt><dd>${t}</dd></div>`).join('')}</dl>
  ${i.mesh || i.out ? `<button class="bt pale" data-do="closeInfo">${L('باشه', 'OK')}</button>` : `<button class="bt go" data-do="addInfo" data-id="${v.id}">${L('بذار تو سبد', 'Add to basket')}</button>`}</section>`;
}
const toTop = () => scrollTo(0, 0), toGoods = () => { const s = $('.c-stick'); if (s && scrollY > s.offsetTop) scrollTo(0, s.offsetTop); };
const meshCut = n => { const m = meshNow(); U.mesh = {...U.mesh, ...m, cut: Math.max(0, Math.min(Math.floor(roomFor(m.kind)), n))}; delete U.form.cut; };
Object.assign(DO, {
  lang() { U.lang = en() ? 'fa' : 'en'; if (U.who) askNow(me(), 'lang', U.lang); }, tab(d) { U.tab = Number(d.t); return toGoods; }, sheen(d) { U.sheen = d.n; return toGoods; }, size(d) { U.size[d.key] = d.id; },
  more(d) { if (d.id === 'mesh') return meshCut(U.mesh.cut + 50); if (d.n) { const m = pieces()[d.n]; m.cut = Math.min(m.cut + 50, m.cut + roomFor(m.kind)); return; } U.size[PACKS.get(d.id).i.key] = d.id; U.bag[d.id] = Math.min(left(d.id), 999, (U.bag[d.id] || 0) + 1); },
  less(d) { if (d.id === 'mesh') return meshCut(U.mesh.cut - 50); if (d.n) { const m = pieces()[d.n]; m.cut -= 50; if (m.cut < 50) U.pieces.splice(U.pieces.indexOf(m), 1); return; } U.size[PACKS.get(d.id).i.key] = d.id; const q = Math.min(U.bag[d.id] || 0, left(d.id)) - 1; if (q > 0) U.bag[d.id] = q; else delete U.bag[d.id]; },
  kind(d) { U.mesh.kind = Number(d.n); meshCut(U.mesh.cut); }, width(d) { U.mesh.width = Number(d.n); }, exact() { U.mesh.exact = !U.mesh.exact; return () => $('#cut')?.focus(); }, piece() { const {kind, width, cut} = meshNow(); U.pieces.push({kind, width, cut}); meshCut(0); toast(L('این تیکه رفت تو سبد. بعدی رو بزن.', 'This piece is in the basket.')); }, unpiece(d) { U.pieces.splice(U.pieces.indexOf(pieces()[d.n]), 1); },
  again() { U.bag = {}; U.pieces = []; for (const l of lastOrder().lines.filter(stillThere).map(todays)) if (l.cut) U.pieces.push({kind: l.kind, width: l.width, cut: l.cut}); else { U.bag[l.id] = l.q; U.size[l.key] = l.id; } U.view = 'basket'; return toTop; },
  info(d) { U.info = d.key; return () => $('.c-x')?.focus({preventScroll: true}); }, closeInfo() { U.info = null; }, addInfo(d) { U.info = null; DO.more(d); toast(L('رفت تو سبد', 'Added to the basket')); },
  basket() { if (U.mesh.cut) { const {kind, width, cut} = meshNow(); U.pieces.push({kind, width, cut}); meshCut(0); } U.view = 'basket'; return toTop; }, toList() { U.view = 'list'; U.wrong = null; return toTop; }, see(d) { U.view = 'order'; U.order = Number(d.id); return toTop; }, mine() { U.view = 'mine'; return toTop; }
});
LIVE.cut = n => { const v = Number(latin(n.value).replace(/\D/g, '')); U.mesh = {...U.mesh, ...meshNow(), cut: Math.min(Math.floor(roomFor(meshNow().kind)), v)}; };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && U.info) { U.info = null; draw(); } });
