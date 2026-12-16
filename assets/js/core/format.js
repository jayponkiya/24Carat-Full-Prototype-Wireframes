/** format.js — INR, dates, phone, relative dates. Locale en-IN everywhere. */
(function (TCV) {
  'use strict';
  const inrFmt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAY = 864e5;
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

  TCV.fmt = {
    /** 125000 → "₹1,25,000" */
    inr: (n) => '₹' + inrFmt.format(Math.round(Number(n) || 0)),
    num: (n) => inrFmt.format(Number(n) || 0),
    /** Compact: 2450000 → "₹24.5L", 12500000 → "₹1.25Cr" */
    inrShort(n) {
      n = Number(n) || 0;
      if (n >= 1e7) return '₹' + +(n / 1e7).toFixed(2) + 'Cr';
      if (n >= 1e5) return '₹' + +(n / 1e5).toFixed(1) + 'L';
      if (n >= 1e3) return '₹' + +(n / 1e3).toFixed(1) + 'K';
      return '₹' + n;
    },
    /** Date | ISO | offset-in-days → "12 Jan 2027" */
    date(v, opts = {}) {
      const d = TCV.fmt.toDate(v);
      if (!d || isNaN(d)) return '';
      const s = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
      return opts.short ? s : `${s} ${d.getFullYear()}`;
    },
    time: (v) => TCV.fmt.toDate(v).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
    dateTime: (v) => `${TCV.fmt.date(v)}, ${TCV.fmt.time(v)}`,
    toDate(v) {
      if (v instanceof Date) return v;
      if (typeof v === 'number') return new Date(today().getTime() + v * DAY);
      return v ? new Date(v) : null;
    },
    /** ISO date (yyyy-mm-dd) N days from today — demo data never looks stale. */
    iso: (offset = 0) => { const d = new Date(today().getTime() + offset * DAY); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; },
    ago(v) {
      const diff = (Date.now() - TCV.fmt.toDate(v).getTime()) / 1000;
      if (diff < 60) return 'just now';
      if (diff < 3600) return Math.floor(diff / 60) + ' min ago';
      if (diff < 86400) return Math.floor(diff / 3600) + ' h ago';
      if (diff < 86400 * 7) return Math.floor(diff / 86400) + ' d ago';
      return TCV.fmt.date(v);
    },
    phone: (p) => { const d = String(p).replace(/\D/g, '').slice(-10); return `+91 ${d.slice(0, 5)} ${d.slice(5)}`; },
    plural: (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`,
    initials: (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase(),
    escape: (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]),
  };
})(window.TCV);
