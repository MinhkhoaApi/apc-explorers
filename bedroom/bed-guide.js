/* Thẻ hướng dẫn: phim 7 bước (chỉ tải khi bấm), nhảy tới từng đoạn, đánh dấu việc đã xong */
(() => {
const $ = id => document.getElementById(id), sec = $('guide'), box = $('gdV'), KEY = 'bedroomGuide';
const chaps = [...sec.querySelectorAll('.gdC button')]; let vid = null;
const mark = () => { const t = vid ? vid.currentTime + .3 : -1; let k = -1; chaps.forEach((b, i) => { if (t >= +b.dataset.t) k = i; }); chaps.forEach((b, i) => b.setAttribute('aria-current', i === k)); };
function play(t) {
  if (!vid) {
    vid = document.createElement('video'); vid.controls = true; vid.playsInline = true; vid.preload = 'metadata'; vid.poster = 'video/guide-poster-vi.jpg'; vid.src = 'video/guide-7-steps-vi.mp4';
    vid.setAttribute('aria-label', 'Phim hướng dẫn 7 bước tự thiết kế phòng ngủ, phụ đề có sẵn trong hình'); vid.addEventListener('timeupdate', mark); vid.addEventListener('seeked', mark);
    vid.addEventListener('error', () => { box.innerHTML = '<p style="padding:20px;margin:0;color:#14181f">Chưa tải được phim. Kiểm tra mạng rồi mở lại trang. Bảy bước bên dưới vẫn dùng được.</p>'; vid = null; mark(); }, { once: true });
    box.replaceChildren(vid);
  }
  const go = () => { vid.currentTime = t; vid.play().catch(() => {}); };
  if (vid.readyState) go(); else { vid.addEventListener('loadedmetadata', go, { once: true }); vid.play().catch(() => {}); }
  const r = box.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) box.scrollIntoView({ block: 'start', behavior: 'smooth' });
}
const boxes = [...sec.querySelectorAll('input[data-k]')]; let done = []; try { const z = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(z)) done = z; } catch (e) { /* storage may be closed */ }
const count = () => { const n = boxes.filter(b => b.checked).length; boxes.forEach(b => b.closest('.gdS').classList.toggle('done', b.checked)); $('gdN').textContent = n === boxes.length ? 'Đủ 7 bước. Gửi hồ sơ cho nhà thầu được rồi.' : n ? `Đã xong ${n}/${boxes.length} bước` : ''; };
boxes.forEach(b => { b.checked = done.includes(b.dataset.k); b.addEventListener('change', () => { count(); try { localStorage.setItem(KEY, JSON.stringify(boxes.filter(x => x.checked).map(x => x.dataset.k))); } catch (e) { /* same */ } }); }); count();
sec.addEventListener('click', e => {
  const t = e.target.closest('button[data-t]'); if (t) { play(+t.dataset.t); return; }
  const g = e.target.closest('button[data-go]'); if (!g) return; if (vid) vid.pause();
  document.querySelector(`nav.tabs button[data-tab="${g.dataset.go}"]`).click();
  if (g.dataset.at) setTimeout(() => $(g.dataset.at).closest('.scroll').previousElementSibling.previousElementSibling.scrollIntoView({ block: 'start' }), 450);
});
document.querySelector('nav.tabs').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (vid && b && b.dataset.tab !== 'guide') vid.pause(); });
})();
