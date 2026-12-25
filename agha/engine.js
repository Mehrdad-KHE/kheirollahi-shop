'use strict';
// Every rule of the work, from a customer's order to the driver's account. No page code here: online, this part runs on the server.
// Nobody has to remember anything: calls() is the one list of what needs a person, and the site does the rest.
// commit() is the only way anything changes: read the newest data, change it, let the clock act, save.
// The sample day starts afresh every morning on a phone of its own; the shared one only when Davood asks for it.
function load() { S = DB.read(); if (S?.v !== VERSION || !SHARED && S.made !== dayKey(Date.now())) S = seed('full'); applyPrices(); return S; }
function commit(run) { load(); const r = run ? run() : null; if (SHARED === 'here') duePress(); else tick(); applyPrices(); DB.write(S); return r; }
// '' : this phone alone. 'here': a page of the shared shop, where the clock runs on the server. 'there': the server itself.
let SHARED = '';
const order = id => S.orders.find(o => o.id === Number(id)), person = id => S.people.find(p => p.id === Number(id)), driver = id => S.drivers.find(d => d.id === id), route = id => S.routes.find(r => r.id === id), msg = id => S.msgs.find(m => m.id === id);
const nameOf = c => c === 'dav' ? 'داوود' : c === 'dad' ? '«آقا»' : driver(c)?.name || (person(c.slice(1)) ? called(person(c.slice(1))) : '');
function sms(to, text, link) { S.sms.push({id: ++S.seq, to, text, link, at: now()}); }
// A customer reads his messages in the language he uses the site in.
const smsTo = (who, fa1, en, link) => sms('p' + who, person(who).lang === 'en' ? en : fa1, link);

// Who did what, and when: one short line for every step of an order. "actor" is whoever caused the change; the site itself when nobody did.
let actor = null;
const note = (o, text) => (o.trail = o.trail || []).push({t: now(), by: actor || 'site', text});
const actorName = by => by === 'site' ? 'خودِ سایت' : by[0] === 'p' ? 'مشتری' : nameOf(by);

// ---------- An order and its money ----------
const sum = o => o.lines.reduce((a, l) => a + l.price * l.q, 0), total = o => sum(o) + (o.fare || 0);
// Three ways: the customer collects it, a driver takes it to a freight company, or a driver takes it to a customer inside Tehran.
const sent = o => o.way.kind !== 'pickup', inCity = o => o.way.kind === 'city', place = o => !sent(o) ? 'مغازه' : inCity(o) ? 'داخلِ تهران' : o.way.name || route(o.way.route).name, address = o => o.way.address || (inCity(o) || !sent(o) ? '' : route(o.way.route).address || '');
// Where an order stands. Only the last step of each kind is stored; everything else is read from it.
const stage = o => o.cancelled ? 'off' : o.doneAt ? 'done' : !o.paidAt ? 'pay' : !o.readyAt ? 'make' : o.job ? 'road' : o.ask ? 'ask' : 'ready';
const alive = () => S.orders.filter(o => !['off', 'done'].includes(stage(o)));
const wayTo = w => w.kind !== 'pickup' ? {kind: w.kind, route: w.route, name: w.name || '', city: w.city || '', address: w.address || ''} : {kind: 'pickup'};
// Staff and drivers call an order by its customer, never by a number.
const called = p => p.name || persian(p.phone), who = o => called(person(o.who)), where = o => [person(o.who).shop, inCity(o) ? 'تهران' : sent(o) ? o.way.city : ''].filter(Boolean).join('، '), load1 = o => 'بارِ ' + who(o);
const theLink = o => ({text: person(o.who).lang === 'en' ? 'See the order' : 'دیدنِ سفارش', order: o.id, who: o.who});

// ---------- What is in the shop ----------
// The site never takes an order for more than there is. Goods leave the count the moment they are paid for.
const keyOf = l => l.cut ? 'mesh-' + l.kind : l.id, unitsOf = l => l.cut ? l.cut / 100 : l.q;
const tooMuch = lines => { const want = new Map(); for (const l of lines) want.set(keyOf(l), (want.get(keyOf(l)) || 0) + unitsOf(l)); return lines.find(l => want.get(keyOf(l)) > left(keyOf(l))); };
const move = (lines, sign) => { for (const l of lines) { const s = S.stock[keyOf(l)]; if (s && s.n != null) s.n = Math.max(0, Math.round((s.n + sign * unitsOf(l)) * 100) / 100); } };
const stockRow = id => S.stock[id] = S.stock[id] || {n: null, point: 5};
function setStock(id, n) { stockRow(id).n = n; } function setPoint(id, n) { stockRow(id).point = n; }

// ---------- A suspicious order ----------
// Far above what this customer usually takes, or a colour he has never bought. Only somebody who has bought at least three times has a "usual".
const HABIT = 3, FAR = 5, paints = key => /^(gloss|matt|fabric)-/.test(key);
const before = (id, not) => S.orders.filter(o => o.who === id && o.paidAt && !o.cancelled && o.id !== not);
const usual = (id, pack, not) => { const l = before(id, not).flatMap(o => o.lines).filter(x => x.id === pack).map(x => x.q).sort((a, b) => a - b); return l.length ? l[l.length >> 1] : 0; };
function oddness(o) {
  const old = before(o.who, o.id); if (old.length < HABIT) return null; const seen = new Set(old.flatMap(x => x.lines).map(l => l.key));
  const times = Math.max(0, ...o.lines.filter(l => !l.cut).map(l => { const u = usual(o.who, l.id, o.id); return u && l.q >= 5 ? l.q / u : 0; })); if (times >= FAR) return {times: Math.round(times)};
  const fresh = o.lines.find(l => paints(l.key) && !seen.has(l.key)); return fresh ? {fresh: fresh.name} : null;
}
const oddWords = x => x.times ? `${fa(x.times)} برابرِ همیشه خواسته` : `تا حالا ${x.fresh} نبرده`;
function accept(id) { const o = order(id); if (!o?.odd || o.odd.ok) return false; o.odd.ok = now(); note(o, 'گفت قبوله'); smsTo(o.who, 'سفارشتان قبول شد و داریم آماده‌اش می‌کنیم.', 'Your order is accepted. We are preparing it.', theLink(o)); return true; }
// Not accepted: everything he paid goes back to the same card, and the goods go back on the site.
function refuseOrder(id) { const o = order(id); if (!o?.odd || o.odd.ok || o.cancelled) return false; o.cancelled = now(); o.refund = total(o); move(o.lines, 1); note(o, 'گفت قبول نیست'); smsTo(o.who, `این سفارش را نمی‌توانیم بفرستیم. ${money(o.refund)} به همان کارتی که پرداخت کردید برمی‌گردد.`, `We cannot send this order. ${o.refund.toLocaleString('en')} toman goes back to the card you paid with.`, theLink(o)); return true; }

// An order is final once it is placed and paid on the site. Nothing here lets the customer change it afterwards.
function placeOrder({who, lines, way}) {
  const p = person(who), o = {id: ++S.no, who: p.id, name: p.name, phone: p.phone, lines, way: wayTo(way), at: now(), tried: [], team: 'dad'};
  o.fare = sent(o) ? route(o.way.route).fare : 0; p.way = {...o.way}; S.orders.push(o); note(o, 'سفارش داد'); return o;
}
function pay(id) { // called only when the gateway itself has said yes
  const o = order(id); if (!o || o.cancelled || o.paidAt) return false; o.payNo = 100000 + (o.id * 7919) % 899999;
  o.paidAt = now(); move(o.lines, -1); const x = oddness(o); if (x) o.odd = x; note(o, 'پرداخت شد'); smsTo(o.who, 'پرداخت شد و سفارشتان ثبت شد. از این‌جا ببینید کجاست:', 'Payment received, your order is placed. See where it is:', theLink(o)); return true;
}

// ---------- Two teams: the father, and Davood ----------
// An order belongs to one of them, never to both. Davood can move it until the first thing has been ticked; from then on it is locked.
const held1 = o => !!o.odd && !o.odd.ok, begun = o => !!o.readyAt || o.lines.some(l => l.ok), toCollect = team => alive().filter(o => stage(o) === 'make' && !held1(o) && o.team === team);
function setTeam(id, team) { const o = order(id); if (!o || stage(o) !== 'make' || held1(o) || begun(o) || pendingOf(o.id) || !['dad', 'dav'].includes(team)) return false; o.team = team; note(o, team === 'dad' ? 'گفت «آقا» جمعش کنه' : 'گفت خودم جمعش می‌کنم'); return true; }
// What has been put aside for this order. The mark sits on the goods themselves, so it is still there when he comes back.
function check(id, i, team = 'dad') { const o = order(id), l = o?.lines[i]; if (!l || stage(o) !== 'make' || held1(o) || o.team !== team || pendingOf(o.id)) return false; if (l.ok) delete l.ok; else l.ok = true; return true; }
const unchecked = o => o.lines.filter(l => !l.ok).length, howMuch = l => l.cut ? span(l.cut) : `${fa(l.q)} تا ${l.label}`;

// ---------- Ready: one press ----------
function ready(id) { const o = order(id); if (!o || stage(o) !== 'make' || held1(o)) return false; o.readyAt = now(); note(o, 'گفت آماده شد'); if (sent(o)) smsTo(o.who, 'سفارشتان آماده شد. راننده که بار را برد، خبر می‌دهیم.', 'Your order is ready. We will tell you when the driver has taken it.', theLink(o)); else smsTo(o.who, 'سفارشتان آماده است. بیایید ببرید.', 'Your order is ready. Come and collect it.', theLink(o)); return true; }
// It is ready. If it goes by a driver, the site itself calls one straight away.
function allReady(id) { if (!ready(id)) return false; const o = order(id); if (sent(o)) { o.search = true; const d = nextDriver(o), by = actor; actor = null; if (d) askDriver(id, d); actor = by; } return true; }
function handed(id) { const o = order(id); if (!o || sent(o) || stage(o) !== 'ready') return false; o.doneAt = now(); note(o, 'گفت مشتری برد'); return true; }

// ---------- Drivers ----------
const loadText = o => `${packWords(o.lines)}، روی هم ${weight(o.lines)}`, shopAt = () => S.set.address || '(آدرسِ مغازه)';
// Who is here today stays as it was yesterday, until Davood or the driver himself changes it.
const isOff = d => !!S.off[d], setHere = (d, here) => { if (here) delete S.off[d]; else S.off[d] = true; }, jobsOf = d => S.orders.filter(o => o.job?.d === d && !o.doneAt && !o.cancelled), askedOf = d => alive().find(o => o.ask?.d === d);
const busy = d => !!askedOf(d) || !driver(d).agency && jobsOf(d).length > 0; // an agency has many cars, a driver has one
// Davood sets the usual fare and the most he pays, once, for every destination. Between them the site says yes by itself; above it, it asks the next one.
const fareOf = o => route(o.way.route).fare, most = o => Math.max(fareOf(o), route(o.way.route).max);
const setFare = (id, what, n) => { route(id)[what] = n; };
const nextDriver = o => S.set.order.find(d => !o.tried.includes(d) && !isOff(d) && !busy(d)) || null, waiting = o => S.set.order.filter(d => !o.tried.includes(d) && !isOff(d) && busy(d));
function askDriver(id, d) {
  const o = order(id), x = driver(d); if (!o || !x || !sent(o) || !['ready', 'ask'].includes(stage(o)) || busy(d)) return false;
  const old = o.ask; if (old) { sms(old.d, `${load1(o)} با کسِ دیگری می‌رود. ممنون.`); if (!o.tried.includes(old.d)) o.tried.push(old.d); }
  delete o.stuck; o.search = true; o.tried = o.tried.filter(i => i !== d); o.ask = {d, at: now()}; note(o, `به ${x.name} پیامک داد`);
  const n = plain(fareOf(o) / 1000), how = `کرایه را به هزار تومان بفرست، مثلاً ${n}. همان کرایه‌ی همیشه (${n}): ۱. نمی‌شود: ۲.`;
  sms(d, x.agency ? `سلام. یک ماشین برای همین حالا می‌خواهیم.\nبار: ${loadText(o)}\nاز: مغازه‌ی رنگ خیراللهی، ${shopAt()}\nبه: ${place(o)}، ${address(o)}\nگیرنده: ${who(o)}\n${how} وقتی رساند: ۳.` : `${load1(o)} آماده‌ی بردن است: ${loadText(o)}\nاز مغازه تا ${place(o)}، ${address(o)}.\nمیای؟ ${how}`);
  return true;
}
function passOn(o, d, said) { delete o.ask; if (!o.tried.includes(d)) o.tried.push(d); note(o, actor === d ? said : `${driver(d).name}: ${said}`); }
function offerFare(o, d, fare) { if (fare <= most(o)) return take(o, d, fare); sms(d, 'این کرایه از حدِ ما بیشتر است. این بار نه، ممنون که جواب دادی.'); passOn(o, d, `${thousand(fare)} خواست`); }
function take(o, d, fare) {
  const t = now(); for (const k of ['ask', 'stuck', 'search']) delete o[k];
  o.job = {d, fare, at: t, due: t + (S.set.come + S.set.trip) * MIN}; note(o, `میام، ${thousand(fare)}`);
  sms(d, `قبول، ${thousand(fare)}. ${driver(d).agency ? 'راننده بیاید' : 'بیا'} ${load1(o)} را از مغازه ببر${driver(d).agency ? 'د' : ''} ${place(o)}، ${address(o)}.\nگیرنده: ${who(o)}${inCity(o) ? '' : `، ${o.way.city}. کرایه‌ی باربری: پس‌کرایه`}.\nوقتی رسید، ۳ بفرست.`);
}
// The driver took the load away. One touch in the shop; if nobody touched, his "3" says so as well.
function gone(id) { const o = order(id); if (!o?.job || o.job.gone || o.doneAt) return false; o.job.gone = now(); delete o.noshow; delete o.changed; note(o, 'گفت بار رفت'); o.job.due = now() + S.set.trip * MIN; smsTo(o.who, `سفارشتان راه افتاد به طرفِ ${place(o)}.`, 'Your order is on its way.', theLink(o)); return true; }
function finish(id) {
  const o = order(id); if (!o?.job || o.doneAt) return false; o.job.gone = o.job.gone || now(); delete o.noshow; delete o.changed; delete o.job.late; o.doneAt = now(); o.sure = 'asked'; note(o, 'گفت رسید');
  sms(o.job.d, `ممنون. ${thousand(o.job.fare)} برای ${load1(o)} رفت توی حسابت.`);
  smsTo(o.who, `راننده می‌گوید سفارشتان رسید به ${inCity(o) ? 'آدرسِ شما' : place(o)}. درست است؟ بله: ۱. نه: ۲.`, 'The driver says your order has arrived. Is that right? Yes: 1. No: 2.', theLink(o)); return true;
}
// The one thing the father reports: the driver did not come. No clock does it. Davood hears of it and one press of his sends another.
// Until then nothing is taken from the first driver: if he turns up after all, "بار رفت" still works.
function noShow(id) { const o = order(id); if (!o?.job || o.job.gone || o.noshow) return false; o.noshow = {at: now()}; if (!driver(o.job.d).agency) setHere(o.job.d, false); note(o, `گفت ${driver(o.job.d).name} نیومد`); return true; }
function sendOther(id, d) {
  const o = order(id), x = driver(d), j = o?.job; if (!o?.noshow || !j || j.gone || !x || busy(d) && j.d !== d) return false;
  sms(j.d, `${load1(o)}: دیگر نیا، با کسِ دیگری رفت. ممنون.`); delete o.job; delete o.noshow; if (!o.tried.includes(j.d)) o.tried.push(j.d); o.changed = true; return askDriver(id, d);
}
// The driver says delivered and the customer says no: Davood finds out, and says which is true.
function truth(id, arrived) { const o = order(id); if (!o?.claim) return false; delete o.claim; note(o, arrived ? 'گفت رسیده' : 'گفت نرسیده'); if (arrived) { o.sure = 'yes'; smsTo(o.who, `پیگیری کردیم، بار رسیده به ${place(o)}.`, 'We checked: your order has arrived.', theLink(o)); return true; } delete o.doneAt; delete o.sure; o.job.due = now() + 30 * MIN; delete o.job.asked; delete o.job.late; sms(o.job.d, `مشتری می‌گوید ${load1(o)} نرسیده. نگاه کن کجاست. رسید، ۳ بفرست.`); smsTo(o.who, 'راننده دارد می‌رود دنبالش. رسید، خبر می‌دهیم.', 'The driver is looking into it. We will tell you when it arrives.', theLink(o)); return true; }
function askArrived(id) { const o = order(id); if (!o?.job) return false; o.job.asked = now(); note(o, 'از راننده پرسید رسوندی؟'); delete o.job.late; sms(o.job.d, `${load1(o)} را رسوندی؟ اگر رسیده، ۳ بفرست.`); return true; }
// Nobody could take it: ask everybody who is here once more, or ask the agency's manager for a car.
function askAgain(id) { const o = order(id); if (!o?.stuck) return false; delete o.stuck; o.tried = []; o.search = true; note(o, 'گفت دوباره بپرس'); return true; }
const noDriver = () => alive().find(o => o.stuck || o.readyAt && sent(o) && !o.job && !o.ask);
function agencyCar() { const a = S.drivers.find(d => d.agency), o = noDriver(); S.agencyAt = now(); return o && !busy(a.id) ? askDriver(o.id, a.id) : (sms(a.id, 'سلام. رنگ خیراللهی. امروز راننده کم داریم، یک ماشین می‌خواهیم.'), true); }

// ---------- What a customer asks the shop: four fixed kinds ----------
// The site answers what it can by itself (where is my load, less than 80 kilos of a special colour); only the rest reaches Davood.
function askShop(who1, {kind, code, kilo, text, photo, order: of}) {
  if (kind === 'color' && !(kilo >= S.set.kilo) || ['bad', 'other'].includes(kind) && !String(text || '').trim()) return false;
  const m = {id: 'm' + ++S.seq, who: who1, kind, code, kilo, text: String(text || '').trim().slice(0, 400), photo, order: of, at: now()}; S.msgs.push(m); return m.id;
}
const msgLine = m => m.kind === 'color' ? `رنگِ خاص، کُدِ ${persian(m.code)}، ${fa(m.kilo)} کیلو` : m.text;
const READY = {
  color: {yes: ['می‌سازیم', 'آماده شد خبرش می‌کنیم', 'می‌سازیم. آماده شد، خبرتان می‌کنیم.', 'Yes, we will make it. We will tell you when it is ready.'], no: ['نمی‌سازیم', 'این رنگ رو نمی‌زنیم', 'این رنگ را نمی‌سازیم.', 'We do not make this colour.']},
  bad: {yes: ['عوضش می‌کنیم', 'سالمش رو می‌فرستیم', 'ببخشید. سالمش را برایتان می‌فرستیم.', 'Sorry about that. We will send you a good one.'], no: ['بیارش مغازه', 'باید ببینیمش', 'لطفاً بیاوریدش مغازه تا ببینیم.', 'Please bring it to the shop so we can look at it.']},
  other: {yes: ['باشه', 'حواسمون هست', 'باشد، حواسمان هست.', 'All right, noted.'], no: ['زنگ می‌زنم بهش', 'تلفنی حرف می‌زنیم', 'به شما زنگ می‌زنیم.', 'We will call you.']}
};
function answer(id, how, own) { const m = msg(id); if (!m || m.answer) return false; const r = READY[m.kind][how], en = person(m.who).lang === 'en', text = how === 'own' ? String(own || '').trim() : r[en ? 3 : 2]; if (!text) return false; m.answer = {how, text, at: now()}; sms('p' + m.who, text, {text: en ? 'See the answer' : 'دیدنِ جواب', who: m.who, help: true}); return true; }

// ---------- What a driver writes back ----------
function reply(d, text) { actor = d; try { return answerOf(d, text); } finally { actor = null; } }
function answerOf(d, text) {
  S.sms.push({id: ++S.seq, to: d, dir: 'in', text, at: now()});
  if (d === 'dav') return davood(text); if (d[0] === 'p') return customer(Number(d.slice(1)), text);
  const s = latin(text).replace(/‌/g, '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').trim(), n = Number((s.match(/\d+/) || [])[0]), alone = /^\d+$/.test(s);
  const jobs = jobsOf(d), asked = askedOf(d), late = jobs.find(o => o.job.asked), say = t => sms(d, t);
  const of = S.which[d]; if (of) { delete S.which[d]; const o = alone && jobs.find(x => x.id === of[n - 1]); if (o) return finish(o.id); }
  if (/نیستم/.test(s)) { setHere(d, false); if (asked) passOn(asked, d, 'امروز نیست'); return say('باشه، دیگر چیزی نمی‌فرستیم. اگر برگشتی، بنویس «هستم».'); }
  if (/هستم/.test(s)) { setHere(d, true); return say('خوش آمدی. بار که بود، خبرت می‌کنیم.'); }
  if (late && !/[13]/.test(s) && (n === 2 || /نه|نرس|راه|هنوز|دقیقه/.test(s))) { late.job.due = now() + 30 * MIN; delete late.job.asked; delete late.job.late; return say('باشه. وقتی رسید، ۳ بفرست.'); }
  if (n === 3 && alone || /^(رسوند|رسید|تحویل)/.test(s)) {
    if (!jobs.length) return say('الان باری دستت نیست.'); if (jobs.length === 1) return finish(jobs[0].id);
    S.which[d] = jobs.map(o => o.id); return say('کدام بار؟ ' + jobs.map((o, i) => `${load1(o)}: ${plain(i + 1)}`).join('. ') + '.');
  }
  if (n === 2 && alone || /^نه|نمی|نمیا|نمیر/.test(s)) {
    if (asked) { passOn(asked, d, alone ? 'نمی‌تواند' : text.trim()); return say('باشه، ممنون.'); }
    if (jobs.length === 1 && jobs[0].job.gone) return say('بار دستِ توست. اگر نمی‌رسانی، به مغازه زنگ بزن.');
    if (jobs.length === 1) { const o = jobs[0]; delete o.job; delete o.noshow; o.changed = true; passOn(o, d, alone ? 'نتوانست بیاید' : text.trim()); o.search = true; return say('باشه. می‌دهیم به کسِ دیگری.'); } return say(jobs.length ? 'به مغازه زنگ بزن و بگو کدام بار.' : 'الان چیزی نپرسیده بودیم.');
  }
  if (asked) {
    if (n === 1 && alone || /^(اره|آره|بله|میام|میایم|باشه|اوکی|چشم)/.test(s) && !n) return offerFare(asked, d, fareOf(asked));
    if (n >= 10) return offerFare(asked, d, n >= 10000 ? n : n * 1000);
    return say('متوجه نشدم. میای: کرایه را به هزار تومان بفرست، مثلاً ۲۵۰. نمی‌شود: ۲.');
  }
  say(jobs.length ? 'وقتی رسید، ۳ بفرست. اگر نمی‌توانی ببری، ۲.' : isOff(d) ? 'اگر برگشتی، بنویس «هستم».' : 'ممنون. الان باری نیست.');
}
// Davood can answer from his own messages too, wherever he is. One question at a time.
function davood(text) {
  const q = S.dq && calls().find(c => c.key === S.dq), n = Number((latin(text).match(/\d+/) || [])[0]); if (!q) return sms('dav', 'الان سؤالی نمانده.'); if (q.kind === 'msg') return sms('dav', 'این یکی را از توی صفحه‌ات جواب بده.', {text: 'باز کردنِ صفحه', dav: true});
  const id = q.id, yes = {odd: () => accept(id), late: () => finish(id), claim: () => truth(id, true), noshow: () => sendOther(id, nextDriver(q.o)), stuck: () => askAgain(id)}, no = {odd: () => refuseOrder(id), late: () => askArrived(id), claim: () => truth(id, false)};
  const f = n === 1 ? yes[q.kind] : n === 2 ? no[q.kind] : null; if (f) f(); else sms('dav', 'متوجه نشدم. ' + question(q));
}
function customer(who1, text) {
  const n = Number((latin(text).match(/\d+/) || [])[0]), o = S.orders.filter(x => x.who === who1 && !x.cancelled && x.sure === 'asked').at(-1), say = (t, e) => smsTo(who1, t, e); if (!o) return say('ممنون. پیامتان رسید.', 'Thank you, message received.');
  if (n !== 1 && n !== 2) return say('بله: ۱. نه: ۲.', 'Yes: 1. No: 2.'); return arrived(o.id, n === 1);
}
function arrived(id, yes) { const o = order(id); if (o?.sure !== 'asked') return false; if (yes) { o.sure = 'yes'; note(o, 'گفت رسید'); return true; } o.sure = 'no'; o.claim = now(); note(o, 'گفت نرسیده'); return true; }

// ---------- A driver's account: what he has carried since the last time he was paid ----------
// Settled at any moment. A load still under way, or one the customer says didn't arrive, is not counted yet.
const openAccount = d => S.orders.filter(o => o.job?.d === d && o.doneAt && !o.claim && !o.job.settle).map(o => ({order: o.id, at: o.doneAt, who: who(o), to: place(o), city: inCity(o), address: address(o), fare: o.job.fare, of: o.job})).sort((a, b) => a.at - b.at);
const owed = d => openAccount(d).reduce((a, x) => a + (x.fare || 0), 0), lastSettle = d => S.settles.filter(x => x.d === d).at(-1);
function settle(d) { const l = openAccount(d); if (!l.length) return false; const x = {id: ++S.seq, d, at: now(), total: owed(d), jobs: l.map(({of, ...j}) => j)}; for (const i of l) i.of.settle = x.id; S.settles.push(x); sms(d, `تسویه شد: ${fa(l.length)} بار، ${money(x.total)}. دستت درد نکند.`); return true; }

// ---------- Prices ----------
const allPacks = () => [...ITEMS.filter(i => i.packs).flatMap(i => i.packs.map(v => ({id: v.id, name: i.name, label: v.label, image: v.image, key: i.key}))), ...S.set.mesh.map(n => ({id: 'mesh-' + n, name: 'توریِ ' + fa(n), label: 'هر متر مربع', image: 'mesh', key: 'mesh'}))];
const unpriced = () => allPacks().filter(x => priceOf(x.id) == null), lows = () => allPacks().filter(x => isLow(x.id));
function setPrice(id, n) { S.set.price[id] = n; }
function setPrices(list) { S.set.old = {at: now(), price: Object.fromEntries(list.map(x => [x.id, priceOf(x.id)]))}; for (const x of list) setPrice(x.id, x.price); }
function oldPrices() { if (!S.set.old) return false; Object.assign(S.set.price, S.set.old.price); delete S.set.old; return true; }
function addGoods({name, label, price, photo, tab, group, at}) { const id = 'own-' + ++S.seq; S.photos[id] = photo; S.added.push({id, name, label, price, tab, group, at}); setPrice(id, price); return id; }
function dropGoods(id) { S.added = S.added.filter(a => a.id !== id); delete S.photos[id]; delete S.set.price[id]; delete S.stock[id]; }

// ---------- The clock: everything the site does by itself ----------
// What needs a person right now. An empty list = "all is well".
function calls() {
  const l = [], add = (kind, o, at) => l.push({kind, o, id: o.id, who: 'dav', key: kind + o.id + at});
  for (const o of S.orders) {
    if (o.cancelled) continue; if (o.claim) { add('claim', o, o.claim); continue; } if (o.doneAt) continue; const j = o.job;
    if (held1(o)) add('odd', o, o.paidAt); else if (o.noshow) add('noshow', o, o.noshow.at); else if (j?.late) add('late', o, j.late); else if (o.stuck) add('stuck', o, o.stuck);
  }
  for (const m of S.msgs) if (!m.answer) l.push({kind: 'msg', m, id: m.id, who: 'dav', key: m.id});
  const rank = ['claim', 'noshow', 'stuck', 'late', 'odd', 'msg']; return l.sort((a, b) => rank.indexOf(a.kind) - rank.indexOf(b.kind) || String(a.id).localeCompare(String(b.id)));
}
const callsFor = who1 => calls().filter(c => c.who === who1), callsOf = (...kinds) => calls().filter(c => kinds.includes(c.kind));
function question({kind, o, m}) {
  const n = o && load1(o), w = o?.job ? driver(o.job.d).name : '';
  return {odd: () => `سفارشِ ${who(o)} مشکوک است: ${oddWords(o.odd)}. قبول: ۱. قبول نیست: ۲.`, late: () => `${w} هنوز نگفته ${n} رسیده. رسیده بود: ۱. دوباره از خودش بپرسیم: ۲.`, msg: () => `${called(person(m.who))}: ${msgLine(m)}`,
    claim: () => `${w} می‌گوید ${n} را رسانده، ${who(o)} می‌گوید نه. رسیده: ۱. نرسیده: ۲.`, stuck: () => `برای ${n} راننده‌ای نماند. دوباره از همه بپرسیم: ۱.`,
    noshow: () => { const x = nextDriver(o); return `«آقا» می‌گوید ${w} نیامد و ${n} مانده. ${x ? `${driver(x).name} برود: ۱.` : 'راننده‌ی آزادی نیست. از صفحه‌ات ببین.'}`; }}[kind]();
}
// The father types a caller's number and a link goes out. The same number may be sent again as often as he likes.
const byPhone = n => S.people.find(p => p.phone === tidyPhone(n));
function invite(n) { if (!isMobile(n)) return false; let p = byPhone(n); if (!p) S.people.push(p = {id: Math.max(...S.people.map(x => x.id)) + 1, name: '', phone: tidyPhone(n), account: false, way: {kind: 'pickup'}}); p.invited = now(); sms('p' + p.id, 'سلام. رنگ خیراللهی. از این‌جا قیمتِ امروز را ببینید و سفارش بدهید.\n۱. صفحه را باز کنید و یک بار ثبت‌نام کنید.\n۲. کنارِ هر جنس + را بزنید.\n۳. پرداخت کنید. خودتان می‌برید یا می‌فرستیم.', {text: 'باز کردنِ صفحه', who: p.id}); return true; }
// A press waits a few seconds before it counts, so a slip can be taken back. Each thing can be pressed once: the first press wins on
// every screen, and the others are told who it was. "must" is what the screen showed when it was pressed; if it is no longer so, the press is refused.
const ACTS = {invite, allReady, noShow, sendOther, gone, finish, askArrived, truth, handed, settle, accept, refuseOrder, answer, askAgain};
const stamp = id => { const m = msg(id); if (m) return 'm' + !!m.answer; const o = order(id); return o ? [stage(o), o.ask?.at, o.job?.at, o.job?.gone, o.job?.late, o.claim, o.noshow?.at, o.odd?.ok, o.team, o.stuck, o.tried?.length].join() : driver(id) ? 's' + openAccount(id).length + S.settles.length : 'x'; };
const pendingOf = id => S.pend.find(p => String(p.id) === String(id));
function run(p) { S.pend = S.pend.filter(x => x !== p); const ok = ask1(p.by, 'act', [p.act, p.args, p.must]) !== false; if (ok) { S.done.push({id: p.id, act: p.act, label: p.label, by: p.by, at: p.at}); if (S.done.length > 60) S.done.shift(); } }
function press(by, act, args, label, must, wait = 5000) {
  const id = args[0], p = pendingOf(id); if (p) return p; if (must !== undefined && must !== stamp(id)) return S.done.findLast(d => String(d.id) === String(id)) || {late: true};
  S.pend.push({n: ++S.seq, id, by, act, args, label, must: stamp(id), at: now(), due: Date.now() + wait, wait}); return null;
}
const undo = n => { S.pend = S.pend.filter(p => p.n !== Number(n)); };

const duePress = () => { for (let p; p = S.pend.find(x => Date.now() >= x.due);) run(p); };
function step() {
  const t = now(), due = S.pend.find(p => Date.now() >= p.due); if (due) { run(due); return true; }
  const list = calls(), keys = new Set(list.map(c => c.key)); for (const k in S.calls) if (!keys.has(k)) delete S.calls[k]; if (S.dq && !keys.has(S.dq)) S.dq = null;
  for (const c of list) { const x = S.calls[c.key] = S.calls[c.key] || {at: t}; if (S.dq || x.told || pendingOf(c.id)) continue; if (t >= x.at + (c.kind === 'noshow' ? 0 : S.set.nag * MIN)) { x.told = true; S.dq = c.key; sms('dav', question(c), {text: 'باز کردنِ صفحه', dav: true}); return true; } }
  for (const o of S.orders) {
    if (o.cancelled || o.doneAt || !o.readyAt || !sent(o) || pendingOf(o.id)) continue;
    if (o.ask) { if (S.robot && t >= o.ask.at + ROBOT.yes) { reply(o.ask.d, '۱'); return true; } if (t >= o.ask.at + S.set.answer * MIN) { passOn(o, o.ask.d, 'جواب نداد'); return true; } continue; }
    const j = o.job; if (j) { if (S.robot && j.gone && t >= j.gone + ROBOT.there) { finish(o.id); return true; } if (j.late || o.noshow) continue; if (!j.asked && t >= j.due) { askArrived(o.id); return true; } if (j.asked && t >= j.asked + S.set.late * MIN) { j.late = t; return true; } continue; }
    if (o.stuck) continue; const d = nextDriver(o); if (d) { askDriver(o.id, d); return true; } if (!waiting(o).length) { o.stuck = t; return true; }
  }
  return false;
}
// Where nobody holds the drivers' phones, they answer by themselves: yes after a few seconds, and arrived two minutes after leaving.
const ROBOT = {yes: 6000, there: 2 * MIN};
function tick() { for (let i = 0; i < 80 && step(); i++); }
// The next moment at which the clock will do something; the sample's "move the time" button jumps there.
function nextMoment() {
  const l = [], T = S.set; for (const c of calls()) { const x = S.calls[c.key]; if (x && !x.told && !S.dq) l.push(x.at + T.nag * MIN); }
  for (const o of S.orders) { if (o.cancelled || o.doneAt || !o.readyAt || !sent(o)) continue; const j = o.job; if (o.ask) l.push(o.ask.at + (S.robot ? ROBOT.yes : T.answer * MIN)); else if (S.robot && j?.gone) l.push(j.gone + ROBOT.there); else if (j && !j.late && !o.noshow) l.push(j.asked ? j.asked + T.late * MIN : j.due); }
  const next = l.filter(t => t > now()); return next.length ? Math.min(...next) : null;
}

// ---------- Everything a page may ask for ----------
// Each one says who may ask it, and checks what it is given: the pages can be read and changed by anybody, so nothing they send is believed.
const MAY = {dad: ['invite', 'allReady', 'noShow', 'gone', 'handed'], dav: ['allReady', 'handed', 'sendOther', 'finish', 'askArrived', 'truth', 'settle', 'accept', 'refuseOrder', 'answer', 'askAgain']};
const whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max, text1 = (s, max) => String(s ?? '').trim().slice(0, max), pictureOk = s => typeof s === 'string' && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(s) && s.length < 90000;
const own = (o, w) => o && o.who === w ? o : null;
const OPS = {
  // a customer; w is his own number, never one he sends
  place: ['p', (w, {bag, pieces, way}) => {
    const lines = []; for (const [id, q] of Object.entries(bag || {})) { if (!PACKS.has(id) || PACKS.get(id).v.off || !whole(q, 999) || !q) return false; lines.push(packLine(id, q)); }
    for (const m of pieces || []) { if (!S.set.mesh.includes(m.kind) || !S.set.widths.some(x => x.on && x.w === m.width) || !whole(m.cut, 9999) || !m.cut) return false; lines.push(meshLine({kind: m.kind, width: m.width, cut: m.cut})); }
    const r = route(way?.route), kind = way?.kind; if (!lines.length || lines.length > 80 || S.orders.length > 1500 || tooMuch(lines) || !(kind === 'pickup' || kind === 'city' && r?.city || kind === 'freight' && r && !r.city)) return false;
    const o = placeOrder({who: w, lines, way: {kind, route: way.route, name: text1(way.name, 60), city: text1(way.city, 40), address: text1(way.address, 200)}}); pay(o.id); return o.id;
  }],
  lang: ['p', (w, l) => { person(w).lang = l === 'en' ? 'en' : 'fa'; }], seen: ['p', w => { for (const m of S.msgs) if (m.who === w && m.answer) m.seen = true; }], arrived: ['p', (w, id, yes) => !!own(order(id), w) && arrived(id, !!yes)],
  ask: ['p', (w, x) => { if (!['color', 'bad', 'other'].includes(x?.kind) || x.kind === 'color' && !RAL.some(r => r[0] === x.code)) return false; return askShop(w, {kind: x.kind, code: x.code, kilo: whole(x.kilo, 5000) ? x.kilo : 0, text: x.text, photo: pictureOk(x.photo) ? x.photo : undefined, order: own(order(x.order), w)?.id}); }],
  // nobody works in the shop of a sample: this does what the shop or the driver would do next
  onward: ['p', (w, id) => { const o = own(order(id), w); if (!o || held1(o) || o.cancelled || o.doneAt) return false; actor = null; const s = stage(o); if (s === 'make') return ready(o.id); if (!sent(o)) return handed(o.id); if (!o.job) { const d = o.ask?.d || nextDriver(o) || 'ag'; delete o.ask; take(o, d, fareOf(o)); return gone(o.id); } return o.job.gone ? finish(o.id) : gone(o.id); }],
  // the father and Davood
  act: ['dad dav', (by, name, args, must) => MAY[by].includes(name) && Array.isArray(args) && (must === undefined || must === stamp(args[0])) && ACTS[name](...args)], check: ['dad dav', (by, id, i) => check(id, i, by)],
  davAnswers: ['dad', (by, id) => { const o = order(id), d = o && nextDriver(o); actor = 'dav'; return !!d && sendOther(id, d); }],
  team: ['dav', (by, id, t) => setTeam(id, t)], here: ['dav', (by, d, on) => !!driver(d) && setHere(d, !!on)], agency: ['dav', () => agencyCar()], own: ['dav', (by, id, t) => answer(id, 'own', text1(t, 400))],
  stock: ['dav', (by, id, n) => (n === null || whole(n, 99999)) && known(id) && setStock(id, n)], point: ['dav', (by, id, n) => whole(n, 99999) && known(id) && setPoint(id, n)], price: ['dav', (by, id, n) => whole(n, 1e10) && n > 0 && known(id) && setPrice(id, n)], fare: ['dav', (by, id, n) => whole(n, 1e9) && !!route(id) && setFare(id, 'fare', n)], max: ['dav', (by, id, n) => whole(n, 1e9) && !!route(id) && setFare(id, 'max', n)],
  prices: ['dav', (by, l) => Array.isArray(l) && l.every(x => known(x.id) && whole(x.price, 1e10) && x.price > 0) && setPrices(l.map(({id, price}) => ({id, price})))], oldPrices: ['dav', () => oldPrices()],
  addGoods: ['dav', (by, a) => { const g = GOODS[a.tab]?.groups[a.group]; if (!g || !text1(a.name, 60) || !text1(a.label, 40) || !whole(a.price, 1e10) || !a.price || !(pictureOk(a.photo) || /^assets\/[\w-]+\.webp$/.test(a.photo))) return false; const id = addGoods({name: text1(a.name, 60), label: text1(a.label, 40), price: a.price, photo: a.photo, tab: a.tab, group: a.group, at: Math.min(a.at | 0, g.items.length)}); setStock(id, null); return id; }], dropGoods: ['dav', (by, id) => S.added.some(a => a.id === id) && dropGoods(id)],
  fresh: ['dav', () => { const keep = S.robot; S = seed('full'); S.robot = keep; }]
};
const known = id => allPacks().some(x => x.id === id);
// Runs one of them for whoever asks. false means no.
function serve(by, op, args) {
  const role = by[0] === 'p' ? 'p' : by, o = Object.prototype.hasOwnProperty.call(OPS, op) && OPS[op]; if (!o || !o[0].split(' ').includes(role)) return false; actor = by;
  try { const r = o[1](role === 'p' ? Number(by.slice(1)) : by, ...args); return r === undefined ? true : r; } finally { actor = null; }
}
// What a page asks: done here at once, and, where the shop is shared, sent to the server as well (net.js puts itself in between).
let ask1 = serve; const askNow = (by, op, ...args) => commit(() => ask1(by, op, args));

// ---------- Signing in ----------
// Name and code, or number and code. A name nobody has yet opens a new account at once; nothing is sent and no code is awaited (a sample).
const flatName = s => latin(s ?? '').toLowerCase().replace(/[‌\s]/g, '').replace(/[ًٌٍَُِّْٔ]/g, '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/آ|أ/g, 'ا'), bare = s => flatName(s).replace(/^(اقای?|خانم)/, '');
const coded = name => S.people.filter(p => p.account && p.code && [p.name, p.en].some(n => n && bare(n) === bare(name) && bare(name)));
const hide = (id, code) => latin(code || '') && scramble(`رنگ:${id}:${latin(code)}`), fits = (p, code) => !!p.code && p.code === hide(p.id, code);
const newPerson = (name, tel, code, lang) => { let p = tel && byPhone(tel); if (!p) { const id = Math.max(...S.people.map(x => x.id)) + 1; S.people.push(p = {id, phone: tel ? tidyPhone(tel) : '0900' + String(id).padStart(7, '0'), way: {kind: 'pickup'}}); } Object.assign(p, {name: text1(lang === 'en' ? name : persian(name), 40), account: true, born: now(), code: hide(p.id, code), ...(lang === 'en' ? {lang} : {})}); return p; };
function letIn({name, tel, code, lang}) {
  const t = text1(name, 40), c = latin(text1(code, 40)); if (tel !== undefined) { if (!t) return 'name'; if (!isMobile(tel)) return 'phone'; const p = byPhone(tel); return p?.account ? 'taken' : newPerson(t, tel, c, lang).id; }
  if (S.people.length > 500) return 'full'; if (!t) return 'name'; if (isMobile(t)) { const p = byPhone(t); return !p?.account ? 'unknown' : fits(p, c) ? p.id : 'wrong'; } if (/\d{4}/.test(latin(t))) return 'phone';
  const l = coded(t), p = l.find(x => fits(x, c)); return p ? p.id : l.length ? 'wrong' : newPerson(t, '', c, lang).id;
}
// What each one is given to see. A customer gets the goods and only what is his own; the father gets no prices; nobody gets a code.
const plainPerson = ({code, ...p}) => p;
function viewFor(by) {
  const set = {...S.set}, base = {v: S.v, made: S.made, now: now(), seq: S.seq, no: S.no, born: S.born, robot: S.robot, week: 0, calls: {}, done: [], pend: [], sms: [], codes: {}, which: {}, dq: null, off: {}, settles: [], drivers: [], photos: S.photos, added: S.added, stock: Object.fromEntries(Object.entries(S.stock).map(([k, s]) => [k, {n: s.n, point: 0}])), routes: S.routes.map(({max, ...x}) => ({...x, max: 0}))};
  if (by === 'dav') return {...S, now: now(), sms: [], pend: [], done: [], people: S.people.map(plainPerson)};
  if (by === 'dad') return {...S, now: now(), sms: [], pend: [], done: [], settles: [], msgs: [], stock: {}, routes: S.routes.map(x => ({...x, fare: 0, max: 0})), people: S.people.map(plainPerson), orders: S.orders.filter(o => stage(o) !== 'done' && stage(o) !== 'off').map(o => ({...o, fare: 0, trail: [], lines: o.lines.map(l => ({...l, price: 0, metre: 0}))})), set: {...set, price: {}}};
  const w = by ? Number(by.slice(1)) : 0; delete set.order; return {...base, set: {...set, order: []}, people: S.people.filter(p => p.id === w).map(plainPerson), msgs: S.msgs.filter(m => m.who === w), orders: S.orders.filter(o => o.who === w).map(({trail, tried, team, noshow, stuck, ask, search, ...o}) => ({...o, tried: [], trail: [], odd: o.odd && {ok: o.odd.ok}, ...(o.job ? {job: {gone: o.job.gone, at: o.job.at}} : {})}))};
}
