/* Fatteh Trucking Corp — contact / quote request form
   By default the form opens the visitor's email app with everything filled in.
   To receive submissions straight to the inbox instead, paste a form endpoint
   (Formspree, Web3Forms, Basin…) into FORM_ENDPOINT. */
(() => {
  const FORM_ENDPOINT = '';                       // e.g. 'https://formspree.io/f/xxxxxxx'
  const EMAIL = 'fatehtrucking@yahoo.com';
  const SMS = '+17755448250';

  const $ = (s, r = document) => r.querySelector(s);
  const form = $('#contactForm'); if (!form) return;
  const svcNames = { ftl: 'Full truckload (dry van)', partial: 'Partial load', exp: 'Expedited / team' };

  /* ---------- carry an estimate over from the Load Estimator ---------- */
  const q = new URLSearchParams(location.search);
  if (q.has('f')) form.pickup.value = q.get('f');
  if (q.has('t')) form.delivery.value = q.get('t');
  if (q.has('d')) form.ready.value = q.get('d');
  if (q.has('w')) form.weight.value = q.get('w');
  if (q.has('s') && svcNames[q.get('s')]) form.service.value = svcNames[q.get('s')];
  if (q.has('ref')) {
    const est = new URLSearchParams(q); ['ref', 'est', 'dist'].forEach(k => est.delete(k));
    const link = `${location.origin}${location.pathname.replace(/contact(\.html)?$/, 'estimator.html')}?${est}`;
    const lines = [
      `Ref: ${q.get('ref')}`,
      `Route: ${q.get('f') || '—'} → ${q.get('t') || '—'}${q.get('dist') ? ` (≈${(+q.get('dist')).toLocaleString()} mi)` : ''}`,
      q.get('s') ? `Service: ${svcNames[q.get('s')] || q.get('s')}${q.get('p') ? ` · ${q.get('p')} pallets` : ''}` : null,
      q.get('est') ? `Online estimate: ${q.get('est')}` : null,
      `Estimate link: ${link}`
    ].filter(Boolean).join('\n');
    form.quote.value = lines;
    $('#attachedText').textContent = lines;
    $('#attached').classList.add('is-on');
  }

  const build = () => {
    const f = form;
    return [
      `Name: ${f.name.value}`, f.company.value && `Company: ${f.company.value}`,
      `Phone: ${f.phone.value}`, `Email: ${f.email.value}`,
      `Service: ${f.service.value}`,
      (f.pickup.value || f.delivery.value) && `Lane: ${f.pickup.value || '—'} → ${f.delivery.value || '—'}`,
      f.ready.value && `Ready date: ${f.ready.value}`,
      f.weight.value && `Weight: ${f.weight.value} lbs`,
      f.commodity.value && `Commodity: ${f.commodity.value}`,
      f.message.value && `\n${f.message.value}`,
      f.quote.value && `\n--- Online estimate ---\n${f.quote.value}`
    ].filter(Boolean).join('\n').trim();
  };

  const done = () => { form.hidden = true; $('#attached').classList.remove('is-on'); $('#formOk').classList.add('is-on'); $('#formOk').scrollIntoView({ behavior: 'smooth', block: 'center' }); };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const subject = `Quote request — ${form.name.value}${form.pickup.value ? ` · ${form.pickup.value} → ${form.delivery.value}` : ''}`;
    const body = build();
    const btn = form.querySelector('[type="submit"]'); btn.disabled = true; btn.textContent = 'Sending…';
    if (FORM_ENDPOINT) {
      try {
        const fd = new FormData(form); fd.append('_subject', subject); fd.append('summary', body);
        const res = await fetch(FORM_ENDPOINT, { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(res.status);
        return done();
      } catch { /* fall through to email */ }
    }
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setTimeout(done, 600);
  });

  $('#textUs').addEventListener('click', e => {
    e.preventDefault();
    const body = `Hi Fatteh Trucking — ${form.name.value ? form.name.value + ' here. ' : ''}I need a quote${form.pickup.value ? ` for ${form.pickup.value} → ${form.delivery.value}` : ''}.${form.quote.value ? ' Ref ' + (q.get('ref') || '') : ''}`;
    const sep = /iPhone|iPad|Mac/.test(navigator.userAgent) ? '&' : '?';
    location.href = `sms:${SMS}${sep}body=${encodeURIComponent(body)}`;
  });
})();
