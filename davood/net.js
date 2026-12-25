'use strict';
// The way to the shared shop. The pages and the rules are the same with and without it. With it, whatever is asked is done here at once and sent
// on, and what the others did is fetched every few seconds; only an order, a sign-in and a new product wait for the server's own yes.
// Where the server can't be reached (it may be blocked on some networks), the page says so and works by itself, on a sample day of its own.
const NET = {
  on: false, state: '', rev: 0, line: [], busy: false, fails: 0, quiet: 0,
  key: (() => { const k = 'paint-shop.key.' + SITE; return {get() { try { return sessionStorage.getItem(k) || localStorage.getItem(k) || ''; } catch { return NET.mem || ''; } }, set(v, stay) { NET.mem = v; try { localStorage.removeItem(k); sessionStorage.removeItem(k); if (v) (stay ? localStorage : sessionStorage).setItem(k, v); } catch { /* private window */ } }}; })(),
  async call(op, args = [], id) {
    const key = NET.key.get(), stop = new AbortController(), t = setTimeout(() => stop.abort(), 20000);
    try { const r = await fetch(SERVER, {method: 'POST', body: JSON.stringify({op, args, id, key, site: SITE, rev: NET.rev}), signal: stop.signal, redirect: 'follow', credentials: 'omit'}); if (!r.ok) throw Error(r.status); const j = await r.json(); NET.fails = 0; if (NET.state === 'lost') NET.state = 'ok';
      // The real server takes a second or two. A look that was asked before somebody signed in or out must not undo it when it comes back after.
      return op === 'look' && key !== NET.key.get() ? {same: true} : j; }
    catch (e) { NET.fails++; if (NET.on && NET.fails > 1) NET.state = 'lost'; throw e; } finally { clearTimeout(t); }
  },
  // Takes what the server says as the truth, unless something of ours is still on its way. A press that can still be taken back stays here.
  take(j) {
    if (j.no === 'sign') { NET.key.set(''); if (SITE === 'customer') { if (U.who) Object.assign(U, {who: null, view: 'list', guest: false, sign: 'in'}); } else NET.state = 'code'; }
    if (!j.view || NET.line.length) return; const v = j.view, old = S?.pend || []; NET.rev = j.rev; v.offset = v.now - Date.now(); v.pend = old.filter(p => p.due > Date.now() - 60000); S = v; if (SITE === 'customer' && !U.who && v.people[0] && NET.key.get()) U.who = v.people[0].id; applyPrices(); DB.write(S);
  },
  async flush() {
    if (NET.busy) { setTimeout(NET.flush, 300); return; } if (!NET.line.length) return; NET.busy = true;
    try { while (NET.line.length) { const q = NET.line[0], j = await NET.call(q.op, q.args, q.id); NET.line.shift(); NET.take(j); if (j.r === false) toast(L('این یکی نشد، یکی دیگه زودتر زده بود', 'Somebody else was faster')); } } catch { /* tried again at the next look */ } finally { NET.busy = false; } NET.show();
  },
  async look() { if (NET.busy || !NET.on) return; if (NET.line.length) return NET.flush(); NET.busy = true; try { const j = await NET.call('look'); if (!j.same) NET.take(j); } catch { /* the next look tries again */ } finally { NET.busy = false; } NET.show(); },
  // Asked and waited for: the server's own answer, or 'net' when it did not come. The same id is never done twice.
  async sure(op, x) { if (!NET.on) return askNow(me(), op, x); const id = NET.id(); while (NET.busy) await new Promise(r => setTimeout(r, 60)); NET.busy = true; try { let j; try { j = await NET.call(op, [x], id); } catch { j = await NET.call(op, [x], id); } NET.take(j); return j.no ? 'net' : j.r; } catch { return 'net'; } finally { NET.busy = false; } },
  // Never changes the page under a finger that is pressing.
  show() { if (held) setTimeout(NET.show, 120); else draw(); },
  id: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10),
  async enter(q) { if (!NET.on) return commit(() => letIn(q)); try { const j = await NET.call('enter', [q]); if (j.key) NET.key.set(j.key, U.stay !== false); NET.take(j); return j.r; } catch { return 'net'; } },
  async staff(code) { try { const j = await NET.call('staff', [code]); if (j.key) { NET.key.set(j.key, true); NET.state = 'ok'; NET.take(j); } return j.r; } catch { return 'net'; } },
  leave() { if (!NET.on) return; NET.call('leave').catch(() => {}); NET.key.set(''); NET.rev = 0; if (S) { S.people = []; S.orders = []; S.msgs = []; DB.write(S); } setTimeout(NET.look, 50); },
  // First of all: is it there? A page that has been connected before opens on what it saw last.
  async begin() {
    if (!SERVER || !LONE) return; const lone = KEY; KEY = 'paint-shop.net.' + SITE; const seen = DB.read(); if (seen?.v !== VERSION) NET.state = 'first';
    if (seen?.v === VERSION) NET.join(); else draw0();
    try { const j = await Promise.race([NET.call('look'), new Promise((_, no) => setTimeout(() => no(Error('late')), 15000))]); if (!NET.on) NET.join(); if (NET.state !== 'code') NET.state = 'ok'; NET.take(j); }
    catch { if (!NET.on) { KEY = lone; NET.state = 'alone'; } else NET.state = 'lost'; }
  },
  join() { NET.on = true; SHARED = 'here'; ask1 = (by, op, args) => { const r = LATER.includes(op) ? true : serve(by, op, args); if (r !== false) { NET.line.push({op, args: JSON.parse(JSON.stringify(args)), id: NET.id()}); setTimeout(NET.flush, 0); } return r; }; }
};
// These need what only the server knows, so nothing is shown before its answer.
const LATER = ['onward', 'davAnswers', 'agency', 'fresh'];
const draw0 = () => { document.body.className = 'lone'; put('#main', `<p class="n-wait">${SITE === 'customer' ? 'رنگ خیراللهی' : 'یه لحظه…'}</p>`); };
// Davood's page and the father's ask once for their own code when the shop is shared. The server checks it.
const codePage = () => `<div class="cu n-code"><div class="c-title"><h1>${SITE === 'davood' ? 'سلام داوود' : 'سلام'}</h1><p>رمزِ این صفحه رو بزن، همین یه بار</p></div><form data-go="staff">${U.wrong ? `<p class="c-wrong" role="alert">${esc(U.wrong)}</p>` : ''}<label class="c-field" for="staff"><span>رمز</span><input id="staff" inputmode="numeric" autocomplete="off" dir="ltr" value="${say('staff')}"></label><button class="bt go tall" type="submit" ${U.busy ? 'disabled' : ''}><b>${U.busy ? 'یه لحظه…' : 'ورود'}</b></button></form></div>`;
Object.assign(DO, {
  staff() { if (U.busy) return; U.busy = true; U.wrong = null; NET.staff(latin(typed('staff')).trim()).then(r => { U.busy = false; delete U.form.staff; if (r !== true) U.wrong = {wait: 'چند بار اشتباه بود، ده دقیقه‌ی دیگه بزن', net: 'وصل نشد، دوباره بزن'}[r] || 'رمز درست نیست'; draw(); }); },
  again1() { if (NET.on) return NET.look(); location.reload(); }
});
const netBar = () => NET.state === 'alone' ? `<p>${L('به مغازه وصل نشد. این‌جا فقط روی همین گوشی کار می‌کنه.', 'Not connected to the shop. This works on this phone only.')}</p><button data-do="again1">${L('دوباره', 'Try again')}</button>` : NET.state === 'lost' ? `<p>${L('اینترنت قطع شده. وصل که شد، خودش ادامه می‌ده.', 'No connection. It goes on by itself when it is back.')}</p><button data-do="again1">${L('دوباره', 'Try again')}</button>` : '';
// Every four seconds; every twelve when nobody has touched the page for three minutes.
let touched = Date.now(); addEventListener('pointerdown', () => { touched = Date.now(); }, true);
setInterval(() => { if (!NET.on || document.hidden || NET.state === 'code') return; NET.quiet++; if (NET.quiet % (NET.fails ? 2 : Date.now() - touched > 180000 ? 3 : 1) === 0) NET.look(); }, 4000); addEventListener('online', () => NET.look()); document.addEventListener('visibilitychange', () => { if (!document.hidden) NET.look(); });
