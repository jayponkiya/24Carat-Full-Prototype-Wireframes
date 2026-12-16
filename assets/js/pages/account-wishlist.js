/** Wishlist — packages saved with the heart button (tcv_wishlist). */
TCV.ready(async ({ disc, acct, api, cards, store }) => {
  const $ = (s, el = document) => el.querySelector(s);
  const I = acct.I;
  const list = $('[data-wish-list]');
  disc.crumbs($('[data-crumbs]'), [{ name: 'My account', href: 'b2c/account/profile.html' }, { name: 'Wishlist', href: 'b2c/account/wishlist.html' }]);
  acct.shell('wishlist');
  const { data } = await api.get('packages', {}, { delay: false });
  const paint = async () => {
    const ids = store.get('wishlist', []) || [];
    const rows = data.filter((p) => ids.includes(p.id));
    $('[data-sub]').textContent = rows.length ? `${rows.length} saved holiday${rows.length > 1 ? 's' : ''} — prices update live.` : 'Tap the heart on any package to save it here.';
    if (!rows.length) {
      list.innerHTML = `<div class="box empty span-all"><span class="empty__icon">${I('heart', 'icon--xl')}</span><p class="empty__title">Nothing saved yet</p><p>Save holidays you love and compare them later.</p><div class="cluster cluster--center"><a class="btn btn--accent" href="../packages.html">Explore packages</a></div></div>`;
      return;
    }
    await cards.render(list, 'package', rows);
  };
  await paint();
  list.addEventListener('click', (ev) => { if (ev.target.closest('[data-wishlist]')) setTimeout(paint, 450); });
});
