/* Cross-app data lint: statuses match CLAUDE.md §8.4 lifecycles, ids unique, references resolve. Usage: node tools/lint-data.js */
const fs = require('fs');
const rd = (n) => { const d = JSON.parse(fs.readFileSync(`${__dirname}/../data/${n}.json`, 'utf8')); return Array.isArray(d) ? d : d.data || d; };
const L = {
  bookings: ['Draft', 'Payment pending', 'Paid', 'Supplier pending', 'Confirmed', 'Amendment requested', 'Cancel requested', 'Cancelled', 'Completed', 'Action required'],
  pay: ['Initiated', 'Pending', 'Success', 'Failed', 'Partially paid', 'Refunded', 'Partially refunded'],
  leads: ['New', 'Contacted', 'Quoted', 'Follow-up', 'Won', 'Lost'],
  cp: ['Requested', 'In review', 'Quoted', 'Accepted', 'Booked', 'Rejected', 'Expired'],
  tasks: ['To Do', 'In Progress', 'On Hold', 'Completed'],
  partners: ['Pending approval', 'Active', 'Rejected', 'Suspended'],
  docs: ['Uploaded', 'Under review', 'Verified', 'Rejected–re-upload'],
  enq: ['New', 'In review', 'Quoted', 'Accepted', 'Booked', 'Rejected', 'Expired'],
};
let bad = 0;
const fail = (m) => { bad++; console.log('✗', m); };
const chk = (name, rows, key, allowed) => rows.forEach((r) => { if (r[key] != null && !allowed.includes(r[key])) fail(`${name} ${r.id}: ${key}="${r[key]}"`); });
const uniq = (name, rows) => { const s = new Set(); rows.forEach((r) => { if (s.has(r.id)) fail(`${name}: duplicate id ${r.id}`); s.add(r.id); }); };
const B = rd('bookings'), leads = rd('leads'), tasks = rd('tasks'), docs = rd('documents'), cps = rd('custompackages'), ps = rd('partners'), cs = rd('customers'), us = rd('employees'), es = rd('enquiries'), ws = rd('wallets');
chk('booking', B, 'status', L.bookings); chk('booking', B, 'paymentStatus', L.pay); chk('lead', leads, 'stage', L.leads); chk('custompackage', cps, 'status', L.cp);
chk('task', tasks, 'status', L.tasks); chk('partner', ps, 'status', L.partners); chk('document', docs, 'status', L.docs); chk('enquiry', es, 'status', L.enq);
['bookings', 'leads', 'tasks', 'documents', 'custompackages', 'partners', 'customers', 'enquiries', 'wallets', 'topups', 'ledger', 'packages', 'hotels', 'flights'].forEach((n) => uniq(n, rd(n)));
const ids = (a) => new Set(a.map((x) => x.id));
const C = ids(cs), P = ids(ps), U = ids(us), BK = ids(B), LD = ids(leads);
B.forEach((b) => { if (b.customerId && !C.has(b.customerId)) fail(`booking ${b.id}: unknown customer ${b.customerId}`); if (b.partnerId && !P.has(b.partnerId)) fail(`booking ${b.id}: unknown partner ${b.partnerId}`); if (b.channel === 'B2B' && !b.partnerId) fail(`booking ${b.id}: B2B without partner`); if (b.paid > b.amount) fail(`booking ${b.id}: paid > amount`); });
docs.forEach((d) => { if (!BK.has(d.bookingId)) fail(`document ${d.id}: unknown booking ${d.bookingId}`); });
leads.forEach((l) => { if (l.assignedTo && !U.has(l.assignedTo)) fail(`lead ${l.id}: unknown owner ${l.assignedTo}`); });
es.forEach((e) => { if (!P.has(e.partnerId)) fail(`enquiry ${e.id}: unknown partner`); if (e.leadId && !LD.has(e.leadId)) fail(`enquiry ${e.id}: unknown lead ${e.leadId}`); });
ws.forEach((w) => { if (w.owner.startsWith('P-') && !P.has(w.owner)) fail(`wallet ${w.id}: unknown partner`); if (w.owner.startsWith('C-') && !C.has(w.owner)) fail(`wallet ${w.id}: unknown customer`); });
console.log(bad ? `\n${bad} problem(s)` : 'Data lint: all clear');
process.exit(bad ? 1 : 0);
