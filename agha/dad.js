'use strict';
// The father's pages on his phone, as he approved them: three large buttons, and everything returns to them. An order is ticked line by line,
// a load is picked by its customer's name, and a caller's number gets the guide. Every size comes from one unit (--u), so a small phone shows the same page.
const toMake = () => toCollect('dad');
// ---------- The first page: its buttons, nothing else. Change a name, or take one out, here. ----------
// Ready and still in the shop: it waits for its driver, or for the customer. Those whose driver is on his way stand first.
const loads = () => alive().filter(o => o.readyAt && !o.job?.gone).sort((a, b) => !!b.job - !!a.job);
// Davood has sent another driver: the button of the loads says so by itself.
const swapped = () => loads().find(o => o.changed && !o.noshow && (o.job || o.ask));
const HOME = [
  {to: 'orders', name: 'سفارش جدید', list: toMake, says: n => n > 1 ? `${fa(n)} تا مشتری منتظرن` : 'یه مشتری منتظره', none: 'کسی منتظر نیست'},
  {to: 'loads', name: 'راننده بیاد ببره', list: loads, says: n => `${fa(n)} تا بار حاضره`, none: 'باری نمونده'},
  {to: 'guide', name: 'راهنما بفرست', says: () => 'برای کسی که زنگ زده'}
];
const TALK = '<svg viewBox="0 0 66 62" aria-hidden="true"><path fill="#fff" stroke="none" d="M12 0h42a12 12 0 0 1 12 12v21a12 12 0 0 1-12 12H35L15 62V45h-3A12 12 0 0 1 0 33V12A12 12 0 0 1 12 0z"/><g fill="#1d2b63" stroke="none"><circle cx="18" cy="23" r="5"/><circle cx="33" cy="23" r="5"/><circle cx="48" cy="23" r="5"/></g></svg>';
const homeButton = b => { const l = b.list?.(), n = l?.length, s = b.to === 'loads' && swapped(), d = s && driver((s.job || s.ask).d).name; return `<button class="hb ${b.to} ${l && !n ? 'none1' : ''} ${s ? 'swap' : ''}" data-do="room" data-to="${b.to}" ${l && !n ? 'disabled' : ''}>${s ? '<i>راننده عوض شد</i>' : ''}<span><b>${b.name}</b><small>${s ? s.job ? `${esc(d)} میاد` : `به ${esc(d)} گفتیم` : l && !n ? b.none : b.says(n)}</small></span>${l ? `<em>${fa(n)}</em>` : TALK}</button>`; };
const dadHome = () => `<header class="hometop"><h1>رنگ خیراللهی</h1><p>روی یکی بزنید</p></header><div class="homes">${HOME.map(homeButton).join('')}</div>`;
// ---------- «سفارش جدید»: one order, its goods to tick ----------
// The list scrolls, the buttons under it never move. A touch anywhere on a line ticks it; the green button comes when every line is ticked.
const TICK = '<svg viewBox="0 0 60 48" aria-hidden="true"><path d="M2 26l20 20L58 4" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const homeKey = '<button class="fb home" data-do="room" data-to="">صفحه‌ی اول</button>';
const whose = o => `<header class="whose"><h1>${esc(who(o))}</h1><p><span>${esc(where(o))}</span><b>${fa(o.lines.length)} قلم جنس</b></p></header>`;
const sizeOf = l => l.cut ? `عرض ${span(l.width)}، طول ${span(l.cut)}` : l.label, countOf = l => fa(l.cut ? 1 : l.q);
// A button of whoever collects the order, the father or Davood: pressed once it turns grey with its time, the others give way to one that takes the press back.
const teamOf = () => U.role === 'davood' ? 'dav' : 'dad';
const fbutton = (name, args, label, cls, inside = '') => `<button class="fb ${cls}" data-do="press" data-by="${teamOf()}" data-act="${name}" data-args="${esc(JSON.stringify(args))}" data-label="${esc(PAST[name] || label)}" data-must="${esc(stamp(args[0]))}"><b>${label}</b>${inside}</button>`;
const fpressed = p => `<span class="fb done1"><b>${p.by === teamOf() ? esc(p.label) : esc(actorName(p.by)) + ' زد'}</b>${TICK}<small>${hour(p.at)}</small></span>${p.by === teamOf() ? `<button class="fb back1" data-do="undo" data-n="${p.n}"><b>اشتباه شد، برگردون</b></button>` : '<span class="fb gap"></span>'}`;
const nextOrder = o => { const l = toMake().filter(x => !pendingOf(x.id) || x === o), i = l.indexOf(o); return {o: l[(i + 1) % l.length], n: l.length - 1}; };
function orderPageDad(o) {
  const p = pendingOf(o.id), left = unchecked(o), nx = nextOrder(o);
  return `${whose(o)}<div class="rows" data-id="${o.id}"><ul class="ticks">${o.lines.map((l, i) => `<li><button data-do="check" data-id="${o.id}" data-i="${i}" aria-pressed="${!!l.ok}" ${p ? 'disabled' : ''}><img src="${src(l.image)}" alt=""><span><b>${esc(l.name)}</b><small>${esc(sizeOf(l))}</small></span><strong class="${countOf(l).length > 1 ? 'long' : ''}">${countOf(l)}</strong><i>${l.ok ? TICK : ''}</i></button></li>`).join('')}</ul></div>
  <footer>${p ? fpressed(p) : `${left ? `<p class="fb left">${fa(left)} تای دیگه مونده</p>` : fbutton('allReady', [o.id], 'آماده شد', 'go', TICK)}${teamOf() === 'dad' && nx.n ? `<button class="fb soft next" data-do="room" data-to="orders" data-id="${nx.o.id}"><b>این بمونه، برو بعدی</b><small>${fa(nx.n)} تای دیگه منتظرن</small></button>` : ''}`}${teamOf() === 'dad' ? homeKey : '<button class="fb home" data-do="dsub">برگرد</button>'}</footer>`;
}
// ---------- «راننده بیاد ببره»: which load, then its goods and who takes them ----------
// Car, arrow, trucks: it goes to a freight company. A car alone: it stays inside the city. The father never sees an address or a price.
const goes = o => !sent(o) ? 'خودش میاد می‌بره' : `${inCity(o) ? 'تهران' : esc(o.way.city)}، ${inCity(o) ? 'می‌ره داخلِ شهر' : 'می‌ره باربری'}`, onWay = o => !!o.job && !o.noshow;
const driverSays = o => !sent(o) ? 'خبرش کردیم، منتظریم بیاد' : o.noshow ? 'به داوود خبر دادیم' : o.job ? `${esc(driver(o.job.d).name)} تو راهه` : o.ask || o.search && !o.stuck ? 'به راننده خبر دادیم' : 'داوود راننده رو می‌گه';
const loadCard = o => `<li><button class="${o.noshow ? 'go1 missed' : onWay(o) ? 'go1' : ''}" data-do="room" data-to="loads" data-id="${o.id}">${o.noshow ? '<em>راننده نیومد</em>' : o.changed && onWay(o) ? '<em>راننده عوض شد</em>' : ''}<b>${esc(who(o))}</b><small>${goes(o)}</small><strong>${driverSays(o)}</strong>${sent(o) ? ride(inCity(o)) : ''}</button></li>`;
const loadsPage = () => `<header class="whose which1"><h1>کدوم بار رو می‌بره؟</h1><p><span>روی اسمش بزنید</span></p></header><div class="rows" data-id="loads"><ul class="cards ${loads().length > 3 ? 'many' : ''}">${loads().map(loadCard).join('')}</ul></div><footer>${homeKey}</footer>`;
function loadPage(o) {
  const p = pendingOf(o.id), d = o.job && driver(o.job.d);
  const give = !sent(o) ? `تحویلِ ${esc(who(o))} بدید` : o.job ? `تحویلِ ${esc(d.name)} بدید` : driverSays(o);
  return `${whose(o)}<div class="rows" data-id="${o.id}"><ul class="plain1">${o.lines.map(l => `<li><img src="${src(l.image)}" alt=""><b>${esc(l.name)}</b><small>${esc(sizeOf(l))}</small><strong>${countOf(l)}</strong></li>`).join('')}</ul></div>
  <footer class="noline"><p class="give"><b>${give}</b>${sent(o) ? ride(inCity(o)) : ''}</p>${p ? fpressed(p) : !sent(o) ? fbutton('handed', [o.id], 'مشتری برد', 'go') : o.job ? fbutton('gone', [o.id], 'بار رفت', 'go') + (o.noshow ? `<p class="fb quiet1">راننده نیومد، به داوود خبر دادیم</p>${LONE && nextDriver(o) ? '<button class="again0" data-do="davAnswers">نمونه: داوود یکی دیگه فرستاد</button>' : ''}` : fbutton('noShow', [o.id], 'راننده نیومد', 'red')) : '<p class="fb left">هنوز راننده نیومده</p>'}${homeKey}</footer>`;
}
// ---------- «راهنما بفرست»: the number that called, and the site's address with how to use it goes there ----------
const spaced = s => persian([s.slice(0, 4), s.slice(4, 7), s.slice(7)].filter(Boolean).join(' '));
function guidePage() {
  const n = U.dial || '', full = n.length === 11, ok = full && isMobile(n), p = ok && byPhone(n), pend = pendingOf(n), before = ok && !pend && S.done.findLast(d => d.act === 'invite' && String(d.id) === n);
  const [name, sub] = !full ? ['', ''] : !ok ? ['این شماره موبایل نیست', 'پیامک بهش نمی‌رسه'] : p?.name ? [esc(called(p)), 'مشتریِ خودمونه'] : ['شماره‌ی تازه‌ست', 'هنوز مشتری نشده'];
  return `<header class="whose which1"><h1>راهنما بره برای کی؟</h1><p><span>شماره‌ای که زنگ زده رو بزنید</span></p></header><div class="rows pad" data-id="guide"><p class="number1" dir="ltr">${spaced(n) || '&nbsp;'}</p><p class="known ${full && !ok ? 'bad' : ''}"><b>${name || '&nbsp;'}</b><small>${sub || '&nbsp;'}</small></p>
  <div class="pad3" dir="ltr">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<button data-do="key" data-k="${k}" ${pend ? 'disabled' : ''}>${fa(k)}</button>`).join('')}<button class="wipe" data-do="key" data-k="&lt;" ${pend ? 'disabled' : ''}>پاک کن</button><button data-do="key" data-k="0" ${pend ? 'disabled' : ''}>${fa(0)}</button></div></div>
  <footer class="noline">${pend ? fpressed(pend) : ok ? fbutton('invite', [n], 'راهنما بفرست', 'go tall', `<small>${before ? `ساعتِ ${hour(before.at)} هم رفته` : 'با پیامک می‌ره براش'}</small>`) : '<p class="fb left tall"><b>راهنما بفرست</b><small>اول شماره رو بزنید</small></p>'}${homeKey}</footer>`;
}
// ---------- Which page ----------
// A job that has ended, or one left alone for ten minutes, goes back to the first page by itself. From one load it goes back to the loads.
function dadRoom() {
  if (U.room && Date.now() - U.roomAt > 10 * MIN && !S.pend.length) U.room = null;
  if (U.room === 'guide' && U.called && U.called === U.dial && !pendingOf(U.called)) { U.called = null; U.room = null; }
  if (U.room === 'loads' && U.at) { const o = order(U.at); if (!loads().includes(o) || o.noshow && U.missed === o.id && !pendingOf(o.id)) { const back = U.missed === U.at; U.at = U.missed = null; if (!back) U.room = null; } }
  if (U.room === 'loads' && !U.at && !loads().length) U.room = null;
  if (U.room === 'orders') { const o = order(U.at); if (!o || !toMake().includes(o)) U.room = null; }
  return U.room;
}
Object.assign(DO, {
  davAnswers() { askNow('dad', 'davAnswers', U.at); U.room = U.at = null; },
  room(d) { U.room = d.to || null; U.roomAt = Date.now(); U.pick = U.called = U.missed = null; U.dial = d.to === 'guide' ? '' : null; U.at = Number(d.id) || (d.to === 'orders' ? toMake().find(o => !pendingOf(o.id))?.id || toMake()[0]?.id : null); return () => { scrollTo(0, 0); const r = $('.dadroom .rows'); if (r) r.scrollTop = 0; }; },
  check(d) { U.roomAt = Date.now(); askNow(me(), 'check', Number(d.id), Number(d.i)); },
  key(d) { const k = d.k; U.roomAt = Date.now(); if (pendingOf(U.dial)) return; U.dial = k === '<' ? U.dial.slice(0, -1) : U.dial.length < 11 ? U.dial + k : U.dial; }
});
// After "send the guide" and "the driver didn't come" the page remembers what was pressed, to know where to go once it counts.
for (const [name, after1] of [['press', d => { if (d.by !== 'dad') return; U.roomAt = Date.now(); if (d.act === 'invite') U.called = U.dial; if (d.act === 'noShow') U.missed = U.at; }], ['undo', () => { U.called = U.missed = null; }]]) { const first = DO[name]; DO[name] = d => { first(d); after1(d); }; }
VIEW.dad = () => { const room = dadRoom(), o = order(U.at); return room ? `<div class="dadroom ${room} ${room === 'loads' && o ? 'one' : ''}">${room === 'guide' ? guidePage() : room === 'orders' ? orderPageDad(o) : o ? loadPage(o) : loadsPage()}</div>` : `<div class="screen dad home">${dadHome()}${wideDad() && document.fullscreenEnabled && !document.fullscreenElement ? '<button class="quiet full" data-do="full">تمامِ صفحه</button>' : ''}${LONE && !NET.on ? again0() : ''}</div>`; };
