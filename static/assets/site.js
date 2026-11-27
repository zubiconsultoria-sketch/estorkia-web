/* Estorkia · web v2 — interaction layer (no dependencies) */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } })();
  const euro = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €';

  /* header: border once the page scrolls */
  const header = $('.site-header');
  const onScroll = () => header && header.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* mobile menu */
  const btn = $('.menu-btn'), menu = $('#mobile-menu');
  if (btn && menu) {
    const set = (open) => {
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      menu.classList.toggle('is-open', open);
      menu.toggleAttribute('inert', !open);
      document.body.style.overflow = open ? 'hidden' : '';
    };
    set(false);
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { set(false); btn.focus(); } });
  }

  /* opening stork on the home page, once per visit */
  const splash = $('.splash');
  if (splash) {
    let seen = false;
    try { seen = sessionStorage.getItem('estorkia-splash') === '1'; sessionStorage.setItem('estorkia-splash', '1'); } catch {}
    if (seen || reduced) { splash.remove(); document.documentElement.classList.remove('has-splash'); }
    else {
      const done = () => splash.remove();
      $('.splash-stork', splash).addEventListener('animationend', (e) => { if (e.animationName === 'splashFly') done(); });
      setTimeout(done, 4600);
    }
  }

  /* run something once when an element comes into view */
  const once = (el, fn, threshold = 0.35) => {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { fn(); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { fn(); io.disconnect(); } }, { threshold });
    io.observe(el);
  };

  /* the bridge that builds itself, phase by phase, with a stork flying ahead */
  $$('[data-build]').forEach((root) => {
    const segs = $$('.seg', root), goal = $('.goal', root), flier = $('.flier', root);
    const btns = $$('[data-phase]', root.closest('section') || document);
    const ends = [250, 500, 750, 940];
    const ay = (x) => 150 - 128 * (1 - Math.pow((x - 500) / 440, 2));
    let step = -1, timer = 0, manual = false;
    const show = (s) => {
      step = s;
      segs.forEach((g, i) => g.classList.toggle('built', s >= i));
      if (goal) goal.classList.toggle('built', s >= 4);
      btns.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.phase === Math.min(s, 3) && s >= 0)));
      if (flier) {
        const x = s < 0 ? 20 : s >= 4 ? 905 : ends[s];
        const y = s >= 4 ? 78 : ay(Math.min(940, Math.max(60, x))) - 34;
        flier.classList.toggle('is-off', s < 0);
        flier.classList.toggle('is-landed', s >= 4);
        flier.style.transform = `translate(${x}px, ${y}px)`;
      }
    };
    const SEQ = [0, 1, 2, 3, 4, 4, 4, -1];
    let k = -1;
    const tick = () => { if (manual) return; k = (k + 1) % SEQ.length; show(SEQ[k]); };
    if (reduced) { show(4); btns.forEach((b) => b.addEventListener('click', () => show(+b.dataset.phase === 3 ? 4 : +b.dataset.phase))); return; }
    show(-1);
    once(root, () => {
      tick(); timer = setInterval(tick, 1700);
    });
    btns.forEach((b) => b.addEventListener('click', () => { manual = true; clearInterval(timer); show(+b.dataset.phase === 3 ? 4 : +b.dataset.phase); }));
  });

  /* fees calculator: 300 € on acceptance (refunded if not granted) + one tier % on the whole grant, paid in two halves */
  $$('[data-calc]').forEach((root) => {
    const r = $('input[type=range]', root);
    const pct = (x) => (x <= 10000 ? 6 : x <= 30000 ? 7 : x <= 60000 ? 6.5 : x <= 100000 ? 6 : x <= 150000 ? 5.5 : 5);
    const set = (sel, v) => { const el = $(sel, root); if (el && el.textContent !== v) { el.textContent = v; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); setTimeout(() => el.classList.remove('bump'), 260); } };
    const rows = $$('[data-tier]');
    const upd = () => {
      const x = +r.value, p = pct(x), fee = Math.round((x * p) / 100), h = Math.round(fee / 2);
      r.style.setProperty('--fill', ((x - +r.min) / (+r.max - +r.min)) * 100 + '%');
      set('[data-out=grant]', euro(x)); set('[data-out=pct]', String(p).replace('.', ',') + ' %');
      set('[data-out=h1]', euro(h)); set('[data-out=h2]', euro(fee - h)); set('[data-out=total]', euro(fee + 300));
      r.setAttribute('aria-valuetext', euro(x));
      rows.forEach((tr) => tr.classList.toggle('is-on', +tr.dataset.tier === p && x <= +tr.dataset.max && x > +tr.dataset.min));
      $$('[data-preset]', root).forEach((c) => c.setAttribute('aria-pressed', String(+c.dataset.preset === x)));
    };
    r.addEventListener('input', upd);
    $$('[data-preset]', root).forEach((c) => c.addEventListener('click', () => { r.value = c.dataset.preset; upd(); }));
    upd();
  });

  /* aid finder: what you want to finance + where your company is */
  $$('[data-finder]').forEach((root) => {
    const AIDS = JSON.parse($('script[type="application/json"]', root).textContent);
    const TERR = { alava: 'Álava', bizkaia: 'Bizkaia', gipuzkoa: 'Gipuzkoa' };
    const state = { obj: 'inversion', terr: 'alava' };
    const out = $('.result', root);
    const draw = () => {
      const a = AIDS[state.obj];
      $('[data-r=k]', out).textContent = 'Para tu empresa en ' + TERR[state.terr];
      $('[data-r=t]', out).textContent = a.t;
      $('[data-r=list]', out).innerHTML = a.l.map((x) => `<li>${x}</li>`).join('');
      $('[data-r=more]', out).href = 'ayudas.html#' + state.obj;
      $('[data-r=terr]', out).href = 'subvenciones-' + state.terr + '.html';
      $('[data-r=terr]', out).firstChild.textContent = 'Ayudas en ' + TERR[state.terr] + ' ';
      out.classList.remove('swap'); void out.offsetWidth; out.classList.add('swap');
    };
    $$('[data-pick]', root).forEach((c) => c.addEventListener('click', () => {
      const [k, v] = c.dataset.pick.split(':'); state[k] = v;
      $$(`[data-pick^="${k}:"]`, root).forEach((o) => o.setAttribute('aria-pressed', String(o === c)));
      draw();
    }));
    draw();
  });

  /* type moment: words light up as the statement crosses the screen */
  $$('[data-words]').forEach((el) => {
    const words = $$('.w', el);
    if (reduced) { words.forEach((w) => w.classList.add('on')); return; }
    const upd = () => {
      const r = el.getBoundingClientRect(), vh = innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.55)));
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    };
    addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
  });

  /* the name, put together once in view */
  $$('.equation').forEach((el) => once(el, () => el.classList.add('is-on'), 0.5));

  /* contact form: checks each field, then really sends (Netlify Forms) before confirming */
  $$('form[data-validate]').forEach((form) => {
    const status = $('.form-status', form);
    $$('[data-choose]', form).forEach((c) => c.addEventListener('click', () => {
      const [name, v] = c.dataset.choose.split(':');
      form.elements[name].value = v;
      $$(`[data-choose^="${name}:"]`, form).forEach((o) => o.setAttribute('aria-pressed', String(o === c)));
    }));
    const check = (f) => {
      const wrap = f.closest('.field') || f.closest('.consent'); if (!wrap) return true;
      const ok = f.type === 'checkbox' ? f.checked : f.checkValidity() && (!f.required || f.value.trim() !== '');
      wrap.classList.toggle('has-err', !ok); f.setAttribute('aria-invalid', String(!ok));
      return ok;
    };
    $$('input, select, textarea', form).forEach((f) => f.addEventListener('blur', () => { if (f.value || f.type === 'checkbox') check(f); }));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fields = $$('[required]', form);
      const bad = fields.filter((f) => !check(f));
      if (bad.length) { status.textContent = 'Revisa los campos marcados.'; bad[0].focus(); return; }
      status.textContent = 'Enviando…'; status.style.color = 'var(--muted)';
      try {
        const body = new URLSearchParams(new FormData(form)).toString();
        const res = await fetch(form.getAttribute('action') || '/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
        if (!res.ok) throw new Error(String(res.status));
        location.href = 'gracias.html';
      } catch {
        status.style.color = 'var(--danger)';
        status.innerHTML = 'No se ha podido enviar. Escríbenos a <a href="mailto:hola@estorkia.example">hola@estorkia.example</a>.';
      }
    });
  });

  /* footer year */
  $$('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
})();
