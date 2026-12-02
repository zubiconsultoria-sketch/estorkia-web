/* Estorkia · test «¿Qué ayudas encajan con tu empresa?» */
import { $, $$ } from './util.js';
import { track } from './seguimiento.js';

export function init() {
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
}
