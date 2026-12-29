/* Layout planner, direct editing: live price, undo and redo of every tab, link, full screen, finished rooms */
(() => {
'use strict';
const $ = id => document.getElementById(id), G = window.BathStudio, BP = window.BathPlanner, svg = $('pl'); if (!G || !BP || !svg || !$('plHud')) return;
const { nf, put } = G.kit, say = t => { $('plSay').textContent = t; clearTimeout(say.t); if (t) say.t = setTimeout(() => { $('plSay').textContent = ''; }, 5000); };

/* the numbers that follow the hand */
let m0 = null, off = 0; function hud() { const r = G.r, s = r.plan; if (!s) return; const m = G.money(r), d = m0 == null ? 0 : (m - m0) / 1e6; put('plHud', `<b>${nf(s.W)} × ${nf(s.H)}</b><span>${nf(s.W * s.H / 1e6, 1)} m²</span><button type="button" id="plCost"><b>${nf(m / 1e6, 1)}</b> <span>M VND</span>${Math.abs(d) >= .05 ? `<em class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : '−'}${nf(Math.abs(d), 1)}</em>` : ''}</button>`); }
$('plHud').addEventListener('click', e => { if (e.target.closest('#plCost')) window.BathPage.show('cost'); });
svg.addEventListener('pointerdown', () => { clearTimeout(off); m0 = G.money(G.r); }, true); for (const k of ['pointerup', 'pointercancel']) svg.addEventListener(k, () => { clearTimeout(off); off = setTimeout(() => { m0 = null; hud(); }, 6000); });

/* undo and redo: one step per pause, so a drag and the rearranging after it count as one */
const H = {}, snap = () => { const { name, ...z } = G.r; return JSON.stringify(z); }, hist = () => H[G.r.id] || (H[G.r.id] = { L: [snap()], i: 0 }); let busy = 0, wait = 0;
const btn = () => { const h = hist(), dirty = !busy && snap() !== h.L[h.i]; $('plUndo').disabled = !dirty && h.i <= 0; $('plRedo').disabled = dirty || h.i >= h.L.length - 1; };
function commit() { clearTimeout(wait); wait = 0; const h = hist(), s = snap(); if (s !== h.L[h.i]) { h.L = h.L.slice(0, h.i + 1); h.L.push(s); if (h.L.length > 60) h.L.shift(); h.i = h.L.length - 1; } btn(); }
function note() { hist(); hud(); if (busy) return; clearTimeout(wait); wait = setTimeout(commit, 650); btn(); }
function step(n) { if (wait && !busy) commit(); const h = hist(), i = h.i + n; if (i < 0 || i >= h.L.length) return; h.i = i; clearTimeout(busy); busy = setTimeout(() => { busy = 0; h.L[h.i] = snap(); btn(); }, 260); G.put(JSON.parse(h.L[i])); hud(); btn(); say(n < 0 ? 'Undone.' : 'Done again.'); }
G.on(note); $('plUndo').addEventListener('click', () => step(-1)); $('plRedo').addEventListener('click', () => step(1));
addEventListener('keydown', e => { if (!(e.ctrlKey || e.metaKey) || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.type !== 'range') return; const k = e.key.toLowerCase(); if (k === 'z' || k === 'y') { e.preventDefault(); e.stopPropagation(); step(k === 'y' || e.shiftKey ? 1 : -1); } }, true);

/* link, full screen, finished rooms */
const b64 = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
function link() { const { quote, done, kept, id, ...z } = G.r; return location.origin + location.pathname + '?b=' + b64(JSON.stringify(z)) + '#plan'; }
$('plLink').addEventListener('click', async () => { const u = link(), ok = 'Link copied. It opens this very room.'; try { await navigator.clipboard.writeText(u); say(ok); } catch (e) { const t = document.createElement('textarea'); t.value = u; document.body.appendChild(t); t.select(); let y = false; try { y = document.execCommand('copy'); } catch (x) { /* blocked */ } t.remove(); say(y ? ok : 'The browser did not allow copying.'); } });
{ const q = new URLSearchParams(location.search), t = q.get('b'); if (t && t.length < 9000) { try { const z = JSON.parse(un(t)); if (z && z.plan && G.add(z)) { q.delete('b'); history.replaceState(null, '', location.pathname + (String(q) ? '?' + q : '') + location.hash); say('The room from the link is open.'); } } catch (e) { say('This link is damaged.'); } } }
$('plFull').addEventListener('click', () => { const f = $('planFig'); if (document.fullscreenElement) document.exitFullscreen(); else if (f.requestFullscreen) f.requestFullscreen().catch(() => f.classList.toggle('big')); else f.classList.toggle('big'); });
document.querySelectorAll('[data-sample]').forEach(b => b.addEventListener('click', () => { if (!G.sample(b.dataset.sample)) return say('Twelve rooms at most: remove one first.'); window.BathPage.show('plan'); say('The sample is open. Pull its walls to your own sizes.'); }));
window.BathEdit = { step, link, dbg: () => ({ W: G.r.plan.W, H: G.r.plan.H, win: G.r.plan.win, n: hist().L.length, i: hist().i }) }; setTimeout(() => { hist(); hud(); btn(); }, 200);
})();
