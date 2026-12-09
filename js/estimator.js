/* Fatteh Trucking Corp — Load Estimator
   Everything the price depends on lives in RATES below. Change the numbers with the owner
   and the whole estimator (and shared quote links) follow. */
(() => {
  const RATES = {
    // linehaul $/mile by loaded distance (dry van, 53')
    tiers: [
      { upTo: 300,  perMile: 3.60 },
      { upTo: 600,  perMile: 2.95 },
      { upTo: 1200, perMile: 2.55 },
      { upTo: 2000, perMile: 2.35 },
      { upTo: Infinity, perMile: 2.25 }
    ],
    minimumLinehaul: 750,     // short local runs never go below this
    dieselPrice: 3.85,        // $/gal assumption used for fuel surcharge
    dieselBase: 1.25,         // surcharge starts above this diesel price
    mpg: 6.5,                 // truck fuel economy for surcharge
    roadFactor: 1.18,         // straight-line → road miles
    partialMinShare: 0.35,    // partial loads never priced below 35% of a full truck
    expeditedPct: 0.30,       // team / expedited premium on linehaul
    extraStop: 125,           // each extra pickup or drop
    weekendPickup: 150,
    driverAssist: 150,        // driver helps load / unload
    tollsPerMile: 0.03,       // estimated tolls & scales
    taxFeePct: 0.03,          // fuel taxes (IFTA), permits & admin — estimated
    rangePct: 0.10,           // ± shown as low – high range
    maxWeight: 44000,         // legal dry van payload (lbs)
    soloMilesPerDay: 550,
    teamMilesPerDay: 1000
  };

  const $ = (s, r = document) => r.querySelector(s);
  const form = $('#estForm'); if (!form) return;
  const CITIES = (window.FT_CITIES || []).map(c => ({ name: `${c[0]}, ${c[1]}`, city: c[0], st: c[1], lat: c[2], lon: c[3], hub: !!c[4] }));
  const norm = s => (s || '').toLowerCase().replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim();
  const byKey = new Map(); CITIES.forEach(c => { byKey.set(norm(c.name), c); byKey.set(norm(`${c.city} ${c.st}`), c); });
  const byCity = new Map(); CITIES.forEach(c => { const k = norm(c.city); byCity.set(k, byCity.has(k) ? null : c); });
  const find = v => byKey.get(norm(v)) || byCity.get(norm(v)) || null;
  const money = n => '$' + Math.round(n).toLocaleString();
  const money2 = n => '$' + n.toFixed(2);

  /* datalist */
  const dl = $('#cityList');
  dl.innerHTML = CITIES.map(c => `<option value="${c.name}"></option>`).join('');

  const el = {
    from: $('#from'), to: $('#to'), miles: $('#miles'), weight: $('#weight'), date: $('#date'),
    pallets: $('#pallets'), palletsOut: $('#palletsOut'), stops: $('#stops'),
    weekend: $('#weekend'), assist: $('#assist'), err: $('#estErr'),
    ph: $('#estPlaceholder'), out: $('#estOut'), mapEmpty: $('#mapEmpty')
  };
  el.date.min = new Date().toISOString().slice(0, 10);

  /* ---------- math ---------- */
  const rad = d => d * Math.PI / 180;
  const haversine = (a, b) => {
    const R = 3958.8, dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  };
  const perMileFor = mi => RATES.tiers.find(t => mi <= t.upTo).perMile;
  const svc = () => form.querySelector('input[name="svc"]:checked').value;

  function compute() {
    const A = find(el.from.value), B = find(el.to.value);
    const manual = parseFloat(el.miles.value);
    const errors = [];
    el.from.classList.toggle('is-bad', !!el.from.value && !A);
    el.to.classList.toggle('is-bad', !!el.to.value && !B);
    if (!el.from.value || !el.to.value) return { empty: true, A, B };
    if (!A && !(manual > 0)) errors.push('Pick the pickup city from the list (or enter miles manually).');
    if (!B && !(manual > 0)) errors.push('Pick the delivery city from the list (or enter miles manually).');
    if (A && B && A === B && !(manual > 0)) errors.push('Pickup and delivery are the same city — enter local miles manually.');
    const weight = parseFloat(el.weight.value) || 0;
    if (weight > RATES.maxWeight) errors.push(`${weight.toLocaleString()} lbs is over the ${RATES.maxWeight.toLocaleString()} lb dry van limit — call us for options.`);
    if (errors.length) return { errors, A, B };

    const miles = manual > 0 ? Math.round(manual) : Math.max(5, Math.round(haversine(A, B) * RATES.roadFactor / 5) * 5);
    const service = svc();
    const pallets = +el.pallets.value;
    const share = service === 'partial' ? Math.max(RATES.partialMinShare, pallets / 26) : 1;
    const rate = perMileFor(miles);
    let linehaul = Math.max(RATES.minimumLinehaul, miles * rate) * share;
    const expedite = service === 'exp' ? linehaul * RATES.expeditedPct : 0;
    const fuel = miles * Math.max(0, (RATES.dieselPrice - RATES.dieselBase) / RATES.mpg) * (service === 'partial' ? Math.max(share, .5) : 1);
    const stops = Math.max(0, parseInt(el.stops.value) || 0) * RATES.extraStop;
    const access = (el.weekend.checked ? RATES.weekendPickup : 0) + (el.assist.checked ? RATES.driverAssist : 0);
    const tolls = miles * RATES.tollsPerMile;
    const sub = linehaul + expedite + fuel + stops + access + tolls;
    const taxes = sub * RATES.taxFeePct;
    const total = sub + taxes;
    const perDay = service === 'exp' ? RATES.teamMilesPerDay : RATES.soloMilesPerDay;
    const days = Math.max(1, Math.ceil(miles / perDay));
    let eta = null;
    if (el.date.value) { eta = new Date(el.date.value + 'T12:00:00'); eta.setDate(eta.getDate() + days); }
    return { A, B, miles, manual: manual > 0, service, pallets, weight, rate, share, linehaul, expedite, fuel, stops, access, tolls, taxes, total, days, eta };
  }

  /* ---------- map ---------- */
  const svg = $('#mapSvg'), NS = 'http://www.w3.org/2000/svg';
  const proj = (lat, lon) => { const l = lon + 96; return [l * Math.cos(rad(lat)), -(lat) + 0.0016 * l * l]; };
  const P = CITIES.map(c => proj(c.lat, c.lon));
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
  const bx = [Math.min(...xs), Math.max(...xs)], by = [Math.min(...ys), Math.max(...ys)];
  const W = 1000, H = 560, pad = 46;
  const k = Math.min((W - pad * 2) / (bx[1] - bx[0]), (H - pad * 2) / (by[1] - by[0]));
  const ox = (W - (bx[1] - bx[0]) * k) / 2, oy = (H - (by[1] - by[0]) * k) / 2;
  const toXY = (lat, lon) => { const p = proj(lat, lon); return [ox + (p[0] - bx[0]) * k, oy + (p[1] - by[0]) * k]; };
  const mk = (tag, attrs, parent = svg) => { const n = document.createElementNS(NS, tag); for (const a in attrs) n.setAttribute(a, attrs[a]); parent.appendChild(n); return n; };
  for (let i = 1; i < 8; i++) mk('line', { x1: 0, x2: W, y1: i * H / 8, y2: i * H / 8, stroke: 'rgba(255,255,255,.035)' });
  for (let i = 1; i < 14; i++) mk('line', { y1: 0, y2: H, x1: i * W / 14, x2: i * W / 14, stroke: 'rgba(255,255,255,.035)' });
  const reno = CITIES[0], [rx, ry] = toXY(reno.lat, reno.lon);
  CITIES.filter(c => c.hub && c !== reno).forEach(c => { const [x, y] = toXY(c.lat, c.lon); mk('line', { x1: rx, y1: ry, x2: x, y2: y, stroke: 'rgba(255,122,26,.06)' }); });
  CITIES.forEach(c => { const [x, y] = toXY(c.lat, c.lon); mk('circle', { cx: x, cy: y, r: c.hub ? 6 : 4, class: 'city' + (c.hub ? ' hub' : '') }); });
  const g = mk('g', {});

  function drawRoute(A, B) {
    g.innerHTML = '';
    el.mapEmpty.hidden = !!(A || B);
    const pts = [A, B].filter(Boolean).map(c => toXY(c.lat, c.lon));
    if (A && B && A !== B) {
      const [x1, y1] = pts[0], [x2, y2] = pts[1];
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, d = Math.hypot(x2 - x1, y2 - y1);
      const cx = mx, cy = my - d * .22;
      const dPath = `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`;
      mk('path', { d: dPath, class: 'route-glow' }, g);
      mk('path', { d: dPath, class: 'route' }, g);
    }
    [[A, 'a'], [B, 'b']].forEach(([c, t]) => {
      if (!c) return;
      const [x, y] = toXY(c.lat, c.lon);
      mk('circle', { cx: x, cy: y, r: 14, class: 'pt-ring' }, g);
      mk('circle', { cx: x, cy: y, r: 10, class: 'pt-' + t }, g);
      const right = x < W - 260;
      const tx = mk('text', { x: right ? x + 22 : x - 22, y: y + 8, 'text-anchor': right ? 'start' : 'end' }, g);
      tx.textContent = c.name.toUpperCase();
    });
  }

  /* ---------- render ---------- */
  const set = (id, v) => { const n = document.getElementById(id); if (n) n.textContent = v; };
  const svcLabel = { ftl: 'Full truckload · 53′ dry van', partial: 'Partial load · shared 53′ dry van', exp: 'Expedited / team · 53′ dry van' };
  let last = null;

  function params() {
    const p = new URLSearchParams();
    if (el.from.value) p.set('f', el.from.value.trim());
    if (el.to.value) p.set('t', el.to.value.trim());
    if (parseFloat(el.miles.value) > 0) p.set('mi', el.miles.value);
    p.set('s', svc());
    if (svc() === 'partial') p.set('p', el.pallets.value);
    if (el.weight.value) p.set('w', el.weight.value);
    if (el.date.value) p.set('d', el.date.value);
    if (parseInt(el.stops.value) > 0) p.set('x', el.stops.value);
    if (el.weekend.checked) p.set('wk', '1');
    if (el.assist.checked) p.set('as', '1');
    return p;
  }
  const refFor = p => { let h = 0; const s = p.toString(); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return 'FT-' + h.toString(36).toUpperCase().slice(0, 6).padStart(6, '0'); };
  const shareUrl = p => `${location.origin}${location.pathname}?${p}`;

  function update() {
    el.palletsOut.textContent = el.pallets.value;
    form.querySelector('[data-partial]').hidden = svc() !== 'partial';
    const r = compute();
    drawRoute(r.A, r.B);
    el.err.hidden = !r.errors; if (r.errors) el.err.textContent = r.errors.join(' ');
    if (r.empty || r.errors) { el.ph.hidden = false; el.out.hidden = true; last = null; if (r.empty) history.replaceState(null, '', location.pathname); return; }
    el.ph.hidden = true; el.out.hidden = false; last = r;
    const p = params(); history.replaceState(null, '', '?' + p);
    const lo = r.total * (1 - RATES.rangePct), hi = r.total * (1 + RATES.rangePct);
    set('rTotal', money(r.total));
    set('rRange', `Likely range ${money(lo)} – ${money(hi)}`);
    set('rRoute', `${r.A ? r.A.name : el.from.value} → ${r.B ? r.B.name : el.to.value}`);
    set('rMiles', `${r.miles.toLocaleString()} mi${r.manual ? ' (entered)' : ' (est. road)'}`);
    set('rRef', refFor(p));
    set('kMile', money2(r.total / r.miles));
    set('kDays', `${r.days} ${r.days === 1 ? 'day' : 'days'}`);
    set('kEta', r.eta ? r.eta.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—');
    const L = [
      [`Linehaul`, `${r.miles.toLocaleString()} mi × ${money2(r.rate)}${r.share < 1 ? ` × ${Math.round(r.share * 100)}% of trailer` : ''}`, r.linehaul],
      r.expedite ? [`Expedited / team`, `+${Math.round(RATES.expeditedPct * 100)}% priority`, r.expedite] : null,
      [`Fuel surcharge`, `diesel @ ${money2(RATES.dieselPrice)}/gal`, r.fuel],
      r.stops ? [`Extra stops`, `${el.stops.value} × ${money(RATES.extraStop)}`, r.stops] : null,
      r.access ? [`Accessorials`, [el.weekend.checked && 'weekend pickup', el.assist.checked && 'driver assist'].filter(Boolean).join(' + '), r.access] : null,
      [`Tolls & scales`, `estimated`, r.tolls],
      [`Est. taxes & fees`, `fuel tax (IFTA), permits, admin · ${Math.round(RATES.taxFeePct * 100)}%`, r.taxes]
    ].filter(Boolean);
    const ul = $('#rLines'); ul.innerHTML = '';
    L.forEach(([a, b, v]) => {
      const li = document.createElement('li');
      const s = document.createElement('span'); s.textContent = a; const sm = document.createElement('small'); sm.textContent = b; s.appendChild(sm);
      const bb = document.createElement('b'); bb.textContent = money(v);
      li.append(s, bb); ul.appendChild(li);
    });
    const sum = document.createElement('li'); sum.className = 'sum';
    sum.innerHTML = '<span>Estimated total</span><b></b>'; sum.querySelector('b').textContent = money(r.total); ul.appendChild(sum);

    // request link → contact page carries the estimate
    const c = new URLSearchParams(p); c.set('ref', refFor(p)); c.set('est', money(r.total)); c.set('dist', r.miles);
    $('#reqQuote').href = `contact.html?${c}`;
  }

  function summary() {
    if (!last) return '';
    const r = last, p = params();
    const lo = r.total * (1 - RATES.rangePct), hi = r.total * (1 + RATES.rangePct);
    return [
      `Fatteh Trucking Corp — Load Estimate ${refFor(p)}`,
      `Route: ${r.A ? r.A.name : el.from.value} → ${r.B ? r.B.name : el.to.value} (≈${r.miles.toLocaleString()} mi)`,
      `Service: ${svcLabel[r.service]}${r.service === 'partial' ? ` · ${r.pallets} pallets` : ''}`,
      r.weight ? `Weight: ${r.weight.toLocaleString()} lbs` : null,
      el.date.value ? `Pickup: ${new Date(el.date.value + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} · Est. transit ${r.days} day(s)` : `Est. transit: ${r.days} day(s)`,
      `Estimated total: ${money(r.total)} (range ${money(lo)} – ${money(hi)})`,
      `Estimate only — final rate confirmed by Fatteh Trucking within 24–48 hours.`,
      `View / edit: ${shareUrl(p)}`
    ].filter(Boolean).join('\n');
  }

  /* ---------- events ---------- */
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', e => e.preventDefault());
  $('#swap').addEventListener('click', () => { [el.from.value, el.to.value] = [el.to.value, el.from.value]; update(); });
  $('#copyLink').addEventListener('click', async () => { if (!last) return; const ok = await FT.copy(shareUrl(params())); FT.toast(ok ? 'Quote link copied' : 'Copy failed — select the address bar'); });
  $('#copySum').addEventListener('click', async () => { if (!last) return; const ok = await FT.copy(summary()); FT.toast(ok ? 'Quote summary copied' : 'Copy failed'); });
  document.querySelectorAll('[data-lane]').forEach(b => b.addEventListener('click', () => {
    const [f, t] = b.dataset.lane.split('|'); el.from.value = f; el.to.value = t; update();
    document.getElementById('estimator').scrollIntoView({ behavior: 'smooth' });
  }));

  /* ---------- restore from shared link ---------- */
  const q = new URLSearchParams(location.search);
  if (q.has('f')) el.from.value = q.get('f');
  if (q.has('t')) el.to.value = q.get('t');
  if (q.has('mi')) el.miles.value = q.get('mi');
  if (q.has('s')) { const r = form.querySelector(`input[name="svc"][value="${CSS.escape(q.get('s'))}"]`); if (r) r.checked = true; }
  if (q.has('p')) el.pallets.value = q.get('p');
  if (q.has('w')) el.weight.value = q.get('w');
  if (q.has('d') && q.get('d') >= el.date.min) el.date.value = q.get('d');
  if (q.has('x')) el.stops.value = q.get('x');
  el.weekend.checked = q.get('wk') === '1';
  el.assist.checked = q.get('as') === '1';
  if (!q.has('f')) el.from.value = 'Reno, NV';
  update();
})();
