/* Estorkia · web v2 — interaction layer (no dependencies) */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } })();
  const euro = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €';

  /* cross-page transitions: a skipped transition is harmless, do not report it as an error */
  const quiet = (e) => { const t = e.viewTransition; if (t) ['ready', 'finished', 'updateCallbackDone'].forEach((k) => t[k] && t[k].catch(() => {})); };
  addEventListener('pageswap', quiet); // pagereveal is handled in <head>, before the first paint

  /* intro on the home page: remove the curtain when the stork has crossed, or at once with Esc */
  const splash = $('.splash');
  if (splash) {
    const done = () => { splash.remove(); document.documentElement.classList.remove('with-splash'); removeEventListener('keydown', esc); };
    const esc = (e) => { if (e.key === 'Escape') done(); };
    if (!document.documentElement.classList.contains('with-splash')) splash.remove();
    else {
      $('.splash-stork', splash).addEventListener('animationend', (e) => { if (e.animationName === 'splashFly') done(); });
      addEventListener('keydown', esc);
      setTimeout(() => { if (splash.isConnected) done(); }, 4800);
    }
  }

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

  /* run something once when an element comes into view */
  const once = (el, fn, threshold = 0.35) => {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { fn(); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { fn(); io.disconnect(); } }, { threshold });
    io.observe(el);
  };

  /* bridge dividers: the bridge draws itself and a small stork lands on top */
  $$('[data-bridge]').forEach((el) => once(el, () => el.classList.add('is-on'), 0.6));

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

  /* analytics: only with explicit consent. The consent banner must set
     window.estorkiaConsent = { analytics: true }. No cookies or storage are written here. */
  const track = (name, props) => {
    const c = window.estorkiaConsent;
    if (!c || c.analytics !== true) return false;
    if (typeof window.gtag === 'function') window.gtag('event', name, props);
    else if (typeof window.plausible === 'function') window.plausible(name, { props });
    else if (Array.isArray(window.dataLayer)) window.dataLayer.push(Object.assign({ event: name }, props));
    else return false;
    return true;
  };
  window.estorkiaTrack = track;

  /* aid finder: «¿Qué ayudas encajan con tu empresa?», five questions one at a time */
  $$('[data-finder]').forEach((root) => {
    const D = JSON.parse($('script[type="application/json"]', root).textContent);
    const form = $('.quiz-form', root), out = $('.quiz-result', root);
    if (!form || !out) return;
    const steps = $$('.quiz-step', form), total = steps.length;
    const count = $('.quiz-count', root), bar = $('.quiz-bar', root), fill = $('.quiz-bar span', root);
    const back = $('[data-back]', form), next = $('[data-next]', form);
    const state = { step: 0, answers: {} };

    const values = (fs) => $$('input:checked', fs).map((i) => i.value);
    const show = (n, focus = true) => {
      state.step = n;
      steps.forEach((fs, i) => { fs.hidden = i !== n; });
      count.textContent = `Pregunta ${n + 1} de ${total}`;
      bar.setAttribute('aria-valuenow', String(n + 1));
      fill.style.setProperty('--p', ((n + 1) / total) * 100 + '%');
      back.hidden = n === 0;
      next.firstChild.textContent = n === total - 1 ? 'Ver resultado' : 'Siguiente';
      if (focus) $('.quiz-q', steps[n]).focus();
    };
    const valid = (fs) => {
      const ok = values(fs).length > 0;
      const err = $('.quiz-err', fs);
      err.hidden = ok;
      $$('input', fs).forEach((i) => i.setAttribute('aria-invalid', String(!ok)));
      if (!ok) $('input', fs).focus();
      return ok;
    };
    $$('input', form).forEach((i) => i.addEventListener('change', () => { const fs = i.closest('.quiz-step'); if (values(fs).length) { $('.quiz-err', fs).hidden = true; $$('input', fs).forEach((x) => x.removeAttribute('aria-invalid')); } }));

    const label = (q, v) => D.questions[q].labels[v] || v;
    const draw = () => {
      const a = state.answers;
      const slugs = D.order.filter((s) => (a.planes || []).some((p) => D.planToType[p] === s));
      $('[data-r=list]', out).innerHTML = slugs.map((s) => {
        const t = D.types[s];
        return `<li><a href="${t.url}"><strong>${t.name}</strong><span>${t.result}</span></a></li>`;
      }).join('');
      const extra = $('[data-r=extra]', out);
      extra.hidden = a.cuando[0] !== 'ya';
      extra.textContent = a.cuando[0] === 'ya' ? D.started : '';
      // the contact form gets the answers through the URL fragment (never sent to the server)
      const lines = ['Respuestas del test «¿Qué ayudas encajan con tu empresa?»:']
        .concat(Object.keys(D.questions).map((q) => `- ${D.questions[q].q} ${(a[q] || []).map((v) => label(q, v)).join(', ')}`))
        .concat([`- Tipos de ayuda que podrían encajar: ${slugs.map((s) => D.types[s].name).join(', ')}`]);
      const params = new URLSearchParams({ test: lines.join('\n') });
      if (a.zona && a.zona[0] !== 'euskadi') params.set('territorio', 'Álava');
      if (slugs.length === 1) params.set('tipo', D.types[slugs[0]].name);
      $('[data-r=cta]', out).href = D.contact + '#' + params.toString();
      form.hidden = true; out.hidden = false;
      count.textContent = 'Resultado';
      bar.setAttribute('aria-valuenow', String(total));
      fill.style.setProperty('--p', '100%');
      out.classList.remove('swap'); void out.offsetWidth; out.classList.add('swap');
      out.focus();
      track('test_completado', { tipos: slugs.join(','), forma: a.forma[0], personas: a.personas[0], zona: a.zona[0], cuando: a.cuando[0] });
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fs = steps[state.step];
      if (!valid(fs)) return;
      state.answers[fs.querySelector('input').name] = values(fs);
      if (state.step < total - 1) show(state.step + 1); else draw();
    });
    back.addEventListener('click', () => { if (state.step > 0) show(state.step - 1); });
    $('[data-restart]', out).addEventListener('click', () => {
      form.reset(); state.answers = {};
      $$('.quiz-err', form).forEach((e) => { e.hidden = true; });
      out.hidden = true; form.hidden = false; show(0);
    });
    show(0, false);
  });

  /* contact form: fill the message with the test answers when they come in the URL fragment */
  (() => {
    const form = $('form[data-validate]');
    if (!form || !location.hash.includes('test=')) return;
    let p; try { p = new URLSearchParams(location.hash.slice(1)); } catch { return; }
    const msg = form.elements.mensaje, text = p.get('test');
    if (msg && text && !msg.value.trim()) msg.value = text;
    const pick = (name, v) => { const sel = form.elements[name]; if (sel && v && [...sel.options].some((o) => o.text === v)) sel.value = [...sel.options].find((o) => o.text === v).value; };
    pick('territorio', p.get('territorio')); pick('tipo', p.get('tipo'));
    const note = $('.form-prefill', form);
    if (note) { note.hidden = false; }
    // the answers leave the URL as soon as the person starts using the form (not during the page transition)
    const clean = () => { if (location.hash) history.replaceState(null, '', location.pathname + location.search); };
    form.addEventListener('focusin', clean, { once: true });
    form.addEventListener('submit', clean, { once: true });
  })();

  /* contact form: checks each field, then really sends (Netlify Forms) before confirming */
  $$('form[data-validate]').forEach((form) => {
    const status = $('.form-status', form);
    $$('[data-choose]', form).forEach((c) => c.addEventListener('click', () => {
      const [name, v] = c.dataset.choose.split(':');
      form.elements[name].value = v;
      $$(`[data-choose^="${name}:"]`, form).forEach((o) => o.setAttribute('aria-pressed', String(o === c)));
    }));
    const check = (f) => {
      const wrap = f.closest('.field, .consent'); if (!wrap) return true;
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
        const res = await fetch(form.getAttribute('action') || '/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body });
        if (!res.ok) throw new Error(String(res.status));
        location.href = form.dataset.success || '/gracias/';
      } catch {
        status.style.color = 'var(--danger)';
        status.textContent = 'No se ha podido enviar. Inténtalo de nuevo en un momento o escríbenos a estorkia@estorkia.com.';
      }
    });
  });

  /* footer year */
  $$('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
})();
