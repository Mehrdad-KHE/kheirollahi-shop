'use strict';
// The frame of the sample: who is looking, the clock, one click handler for all pages, and drawing.
const $ = s => document.querySelector(s), DO = {}, VIEW = {};
// Three sites from the same files, each at its own address with no way to the others: the customer's, Davood's, the father's. Opened in one browser they share
// one sample day. The fourth, 'shop', holds all of them with the pretend phones, for trying things out.
const SITE = document.documentElement.dataset.site || 'shop', VIEWKEY = 'paint-shop.view.' + SITE;
const ROLES = [['customer', 'مشتری'], ['dad', '«آقا»'], ['davood', 'داوود'], ['phones', 'پیامک']], HOMEROLE = {customer: 'customer', davood: 'davood', father: 'dad'}[SITE] || 'start', LONE = HOMEROLE !== 'start';
const me = () => U.role === 'customer' ? 'p' + U.who : U.role === 'davood' ? 'dav' : 'dad';
const again0 = (t = 'نمونه رو از نو شروع کن') => `<button class="again0" data-do="reset">${t}</button>`;
// The same place on every screen: whose screen it is, and in one large sentence what to do now.
const OWNER = {dad: ['person', 'صفحه‌ی «آقا»'], phones: ['sms', 'پیامک‌های نمایشی']};
const lead = (t, more = '') => `<header class="lead">${OWNER[U.role] ? `<small>${icon(OWNER[U.role][0])}${OWNER[U.role][1]}</small>` : ''}<h1>${t}</h1>${more}</header>`;
const FRESH = {role: HOMEROLE, who: null, view: 'list', guest: false, then: null, sign: 'in', order: null, tab: 0, sheen: 'gloss', bag: {}, size: {}, pieces: [], mesh: {kind: 77, width: 150, cut: 0}, way: null, sure: {}, form: {}, ph: 'd1', lang: 'fa', info: null, help: null, page: '', sub: null, dtab: 0, dial: null, called: null, pick: null, add: null, sheet: null, room: null, roomAt: 0, at: null, called: null, missed: null, stay: true, g: null};
// Whoever ticked "stay signed in" is known again in a new window; everybody else signs in again.
const STAY = {get() { try { return Number(localStorage.getItem('paint-shop.stay')) || null; } catch { return null; } }, set(id) { try { id ? localStorage.setItem('paint-shop.stay', id) : localStorage.removeItem('paint-shop.stay'); } catch { /* private window */ } }};
let U = {...FRESH}; try { U = {...FRESH, who: STAY.get(), lastWho: STAY.get(), ...JSON.parse(sessionStorage.getItem(VIEWKEY))}; } catch { /* first visit */ }
const keep = () => { try { const {form, photo, add, busy, ...rest} = U; sessionStorage.setItem(VIEWKEY, JSON.stringify({...rest, form: Object.fromEntries(Object.entries(form).filter(([k]) => !/pass|code/.test(k)))})); } catch { /* private window */ } };
const en = () => U.role === 'customer' && U.lang === 'en', L = (p, e) => en() ? e : p;
const icon = (n, c = '') => `<i class="pic ${c}">${PIC[n]}</i>`, num = t => `<span class="num">${t}</span>`;
const say = (id, start = '') => esc(U.form[id] ?? start), typed = id => U.form[id] ?? document.getElementById(id)?.value ?? '', numberIn = id => Number(latin(typed(id)).replace(/\D/g, ''));

// ---------- Buttons that count once ----------
// Coloured until pressed; then grey, with a tick, who pressed it and when, and no longer pressable, on every screen at once.
const WAIT = {dad: 8000, dav: 6000}, pressed = (p, by, label) => `<span class="act was">${icon('tick')}<span>${p.by === by ? label : esc(actorName(p.by)) + ' زد'}<small>${hour(p.at)}</small></span></span>`;
const PAST = {invite: 'راهنما رفت'}; // what the button says about itself afterwards
function act(by, name, args, label, pic, cls = 'go', small = '') {
  const p = pendingOf(args[0]), mine = p && p.act === name && String(p.args) === String(args);
  if (mine) return pressed(p, by, label); if (p) return `<span class="act off">${pic || ''}<span>${label}</span></span>`;
  return `<button type="button" class="act ${cls}" data-do="press" data-by="${by}" data-act="${name}" data-args="${esc(JSON.stringify(args))}" data-label="${esc((PAST[name] || label).replace(/<[^>]+>/g, ' '))}" data-must="${esc(stamp(args[0]))}">${pic || ''}<span>${label}${small ? `<small>${small}</small>` : ''}</span></button>`;
}
// While a press is waiting, it can be taken back.
const undoFor = (by, id) => { const p = pendingOf(id); return p?.by === by ? `<button type="button" class="undo" data-do="undo" data-n="${p.n}">${icon('back')}<span>اشتباه شد، برگردون</span></button>` : ''; };
DO.press = d => { const other = commit(() => press(d.by, d.act, JSON.parse(d.args), d.label, d.must, U.g ? 2200 : WAIT[d.by] || 6000)); if (other) toast(other.by ? `${actorName(other.by)} زد، ساعت ${hour(other.at)}` : 'این کار قبلاً انجام شده'); };
DO.undo = d => { commit(() => undo(d.n)); toast('برگشت. چیزی فرستاده نشد.'); };
DO.dial = d => toast(`نمونه‌ست؛ توی کارِ واقعی گوشی همین‌جا به ${d.to} زنگ می‌زنه.`);

// ---------- Moving around ----------
function goTo(role, more = {}) { Object.assign(U, {role, info: null, dial: null, pick: null, room: null, at: null, ...(role === 'davood' ? {page: '', sub: null} : {}), ...more}); draw(); scrollTo(0, 0); if (!LONE) try { history.replaceState(null, '', role === 'start' ? location.pathname + location.search : '#' + role); } catch { /* a framed page may not */ } }
DO.role = d => goTo(d.to);
DO.reset = () => { if (NET.on) { askNow(me(), 'fresh'); return toast('نمونه از نو شروع شد.'); } STAY.set(null); S = seed('full'); DB.write(S); U = {...FRESH, form: {}, bag: {}, size: {}, pieces: [], sure: {}}; toast('نمونه از نو شروع شد.'); };
DO.forward = () => { const from = S.seq, t = nextMoment() || now() + 15 * MIN; commit(() => { S.offset += t - now() + 1000; }); const m = S.sms.filter(x => x.id > from && x.dir !== 'in').at(-1); toast(`ساعتِ نمونه شد ${hour(now())}. ` + (m ? 'پیامک رفت برای ' + nameOf(m.to) + '.' : 'خبری نشد.')); };
let hush; function toast(t) { const n = $('#toast'); n.textContent = t; n.className = 'show'; clearTimeout(hush); hush = setTimeout(() => { n.className = ''; }, 4500); }

// ---------- Drawing ----------
// A part is replaced only when it changed, and never under a finger that is pressing.
const shown = {}, put = (q, html) => { if (shown[q] === html) return false; shown[q] = html; $(q).innerHTML = html; return true; };
let held = false; addEventListener('pointerdown', () => { held = true; }, true); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { setTimeout(() => { held = false; }, 60); }, true);
// The father's pages are one page at one address: narrow on his phone, wide on the shop's computer. Only the arrangement differs (work.css, .wide).
const wideDad = () => U.role === 'dad' && !U.g && innerWidth >= 900 && innerWidth > innerHeight * 1.15, roomy = () => innerWidth >= 1080, unread = c => S.sms.filter(m => m.to === c && m.dir !== 'in' && !m.seen).length;
const handle = n => n?.dataset?.do && Object.entries(n.dataset).filter(([k]) => !['must', 'label'].includes(k)).map(([k, v]) => `[data-${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${CSS.escape(v)}"]`).join('');
function draw() {
  if (!S && NET.state !== 'code') return draw0();
  const role = roomy() && U.role === 'phones' ? 'davood' : U.role, el = document.activeElement, focus = el?.id && 'value' in el ? ['#' + CSS.escape(el.id), el.type !== 'number' && el.tagName === 'INPUT' ? el.selectionStart : null] : [handle(el), null];
  document.body.className = `role-${role} ${U.g ? 'guided' : ''} ${role === 'start' ? '' : 'inside'}`;
  put('#demo', LONE || U.g || role === 'start' ? '' : `<nav aria-label="از چشمِ چه کسی"><button data-do="role" data-to="start" class="home" aria-label="صفحه‌ی شروعِ نمونه">${icon('shop')}<small>نمونه</small></button>${ROLES.filter(([k]) => !(k === 'phones' && roomy() && !wideDad())).map(([k, l]) => { const n = k === 'phones' ? S.sms.filter(m => m.dir !== 'in' && !m.seen).length : k === 'davood' ? callsFor('dav').length : k === 'dad' ? toMake().length : 0; return `<button data-do="role" data-to="${k}" ${role === k ? 'aria-current="page"' : ''}>${l}${n ? `<em>${fa(n)}</em>` : ''}</button>`; }).join('')}</nav>`);
  document.body.classList.toggle('lone', LONE); put('#net', netBar()); if (S && U.who && !person(U.who)) U.who = null; if (!LONE) put('#guide', guideBand()); document.documentElement.style.setProperty('--top', $('#guide').offsetHeight + $('#net').offsetHeight + 'px'); if (LONE) document.body.style.setProperty('--nav', $('#net').offsetHeight + 'px');
  const scroller = $('.dadroom .rows'), at = scroller && [scroller.dataset.id, scroller.scrollTop]; const main = NET.state === 'code' ? codePage() : VIEW[role](); document.body.classList.toggle('indad', role === 'dad' && !!U.room || role === 'davood' && U.sub?.k === 'pick'); document.body.classList.toggle('wide', wideDad());
  const a = put('#main', main), b = put('#phones', !LONE && roomy() && role !== 'start' && !wideDad() ? phonesPanel() : ''); 
  if (a && at) { const r = $('.dadroom .rows'); if (r && r.dataset.id === at[0]) r.scrollTop = at[1]; }
  if (a || b) { const th = $('#thread'), c = $('.contacts [aria-pressed=true]'); if (th) th.scrollTop = th.scrollHeight; if (c) c.parentNode.scrollLeft = c.offsetLeft - c.parentNode.offsetLeft + c.offsetWidth - c.parentNode.clientWidth / 2 - c.offsetWidth / 2; }
  document.querySelectorAll('.marked').forEach(n => n.classList.remove('marked')); if (U.g) { const m = $(stepNow().mark || '#none'); m?.classList.add('marked'); }
  if (focus[0] && document.activeElement === document.body) { const n = $(focus[0]); if (n) { n.focus({preventScroll: true}); if (focus[1] != null) try { n.setSelectionRange(focus[1], focus[1]); } catch { /* some fields have no caret */ } } }
  if (NET.state === 'code') return keep(); alarm(role); if (typeof awake === 'function') awake(role); if (role === 'davood') fitAll(); keep();
}
// No sound: the screen itself changes colour, the title says so, and a phone shakes once if it can.
function alarm(role) { const l = role === 'davood' ? callsFor('dav') : role === 'dad' ? toMake().map(o => ({key: 'make' + o.id})) : [], k = l[0]?.key || ''; document.title = (k ? '● ' : '') + ({customer: L('رنگ خیراللهی', 'Kheirollahi Paint'), davood: 'داوود، رنگ خیراللهی', father: '«آقا»، رنگ خیراللهی'}[SITE] || 'رنگ خیراللهی، نمونه'); if (k && k !== alarm.k && navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate([300, 150, 300]); alarm.k = k; }
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; e.preventDefault(); const y = DO[b.dataset.do]?.(b.dataset, b); draw(); if (typeof y === 'function') y(); });
document.addEventListener('submit', e => { e.preventDefault(); DO[e.target.dataset.go]?.(e.target); draw(); });
document.addEventListener('input', e => { const n = e.target; if (!n.id) return; if (n.inputMode === 'numeric' && !e.isComposing) { const t = persian(latin(n.value)); if (t !== n.value) { const at = n.selectionStart; n.value = t; n.setSelectionRange(at, at); } } if (n.type !== 'checkbox') U.form[n.id] = n.value; if (LIVE[n.id.split(':')[0]]) { LIVE[n.id.split(':')[0]](n); draw(); } else keep(); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset?.enter) { e.preventDefault(); $(e.target.dataset.enter)?.click(); } });
const LIVE = {}; // fields that change the page while they are being typed in
let size = innerWidth, wasWide = false; addEventListener('resize', () => { if (innerWidth !== size || wasWide !== wideDad()) { size = innerWidth; wasWide = wideDad(); draw(); } });
DB.watch(() => { load(); draw(); }); // something was pressed in another window
let minute = 0; setInterval(() => { if (held || !S) return; const t = now(), next = nextMoment(), m = Math.floor(t / MIN); if (S.pend.some(p => Date.now() >= p.due) || next && next <= t) { commit(); draw(); if (!LONE) follow(); } else if (m !== minute) { minute = m; if (!['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) draw(); } }, 400);
