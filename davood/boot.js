'use strict';
// Opens the page: connected to the shared shop if there is one, and by itself if not.
if (LONE) U.role = HOMEROLE; else { const byHash = () => { const r = location.hash.slice(1); return ROLES.some(([k]) => k === r) && r; }; if (byHash()) U.role = byHash(); addEventListener('hashchange', () => { const r = byHash(); if (r && r !== U.role && !U.g) goTo(r); }); }
const open1 = () => { if (!NET.on || S) { if (NET.on) { load(); S.offset = S.offset ?? 0; } else { load(); commit(); } } draw(); };
if (SERVER && LONE) { const p = NET.begin(); if (NET.on) open1(); p.then(open1); } else open1();
