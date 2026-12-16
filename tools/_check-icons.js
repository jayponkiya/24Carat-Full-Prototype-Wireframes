const fs = require('fs');
const s = fs.readFileSync(require('path').join(__dirname, '../assets/vendor/lucide/icons.js'), 'utf8');
const ids = [...s.matchAll(/id="(i-[^"]+)"/g)].map((m) => m[1]);
console.log('count', ids.length);
['i-calendar', 'i-phone', 'i-ticket', 'i-inbox', 'i-layout-dashboard', 'i-list-todo', 'i-map-pin'].forEach((id) =>
  console.log(id, ids.includes(id))
);
console.log('calendar-ish', ids.filter((i) => /cal|phone|call/i.test(i)).join(', '));
