'use strict';
// Prices from Davood's own Excel. The file is opened here in the browser and goes nowhere: an .xlsx is a zip of small XML files, a .csv is plain text.
const flat = s => latin(s ?? '').toLowerCase().replace(/[‌\s،,.]/g, '').replace(/[ًٌٍَُِّْٔ]/g, '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ة|ۀ/g, 'ه').replace(/آ|أ/g, 'ا');
async function unzip(buf) {
  const d = new DataView(buf), out = {}; let e = buf.byteLength - 22; while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw Error('zip');
  for (let n = d.getUint16(e + 10, true), p = d.getUint32(e + 16, true); n--;) {
    const how = d.getUint16(p + 10, true), size = d.getUint32(p + 20, true), nl = d.getUint16(p + 28, true), at = d.getUint32(p + 42, true), name = new TextDecoder().decode(new Uint8Array(buf, p + 46, nl)); p += 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
    if (!/^xl\/(sharedStrings|worksheets\/sheet1)\.xml$/.test(name)) continue; const from = at + 30 + d.getUint16(at + 26, true) + d.getUint16(at + 28, true), raw = new Blob([new Uint8Array(buf, from, size)]);
    out[name] = await new Response(how ? raw.stream().pipeThrough(new DecompressionStream('deflate-raw')) : raw).text();
  }
  return out;
}
const column = ref => [...ref.replace(/\d/g, '')].reduce((a, c) => a * 26 + c.charCodeAt() - 64, 0) - 1;
async function readTable(file) {
  if (/\.csv$/i.test(file.name)) return (await file.text()).replace(/^\ufeff/, '').split(/\r?\n/).map(l => l.split(/[;\t]|,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(c => c.replace(/^"|"$/g, '').trim()));
  const z = await unzip(await file.arrayBuffer()), xml = t => new DOMParser().parseFromString(t, 'text/xml'), words = z['xl/sharedStrings.xml'] ? [...xml(z['xl/sharedStrings.xml']).getElementsByTagName('si')].map(s => [...s.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
  return [...xml(z['xl/worksheets/sheet1.xml']).getElementsByTagName('row')].map(r => { const l = []; l.no = Number(r.getAttribute('r')); for (const c of r.getElementsByTagName('c')) { const v = c.getElementsByTagName('v')[0]?.textContent ?? '', t = c.getAttribute('t'); l[column(c.getAttribute('r'))] = t === 's' ? words[v] : t === 'inlineStr' ? c.textContent : v; } return l; });
}
// Finds the three columns by their heads, and says of every row whether it can be used. Nothing is changed here.
const sizeIn = s => { const f = flat(s); return /گالن/.test(f) ? 4 : Number((f.match(/\d+/) || [])[0]) || null; };
function checkTable(rows) {
  const h = rows.findIndex(r => [...r].some(c => /جنس|نام|کالا/.test(c || '')) && [...r].some(c => /قیمت/.test(c || ''))); if (h < 0) return null; const at = re => [...rows[h]].findIndex(c => re.test(c || '')), n = at(/جنس|نام|کالا/), z = at(/اندازه|سایز|وزن|بسته/), p = at(/قیمت/);
  return rows.slice(h + 1).map((r, k) => {
    const name = String(r[n] ?? '').trim(), size = String(r[z] ?? '').trim(), raw = String(r[p] ?? '').trim(), num = Number(latin(raw).replace(/[,٬\s]|تومان|تومن/g, '')), row = {r: r.no || h + k + 2, name, size, raw}; if (!name && !raw) return null;
    const m = /^توری(\D*)(\d+)$/.exec(latin(name).replace(/[‌ًٌٍَُِّْ]/g, '').trim()), same = allPacks().filter(x => m ? x.id === 'mesh-' + m[2] : flat(x.name) === flat(name)), hit = same.length > 1 ? same.find(x => sizeIn(x.label) === sizeIn(size)) : same[0];
    return {...row, id: hit?.id, price: Math.round(num), old: hit && priceOf(hit.id), err: !same.length ? 'این جنس رو نداریم' : !hit ? 'این اندازه رو نداریم' : !raw ? 'قیمتش خالیه' : !(num > 0) ? 'باید عدد باشه' : ''};
  }).filter(Boolean);
}
// The sample's own sheet: first with two slips in it, then put right.
const SHEET = ok => [['جنس', 'اندازه', 'قیمت'], ['زرد براق', '۱ کیلویی', '۱۳۰٬۰۰۰'], ['سفید براق', '۵ کیلویی', ok ? '۶۴۰٬۰۰۰' : 'ششصد و چهل'], ['مشکی مات', '۲۰ کیلویی', '۲٬۵۵۰٬۰۰۰'], ['ریتاردر', 'گالنی', ok ? '۳۴۰٬۰۰۰' : ''], ['تینر فوری', '۱ لیتری', '۸۵٬۰۰۰']];
