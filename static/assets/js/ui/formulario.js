/* Estorkia · formulario de contacto: relleno desde el test y validación */
import { $, $$ } from './util.js';

export function init() {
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
}
