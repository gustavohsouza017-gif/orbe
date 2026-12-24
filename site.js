// Orbe: animações do site. Sem este arquivo a página continua legível, só sem movimento.
(() => {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Barra do topo e menu do celular
  const top = document.querySelector('.top');
  const onScroll = () => top.classList.toggle('stuck', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  const burger = document.querySelector('.burger');
  if (burger) {
    burger.addEventListener('click', () => {
      const open = root.classList.toggle('menu-open');
      burger.setAttribute('aria-expanded', String(open));
    });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') { root.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); } });
  }

  // Transição entre páginas onde o navegador ainda não faz sozinho
  if (!('CSSViewTransitionRule' in window) && !still) {
    root.classList.add('fallback-vt');
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      e.preventDefault();
      root.classList.add('leaving');
      setTimeout(() => { location.href = a.href; }, 220);
    });
    addEventListener('pageshow', () => root.classList.remove('leaving'));
  }

  // Aparecer ao rolar
  const seen = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { en.target.classList.add('in'); seen.unobserve(en.target); }
  }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('[data-reveal], .fan, .cupom, .draw-on-view').forEach((el) => seen.observe(el));

  // O mascote acompanha o ponteiro com os olhos
  const faces = [...document.querySelectorAll('.mascot svg')];
  if (faces.length && !still) {
    let queued = false, px = 0, py = 0;
    const look = () => {
      queued = false;
      for (const svg of faces) {
        const r = svg.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        const dx = px - (r.left + r.width * 0.49), dy = py - (r.top + r.height * 0.52);
        const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 260);
        svg.querySelectorAll('.eye-t').forEach((g) => { g.style.transform = `translate(${(dx / d) * 18 * k}px, ${(dy / d) * 14 * k}px)`; });
      }
    };
    addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; if (!queued) { queued = true; requestAnimationFrame(look); } }, { passive: true });
  }

  // Números que contam
  const fmt = (n, dec) => n.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  function count(el) {
    const to = Number(el.dataset.count), dec = Number(el.dataset.dec || 0), pre = el.dataset.pre || '', suf = el.dataset.suf || '';
    if (still) { el.textContent = pre + fmt(to, dec) + suf; return; }
    const t0 = performance.now(), dur = 1600;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = pre + fmt(to * e, dec) + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  const counted = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { counted.unobserve(en.target); setTimeout(() => count(en.target), Number(en.target.dataset.wait || 0)); }
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach((el) => counted.observe(el));

  // Passeio pelos recursos: abas que trocam sozinhas e param quando a pessoa interage
  document.querySelectorAll('.tour').forEach((tour) => {
    const tabs = [...tour.querySelectorAll('.tab')], panels = [...tour.querySelectorAll('.panel')];
    let i = 0, timer = null, auto = !still;
    const show = (n, focus) => {
      i = (n + tabs.length) % tabs.length;
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      panels.forEach((p, k) => { p.classList.toggle('on', k === i); p.setAttribute('aria-hidden', String(k !== i)); });
      if (focus) tabs[i].focus();
    };
    const restart = () => {
      clearInterval(timer);
      tour.classList.toggle('auto', auto);
      if (!auto) return;
      // reinicia a barra de progresso da aba atual
      tour.classList.remove('auto'); void tour.offsetWidth; tour.classList.add('auto');
      timer = setInterval(() => { show(i + 1); tour.classList.remove('auto'); void tour.offsetWidth; tour.classList.add('auto'); }, 6000);
    };
    const stop = () => { auto = false; restart(); };
    tabs.forEach((t, k) => {
      t.addEventListener('click', () => { stop(); show(k); });
      t.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); stop(); show(i + 1, true); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); stop(); show(i - 1, true); }
      });
    });
    show(0);
    // só começa a girar quando a seção aparece
    new IntersectionObserver((entries, o) => { if (entries[0].isIntersecting) { o.disconnect(); restart(); } }, { threshold: 0.35 }).observe(tour);
  });
})();
