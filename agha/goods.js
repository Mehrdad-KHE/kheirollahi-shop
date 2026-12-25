'use strict';
// Silk has two sheens, shown as two buttons on top: groups with a "band" show only under their own. The base carries the green gloss band
// on its label, so it stands under gloss only; retarder, thinner and Toyo stand under both.
// One row per item. EVERY PRICE HERE IS INVENTED for the sample, and so are the goods marked "guess": sizes and kinds come from Davood.
const INK = [['red', 'قرمز', '#b5121b', 'red'], ['navy', 'سرمه‌ای', '#1b2f8f', 'navy blue'], ['yellow', 'زرد', '#e9cf00', 'yellow'], ['white', 'سفید', '#ffffff', 'white'], ['black', 'مشکی', '#17181a', 'black']];
const KG = {1: 'قوطیِ ۱ کیلویی', 5: 'سطلِ ۵ کیلویی', 20: 'دبه‌ی ۲۰ کیلویی'}, LITRE = {1: '۱ لیتری', 4: 'گالنی', 20: '۲۰ لیتری'}; // his own words for retarder and thinner
// The same words for a customer who reads English.
const IN_ENGLISH = {'قوطیِ ۱ کیلویی': '1 kg can', 'سطلِ ۵ کیلویی': '5 kg bucket', 'دبه‌ی ۲۰ کیلویی': '20 kg drum', '۱ لیتری': '1 litre', 'گالنی': 'gallon', '۲۰ لیتری': '20 litres', 'ظرفِ ۱ کیلویی': '1 kg jar', '۳۰ سانتی': '30 cm', '۴۰ در ۵۰ سانت': '40 × 50 cm', 'کیلو': 'kg', 'لیتر': 'litres', 'سیلک': 'Silk', 'پارچه': 'Fabric', 'توری': 'Mesh', 'ابزار': 'Tools', 'براق': 'Gloss', 'مات': 'Matt'};
const packs = (key, unit, rate, sizes, image) => sizes.map(s => ({id: key + '-' + s, short: s, label: (unit === 'l' ? LITRE : KG)[s], size: s, rate, price: rate * s, image: image || key + '-' + s}));
const one = (id, label, price) => [{id, label, size: 1, rate: price, price, image: id}];
// Mesh: the width is the fixed side of the roll, only sizes the shop has; the length is what is cut for the customer. Kinds are
// [threads in a centimetre, in an inch, price of a square metre]. The two widths and the way of pricing are examples, not real stock.
// Every mesh number Davood can choose from. ON_SITE are the ones customers see at the start; he adds or removes them on his own page.
// Each is threads in a centimetre / in an inch. 49 is the user's number, the rest come from one maker's range.
const ON_SITE = [49, 68, 77, 90, 100, 110, 120, 140, 150, 180, 190];
const MESH = '49/125 51/131 54/137 61/156 68/175 71/180 77/195 90/230 95/240 100/255 110/280 120/305 130/330 140/355 150/380 165/420 180/460 190/480'.split(' ').map(x => { const [cm, inch] = x.split('/').map(Number); return [cm, inch, Math.round((40000 + cm * 667) / 5000) * 5000]; });
const GOODS = [
  {name: 'سیلک', note: 'رنگِ PVC', groups: [
    {name: 'براق', band: 'gloss', items: INK.map(([k, n, c, e]) => ({key: 'gloss-' + k, name: n + ' براق', en: 'Gloss ' + e, color: c, unit: 'کیلو', packs: packs('gloss-' + k, 'kg', 123000, [1, 5, 20])}))},
    {name: 'مات', band: 'matt', items: INK.map(([k, n, c, e]) => ({key: 'matt-' + k, name: n + ' مات', en: 'Matt ' + e, color: c, unit: 'کیلو', packs: packs('matt-' + k, 'kg', 123000, [1, 5, 20])}))},
    {name: 'بیس، ریتاردر، تینر', items: [
      {key: 'base', only: 'gloss', name: 'بیس براق', en: 'Gloss base', color: '#4a2f8c', unit: 'کیلو', packs: packs('base', 'kg', 111000, [1, 5, 20])},
      {key: 'retarder', name: 'ریتاردر', en: 'Retarder', color: '#17181a', unit: 'لیتر', packs: packs('retarder', 'l', 80000, [1, 4, 20])},
      {key: 'thinner', name: 'تینر فوری', en: 'Fast thinner', color: '#6d757c', unit: 'لیتر', packs: packs('thinner', 'l', 80000, [1, 4, 20])}]},
    {name: 'رنگِ Toyo', guess: true, items: [['white', 'سفید', '#ffffff', 'white'], ['black', 'مشکی', '#17181a', 'black']].map(([k, n, c, e]) => ({key: 'toyo-' + k, name: 'Toyo ' + n, en: 'Toyo ' + e, color: c, packs: one('toyo-' + k, 'قوطیِ ۱ کیلویی', 260000)}))}]},
  {name: 'پارچه', note: 'رنگ و خمیرِ آماده', groups: [
    {name: 'رنگِ پارچه', guess: true, items: [['white', 'سفید', '#ffffff', 'white'], ['black', 'مشکی', '#17181a', 'black'], ['red', 'قرمز', '#c01722', 'red'], ['yellow', 'زرد', '#f0c800', 'yellow'], ['blue', 'سرمه‌ای', '#1d49b5', 'navy blue']].map(([k, n, c, e]) => ({key: 'fabric-' + k, name: n + ' پارچه', en: 'Fabric ' + e, color: c, unit: 'کیلو', packs: packs('fabric-' + k, 'kg', 95000, [1, 5], 'fabric-' + k)}))},
    {name: 'خمیر پیگمنت', guess: true, items: [['red', 'قرمز', '#c01722', 'red'], ['blue', 'سرمه‌ای', '#1d49b5', 'navy blue']].map(([k, n, c, e]) => ({key: 'pigment-' + k, name: 'خمیر پیگمنت ' + n, en: 'Pigment paste ' + e, color: c, packs: one('pigment-' + k, 'ظرفِ ۱ کیلویی', 180000)}))}]},
  {name: 'توری', groups: [
    {name: 'توریِ متری', guess: true, items: [{key: 'mesh', name: 'توری', en: 'Mesh', color: '#8b8f6a', mesh: true, kinds: MESH}]}]},
  {name: 'ابزار', groups: [
    {name: 'ابزار', guess: true, items: [
      {key: 'squeegee', name: 'اسکوئیجی', en: 'Squeegee', color: '#c9572e', packs: one('squeegee', '۳۰ سانتی', 210000)}, {key: 'frame', name: 'قابِ چوبی', en: 'Wooden frame', color: '#b98348', packs: one('frame', '۴۰ در ۵۰ سانت', 190000)}, {key: 'emulsion', name: 'لاکِ حساس', en: 'Photo emulsion', color: '#2f7f86', packs: one('emulsion', 'ظرفِ ۱ کیلویی', 320000)}]}]}
];

// The small "i" of each item: what it is, what for, what it goes with, how to keep it. SAMPLE TEXTS until Davood writes his own.
// [kind, what for, goes with, keeping], Persian then English. The sizes line is made from the packs.
const FIRE = ['درش بسته باشه، دور از آتیش', 'Keep closed, away from fire'], DRY = ['درش بسته باشه، جای خنک', 'Keep closed, in a cool place'];
const INFO = {
  gloss: [['رنگِ چاپِ براق', 'Gloss printing ink'], ['چاپِ سیلک روی PVC', 'Screen printing on PVC'], ['بیس، ریتاردر، تینر فوری', 'Base, retarder, fast thinner'], FIRE], matt: [['رنگِ چاپِ مات', 'Matt printing ink'], ['چاپِ سیلک روی PVC', 'Screen printing on PVC'], ['ریتاردر، تینر فوری', 'Retarder, fast thinner'], FIRE],
  base: [['پایه‌ی بی‌رنگ', 'Clear base'], ['قاطی کردن با رنگِ براق', 'Mixing with gloss colours'], ['رنگ‌های براق', 'Gloss colours'], FIRE], retarder: [['حلالِ مخصوصِ رنگِ چاپ', 'Solvent for printing ink'], ['رنگ روی شابلون دیرتر خشک می‌شه', 'Ink dries slower on the screen'], ['رنگ‌های براق و مات', 'Gloss and matt colours'], FIRE],
  thinner: [['حلال', 'Solvent'], ['شستنِ شابلون بعد از چاپ', 'Washing the screen after printing'], ['رنگ‌های براق و مات', 'Gloss and matt colours'], FIRE], toyo: [['رنگِ Toyo', 'Toyo ink'], ['چاپِ سیلک', 'Screen printing'], ['ریتاردر', 'Retarder'], FIRE],
  fabric: [['رنگِ پارچه', 'Fabric ink'], ['چاپ روی پارچه', 'Printing on fabric'], ['همه‌ی توری‌ها', 'All mesh'], DRY], pigment: [['خمیرِ آماده', 'Ready paste'], ['چاپ روی پارچه، آماده‌ی کار', 'Printing on fabric, ready to use'], ['همه‌ی توری‌ها', 'All mesh'], DRY],
  mesh: [['توریِ چاپ', 'Printing mesh'], ['کشیدن روی قاب برای شابلون', 'Stretched on a frame as a screen'], ['قابِ چوبی، لاکِ حساس', 'Wooden frame, photo emulsion'], ['صاف نگهش دار، تا نخوره', 'Keep flat, do not fold']], squeegee: [['کاردکِ چاپ', 'Printing squeegee'], ['کشیدنِ رنگ روی شابلون', 'Pulling ink over the screen'], ['همه‌ی رنگ‌ها', 'All inks'], ['بعد از کار با تینر بشورش', 'Wash with thinner after use']],
  frame: [['قابِ شابلون', 'Screen frame'], ['توری روش کشیده می‌شه', 'The mesh is stretched on it'], ['همه‌ی توری‌ها', 'All mesh'], ['جای خشک', 'Keep dry']], emulsion: [['لاکِ حساس به نور', 'Light sensitive emulsion'], ['ساختنِ شابلون', 'Making the screen'], ['همه‌ی توری‌ها', 'All mesh'], ['دور از نور', 'Keep away from light']]
};
// Special colours: a short list of standard RAL codes, with rough screen colours. Only the code counts. Davood sets his own list later.
const RAL = '1015#e6d2b5 1003#f9a800 1021#f6b600 2008#ed6b21 2004#e75b12 3012#c6846d 3015#d8a0a6 3003#861a22 4010#bc4077 4003#c4618c 4005#76689a 4008#844c82 5002#00387b 5015#007cb0 5012#0089b6 5024#6093ac 5018#058b8c 6027#7accbe 6019#b9ceac 6018#48a43f 6032#237f52 6001#366735 8001#9d622b 8003#7e4b26 8016#4c2b20 7035#c5c7c4 7001#8c969d 7016#383e42 9001#e9e0d2 9004#2b2b2c'.split(' ').map(x => x.split(/(?=#)/));
