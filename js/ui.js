// Системные элементы: меню «Ещё», подтверждение, шторка. Поведение — как в iOS.
const $ = id => document.getElementById(id);

// Меню раскрывается из кнопки, закрывается касанием мимо
export function menu(button, panel) {
  const set = on => { panel.dataset.open = on; button.setAttribute('aria-expanded', on); panel.inert = !on; };
  const close = () => set(false);
  button.addEventListener('click', () => { const on = panel.dataset.open !== 'true'; set(on); if (on) [...panel.querySelectorAll('button')].find(b => b.offsetParent)?.focus({ preventScroll: true }); });
  addEventListener('pointerdown', e => { if (panel.dataset.open === 'true' && !e.target.closest('#menu,#more')) { close(); e.stopPropagation(); e.preventDefault(); } }, true);
  panel.addEventListener('click', e => e.target.closest('button') && close());
  addEventListener('keydown', e => { if (!globalThis.PLAIN && e.key === 'Escape' && panel.dataset.open === 'true') { close(); button.focus(); } });
  close(); return { close };
}

// Подтверждение разрушительного действия
export function confirm(title, message, action) {
  const box = $('ask'), prev = document.activeElement; $('askTitle').textContent = title; $('askText').textContent = message; $('askYes').textContent = action;
  box.showModal();
  return new Promise(done => {
    const end = v => { box.close(); prev?.focus?.({ preventScroll: true }); $('askYes').onclick = $('askNo').onclick = box.onclick = box.oncancel = null; done(v); };
    $('askYes').onclick = () => end(true); $('askNo').onclick = () => end(false);
    box.onclick = e => e.target === box && end(false); box.oncancel = e => { e.preventDefault(); end(false); };
  });
}

// Телефон на боку и окно компьютера: шторка стоит справа от модели, а не под ней
export const aside = () => innerWidth > innerHeight && (innerHeight <= 480 || innerWidth >= 900);

// Немодальная шторка с двумя положениями: заголовок и всё содержимое. Тянется за шапку, касание шапки переключает
export function sheet(el, onMove) {
  const head = el.querySelector('.head'), grab = el.querySelector('.grabber'), body = el.querySelector('.body'), scroll = body.parentElement, wrap = scroll.parentElement, foot = el.querySelector('.foot'); let open = true, h = 0, from = null;
  // на низком экране панель занимает чуть больше половины и прокручивается: модель должна быть видна. Кнопка внизу видна всегда
  const full = () => { const H = innerHeight, side = aside(), m = body.offsetHeight, f = foot.offsetHeight, top = Math.max(100, (side ? H - (H <= 480 ? 24 : 92) : Math.max(H * .61, H - 290)) - head.offsetHeight - 20 - f); if (m <= top) return m + f;
    const y0 = body.getBoundingClientRect().top; let best = top, near = 40; for (const r of body.querySelectorAll('label,button')) { const q = r.getBoundingClientRect(), y = q.top - y0 + q.height * .55, d = Math.abs(y - top); if (q.height && d < near) { near = d; best = y; } } return Math.min(m, best) + f; };      // край режет строку пополам: видно, что ниже есть ещё
  const put = v => { h = v; wrap.style.height = `${Math.max(0, v)}px`; wrap.style.opacity = Math.min(1, Math.max(0, v / full() * 1.6 - .4)); };
  const settle = o => { open = o; grab.setAttribute('aria-expanded', o); wrap.inert = !o; el.classList.remove('drag'); const m = full(), long = m < body.offsetHeight + foot.offsetHeight; el.classList.toggle('long', o && long); if (!o || !long) scroll.scrollTop = 0; put(o ? m : 0); onMove(); };
  head.addEventListener('pointerdown', e => { from = { y: e.clientY, h, t: performance.now(), last: e.clientY, v: 0 }; el.classList.add('drag'); head.setPointerCapture(e.pointerId); });
  head.addEventListener('pointermove', e => { if (!from) return; const n = performance.now(), m = full(), v = from.h + from.y - e.clientY; from.v = (e.clientY - from.last) / Math.max(1, n - from.t); from.t = n; from.last = e.clientY; put(v > m ? m + (v - m) * .15 : v); });
  const up = () => { if (!from) return; const moved = Math.abs(from.last - from.y) > 6, v = from.v; from = null; settle(!moved ? !open : Math.abs(v) > .35 ? v < 0 : h > full() / 2); };
  head.addEventListener('pointerup', up); head.addEventListener('pointercancel', up);
  grab.addEventListener('click', e => { if (e.detail === 0) settle(!open); });
  // подсказка перенеслась или надпись на кнопке стала длиннее — высоту подобрать заново
  new ResizeObserver(() => { if (open && !from && !el.hidden) settle(true); }).observe(body);
  return { show() { settle(true); }, fit() { if (open) settle(true); }, get height() { return head.offsetHeight + (open ? full() : 0) + 20; } };
}
