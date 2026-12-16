/**
 * Builds a full A–Z clickable wireframes HTML (Balsamiq-style viewer)
 * covering B2C + B2B + CRM, merging original B2B/CRM screens with new B2C screens + F1–F19.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = 'D:/Dipeshbhai/data/24 Carat Vacations wireframes.html';
const OUT_DOCS = path.join(ROOT, 'docs', '24Carat-Full-Prototype-Wireframes.html');
const OUT_DATA = 'D:/Dipeshbhai/data/24 Carat Vacations — Full Prototype Wireframes.html';

const W = 1280;
const H = 900;

const box = (x, y, w, h, fill, extra = {}) => ({ t: 'box', x, y, w, h, fill, ...extra });
const lbl = (x, y, w, h, s, o = {}) => ({ t: 'lbl', x, y, w, h, s, ...o });
const h1 = (x, y, w, h, s, o = {}) => ({ t: 'h1', x, y, w, h, s, ...o });
const p = (x, y, w, h, s, o = {}) => ({ t: 'p', x, y, w, h, s, ...o });
const btn = (x, y, w, h, s, o = {}) => ({ t: 'btn', x, y, w, h, s, ...o });
const lnk = (x, y, w, h, s, o = {}) => ({ t: 'lnk', x, y, w, h, s, ...o });
const inp = (x, y, w, h, s, o = {}) => ({ t: 'inp', x, y, w, h, s, ...o });
const sel = (x, y, w, h, s, o = {}) => ({ t: 'sel', x, y, w, h, s, ...o });
const date = (x, y, w, h, s, o = {}) => ({ t: 'date', x, y, w, h, s, ...o });
const srch = (x, y, w, h, s, o = {}) => ({ t: 'srch', x, y, w, h, s, ...o });
const ta = (x, y, w, h, s, o = {}) => ({ t: 'ta', x, y, w, h, s, ...o });
const img = (x, y, w, h, s = '') => ({ t: 'img', x, y, w, h, s });
const pill = (x, y, w, h, s, o = {}) => ({ t: 'pill', x, y, w, h, s, ...o });
const hr = (x, y, w) => ({ t: 'hr', x, y, w, h: 2 });
const chk = (x, y, w, h, s, o = {}) => ({ t: 'chk', x, y, w, h, s, ...o });
const rad = (x, y, w, h, s, o = {}) => ({ t: 'rad', x, y, w, h, s, ...o });
const tabs = (x, y, w, h, items, selIdx, hrefs) => ({
  t: 'tabs',
  x,
  y,
  w,
  h,
  items,
  sel: selIdx,
  hrefs,
});
const crumb = (x, y, w, h, items, hrefs) => ({ t: 'crumb', x, y, w, h, items, hrefs });
const grid = (x, y, w, h, rows, rowh, rh, cw) => ({
  t: 'grid',
  x,
  y,
  w,
  h,
  rows,
  rowh,
  rh,
  cw,
});
const note = (x, y, w, h, s) => ({ t: 'note', x, y, w, h, s });

function header(active) {
  const nav = [
    ['Destinations', 'w-destinations'],
    ['Packages', 'w-packages'],
    ['Hotels', 'w-hotels'],
    ['Flights', 'w-flights'],
    ['Build Your Trip', 'w-build'],
    ['Contact', 'w-contact'],
  ];
  const els = [
    box(0, 0, W, 64, 'white'),
    lbl(24, 18, 180, 28, '24 CARAT VACATIONS', { fs: 15, b: true, href: 'w-home' }),
  ];
  let x = 230;
  nav.forEach(([label, href]) => {
    const isOn = active === href || (active === 'w-package' && href === 'w-packages');
    els.push(lnk(x, 22, 110, 22, label, { fs: 13, href, b: isOn }));
    x += 118;
  });
  els.push(lnk(1080, 22, 70, 22, 'Wishlist', { fs: 13, href: 'w-wishlist' }));
  els.push(btn(1160, 14, 96, 36, 'Login', { sm: true, href: 'w-login' }));
  return els;
}

function footer(y = 780) {
  return [
    box(0, y, W, H - y, 'light'),
    lbl(40, y + 24, 280, 22, '24 CARAT VACATIONS', { fs: 14, b: true }),
    lbl(40, y + 52, 360, 40, 'Premium holidays · India & world\nWhatsApp +91 98765 43210', { fs: 12, c: 'm' }),
    lnk(480, y + 24, 100, 18, 'About us', { fs: 12, href: 'w-about' }),
    lnk(480, y + 48, 100, 18, 'FAQ', { fs: 12, href: 'w-faq' }),
    lnk(600, y + 24, 120, 18, 'Terms', { fs: 12, href: 'w-terms' }),
    lnk(600, y + 48, 120, 18, 'Privacy', { fs: 12, href: 'w-privacy' }),
    lnk(740, y + 24, 160, 18, 'Cancellation', { fs: 12, href: 'w-cancellation' }),
    lnk(740, y + 48, 160, 18, 'Contact', { fs: 12, href: 'w-contact' }),
    lbl(960, y + 48, 280, 36, 'Design & Development by\nLetvar Solution', { fs: 11, c: 'm' }),
  ];
}

function accountSide(active) {
  const items = [
    ['My Trips', 'w-trips'],
    ['Wishlist', 'w-wishlist'],
    ['Wallet', 'w-wallet'],
    ['Profile', 'w-profile'],
    ['Quotes', 'w-quote'],
  ];
  const els = [box(0, 64, 220, H - 64, 'light'), lbl(24, 88, 160, 22, 'My Account', { fs: 16, b: true })];
  items.forEach(([label, href], i) => {
    const y = 130 + i * 42;
    if (href === active) els.push(box(16, y - 8, 188, 36, 'mid'));
    els.push(lnk(28, y, 160, 22, label, { fs: 14, href, b: href === active }));
  });
  els.push(lnk(28, 380, 120, 22, 'Log out', { fs: 13, href: 'w-login' }));
  return els;
}

function screen(meta, els) {
  return {
    key: meta.key,
    app: meta.app || 'B2C Website',
    section: meta.section,
    title: meta.title,
    route: meta.route,
    notes: meta.notes || [],
    w: meta.w || W,
    h: meta.h || H,
    els,
  };
}

function cardRow(y, cards) {
  const els = [];
  cards.forEach((c, i) => {
    const x = 40 + i * 300;
    els.push(box(x, y, 280, 220, 'white'));
    els.push(img(x, y, 280, 130, c.img || 'Photo'));
    els.push(lbl(x + 12, y + 140, 250, 22, c.title, { fs: 14, b: true, href: c.href }));
    els.push(lbl(x + 12, y + 166, 250, 18, c.sub || '', { fs: 12, c: 'm' }));
    if (c.price) els.push(lbl(x + 12, y + 190, 160, 20, c.price, { fs: 13, b: true }));
  });
  return els;
}

function buildB2CScreens() {
  const S = [];

  // —— Launcher ——
  S.push(
    screen(
      {
        key: 'w-launcher',
        app: 'Prototype',
        section: 'Entry',
        title: 'Prototype launcher',
        route: '/',
        notes: [
          'Root index.html opens the three apps + demo login chips.',
          'One-click demo roles land on the correct dashboard.',
          'Reset demo data clears localStorage prefix tcv_.',
        ],
      },
      [
        box(0, 0, W, H, 'dark'),
        lbl(80, 80, 600, 40, '24 CARAT VACATIONS', { fs: 28, b: true, c: 'inv' }),
        lbl(80, 130, 700, 40, 'Static clickable prototype · B2C · B2B · CRM', { fs: 18, c: 'inv' }),
        box(80, 220, 340, 220, 'white'),
        h1(100, 250, 300, 28, 'B2C Website', { fs: 20 }),
        p(100, 290, 280, 60, 'Customers · packages · builder · checkout · account', { fs: 13 }),
        btn(100, 380, 160, 36, 'Open B2C', { pr: true, href: 'w-home' }),
        box(460, 220, 340, 220, 'white'),
        h1(480, 250, 300, 28, 'B2B Portal', { fs: 20 }),
        p(480, 290, 280, 60, 'Agents & partners · book · wallet · credit', { fs: 13 }),
        btn(480, 380, 160, 36, 'Open B2B', { pr: true, href: 'b-login' }),
        box(840, 220, 360, 220, 'white'),
        h1(860, 250, 300, 28, 'CRM & Admin', { fs: 20 }),
        p(860, 290, 300, 60, 'Leads · bookings · catalogue · money · content', { fs: 13 }),
        btn(860, 380, 160, 36, 'Open CRM', { pr: true, href: 'c-login' }),
        lbl(80, 500, 900, 24, 'Demo chips: Customer · Agent · Partner · Pending · Admin · Manager · Sales · Ops', {
          fs: 13,
          c: 'inv',
        }),
        note(80, 560, 420, 90, 'All passwords Demo@123\nNo real payments / OTP / APIs.\nShared localStorage across apps.'),
      ]
    )
  );

  // —— Home ——
  S.push(
    screen(
      {
        key: 'w-home',
        section: 'Marketing',
        title: 'Home',
        route: '/b2c/',
        notes: [
          'Hero slider + tabbed quick search (Packages / Hotels / Flights).',
          'Featured destinations, FD carousel, theme chips, offers, why-us, Google reviews, gallery, enquiry CTA.',
          'Promo lightbox once per session (CRM can override content).',
          'Sticky header transparent → solid; mega menus; mobile drawer + bottom tab bar <768.',
        ],
      },
      [
        ...header('w-home'),
        img(0, 64, W, 420, 'Hero — destination slideshow'),
        box(140, 360, 1000, 100, 'white'),
        tabs(160, 372, 420, 32, ['Holidays', 'Hotels', 'Flights'], 0),
        srch(160, 412, 280, 36, 'Where to?'),
        date(450, 412, 160, 36, 'Travel dates'),
        sel(620, 412, 140, 36, '2 Travellers'),
        btn(780, 412, 140, 36, 'Search', { pr: true, href: 'w-packages' }),
        h1(40, 520, 400, 32, 'Featured destinations', { fs: 22 }),
        ...cardRow(560, [
          { title: 'Bali', sub: 'Beaches · temples', href: 'w-destination', img: 'Bali' },
          { title: 'Dubai', sub: 'City + desert', href: 'w-destination', img: 'Dubai' },
          { title: 'Maldives', sub: 'Overwater stays', href: 'w-destination', img: 'Maldives' },
          { title: 'Kashmir', sub: 'Valleys', href: 'w-destination', img: 'Kashmir' },
        ]),
        h1(40, 810, 400, 28, 'Fixed departures', { fs: 20 }),
        lnk(1100, 814, 120, 22, 'View all →', { href: 'w-packages' }),
        note(960, 120, 280, 100, 'Promo lightbox\nappears once / session\n(CRM content editable)'),
      ]
    )
  );

  // Destinations list
  S.push(
    screen(
      {
        key: 'w-destinations',
        section: 'Discovery',
        title: 'Destinations list',
        route: '/b2c/destinations',
        notes: ['Search + region filter (India / International).', 'Animated grid of destination tiles.'],
      },
      [
        ...header('w-destinations'),
        h1(40, 90, 500, 36, 'Destinations', { fs: 28 }),
        srch(40, 140, 320, 36, 'Search destinations'),
        pill(380, 144, 90, 28, 'All', { href: 'w-destinations' }),
        pill(480, 144, 90, 28, 'India'),
        pill(580, 144, 130, 28, 'International'),
        ...cardRow(200, [
          { title: 'Bali', sub: 'Indonesia', href: 'w-destination', img: 'Bali' },
          { title: 'Dubai', sub: 'UAE', href: 'w-destination', img: 'Dubai' },
          { title: 'Goa', sub: 'India', href: 'w-destination', img: 'Goa' },
          { title: 'Europe', sub: 'Multi-country', href: 'w-destination', img: 'Europe' },
        ]),
        ...cardRow(450, [
          { title: 'Thailand', sub: 'Asia', href: 'w-destination', img: 'Thailand' },
          { title: 'Kerala', sub: 'India', href: 'w-destination', img: 'Kerala' },
          { title: 'Singapore', sub: 'Asia', href: 'w-destination', img: 'Singapore' },
          { title: 'Himachal', sub: 'India', href: 'w-destination', img: 'Himachal' },
        ]),
        ...footer(720),
      ]
    )
  );

  // Destination detail
  S.push(
    screen(
      {
        key: 'w-destination',
        section: 'Discovery',
        title: 'Destination detail',
        route: '/b2c/destination?slug=bali',
        notes: [
          'Hero, about, best time, highlights, gallery.',
          'Packages + hotels for this destination; enquiry box.',
        ],
      },
      [
        ...header('w-destinations'),
        img(0, 64, W, 280, 'Bali hero'),
        crumb(40, 360, 500, 22, ['Home', 'Destinations', 'Bali'], ['w-home', 'w-destinations', null]),
        h1(40, 390, 600, 40, 'Bali', { fs: 32 }),
        p(40, 440, 700, 60, 'Temples, cliffs and calm beaches. Ideal for honeymoons and family escapes.', {
          fs: 14,
        }),
        pill(40, 510, 120, 28, 'Best: Apr–Oct'),
        h1(40, 560, 400, 28, 'Packages in Bali', { fs: 18 }),
        ...cardRow(600, [
          { title: 'Bali Honeymoon 6N', sub: '6N/7D · FD', price: '₹89,999', href: 'w-package' },
          { title: 'Bali Family Escape', sub: '5N/6D', price: '₹72,500', href: 'w-package' },
          { title: 'Ubud & South', sub: '7N/8D', price: '₹1,05,000', href: 'w-package' },
        ]),
        btn(1000, 400, 200, 44, 'Enquire', { href: 'w-enquiry' }),
        btn(1000, 456, 200, 44, 'Build custom', { href: 'w-build' }),
      ]
    )
  );

  // Packages list
  S.push(
    screen(
      {
        key: 'w-packages',
        section: 'Discovery',
        title: 'Packages list',
        route: '/b2c/packages',
        notes: [
          'Filters: destination, tag, duration, budget, month; sort; pagination; grid/list.',
          'Tag landing via ?tag=FD with SEO copy.',
          'Wishlist heart persists in localStorage.',
        ],
      },
      [
        ...header('w-packages'),
        h1(40, 90, 400, 36, 'Holiday packages', { fs: 26 }),
        box(40, 140, 240, 620, 'light'),
        lbl(56, 160, 200, 22, 'Filters', { fs: 15, b: true }),
        sel(56, 200, 200, 34, 'Destination'),
        sel(56, 250, 200, 34, 'Theme / tag'),
        sel(56, 300, 200, 34, 'Duration'),
        sel(56, 350, 200, 34, 'Budget'),
        sel(56, 400, 200, 34, 'Month'),
        btn(56, 460, 200, 36, 'Apply filters', { pr: true }),
        lnk(56, 510, 140, 20, 'Clear all', { fs: 12 }),
        pill(300, 148, 70, 28, 'All'),
        pill(380, 148, 60, 28, 'FD'),
        pill(450, 148, 100, 28, 'Honeymoon'),
        pill(560, 148, 80, 28, 'Family'),
        pill(650, 148, 90, 28, 'Summer'),
        sel(980, 148, 160, 32, 'Sort: Popular'),
        btn(1150, 148, 80, 32, 'Grid', { sm: true }),
        ...cardRow(200, [
          { title: 'Bali Honeymoon 6N', sub: 'Bali · 6N/7D', price: 'From ₹89,999', href: 'w-package' },
          { title: 'Dubai City Break', sub: 'Dubai · 4N/5D', price: 'From ₹54,999', href: 'w-package' },
          { title: 'Maldives Escape', sub: 'Maldives · 5N', price: 'From ₹1,25,000', href: 'w-package' },
        ]),
        ...cardRow(450, [
          { title: 'Kerala Backwaters', sub: 'Kerala · 5N', price: 'From ₹32,999', href: 'w-package' },
          { title: 'Europe Classic', sub: 'Europe · 10N', price: 'From ₹1,89,000', href: 'w-package' },
          { title: 'Goa Beach Week', sub: 'Goa · 6N', price: 'From ₹24,999', href: 'w-package' },
        ]),
        lbl(300, 720, 200, 22, 'Page 1 of 5', { fs: 13, c: 'm' }),
        btn(520, 712, 80, 32, 'Prev', { sm: true }),
        btn(610, 712, 80, 32, 'Next', { sm: true }),
      ]
    )
  );

  // Package detail
  S.push(
    screen(
      {
        key: 'w-package',
        section: 'Discovery',
        title: 'Package detail',
        route: '/b2c/package?slug=bali-honeymoon-6n',
        notes: [
          'Gallery lightbox, day-wise itinerary accordion, inclusions/exclusions, policies.',
          'Date-based price calendar + fixed departures with seats left.',
          'Vehicle option; optional return flights add-on.',
          'CTAs: Book Now → checkout; Enquire; Customise → builder.',
        ],
      },
      [
        ...header('w-packages'),
        crumb(
          40,
          80,
          600,
          22,
          ['Home', 'Packages', 'Bali Honeymoon 6N'],
          ['w-home', 'w-packages', null]
        ),
        img(40, 110, 720, 320, 'Package gallery'),
        img(780, 110, 200, 100, 'Thumb 2'),
        img(1000, 110, 200, 100, 'Thumb 3'),
        img(780, 220, 200, 100, 'Thumb 4'),
        img(1000, 220, 200, 100, 'Thumb 5'),
        h1(40, 450, 700, 36, 'Bali Honeymoon · 6N / 7D', { fs: 26 }),
        pill(40, 496, 50, 24, 'FD'),
        pill(100, 496, 100, 24, 'Honeymoon'),
        tabs(
          40,
          540,
          700,
          36,
          ['Itinerary', 'Inclusions', 'Policies', 'Reviews'],
          0
        ),
        lbl(40, 590, 700, 22, 'Day 1 — Arrival & Uluwatu sunset', { fs: 14, b: true }),
        p(40, 618, 700, 40, 'Airport meet · hotel check-in · evening cliff temple visit.', { fs: 13 }),
        lbl(40, 670, 700, 22, 'Day 2 — Ubud culture', { fs: 14, b: true }),
        box(820, 340, 420, 420, 'white'),
        lbl(840, 360, 360, 22, 'From ₹89,999 / person', { fs: 18, b: true }),
        date(840, 400, 360, 36, 'Select departure date'),
        sel(840, 450, 360, 36, 'Vehicle: Innova'),
        chk(840, 500, 360, 28, 'Add return flights', { on: false }),
        lbl(840, 540, 360, 20, '12 seats left on 12 Jan 2027', { fs: 12, c: 'm' }),
        btn(840, 580, 360, 44, 'Book now', { pr: true, href: 'w-checkout' }),
        btn(840, 636, 170, 40, 'Enquire', { href: 'w-enquiry' }),
        btn(1020, 636, 180, 40, 'Customise', { href: 'w-build' }),
        note(840, 700, 360, 50, 'Sticky booking card\nPrice updates with date'),
      ]
    )
  );

  // Hotels
  S.push(
    screen(
      {
        key: 'w-hotels',
        section: 'Discovery',
        title: 'Hotels search + list',
        route: '/b2c/hotels',
        notes: ['Filters, sort, map-style toggle with static map image.', 'Click hotel → detail + rooms.'],
      },
      [
        ...header('w-hotels'),
        h1(40, 90, 400, 32, 'Hotels', { fs: 26 }),
        srch(40, 140, 280, 36, 'City / hotel'),
        date(340, 140, 160, 36, 'Check-in'),
        date(520, 140, 160, 36, 'Check-out'),
        sel(700, 140, 140, 36, '2 Guests'),
        btn(860, 140, 120, 36, 'Search', { pr: true }),
        btn(1000, 140, 100, 36, 'Map', { sm: true }),
        ...cardRow(210, [
          { title: 'Taj Dubai', sub: '5★ · Dubai Marina', price: '₹18,500 / night', href: 'w-hotel' },
          { title: 'Ubud Garden Resort', sub: '4★ · Bali', price: '₹9,200 / night', href: 'w-hotel' },
          { title: 'Backwater Houseboat', sub: 'Kerala', price: '₹12,000 / night', href: 'w-hotel' },
        ]),
        ...footer(500),
      ]
    )
  );

  S.push(
    screen(
      {
        key: 'w-hotel',
        section: 'Discovery',
        title: 'Hotel detail + rooms',
        route: '/b2c/hotel?id=HTL-12',
        notes: ['Gallery, amenities, reviews, room select → checkout.'],
      },
      [
        ...header('w-hotels'),
        img(40, 80, 780, 320, 'Hotel gallery'),
        h1(40, 420, 700, 36, 'Taj Dubai', { fs: 26 }),
        lbl(40, 464, 400, 22, '5★ · Dubai Marina · Breakfast included', { fs: 13, c: 'm' }),
        h1(40, 520, 300, 28, 'Select a room', { fs: 18 }),
        box(40, 560, 780, 80, 'white'),
        lbl(60, 580, 400, 22, 'Deluxe Marina View', { fs: 15, b: true }),
        lbl(60, 608, 300, 20, '₹18,500 / night · 2 adults', { fs: 13 }),
        btn(680, 580, 120, 40, 'Select', { pr: true, href: 'w-checkout' }),
        box(860, 80, 380, 280, 'white'),
        lbl(880, 110, 320, 22, 'Your stay', { fs: 16, b: true }),
        date(880, 150, 320, 34, '12–15 Jan 2027'),
        lbl(880, 200, 320, 22, '3 nights · 2 guests', { fs: 13 }),
        lbl(880, 240, 320, 24, 'Total ₹55,500', { fs: 18, b: true }),
        btn(880, 290, 320, 40, 'Continue', { pr: true, href: 'w-checkout' }),
      ]
    )
  );

  // Flights
  S.push(
    screen(
      {
        key: 'w-flights',
        section: 'Discovery',
        title: 'Flights search + results',
        route: '/b2c/flights',
        notes: [
          'One-way / return / multi.',
          'Filters, sort, fare details drawer, fare re-check modal before checkout.',
        ],
      },
      [
        ...header('w-flights'),
        h1(40, 90, 400, 32, 'Flights', { fs: 26 }),
        rad(40, 140, 100, 24, 'One-way', { on: false }),
        rad(150, 140, 100, 24, 'Return', { on: true }),
        rad(260, 140, 120, 24, 'Multi-city'),
        inp(40, 180, 200, 36, 'From BOM'),
        inp(260, 180, 200, 36, 'To DPS'),
        date(480, 180, 160, 36, 'Depart'),
        date(660, 180, 160, 36, 'Return'),
        sel(840, 180, 140, 36, '2 Pax'),
        btn(1000, 180, 140, 36, 'Search', { pr: true }),
        grid(
          40,
          250,
          1200,
          280,
          [
            ['Airline', 'Depart', 'Arrive', 'Duration', 'Stops', 'Fare', ''],
            ['IndiGo 6E-214', '06:40', '14:10', '7h 30m', 'Non-stop', '₹18,450', 'Select'],
            ['Air India AI-450', '09:15', '18:40', '9h 25m', '1 stop', '₹16,990', 'Select'],
            ['Emirates EK-503', '22:10', '06:55+1', '8h 45m', 'Non-stop', '₹32,800', 'Select'],
            ['Vistara UK-891', '11:30', '20:05', '8h 35m', '1 stop', '₹19,200', 'Select'],
          ],
          44,
          [null, 'w-checkout', 'w-checkout', 'w-checkout', 'w-checkout'],
          [0.22, 0.12, 0.12, 0.12, 0.1, 0.14, 0.18]
        ),
        note(40, 560, 420, 70, 'Fare re-check modal\nif price changes before pay'),
        ...footer(660),
      ]
    )
  );

  // Builder
  S.push(
    screen(
      {
        key: 'w-build',
        section: 'Builder & checkout',
        title: 'Custom package builder',
        route: '/b2c/build-your-trip',
        notes: [
          'Wizard: destinations → dates+pax → flights → hotels → vehicle → add-ons → live price sidebar.',
          'Draft autosaved to localStorage; edit any step.',
          'Book now or Request quotation (creates CRM custom package + lead).',
        ],
      },
      [
        ...header('w-build'),
        h1(40, 90, 500, 32, 'Build your trip', { fs: 26 }),
        tabs(
          40,
          140,
          900,
          36,
          ['1 Destinations', '2 Dates', '3 Flights', '4 Hotels', '5 Vehicle', '6 Add-ons'],
          0
        ),
        lbl(40, 200, 600, 24, 'Select one or more destinations', { fs: 15, b: true }),
        chk(40, 240, 160, 28, 'Bali', { on: true }),
        chk(220, 240, 160, 28, 'Dubai'),
        chk(400, 240, 160, 28, 'Maldives'),
        chk(580, 240, 160, 28, 'Thailand'),
        chk(760, 240, 160, 28, 'Kerala'),
        chk(940, 240, 160, 28, 'Europe'),
        box(40, 300, 820, 360, 'light'),
        lbl(60, 330, 400, 22, 'Step notes & options appear here', { fs: 14, c: 'm' }),
        img(60, 370, 360, 200, 'Destination picks'),
        box(900, 200, 340, 460, 'white'),
        lbl(920, 220, 280, 22, 'Live price summary', { fs: 16, b: true }),
        lbl(920, 270, 280, 20, 'Flights — ₹36,900', { fs: 13 }),
        lbl(920, 300, 280, 20, 'Hotels — ₹54,000', { fs: 13 }),
        lbl(920, 330, 280, 20, 'Vehicle — ₹12,000', { fs: 13 }),
        lbl(920, 360, 280, 20, 'Add-ons — ₹4,500', { fs: 13 }),
        hr(920, 400, 280),
        lbl(920, 420, 280, 24, 'Est. total ₹1,07,400', { fs: 16, b: true }),
        lbl(920, 450, 280, 18, '+ GST as applicable', { fs: 11, c: 'm' }),
        btn(920, 500, 300, 40, 'Continue', { pr: true, href: 'w-trip-summary' }),
        btn(920, 552, 300, 36, 'Request quotation', { href: 'w-trip-summary' }),
      ]
    )
  );

  S.push(
    screen(
      {
        key: 'w-trip-summary',
        section: 'Builder & checkout',
        title: 'Trip summary / quotation',
        route: '/b2c/trip-summary',
        notes: [
          'Itemised summary with GST; editable steps.',
          'Request quotation → CP- record for CRM + success state.',
          'Book now → checkout.',
        ],
      },
      [
        ...header('w-build'),
        h1(40, 90, 500, 32, 'Your custom trip', { fs: 26 }),
        box(40, 140, 780, 500, 'white'),
        lbl(60, 170, 500, 24, 'Bali + Dubai · 8 nights · 2 adults', { fs: 16, b: true }),
        lbl(60, 220, 700, 22, 'Flights BOM–DPS–DXB–BOM', { fs: 13 }),
        lbl(60, 250, 700, 22, 'Hotels: Ubud Garden · Taj Dubai', { fs: 13 }),
        lbl(60, 280, 700, 22, 'Vehicle: Innova Crysta', { fs: 13 }),
        hr(60, 320, 720),
        lbl(60, 350, 400, 22, 'Subtotal ₹1,07,400', { fs: 14 }),
        lbl(60, 380, 400, 22, 'GST (5%) ₹5,370', { fs: 14 }),
        lbl(60, 420, 400, 28, 'Total ₹1,12,770', { fs: 20, b: true }),
        btn(60, 480, 200, 44, 'Book now', { pr: true, href: 'w-checkout' }),
        btn(280, 480, 220, 44, 'Request quotation', { href: 'w-quote' }),
        lnk(60, 550, 200, 22, '← Edit builder', { href: 'w-build' }),
        note(860, 200, 340, 120, 'Quotation creates\nCP-xxxx in CRM\nCustom packages + lead'),
      ]
    )
  );

  // Enquiry / Contact / static
  S.push(
    screen(
      {
        key: 'w-enquiry',
        section: 'Marketing',
        title: 'Customised enquiry',
        route: '/b2c/enquiry',
        notes: [
          'Form validation + success toast.',
          'Creates CRM lead L- / ENQ- in localStorage (cross-app F3).',
        ],
      },
      [
        ...header('w-contact'),
        h1(40, 100, 500, 36, 'Plan with our experts', { fs: 26 }),
        inp(40, 170, 400, 36, 'Full name'),
        inp(460, 170, 400, 36, 'Email'),
        inp(40, 230, 400, 36, 'Phone +91'),
        sel(460, 230, 400, 36, 'Destination interest'),
        date(40, 290, 400, 36, 'Approx travel month'),
        sel(460, 290, 400, 36, 'Travellers'),
        ta(40, 350, 820, 120, 'Tell us what you have in mind…'),
        btn(40, 500, 200, 44, 'Send enquiry', { pr: true, href: 'c-leads' }),
        note(900, 170, 320, 100, 'On submit → CRM Leads\n(New) for Sales role'),
        ...footer(600),
      ]
    )
  );

  S.push(
    screen(
      {
        key: 'w-contact',
        section: 'Marketing',
        title: 'Contact',
        route: '/b2c/contact',
        notes: ['Photo story hero (matches About), form, office details, map image.'],
      },
      [
        ...header('w-contact'),
        img(0, 64, W, 220, 'Contact story hero'),
        h1(40, 320, 400, 36, 'Contact us', { fs: 26 }),
        inp(40, 380, 500, 36, 'Name'),
        inp(40, 430, 500, 36, 'Email'),
        ta(40, 480, 500, 100, 'Message'),
        btn(40, 600, 160, 40, 'Send', { pr: true }),
        box(620, 320, 560, 320, 'light'),
        lbl(650, 360, 400, 22, 'Mumbai office', { fs: 16, b: true }),
        p(650, 400, 400, 80, '+91 98765 43210\nhello@24caratvacations.com\nMon–Sat 10:00–19:00', {
          fs: 13,
        }),
        img(650, 500, 480, 120, 'Map'),
      ]
    )
  );

  S.push(
    screen(
      {
        key: 'w-about',
        section: 'Static pages',
        title: 'About us',
        route: '/b2c/about',
        notes: [
          'Editorial story page: values, how a trip is built, milestones, people with HD portraits.',
          'Story photo hero shared with Contact.',
        ],
      },
      [
        ...header('w-about'),
        img(0, 64, W, 260, 'About story hero'),
        h1(40, 360, 700, 40, 'Crafted journeys since day one', { fs: 28 }),
        p(40, 420, 700, 60, 'We design premium holidays with clarity, care and local expertise.', {
          fs: 14,
        }),
        h1(40, 520, 400, 28, 'What we stand for', { fs: 18 }),
        box(40, 560, 280, 140, 'white'),
        lbl(60, 590, 240, 80, 'Trust\nTransparent pricing & support', { fs: 13 }),
        box(340, 560, 280, 140, 'white'),
        lbl(360, 590, 240, 80, 'Craft\nDay-wise itineraries that breathe', { fs: 13 }),
        box(640, 560, 280, 140, 'white'),
        lbl(660, 590, 240, 80, 'Care\nOn-trip desk & partners', { fs: 13 }),
        lnk(960, 620, 200, 22, 'Talk to us →', { href: 'w-contact' }),
      ]
    )
  );

  ['faq', 'terms', 'privacy', 'cancellation'].forEach((slug) => {
    const titles = {
      faq: 'FAQ',
      terms: 'Terms of use',
      privacy: 'Privacy policy',
      cancellation: 'Cancellation policy',
    };
    S.push(
      screen(
        {
          key: `w-${slug}`,
          section: 'Static pages',
          title: titles[slug],
          route: `/b2c/${slug}`,
          notes: [
            slug === 'faq' ? 'Accordion Q&A.' : 'Long-form static content page.',
            'SEO title + meta on B2C; linked from footer.',
          ],
        },
        [
          ...header('w-about'),
          h1(40, 100, 700, 36, titles[slug], { fs: 26 }),
          box(40, 160, 900, 400, 'white'),
          lbl(60, 190, 840, 300, 'Content sections / accordion panels…', { fs: 14, c: 'm' }),
          ...footer(620),
        ]
      )
    );
  });

  S.push(
    screen(
      {
        key: 'w-404',
        section: 'Static pages',
        title: '404 Not found',
        route: '/b2c/404',
        notes: ['Friendly 404 with links back to Home / Packages.'],
      },
      [
        ...header('w-home'),
        h1(400, 300, 500, 50, '404', { fs: 48, al: 'c' }),
        lbl(340, 360, 600, 30, "We couldn't find that page", { fs: 18, al: 'c' }),
        btn(520, 420, 160, 40, 'Go home', { pr: true, href: 'w-home' }),
        btn(700, 420, 160, 40, 'Packages', { href: 'w-packages' }),
      ]
    )
  );

  S.push(
    screen(
      {
        key: 'w-500',
        section: 'Static pages',
        title: '500 Error',
        route: '/b2c/500',
        notes: ['Error state page for demo completeness.'],
      },
      [
        ...header('w-home'),
        h1(400, 300, 500, 50, '500', { fs: 48, al: 'c' }),
        lbl(340, 360, 600, 30, 'Something went wrong', { fs: 18, al: 'c' }),
        btn(560, 420, 160, 40, 'Go home', { pr: true, href: 'w-home' }),
      ]
    )
  );

  // Auth
  S.push(
    screen(
      {
        key: 'w-login',
        section: 'Account access',
        title: 'Customer login',
        route: '/b2c/login',
        notes: [
          'Demo chips: customer@demo.24carat.in / Demo@123.',
          'Redirects back to intended page after login.',
          'Wrong password shows error state.',
        ],
      },
      [
        box(0, 0, W, H, 'light'),
        box(400, 120, 480, 520, 'white'),
        lbl(440, 160, 400, 22, '24 CARAT VACATIONS', { fs: 14, b: true }),
        h1(440, 200, 400, 32, 'Welcome back', { fs: 24 }),
        inp(440, 270, 400, 40, 'Email'),
        inp(440, 330, 400, 40, 'Password'),
        lnk(440, 390, 200, 20, 'Forgot password?', { href: 'w-forgot' }),
        btn(440, 430, 400, 44, 'Sign in', { pr: true, href: 'w-trips' }),
        pill(440, 500, 400, 32, 'Demo: customer@demo.24carat.in'),
        lnk(440, 560, 300, 20, 'Create an account', { href: 'w-register' }),
      ]
    )
  );

  S.push(
    screen(
      {
        key: 'w-register',
        section: 'Account access',
        title: 'Customer register',
        route: '/b2c/register',
        notes: ['Registration + welcome state; then login / trips.'],
      },
      [
        box(0, 0, W, H, 'light'),
        box(360, 80, 560, 680, 'white'),
        h1(400, 120, 480, 32, 'Create your account', { fs: 24 }),
        inp(400, 180, 480, 40, 'Full name'),
        inp(400, 240, 480, 40, 'Email'),
        inp(400, 300, 480, 40, 'Phone'),
        inp(400, 360, 480, 40, 'Password'),
        inp(400, 420, 480, 40, 'Confirm password'),
        chk(400, 480, 480, 28, 'I agree to Terms & Privacy', { on: true }),
        btn(400, 540, 480, 44, 'Register', { pr: true, href: 'w-trips' }),
        lnk(400, 610, 300, 20, 'Already have an account? Login', { href: 'w-login' }),
      ]
    )
  );

  S.push(
    screen(
      {
        key: 'w-forgot',
        section: 'Account access',
        title: 'Forgot password',
        route: '/b2c/forgot-password',
        notes: ['Email sent success screen → reset link mock.'],
      },
      [
        box(0, 0, W, H, 'light'),
        box(400, 180, 480, 360, 'white'),
        h1(440, 220, 400, 32, 'Forgot password', { fs: 22 }),
        inp(440, 290, 400, 40, 'Email'),
        btn(440, 360, 400, 44, 'Send reset link', { pr: true, href: 'w-reset' }),
        lnk(440, 430, 200, 20, '← Back to login', { href: 'w-login' }),
      ]
    )
  );

  S.push(
    screen(
      {
        key: 'w-reset',
        section: 'Account access',
        title: 'Reset password',
        route: '/b2c/reset-password',
        notes: ['Set new password → login.'],
      },
      [
        box(0, 0, W, H, 'light'),
        box(400, 180, 480, 400, 'white'),
        h1(440, 220, 400, 32, 'Set new password', { fs: 22 }),
        inp(440, 290, 400, 40, 'New password'),
        inp(440, 350, 400, 40, 'Confirm password'),
        btn(440, 420, 400, 44, 'Update password', { pr: true, href: 'w-login' }),
      ]
    )
  );

  // Checkout / payment
  S.push(
    screen(
      {
        key: 'w-checkout',
        section: 'Builder & checkout',
        title: 'Checkout',
        route: '/b2c/checkout',
        notes: [
          'Login gate if guest.',
          'Travellers (saved) → documents (Passport/Aadhaar/PAN for intl) → price re-check → pay method.',
          'Wallet / gateway / split; booking written to localStorage.',
        ],
      },
      [
        ...header('w-packages'),
        h1(40, 90, 400, 32, 'Checkout', { fs: 26 }),
        tabs(40, 140, 700, 36, ['1 Travellers', '2 Documents', '3 Review', '4 Pay'], 0),
        box(40, 200, 780, 420, 'white'),
        lbl(60, 230, 400, 22, 'Lead traveller', { fs: 15, b: true }),
        inp(60, 270, 340, 36, 'First name'),
        inp(420, 270, 340, 36, 'Last name'),
        date(60, 330, 340, 36, 'Date of birth'),
        inp(420, 330, 340, 36, 'Passport no. (intl)'),
        chk(60, 390, 400, 28, 'Save traveller for next booking', { on: true }),
        btn(60, 460, 200, 44, 'Continue', { pr: true, href: 'w-payment' }),
        box(860, 200, 380, 420, 'light'),
        lbl(880, 230, 320, 22, 'Order summary', { fs: 16, b: true }),
        lbl(880, 280, 320, 20, 'Bali Honeymoon 6N × 2', { fs: 13 }),
        lbl(880, 320, 320, 22, '₹1,79,998', { fs: 18, b: true }),
        rad(880, 380, 300, 28, 'Pay by card / UPI', { on: true }),
        rad(880, 420, 300, 28, 'Wallet'),
        rad(880, 460, 300, 28, 'Split wallet + card'),
        note(880, 520, 320, 70, 'Price-changed modal\non re-check if needed'),
      ]
    )
  );

  S.push(
    screen(
      {
        key: 'w-payment',
        section: 'Builder & checkout',
        title: 'Payment gateway (demo)',
        route: '/b2c/payment',
        notes: [
          'Fake Razorpay-style UI: Card / UPI / Netbanking tabs.',
          'Demo buttons: Success / Failed / Pending → status page.',
        ],
      },
      [
        box(0, 0, W, H, 'mid'),
        box(360, 100, 560, 620, 'white'),
        lbl(400, 130, 400, 22, '24 Carat Vacations · Secure pay', { fs: 14, b: true }),
        lbl(400, 170, 400, 28, 'Pay ₹1,79,998', { fs: 22, b: true }),
        tabs(400, 220, 460, 36, ['Card', 'UPI', 'Netbanking'], 0),
        inp(400, 280, 460, 40, 'Card number'),
        inp(400, 340, 220, 40, 'MM/YY'),
        inp(640, 340, 220, 40, 'CVV'),
        inp(400, 400, 460, 40, 'Name on card'),
        btn(400, 470, 460, 44, 'Success (demo)', { pr: true, href: 'w-payment-status' }),
        btn(400, 530, 220, 40, 'Failed', { href: 'w-payment-status' }),
        btn(640, 530, 220, 40, 'Pending', { href: 'w-payment-status' }),
        note(400, 600, 460, 60, 'Not a real gateway — demo only'),
      ]
    )
  );

  S.push(
    screen(
      {
        key: 'w-payment-status',
        section: 'Builder & checkout',
        title: 'Payment status',
        route: '/b2c/payment-status',
        notes: [
          'Success: booking ref TCV-xxxx + confetti → My Trips.',
          'Failed: retry; Pending: waiting state.',
          'Booking appears in CRM Bookings (channel Website).',
        ],
      },
      [
        ...header('w-home'),
        box(300, 160, 680, 420, 'white'),
        h1(360, 220, 560, 40, 'Payment successful', { fs: 28, al: 'c' }),
        lbl(360, 280, 560, 28, 'Booking ref  TCV-10542', { fs: 18, al: 'c', b: true }),
        p(360, 330, 560, 60, 'Confirmation email mock. Your trip is in My Trips.', {
          fs: 14,
          al: 'c',
        }),
        btn(420, 420, 200, 44, 'View trip', { pr: true, href: 'w-trip' }),
        btn(640, 420, 200, 44, 'My Trips', { href: 'w-trips' }),
      ]
    )
  );

  // Account
  S.push(
    screen(
      {
        key: 'w-trips',
        section: 'Customer account',
        title: 'My Trips',
        route: '/b2c/account/trips',
        notes: [
          'Tabs: Upcoming / Past / Cancelled / Custom plans & quotations.',
          'Status badges match booking lifecycle.',
        ],
      },
      [
        ...header('w-home'),
        ...accountSide('w-trips'),
        h1(260, 90, 400, 32, 'My Trips', { fs: 26 }),
        tabs(
          260,
          140,
          700,
          36,
          ['Upcoming', 'Past', 'Cancelled', 'Custom plans'],
          0,
          ['w-trips', 'w-trips', 'w-trips', 'w-quote']
        ),
        grid(
          260,
          200,
          960,
          280,
          [
            ['Ref', 'Trip', 'Dates', 'Status', 'Amount', ''],
            ['TCV-10542', 'Bali Honeymoon 6N', '12–18 Jan 2027', '[Confirmed]', '₹1,79,998', 'Open'],
            ['TCV-10488', 'Dubai City Break', '5–9 Feb 2027', '[Paid]', '₹1,09,998', 'Open'],
            ['TCV-10301', 'Goa Beach Week', '1–7 Dec 2026', '[Completed]', '₹49,998', 'Open'],
          ],
          48,
          [null, 'w-trip', 'w-trip', 'w-trip'],
          [0.12, 0.28, 0.18, 0.16, 0.14, 0.12]
        ),
      ]
    )
  );

  S.push(
    screen(
      {
        key: 'w-trip',
        section: 'Customer account',
        title: 'Trip detail',
        route: '/b2c/account/trip?id=TCV-10542',
        notes: [
          'Overview, itinerary, travellers + doc upload, payments, voucher/invoice.',
          'Request amendment/cancellation modal → CRM task + status.',
          'Status timeline.',
        ],
      },
      [
        ...header('w-home'),
        ...accountSide('w-trips'),
        crumb(260, 80, 500, 22, ['My Trips', 'TCV-10542'], ['w-trips', null]),
        h1(260, 110, 600, 32, 'Bali Honeymoon 6N', { fs: 24 }),
        pill(260, 155, 100, 26, 'Confirmed'),
        tabs(
          260,
          200,
          800,
          36,
          ['Overview', 'Itinerary', 'Travellers', 'Payments', 'Docs'],
          0
        ),
        box(260, 260, 640, 360, 'white'),
        lbl(280, 290, 500, 22, '12–18 Jan 2027 · 2 travellers', { fs: 14 }),
        lbl(280, 330, 500, 22, 'Status timeline: Paid → Confirmed', { fs: 13, c: 'm' }),
        btn(280, 400, 180, 40, 'Voucher', { href: 'w-voucher' }),
        btn(480, 400, 180, 40, 'Invoice', { href: 'w-invoice' }),
        btn(280, 460, 260, 40, 'Request change', { href: 'w-trip' }),
        box(940, 260, 300, 280, 'light'),
        lbl(960, 290, 260, 22, 'Documents', { fs: 15, b: true }),
        lbl(960, 330, 260, 40, 'Passport — Under review\nAadhaar — Verified', { fs: 12 }),
        btn(960, 420, 240, 36, 'Upload doc', { sm: true }),
      ]
    )
  );

  S.push(
    screen(
      {
        key: 'w-wallet',
        section: 'Customer account',
        title: 'Customer wallet',
        route: '/b2c/account/wallet',
        notes: [
          'Balance + ledger (refunds/cashback/promo by default).',
          'Usable at checkout (full or split). Ledger also in CRM.',
        ],
      },
      [
        ...header('w-home'),
        ...accountSide('w-wallet'),
        h1(260, 90, 400, 32, 'Wallet', { fs: 26 }),
        box(260, 150, 400, 140, 'white'),
        lbl(290, 180, 300, 22, 'Available balance', { fs: 13, c: 'm' }),
        lbl(290, 220, 300, 36, '₹12,450', { fs: 28, b: true }),
        grid(
          260,
          320,
          960,
          240,
          [
            ['Date', 'Type', 'Reference', 'Amount', 'Balance'],
            ['10 Dec 2026', 'Cashback', 'TCV-10301', '+₹1,200', '₹12,450'],
            ['2 Dec 2026', 'Refund', 'TCV-10220', '+₹4,000', '₹11,250'],
            ['15 Nov 2026', 'Promo credit', 'WELCOME500', '+₹500', '₹7,250'],
          ],
          44,
          null,
          [0.18, 0.18, 0.22, 0.2, 0.22]
        ),
      ]
    )
  );

  S.push(
    screen(
      {
        key: 'w-profile',
        section: 'Customer account',
        title: 'My Account / profile',
        route: '/b2c/account/profile',
        notes: ['Profile, change password, saved travellers.'],
      },
      [
        ...header('w-home'),
        ...accountSide('w-profile'),
        h1(260, 90, 400, 32, 'Profile', { fs: 26 }),
        inp(260, 160, 400, 36, 'Full name'),
        inp(680, 160, 400, 36, 'Email'),
        inp(260, 220, 400, 36, 'Phone'),
        btn(260, 290, 180, 40, 'Save', { pr: true }),
        h1(260, 380, 400, 28, 'Saved travellers', { fs: 18 }),
        grid(
          260,
          430,
          960,
          160,
          [
            ['Name', 'DOB', 'Passport', ''],
            ['Ananya Shah', '12 Mar 1994', 'Z••••••1', 'Edit'],
            ['Rohan Shah', '04 Jul 1991', 'Z••••••8', 'Edit'],
          ],
          44
        ),
      ]
    )
  );

  S.push(
    screen(
      {
        key: 'w-wishlist',
        section: 'Customer account',
        title: 'Wishlist',
        route: '/b2c/account/wishlist',
        notes: ['Packages/hotels saved via heart icon; persisted locally.'],
      },
      [
        ...header('w-home'),
        ...accountSide('w-wishlist'),
        h1(260, 90, 400, 32, 'Wishlist', { fs: 26 }),
        ...cardRow(160, [
          { title: 'Bali Honeymoon 6N', price: '₹89,999', href: 'w-package' },
          { title: 'Maldives Escape', price: '₹1,25,000', href: 'w-package' },
          { title: 'Europe Classic', price: '₹1,89,000', href: 'w-package' },
        ]),
      ]
    )
  );

  S.push(
    screen(
      {
        key: 'w-quote',
        section: 'Customer account',
        title: 'Quotation view',
        route: '/b2c/account/quote',
        notes: ['Accept quote → checkout; Ask changes → CRM custom package thread.'],
      },
      [
        ...header('w-home'),
        ...accountSide('w-quote'),
        h1(260, 90, 500, 32, 'Quotation CP-118', { fs: 24 }),
        pill(260, 140, 90, 26, 'Quoted'),
        box(260, 190, 700, 360, 'white'),
        lbl(290, 230, 500, 22, 'Custom Bali + Dubai · 8N · 2 adults', { fs: 15, b: true }),
        lbl(290, 280, 500, 22, 'Quoted total ₹1,12,770 (incl. GST)', { fs: 14 }),
        lbl(290, 320, 500, 40, 'Valid until 20 Jan 2027\nSales notes: breakfast upgrade included', {
          fs: 13,
          c: 'm',
        }),
        btn(290, 420, 180, 44, 'Accept & book', { pr: true, href: 'w-checkout' }),
        btn(490, 420, 180, 44, 'Ask changes', { href: 'c-custom-review' }),
      ]
    )
  );

  S.push(
    screen(
      {
        key: 'w-voucher',
        section: 'Customer account',
        title: 'Voucher (print)',
        route: '/b2c/account/voucher',
        notes: ['Printable voucher page for confirmed booking.'],
      },
      [
        box(140, 40, 1000, 780, 'white'),
        lbl(180, 80, 400, 22, '24 CARAT VACATIONS', { fs: 14, b: true }),
        h1(180, 120, 600, 36, 'Travel voucher', { fs: 26 }),
        lbl(180, 180, 500, 22, 'Booking TCV-10542 · Confirmed', { fs: 14 }),
        lbl(180, 230, 700, 80, 'Bali Honeymoon 6N\n12–18 Jan 2027\nTravellers: Ananya Shah, Rohan Shah', {
          fs: 14,
        }),
        btn(180, 360, 160, 40, 'Print', { pr: true }),
        lnk(360, 370, 160, 22, '← Back to trip', { href: 'w-trip' }),
      ]
    )
  );

  S.push(
    screen(
      {
        key: 'w-invoice',
        section: 'Customer account',
        title: 'Invoice (print)',
        route: '/b2c/account/invoice',
        notes: ['Printable tax invoice with GST lines.'],
      },
      [
        box(140, 40, 1000, 780, 'white'),
        lbl(180, 80, 400, 22, 'TAX INVOICE', { fs: 14, b: true }),
        h1(180, 120, 600, 36, 'Invoice INV-10542', { fs: 24 }),
        lbl(180, 180, 700, 100, 'GSTIN demo · Customer Ananya Shah\nPackage Bali Honeymoon\nTaxable + GST 5%', {
          fs: 13,
        }),
        lbl(180, 300, 400, 28, 'Grand total ₹1,79,998', { fs: 18, b: true }),
        btn(180, 360, 160, 40, 'Print', { pr: true }),
        lnk(360, 370, 160, 22, '← Back to trip', { href: 'w-trip' }),
      ]
    )
  );

  return S;
}

function buildCustomerFlows() {
  return {
    F1: {
      code: 'F1',
      name: 'Discover → Book',
      actor: 'Customer',
      steps: ['w-home', 'w-packages', 'w-package', 'w-checkout', 'w-payment', 'w-payment-status', 'w-trips', 'w-trip'],
    },
    F2: {
      code: 'F2',
      name: 'Custom package builder',
      actor: 'Customer',
      steps: ['w-build', 'w-trip-summary', 'w-quote', 'c-custom-packages', 'c-custom-review'],
    },
    F3: {
      code: 'F3',
      name: 'Enquiry → Lead',
      actor: 'Customer → Sales',
      steps: ['w-enquiry', 'c-login', 'c-leads', 'c-lead-detail'],
    },
    F4: {
      code: 'F4',
      name: 'Manage trips',
      actor: 'Customer',
      steps: ['w-login', 'w-trips', 'w-trip', 'w-voucher', 'c-documents'],
    },
    F5: {
      code: 'F5',
      name: 'Customer wallet',
      actor: 'Customer',
      steps: ['w-wallet', 'w-package', 'w-checkout', 'w-payment-status'],
    },
  };
}

function main() {
  const html = fs.readFileSync(SRC, 'utf8');
  const m = html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/);
  if (!m) throw new Error('Could not find data JSON in source wireframes');
  const D = JSON.parse(m[1]);

  const b2c = buildB2CScreens();
  const customerFlows = buildCustomerFlows();

  // Annotate original screens as built in prototype
  D.screens.forEach((s) => {
    if (!s.notes) s.notes = [];
    if (!s.notes.some((n) => /prototype/i.test(n))) {
      s.notes.push('Implemented in the static HTML/CSS/JS prototype (Phases 0–12).');
    }
  });

  // Prepend launcher + B2C before B2B/CRM
  D.screens = [...b2c, ...D.screens];

  // Merge flows: F1–F5 first, then existing F6–F19 + ADM
  D.flows = { ...customerFlows, ...D.flows };

  // Update meta for full product
  D.meta = {
    title: '24 Carat Vacations — Full Prototype Wireframes',
    apps: ['Prototype', 'B2C Website', 'B2B Portal', 'CRM & Admin'],
    generated: '2026-12-16',
    source: 'Merged original B2B/CRM wireframes + new B2C A–Z screens matching the built static prototype',
    prototypePath: 'D:/Dipeshbhai/24caratvacations-Prototype',
  };

  const before = fs.readFileSync(path.join(__dirname, '_wf-before.html'), 'utf8');
  let after = fs.readFileSync(path.join(__dirname, '_wf-after.html'), 'utf8');

  // Patch shell: title, meta, B2C filter, map intro, how-to
  let head = before
    .replace(
      '<title>24 Carat Vacations wireframes</title>',
      '<title>24 Carat Vacations — Full Prototype Wireframes (B2C · B2B · CRM)</title>'
    )
    .replace(
      /content="Clickable low-fidelity[^"]+"/,
      'content="Clickable Balsamiq-style wireframes for the full 24 Carat Vacations static prototype: B2C website, B2B portal and CRM/admin. Browse the site map, click hotspots, or step through flows F1–F19."'
    )
    .replace(
      '<h1>24 Carat Vacations · Wireframes</h1>',
      '<h1>24 Carat Vacations · Full Prototype Wireframes</h1>'
    )
    .replace(
      `<button data-app="B2B Portal" aria-pressed="false">B2B portal</button>
    <button data-app="CRM &amp; Admin" aria-pressed="false">CRM &amp; admin</button>`,
      `<button data-app="B2C Website" aria-pressed="false">B2C website</button>
    <button data-app="B2B Portal" aria-pressed="false">B2B portal</button>
    <button data-app="CRM &amp; Admin" aria-pressed="false">CRM &amp; admin</button>
    <button data-app="Prototype" aria-pressed="false">Launcher</button>`
    );

  after = after
    .replace(
      'wireframes for the B2B portal and the CRM &amp; admin panel, drawn from the Pages and Flows document',
      'wireframes covering the full static prototype — B2C website, B2B portal and CRM &amp; admin — matching built functionality A–Z. Open any screen and click through like the real product, or step through F1–F19'
    )
    .replace(
      'walks a numbered journey (F6 to F19)',
      'walks a numbered journey (F1 to F19)'
    )
    .replace(
      'The Balsamiq project file (.bmpr) with the same screens and links is shared alongside this page.',
      'Live premium UI lives in the prototype repo (b2c/ · b2b/ · crm/). This file is the A–Z clickable map of that build.'
    );

  const dataTag = `<script id="data" type="application/json">${JSON.stringify(D)}</script>`;
  const out = head + dataTag + after;

  fs.writeFileSync(OUT_DOCS, out);
  try {
    fs.writeFileSync(OUT_DATA, out);
  } catch (e) {
    console.warn('Could not write to data folder:', e.message);
  }

  const apps = {};
  D.screens.forEach((s) => {
    apps[s.app] = (apps[s.app] || 0) + 1;
  });
  console.log('Wrote', OUT_DOCS);
  console.log('Wrote', OUT_DATA);
  console.log('screens', D.screens.length, apps);
  console.log('flows', Object.keys(D.flows).join(', '));
  console.log('size MB', (out.length / 1024 / 1024).toFixed(2));
}

main();
