'use strict';
// Everything invented for the sample: people, numbers, drivers, freight companies, past orders. Customers' names come from names.js.
// The sample opens at 10 in the morning, Tehran time, on a day the shop is open.
function tenOClock() { let t = Math.floor((Date.now() + TEHRAN) / DAY) * DAY - TEHRAN + 600 * MIN; if (new Date(t + TEHRAN).getUTCDay() === 5) t += DAY; return t; }
function seed(kind) {
  const start = tenOClock(), freight = (r, city) => ({kind: 'freight', route: r, name: '', city, address: ''}), P = packLine;
  const one1 = (id, shop, way, more = {}) => ({id, name: CUSTOMERS[id], shop, phone: '090000000' + String(id).padStart(2, '0'), account: true, way, ...more});
  S = {v: VERSION, made: dayKey(Date.now()), seq: 100, no: 1000, offset: start - Date.now(), born: start, orders: [], sms: [], msgs: [], settles: [], calls: {}, done: [], pend: [], off: {}, which: {}, codes: {}, dq: null, stock: {}, photos: {}, added: [], robot: typeof LONE === 'undefined' || LONE,
    // Minutes, fares, stock and the 80 kilos are trial values; Davood sets the real ones. price: null means no price yet. mesh, widths: what customers can choose.
    set: {answer: 10, come: 20, trip: 90, late: 15, nag: 5, kilo: 80, order: ['d1', 'd2', 'd3', 'ag'], address: '', price: {squeegee: null}, mesh: [...ON_SITE], widths: [{w: 150, on: true}, {w: 210, on: true}]},
    drivers: [{id: 'd1', name: 'آقا ناصر', phone: '09000000031', color: '#1769aa'}, {id: 'd2', name: 'آقا مهدی', phone: '09000000032', color: '#7a3e9d'}, {id: 'd3', name: 'آقا رضا', phone: '09000000034', color: '#0f7a4d'}, {id: 'ag', name: 'آژانس', phone: '09000000033', color: '#c77700', agency: true}],
    routes: [{id: 'r1', name: 'باربری راه سبز', address: 'میدونِ شوش', fare: 250000, max: 300000}, {id: 'r2', name: 'باربری کوه آبی', address: 'خیابونِ شوش', fare: 320000, max: 380000}, {id: 'rx', name: 'باربریِ دیگه', address: '', fare: 300000, max: 380000}, {id: 'r3', name: 'داخلِ تهران', fare: 180000, max: 250000, city: true}],
    people: [one1(1, 'چاپ پارچه', freight('r1', 'تبریز')), one1(2, 'تابلوسازی', freight('r2', 'آمل')), one1(3, 'چاپ کفش', {kind: 'pickup'}), one1(4, 'چاپ کارتن', freight('r1', 'اصفهان')), one1(5, 'چاپ تیشرت', {kind: 'city', route: 'r3', city: 'تهران', address: 'خیابونِ سرو، پلاکِ ۵، طبقه‌ی دوم'}), one1(6, 'چاپ پلاستیک', freight('r2', 'بابل')), one1(7, 'چاپ پارچه', freight('r1', 'شیراز')),
      one1(8, 'چاپ پلاستیک', {kind: 'city', route: 'r3', city: 'تهران', address: 'خیابونِ لاله، کوچه‌ی یاس، پلاکِ ۱۲'}), one1(9, 'چاپ لیوان', {kind: 'pickup'}, {born: start - 40 * MIN}), one1(10, 'چاپ پارچه', {kind: 'pickup'}), one1(11, 'چاپ کیسه', freight('r1', 'قم')), one1(12, 'چاپخونه', {kind: 'city', route: 'r3', city: 'تهران', address: 'خیابونِ بهار، پلاکِ ۷'}), one1(13, 'تابلوسازی', freight('r2', 'ساری')),
      // Three ready customers for whoever tries the sample. Their codes are sample codes for these pages only, printed beside the links.
      ...[[21, '۱', {kind: 'city', route: 'r3', city: 'تهران', address: 'خیابونِ سرو، پلاکِ ۵، طبقه‌ی دوم'}], [22, '۲', freight('r2', 'آمل')], [23, '۳', {kind: 'pickup'}]].map(([id, n, way]) => ({...one1(id, 'چاپخونه', way), name: 'مشتری ' + n, en: 'Customer ' + latin(n), code: hide(id, latin(n).repeat(4))}))]};
  applyPrices();
  const at = (t, run) => { const keep = S.offset; S.offset = t - Date.now(); run(); S.offset = keep; };
  const past = (t, who1, lines, d, fare) => { let o; at(t, () => { o = paidOrder(who1, lines); delete o.odd; }); at(t + 40 * MIN, () => { actor = 'dad'; ready(o.id); actor = null; if (d) { o.ask = {d, at: now()}; take(o, d, fare); } }); if (d) { at(t + 60 * MIN, () => gone(o.id)); at(t + 130 * MIN, () => { finish(o.id); o.sure = 'yes'; }); } else at(t + 90 * MIN, () => handed(o.id)); };
  const habit = [P('gloss-yellow-1', 4), P('gloss-red-5', 2), P('thinner-1', 3)], usual3 = [P('gloss-red-20', 2), P('matt-black-5', 1), P('retarder-4', 1)];
  past(start - 62 * DAY, 13, [P('gloss-white-5', 3), P('gloss-black-1', 4)], 'd1', 320000); for (const n of [40, 26, 12]) past(start - n * DAY, 12, habit, 'd3', 180000);
  past(start - 15 * DAY + 60 * MIN, 21, usual3, 'd1', 180000); past(start - 10 * DAY, 22, [P('gloss-navy-5', 2), P('gloss-white-20', 1), P('thinner-4', 1)], 'd2', 320000); past(start - 9 * DAY, 23, [P('matt-red-5', 1), P('base-1', 2), meshLine({kind: 77, width: 150, cut: 200})]);
  past(start - 15 * DAY, 1, usual3, 'd1', 250000); past(start - 15 * DAY + 30 * MIN, 5, usual3, 'd3', 180000); past(start - 8 * DAY, 8, [P('gloss-red-5', 6), P('emulsion', 1)], 'd2', 180000); past(start - 7 * DAY, 11, [P('gloss-white-5', 6), P('gloss-red-5', 5)], 'd3', 250000); past(start - 6 * DAY, 10, [P('fabric-white-5', 2), P('fabric-red-1', 3)]);
  for (const d of ['d1', 'd2', 'd3']) at(start - 2 * DAY, () => settle(d));
  past(start - DAY + 60 * MIN, 2, [P('gloss-white-5', 4)], 'd2', 320000); past(start - 170 * MIN, 3, [P('gloss-yellow-1', 3), P('gloss-red-5', 4)]); past(start - 175 * MIN, 8, [P('gloss-red-20', 2)], 'd2', 180000); past(start - 178 * MIN, 4, [P('gloss-red-5', 2)], 'd3', 250000); at(start - 20 * MIN, () => settle('d3'));
  S.sms = []; S.done = []; S.seq = 200;
  if (kind !== 'clean') {
    // Three loads are ready: the drivers of two have been told, the third one's driver did not come. Four orders wait, the first one long enough to fill a phone. One order is far above its customer's usual.
    const load1 = (t, who1, lines, d) => { let o; at(t, () => { o = paidOrder(who1, lines); }); at(start - 3 * MIN, () => { actor = 'dad'; ready(o.id); actor = null; askDriver(o.id, d); }); };
    load1(start - 58 * MIN, 6, [P('matt-white-20', 1), P('gloss-black-5', 2)], 'd3'); load1(start - 52 * MIN, 8, [P('gloss-white-1', 6), P('emulsion', 1)], 'ag');
    { let o; at(start - 95 * MIN, () => { o = paidOrder(7, [P('matt-red-5', 2), P('thinner-4', 1)]); }); at(start - 80 * MIN, () => { ready(o.id); askDriver(o.id, 'd1'); reply('d1', '۱'); }); at(start - 2 * MIN, () => { actor = 'dad'; noShow(o.id); actor = null; }); }
    at(start - 38 * MIN, () => paidOrder(2, [P('gloss-navy-20', 1), P('gloss-white-5', 2), P('gloss-red-5', 1), P('matt-black-20', 2), P('gloss-yellow-1', 4), P('base-5', 1), P('retarder-4', 3), P('thinner-1', 6), P('thinner-20', 1)]));
    at(start - 30 * MIN, () => paidOrder(1, [P('gloss-red-20', 2), P('matt-black-5', 1)])); at(start - 22 * MIN, () => paidOrder(4, [P('gloss-white-20', 1), P('base-5', 2), P('gloss-navy-1', 3)]));
    at(start - 9 * MIN, () => paidOrder(3, [meshLine({kind: 90, width: 210, cut: 550}), P('frame', 1)])); at(start - 5 * MIN, () => paidOrder(12, [P('gloss-yellow-1', 40), P('gloss-red-5', 20), P('thinner-1', 30)]));
    at(start - 26 * MIN, () => askShop(10, {kind: 'color', code: '2004', kilo: 80})); at(start - 12 * MIN, () => askShop(11, {kind: 'bad', text: 'درِ یه سطلش شکسته'}));
  }
  // What is in the shop, and at which count Davood wants to hear of it. All sample figures.
  for (const x of allPacks()) S.stock[x.id] = x.key === 'mesh' ? {n: 60, point: 15} : {n: /-(1)$/.test(x.id) ? 45 : /-(5|4)$/.test(x.id) ? 24 : 12, point: /-(1)$/.test(x.id) ? 15 : /-(5|4)$/.test(x.id) ? 8 : 4};
  Object.assign(S.stock, {'matt-black-20': {n: 0, point: 5}, 'gloss-white-5': {n: 3, point: 10}, 'gloss-red-5': {n: 25, point: 40}});
  S.week = Math.round(S.orders.filter(o => o.paidAt && !o.cancelled && dayKey(o.paidAt) === dayKey(start)).reduce((a, o) => a + total(o), 0) / 1.23 / 1e5) * 1e5; // the same weekday before, a sample figure
  S.sms.forEach(m => { m.seen = m.to !== 'd1'; }); applyPrices(); return S;
}
function paidOrder(who1, lines) { actor = 'p' + who1; const o = placeOrder({who: who1, lines, way: person(who1).way}); actor = null; pay(o.id); return o; }
