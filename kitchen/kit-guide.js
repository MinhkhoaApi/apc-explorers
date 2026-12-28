/* Guide tab: the film loads only when asked for, jumps to its parts; steps can be ticked off */
(() => {
const $ = id => document.getElementById(id), sec = $('guide'), box = $('gdV'), KEY = 'kitchenGuide';
const chaps = [...sec.querySelectorAll('.gdC button')]; let vid = null;
const mark = () => { const t = vid ? vid.currentTime + .3 : -1; let k = -1; chaps.forEach((b, i) => { if (t >= +b.dataset.t) k = i; }); chaps.forEach((b, i) => b.setAttribute('aria-current', i === k)); };
function play(t) {
  if (!vid) {
    vid = document.createElement('video'); vid.controls = true; vid.playsInline = true; vid.preload = 'metadata'; vid.poster = 'video/guide-poster-vi.jpg'; vid.src = 'video/guide-vi.mp4';
    vid.setAttribute('aria-label', 'Guide film for the kitchen planner, captions in the picture'); vid.addEventListener('timeupdate', mark); vid.addEventListener('seeked', mark);
    vid.addEventListener('error', () => { box.innerHTML = '<p style="padding:20px;margin:0;color:#14181f">The film did not load. Check the connection and open the page again. The steps below still work.</p>'; vid = null; mark(); }, { once: true });
    box.replaceChildren(vid);
  }
  const go = () => { vid.currentTime = t; vid.play().catch(() => {}); };
  if (vid.readyState) go(); else { vid.addEventListener('loadedmetadata', go, { once: true }); vid.play().catch(() => {}); }
  const r = box.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) box.scrollIntoView({ block: 'start', behavior: 'smooth' });
}
const boxes = [...sec.querySelectorAll('input[data-k]')]; let done = []; try { const z = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(z)) done = z; } catch (e) { /* storage may be closed */ }
const count = () => { const n = boxes.filter(b => b.checked).length; boxes.forEach(b => b.closest('.gdS').classList.toggle('done', b.checked)); $('gdN').textContent = n === boxes.length ? 'All five done. Time to ask for quotes.' : n ? `${n} of ${boxes.length} done` : ''; };
boxes.forEach(b => { b.checked = done.includes(b.dataset.k); b.addEventListener('change', () => { count(); try { localStorage.setItem(KEY, JSON.stringify(boxes.filter(x => x.checked).map(x => x.dataset.k))); } catch (e) { /* same */ } }); }); count();
sec.addEventListener('click', e => {
  const t = e.target.closest('button[data-t]'); if (t) { play(+t.dataset.t); return; }
  const g = e.target.closest('button[data-go]'); if (!g) return; if (vid) vid.pause();
  document.querySelector(`nav.tabs button[data-tab="${g.dataset.go}"]`).click();
  if (g.hasAttribute('data-photo') && window.KitRender) window.KitRender.go();
});
document.querySelector('nav.tabs').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (vid && b && b.dataset.tab !== 'guide') vid.pause(); });
})();
