/** B2B enquiry detail — requirement, quotation (accept / ask changes / decline), conversation thread. API: GET /api/v1/b2b/enquiries/:id */
TCV.ready(async ({ fmt, api, crm, ui, store, paths }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const e = fmt.escape;
  const I = TCV.b2b.I;
  const c = await TCV.b2b.ctx();
  await TCV.b2b.syncEnquiries(c);
  const id = new URLSearchParams(location.search).get('id');
  const root = $('[data-root]');
  let x;
  const load = async () => { x = (await api.get('enquiries', {}, { delay: false })).data.find((r) => r.id === id && r.partnerId === c.p.id); };
  await load();
  if (!x) { root.innerHTML = `<div class="empty"><p class="empty__title">Enquiry not found</p><a class="btn btn--accent" href="enquiries.html">All enquiries</a></div>`; return; }
  // Optional flight add-on on a quotation that has none (partner group price on the fare; static fares — API: POST /api/v1/b2b/flights/quote)
  const dests = (await api.get('destinations', {}, { delay: false })).data;
  const F = { on: false, from: store.get('home_city') || c.p.city || 'Ahmedabad', cabin: 'Economy' };
  if (!TCV.trip.FLIGHT_CITIES[F.from]) F.from = 'Ahmedabad';
  const hasFlights = (q) => q.lines.some((l) => /flight|air/i.test(l.label));
  const flightAdd = () => {
    const d = dests.find((y) => y.name.toLowerCase() === String(x.destination).toLowerCase());
    const intl = d ? d.type === 'international' : false;
    const a = TCV.trip.quoteFlightAddon(F, { id: x.id, intl, destination: x.destination, date: fmt.iso(x.travelOffset), adults: x.pax.adults, children: x.pax.children || 0, net: (fare) => TCV.b2b.net(fare, c) });
    return { ...a, intl, extra: F.on ? Math.round(a.total * 1.05) : 0 }; // GST only, same tax treatment as the quote itself
  };
  const day = (o) => fmt.date(fmt.toDate(o ?? 0), { short: true });
  const pax = (x.pax?.adults || 0) + (x.pax?.children || 0);
  const render = () => {
    document.querySelector('[data-h1]').textContent = x.id;
    document.querySelector('[data-crumbs] li:last-child span').textContent = x.id;
    const q = x.quote, live = q && !['Rejected', 'Expired', 'Booked'].includes(x.status);
    const expired = q && q.validOffset < 0;
    root.innerHTML = `<div class="detail__main stack"><section class="card-box"><div class="card-box__head"><div><h2 class="m-0">${e(x.customer)} · ${e(x.destination)}</h2><p class="text-sm text-muted m-0">${x.nights} nights · ${day(x.travelOffset)} · ${pax} pax${x.budget ? ' · budget ' + fmt.inr(x.budget) : ''}</p></div>${crm.badge(x.status)}</div><p class="m-0">${e(x.notes)}</p></section>
      ${q ? `<section class="card-box stack"><div class="card-box__head"><h2 class="m-0">Quotation</h2><span class="text-sm ${expired ? 'text-danger' : 'text-muted'}">${expired ? 'Expired' : 'Valid till ' + day(q.validOffset)}</span></div><dl class="sum-card"><dl>${q.lines.map((l) => `<dt>${e(l.label)}</dt><dd>${fmt.inr(l.amount)}</dd>`).join('')}<dt class="total">Net total</dt><dd class="total">${fmt.inr(q.total)}</dd></dl></dl><p class="text-sm text-muted m-0">${e(q.note || '')}</p>
        ${live && !expired && !hasFlights(q) ? (() => { const fa = flightAdd(); return `<div class="stack"><h3 class="h5 m-0">Add flights?</h3><p class="text-sm text-muted m-0">This quote is land-only. Add return flights at your partner fare for the travel date.</p>${fa.html}${F.on ? `<p class="text-sm m-0">Flights net ${fmt.inr(fa.total)} + taxes → <strong>new net total ${fmt.inr(q.total + fa.extra)}</strong> (was ${fmt.inr(q.total)})</p>` : ''}</div>`; })() : ''}
        ${live && !expired ? `<div class="cluster"><button class="btn btn--accent" type="button" data-act="accept">${I('check')} Accept &amp; continue</button><button class="btn btn--outline" type="button" data-act="changes">${I('message-square')} Ask for changes</button><button class="btn btn--ghost" type="button" data-act="decline">Decline</button></div>` : ''}
        ${x.status === 'Booked' ? `<p class="alert alert--success m-0">${I('badge-check')} Converted to a booking.</p>` : ''}</section>` : `<section class="card-box"><div class="empty empty--sm"><span class="empty__icon">${I(x.status === 'Rejected' ? 'circle-x' : 'hourglass', 'icon--xl')}</span><p class="empty__title">${x.status === 'Rejected' ? 'We couldn’t quote this one' : 'Quotation in progress'}</p><p class="empty__text">${x.status === 'Rejected' ? 'See the note in the conversation below.' : 'A planner is working on your quote — usually within 4 working hours.'}</p></div></section>`}
      <section class="card-box stack"><h2 class="h4 m-0">Conversation</h2><div class="thread">${x.thread.map((m) => `<div class="msg ${m.by === 'partner' ? 'msg--me' : ''}"><small>${m.by === 'partner' ? 'You' : 'Rakesh · 24 Carat'} · ${day(m.atOffset)}</small>${e(m.text)}</div>`).join('')}</div>
        <form class="cluster" data-reply style="align-items:flex-end;flex-wrap:nowrap"><div class="field" style="flex:1"><label class="field__label" for="m-t">Reply</label><input class="input" id="m-t" name="t" required minlength="2" placeholder="Write a message…" autocomplete="off"></div><button class="btn btn--accent" type="submit">${I('send')} Send</button></form></section></div>
      <aside class="detail__side"><div class="card-box"><h2 class="h5">Details</h2><dl class="kv"><dt>Reference</dt><dd>${x.id}</dd><dt>Customer</dt><dd>${e(x.customer)}</dd><dt>Phone</dt><dd>${e(x.phone)}</dd><dt>Sent</dt><dd>${day(x.createdOffset)}</dd>${x.leadId ? `<dt>CRM lead</dt><dd>${x.leadId}</dd>` : ''}</dl></div></aside>`;
  };
  render();
  const save = async (patch) => { await api.update('enquiries', x.id, patch); await load(); render(); };
  const post = (text, by = 'partner') => [...x.thread, { by, atOffset: 0, text }];
  root.addEventListener('submit', async (ev) => {
    const f = ev.target.closest('[data-reply]'); if (!f) return;
    ev.preventDefault();
    const v = f.t.value.trim(); if (v.length < 2) return;
    await save({ thread: post(v) });
    // Ping CRM: notification + lead note + task so Sales sees the partner reply (F9)
    const note = `B2B reply on ${x.id}: ${v.slice(0, 160)}`;
    store.push('crm_notifications', {
      id: 'N-' + Date.now().toString(36),
      at: new Date().toISOString(),
      title: `Partner reply · ${x.id}`,
      body: `${c.p.company}: ${v.slice(0, 120)}`,
      href: `crm/lead.html?id=${x.leadId || ''}`,
      unread: true,
      type: 'enquiry',
    });
    if (x.leadId) {
      const patch = { lastNote: note };
      if (x.status === 'Quoted') patch.stage = 'Follow-up';
      await api.update('leads', x.leadId, patch).catch(() => {});
    }
    await api.create('tasks', {
      id: api.nextId('T-', 3400),
      title: `Reply to partner on ${x.id}`,
      status: 'To Do',
      priority: 'High',
      dueOffset: 0,
      assignee: 'U-007',
      linkedType: 'Enquiry',
      linkedId: x.id,
      notes: note,
      createdOffset: 0,
    }).catch(() => {});
    ui.toast('Message sent — CRM Sales notified.', { type: 'success' });
  });
  root.addEventListener('change', (ev) => {
    if (ev.target.matches('[data-flight-on]')) F.on = ev.target.checked;
    else if (ev.target.matches('[data-flight-from]')) { F.from = ev.target.value; store.set('home_city', F.from); }
    else if (ev.target.matches('[data-flight-cabin]')) F.cabin = ev.target.value;
    else return;
    render();
  });
  root.addEventListener('click', async (ev) => {
    const a = ev.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'accept') {
      const ok = await ui.confirm({ title: 'Accept this quotation?', message: `${fmt.inr(x.quote.total + (F.on && !hasFlights(x.quote) ? flightAdd().extra : 0))} net${F.on && !hasFlights(x.quote) ? ' including flights' : ''}. We’ll create the booking and you can pay from wallet or credit.`, confirmText: 'Accept' });
      if (!ok) return;
      const retail = Math.round(x.quote.total / (1 + (c.mk - c.retail) / 100));
      store.set('b2b_cart', { type: 'quote', id: x.id, title: `${x.destination} · ${x.nights}N holiday (${x.id})`, lines: x.quote.lines.filter((l) => !/gst/i.test(l.label)), nights: x.nights, intl: false, flight: F.on && !hasFlights(x.quote) ? { ...flightAdd().fq, fare: flightAdd().adult, retailFare: flightAdd().fq.fare } : null, adults: x.pax.adults, children: x.pax.children || 0, date: fmt.iso(x.travelOffset), retailTotal: retail + (F.on && !hasFlights(x.quote) ? Math.round(flightAdd().fq.fare * (x.pax.adults + 0.9 * (x.pax.children || 0)) * 1.05) : 0), addedAt: Date.now() });
      await save({ status: 'Accepted', thread: post('Quotation accepted. Proceeding to booking.') });
      if (x.leadId) await api.update('leads', x.leadId, { stage: 'Won', value: x.quote.total }).catch(() => {}); // CRM sees the win
      ui.toast('Accepted — continuing to checkout.', { type: 'success' });
      setTimeout(() => (location.href = paths.url('b2b/checkout.html')), 600);
    } else if (a.dataset.act === 'changes') {
      const m = ui.modal({ title: 'Ask for changes', body: `<form class="stack" data-validate data-ch novalidate><div class="field"><label class="field__label" for="c-t">What should change? *</label><textarea class="textarea" id="c-t" name="t" rows="4" required minlength="5"></textarea></div><div class="cluster"><button class="btn btn--accent" type="submit">Send to planner</button><button class="btn btn--ghost" type="button" data-modal-close>Cancel</button></div></form>` });
      $('[data-ch]', m).addEventListener('tcv:submit', async ({ detail: { data } }) => { ui.closeModal(m); await save({ status: 'In review', thread: post(`Change request: ${data.t}`) }); ui.toast('Sent — the planner will revise the quote.', { type: 'success' }); });
    } else if (a.dataset.act === 'decline') {
      if (!(await ui.confirm({ title: 'Decline this quotation?', message: 'The enquiry will be closed. You can always send a new one.', confirmText: 'Decline', danger: true }))) return;
      await save({ status: 'Rejected', thread: post('Quotation declined by partner.') });
      ui.toast('Quotation declined.');
    }
  });
});
