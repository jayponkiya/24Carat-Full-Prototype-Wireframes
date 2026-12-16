/** Destination detail — hero, about, facts, highlights, gallery, packages, hotels, reviews, enquiry. */
TCV.ready(async ({ api, cards, ui, fmt, disc, paths }) => {
  const $ = (s) => document.querySelector(s);
  const root = $('[data-dest-page]');
  const slug = disc.params().get('id') || 'bali';
  const [{ data: dest }, { data: pkgs }, { data: hotels }, { data: rev }] = await Promise.all([
    api.get('destinations', {}, { delay: false }), api.get('packages'), api.get('hotels', {}, { delay: false }), api.get('reviews', {}, { delay: false }),
  ]); // API: GET /api/v1/destinations/{slug}?include=packages,hotels,reviews
  const d = dest.find((x) => x.slug === slug || x.id === slug);
  if (!d) { disc.notFound(root, 'destination', 'b2c/destinations.html', 'See all destinations'); return; }

  const e = fmt.escape;
  disc.seo({ title: d.seo?.title || `${d.name} Tour Packages | 24 Carat Vacations`, description: d.seo?.description || d.tagline, image: d.image });
  disc.crumbs($('[data-crumbs]'), [{ name: 'Destinations', href: 'b2c/destinations.html' }, { name: d.name, href: 'b2c/destination.html?id=' + d.slug }]);
  const hero = $('[data-hero-img]');
  hero.src = disc.img(d.image, 800);
  hero.alt = `${d.name} — ${d.tagline}`;
  root.querySelectorAll('[data-name]').forEach((el) => (el.textContent = d.name));
  root.querySelectorAll('[data-name-plain]').forEach((el) => (el.textContent = d.name));
  $('[data-region]').textContent = `${d.region} · ${d.country}`;
  $('[data-tagline]').textContent = d.tagline;
  $('[data-about]').textContent = d.about;

  const mine = pkgs.filter((p) => p.destinationId === d.id);
  const from = mine.length ? Math.min(...mine.map((p) => p.priceFrom)) : d.startingPrice;
  $('[data-from]').textContent = fmt.inr(from);
  $('[data-meta]').innerHTML = `<span>${disc.icon('star')}${d.rating} rating</span><span>${disc.icon('package')}${fmt.plural(mine.length, 'package')}</span><span>${disc.icon('calendar-days')}Best: ${e(d.bestTime)}</span>`;
  $('[data-facts]').innerHTML = [['sun', 'Best time', d.bestTime], ['stamp', d.type === 'domestic' ? 'Permits' : 'Visa', d.visa || 'Not required'], ['indian-rupee', 'Holidays from', fmt.inr(from) + ' pp'], ['map-pin', 'Region', d.region]]
    .map(([i, l, v]) => `<div class="fact">${disc.icon(i)}<span>${l}<strong>${e(v)}</strong></span></div>`).join('');
  $('[data-highlights]').innerHTML = d.highlights.map((h) => `<li>${disc.icon('circle-check')}${e(h)}</li>`).join('');

  // Gallery: destination photo + its packages' photos (deduplicated)
  const imgs = [...new Set([d.image, ...mine.flatMap((p) => p.gallery || [p.image])])].slice(0, 5);
  const gal = $('[data-gallery]');
  gal.classList.toggle('gal--2', imgs.length === 2);
  gal.classList.toggle('gal--1', imgs.length === 1);
  gal.innerHTML = imgs.slice(0, 3).map((im, i) => `<button class="gal__item" type="button" data-i="${i}" aria-label="Open photo ${i + 1} of ${imgs.length}"><img src="${disc.img(im, 800)}" width="800" height="600" alt="" loading="lazy"></button>`).join('') +
    (imgs.length > 3 ? `<button class="btn btn--light btn--sm gal__more" type="button" data-i="0">${disc.icon('image', 'icon--sm')}All ${imgs.length} photos</button>` : '');
  gal.addEventListener('click', (ev) => { const b = ev.target.closest('[data-i]'); if (b) TCV.lightbox(imgs, +b.dataset.i, d.name); });

  // Packages
  const pkWrap = $('[data-pkgs]');
  $('[data-all-pkgs]').href = paths.url('b2c/packages.html?destination=' + d.slug);
  if (mine.length) await cards.render(pkWrap, 'package', mine.slice(0, 6));
  else pkWrap.innerHTML = `<div class="empty"><p class="empty__title">New ${e(d.name)} itineraries are being finalised</p><p>Tell us your dates — we’ll design one just for you.</p><a class="btn btn--accent" href="enquiry.html?destination=${d.slug}">Request a custom plan</a></div>`;

  const hs = hotels.filter((h) => h.destinationId === d.id);
  if (hs.length) await cards.render($('[data-hotels]'), 'hotel', hs.slice(0, 3));
  else $('[data-hotels-wrap]').hidden = true;

  const rs = rev.reviews.filter((r) => r.tripType.toLowerCase().includes(d.name.split(' ')[0].toLowerCase()));
  if (rs.length) await cards.render($('[data-reviews]'), 'review', rs.slice(0, 4));
  else $('[data-reviews-wrap]').hidden = true;

  disc.enquiryForm($('[data-dest-enquiry]'), { source: 'Website · Destination page', destination: d.name });
  disc.jsonld({ '@type': 'TouristDestination', name: d.name, description: d.about, image: 'https://24caratvacations.com/' + d.image + '-800.webp', touristType: d.type === 'domestic' ? 'Domestic' : 'International' });
  TCV.motion.refresh();
});
