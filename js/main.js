/* Fatteh Trucking Corp — shared UI (no dependencies) */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---------- nav ---------- */
  const nav = $('#nav'), burger = $('#burger'), links = $('#navLinks');
  if (burger) {
    burger.addEventListener('click', () => {
      const open = burger.getAttribute('aria-expanded') !== 'true';
      burger.setAttribute('aria-expanded', open);
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      links.classList.toggle('is-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    });
    links.addEventListener('click', e => {
      if (e.target.closest('a')) { burger.setAttribute('aria-expanded', 'false'); links.classList.remove('is-open'); document.body.style.overflow = ''; }
    });
  }
  const onScrollNav = () => nav && nav.classList.toggle('is-solid', scrollY > 30);
  addEventListener('scroll', onScrollNav, { passive: true }); onScrollNav();
  $$('[data-year]').forEach(el => el.textContent = new Date().getFullYear());

  /* ---------- reveal ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(el => io.observe(el));

  /* ---------- card spotlight follows cursor ---------- */
  $$('.card').forEach(c => c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
  }));

  /* ---------- count-up numbers ---------- */
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, end = +el.dataset.count, pre = el.dataset.pre || '', suf = el.dataset.suf || '';
    const t0 = performance.now(), dur = 1400;
    const tick = t => {
      const p = clamp((t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
      el.textContent = pre + v.toLocaleString() + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick); cio.unobserve(el);
  }), { threshold: .6 });
  $$('[data-count]').forEach(el => cio.observe(el));

  /* ---------- home: scroll-driven drive scene ---------- */
  const drive = $('[data-scene="drive"]');
  if (drive) {
    const truck = $('.drive__truck', drive), far = $('.drive__layer--far', drive), near = $('.drive__layer--near', drive),
          lanes = $('.drive__lanes', drive), stops = $$('.drive__stops li', drive), copy = $('.drive__copy', drive),
          wheels = $$('.wheel', truck).map(g => {
            const c = g.querySelector('circle');
            return { g, cx: +c.getAttribute('cx'), cy: +c.getAttribute('cy'), r: +c.getAttribute('r') };
          });
    let ticking = false;
    const render = () => {
      ticking = false;
      const r = drive.getBoundingClientRect(), total = r.height - innerHeight;
      const p = total > 0 ? clamp(-r.top / total) : 0;
      const tw = truck.offsetWidth;
      const x = -tw + p * (innerWidth + tw * 1.05);
      truck.style.transform = `translate3d(${x}px,0,0)`;
      far.style.transform = `translate3d(${-p * 18}%,0,0)`;
      near.style.transform = `translate3d(${-p * 40}%,0,0)`;
      lanes.style.backgroundPosition = `${-p * 3400}px 0`;
      wheels.forEach(w => w.g.setAttribute('transform', `rotate(${(p * 3400 / w.r) * 57.3} ${w.cx} ${w.cy})`));
      const on = Math.floor(p * stops.length * 1.05);
      stops.forEach((li, i) => li.classList.toggle('is-on', i <= on));
      copy.style.opacity = clamp(1 - Math.abs(p - .5) * 1.6 + .3);
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(render); } }, { passive: true });
    addEventListener('resize', render); render();
  }

  /* ---------- toast + clipboard helpers (used by estimator) ---------- */
  const toast = $('#toast');
  window.FT = window.FT || {};
  window.FT.toast = msg => {
    if (!toast) return;
    toast.textContent = msg; toast.classList.add('is-on');
    clearTimeout(window.FT._tt); window.FT._tt = setTimeout(() => toast.classList.remove('is-on'), 2600);
  };
  window.FT.copy = async text => {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch {}
      ta.remove(); return ok;
    }
  };
})();
