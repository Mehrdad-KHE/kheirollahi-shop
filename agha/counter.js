'use strict';
// What the shop's computer needs besides the father's page itself (dad.js, laid out wide by work.css): its keyboard, the whole screen, and a screen that stays lit.
// On the computer the digits of the keyboard work too.
document.addEventListener('keydown', e => { if (U.room !== 'guide' || U.role !== 'dad' || e.ctrlKey || e.metaKey) return; const k = latin(e.key); if (/^\d$/.test(k) || e.key === 'Backspace') { e.preventDefault(); DO.key({k: e.key === 'Backspace' ? '<' : k}); draw(); } });
DO.full = () => () => document.documentElement.requestFullscreen?.().then(draw).catch(() => toast('این‌جا نمی‌شه؛ روی کامپیوترِ مغازه F11 رو بزنید.'));
addEventListener('fullscreenchange', () => draw());
// The screen of the shop's computer must not go dark while this page is open. Browsers allow it only on a visible, secure page.
let lamp = null; async function awake(role) {
  if (role !== 'dad' || !wideDad()) { lamp?.release?.(); lamp = null; return; } if (lamp || document.hidden || !navigator.wakeLock) return;
  lamp = {}; try { lamp = await navigator.wakeLock.request('screen'); lamp.addEventListener('release', () => { lamp = null; }); } catch { setTimeout(() => { lamp = null; }, 60000); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) awake(U.role); });
