/* =========================================================================
   Yalcin Webshop — laadt producten uit products.json
   Offerte aanvragen i.p.v. directe betaling
   ========================================================================= */

/* Aanvragen via Resend serverless function */

/* ---- Prijs formatteren ---- */
function formatPrice(amount) {
  return '€ ' + parseFloat(amount).toLocaleString('nl-NL', {
    minimumFractionDigits: 2, maximumFractionDigits: 2
  });
}

/* ---- State ---- */
let allProducts = [];
let cart        = JSON.parse(localStorage.getItem('yalcin_cart') || '[]');
let activeFilter = 'all';
let sortOrder    = 'title';
let searchQuery  = '';
let colorFilter  = new Set();

/* ---- Render product card ---- */
function renderCard(product) {
  const img   = product.images[0];
  const hasPrice = product.price > 0;
  const price = hasPrice ? formatPrice(product.price) : 'Prijs op aanvraag';

  const card = document.createElement('article');
  card.className = 'prod-card';
  card.dataset.coll = product.collection;
  card.setAttribute('role', 'listitem');

  const isSale = product.collection === 'vloerbedekking-voorraad';

  card.innerHTML = `
    <div class="prod-img-wrap">
      ${img
        ? `<img class="prod-img" src="${img.url}" alt="${img.alt || product.title}" loading="lazy" onerror="this.outerHTML='<div class=&quot;prod-img-ph&quot;>Afbeelding volgt</div>'">`
        : `<div class="prod-img-ph">Afbeelding volgt</div>`
      }
      ${isSale
        ? `<span class="prod-badge prod-badge-sale">Direct leverbaar</span>`
        : product.collectionLabel
          ? `<span class="prod-badge" style="background:var(--ink);font-size:.6rem">${product.collectionLabel}</span>`
          : ''}
      ${hasPrice ? `<button class="prod-quick-add" data-add="${product.id}" aria-label="Voeg ${product.title} toe aan winkelwagen">
        + In winkelwagen
      </button>` : ''}
    </div>
    <div class="prod-info">
      ${product.collectionLabel ? `<div class="prod-coll">${product.collectionLabel}</div>` : ''}
      <div class="prod-name">${product.title}</div>
      <div class="prod-price">${price}${hasPrice ? ' <span class="prod-price-note">incl. btw</span>' : ''}</div>
    </div>
  `;

  card.addEventListener('click', e => {
    if (e.target.closest('[data-add]')) return;
    window.location.href = `product.html?slug=${product.slug || product.handle}`;
  });

  card.querySelector('[data-add]')?.addEventListener('click', e => {
    e.stopPropagation();
    addToCart(product);
  });

  return card;
}

/* ---- Skeleton loaders ---- */
function renderSkeletons(count = 9) {
  const grid = document.getElementById('productGrid');
  if (!grid) return;
  grid.innerHTML = '';
  for (let i = 0; i < count; i++) {
    grid.innerHTML += `
      <div class="prod-skeleton">
        <div class="sk-img"></div>
        <div class="sk-body">
          <div class="sk-line w60"></div>
          <div class="sk-line w80"></div>
          <div class="sk-line w40"></div>
        </div>
      </div>`;
  }
}

/* ---- Filter & sort ---- */
function applyFilter() {
  let products = [...allProducts];

  if (activeFilter !== 'all') {
    products = products.filter(p => p.collection === activeFilter);
  }

  if (colorFilter.size) {
    products = products.filter(p => colorFilter.has(p.specs?.kleur || ''));
  }

  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    products = products.filter(p =>
      p.title.toLowerCase().includes(q) ||
      (p.collectionLabel || '').toLowerCase().includes(q) ||
      (p.specs?.kleur || '').toLowerCase().includes(q) ||
      (p.specs?.materiaal || '').toLowerCase().includes(q)
    );
  }

  if (sortOrder === 'price-asc') {
    products.sort((a, b) => a.price - b.price);
  } else if (sortOrder === 'price-desc') {
    products.sort((a, b) => b.price - a.price);
  } else {
    products.sort((a, b) => a.title.localeCompare(b.title, 'nl'));
  }

  const grid  = document.getElementById('productGrid');
  const count = document.getElementById('productCount');
  grid.innerHTML = '';
  count.textContent = `${products.length} product${products.length !== 1 ? 'en' : ''}`;

  if (products.length === 0) {
    grid.innerHTML = `
      <div class="shop-empty" style="grid-column:1/-1">
        <svg viewBox="0 0 24 24"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
        <p>Geen producten gevonden. Pas je zoekopdracht of filters aan.</p>
      </div>`;
    return;
  }

  products.forEach(p => {
    grid.appendChild(renderCard(p));
  });
}

/* ---- Modal ---- */
function openModal(product) {
  const overlay = document.getElementById('modalOverlay');
  const imgs    = product.images;
  const price   = formatPrice(product.price);

  const descriptions = {
    'tapijt': 'Handgeselecteerd uit de Lifestyle Interior collectie. Warm van kleur, robuust van weefsel — gemaakt om jarenlang mooi te blijven.',
    'pvc-vloeren': 'Watervast, slijtvast en onderhoudsvriendelijk. Ideaal voor woonkamers, keukens en gangen. Verkrijgbaar inclusief vakkundige montage in Den Haag en omstreken.',
    'laminaat': 'Warme houtlook met de duurzaamheid van laminaat. Strak en eenvoudig te combineren met elk interieur. Inclusief montage en afwerking naar keuze.',
    'gordijnen': 'Stijlvolle gordijnen die uw interieur compleet maken. Verkrijgbaar in diverse stoffen, kleuren en confectiematen. Inclusief opmeten en montage.',
    'parket': 'Massief en meerlaags parket voor een tijdloze uitstraling. Duurzaam, warm en geschikt voor vloerverwarming. Professionele plaatsing beschikbaar.',
    'tapijt': 'Comfortabel tapijt voor een warme en geluidsarme vloer. Verkrijgbaar in diverse dessins en kwaliteiten. Inclusief legservice.',
    'binnenzonwering': 'Functionele en decoratieve binnenzonwering. Van plissé en jaloeziën tot houten shutters. Op maat gemaakt en vakkundig gemonteerd.',
    'traprenovatie': 'Geef uw trap een nieuwe look met onze traprenovatie-oplossingen. PVC of laminaat overzetting, snel geplaatst en onderhoudsvriendelijk.',
    'vloerbedekking-voorraad': 'Direct leverbaar uit onze showroom in Den Haag. Deze vloeren zijn op voorraad en kunnen snel bij u thuis gelegd worden. Profiteer van scherpe prijzen en snelle levering.',
  };
  const desc = descriptions[product.collection] || 'Hoogwaardig materiaal uit onze curated collectie. Wilt u dit product zien of voelen? Kom langs in onze showroom in Den Haag.';

  const thumbsHtml = imgs.length > 1
    ? imgs.map((img, i) =>
        `<img class="modal-thumb ${i === 0 ? 'on' : ''}" src="${img.url}" alt="${img.alt || ''}" data-thumb="${i}">`
      ).join('')
    : '';

  overlay.querySelector('.modal-inner').innerHTML = `
    <div class="modal-gallery">
      <img class="modal-img" id="modalMainImg" src="${imgs[0]?.url || ''}" alt="${product.title}">
      ${thumbsHtml ? `<div class="modal-thumbs">${thumbsHtml}</div>` : ''}
    </div>
    <div class="modal-details">
      ${product.collectionLabel ? `<div class="modal-coll">${product.collectionLabel}</div>` : ''}
      <div class="modal-name">${product.title}</div>
      <div class="modal-price">${price} <span style="font-size:.9rem;font-weight:400;color:var(--ink-faint)">incl. btw</span></div>
      <p class="modal-desc">${desc}</p>
      <ul class="modal-features">
        <li>Gratis inmeten op locatie</li>
        <li>Professionele montage beschikbaar</li>
        <li>Stalen aanvragen mogelijk</li>
        <li>Thuisbezorgd of afhalen in Den Haag</li>
      </ul>
      <button class="modal-add" id="modalAddBtn">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0"/></svg>
        In winkelwagen
      </button>
    </div>
  `;

  overlay.querySelectorAll('.modal-thumb').forEach(t => {
    t.addEventListener('click', () => {
      const i = parseInt(t.dataset.thumb);
      overlay.querySelector('#modalMainImg').src = imgs[i].url;
      overlay.querySelectorAll('.modal-thumb').forEach(x => x.classList.remove('on'));
      t.classList.add('on');
    });
  });

  overlay.querySelector('#modalAddBtn')?.addEventListener('click', () => {
    addToCart(product);
    closeModal();
  });

  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
  document.body.style.overflow = '';
}

/* ---- Cart ---- */
function saveCart() {
  localStorage.setItem('yalcin_cart', JSON.stringify(cart));
}

/* ---- Animatie bij toevoegen aan winkelmandje ---- */
let lastClickEl = null;
document.addEventListener('click', e => { lastClickEl = e.target; }, true);
let lastCartAnim = 0;

function animateAddToCart() {
  const now = Date.now();
  if (now - lastCartAnim < 400) return;   // m²-calculator voegt meerdere pakken tegelijk toe
  lastCartAnim = now;

  const cartBtn = document.getElementById('cartBtn');
  const src = lastClickEl && lastClickEl.closest ? lastClickEl.closest('button') : null;

  /* Knop even "Toegevoegd" */
  if (src && !src._flash && src.matches('.btn-add-cart, .prod-quick-add, .modal-add')) {
    src._flash = true;
    const html = src.innerHTML;
    src.classList.add('is-added');
    src.innerHTML = '<svg viewBox="0 0 24 24" style="width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:2.4;margin-right:6px;vertical-align:-3px"><polyline points="20 6 9 17 4 12"/></svg>Toegevoegd';
    setTimeout(() => { src.innerHTML = html; src.classList.remove('is-added'); src._flash = false; }, 1400);
  }

  if (!cartBtn) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const to = cartBtn.getBoundingClientRect();
  const bump = () => {
    cartBtn.classList.remove('cart-bump'); void cartBtn.offsetWidth; cartBtn.classList.add('cart-bump');
    const bubble = document.getElementById('cartBubble');
    if (bubble) { bubble.classList.add('pop'); setTimeout(() => bubble.classList.remove('pop'), 500); }
  };
  if (reduce || !src || !to.width) { bump(); return; }

  /* Bolletje vliegt naar het mandje */
  const from = src.getBoundingClientRect();
  const dot = document.createElement('div');
  dot.className = 'fly-dot';
  dot.style.left = (from.left + from.width / 2 - 11) + 'px';
  dot.style.top  = (from.top + from.height / 2 - 11) + 'px';
  document.body.appendChild(dot);
  const dx = (to.left + to.width / 2) - (from.left + from.width / 2);
  const dy = (to.top + to.height / 2) - (from.top + from.height / 2);
  const anim = dot.animate([
    { transform: 'translate(0,0) scale(1)', opacity: 1 },
    { transform: `translate(${dx * .5}px,${dy * .5 - 40}px) scale(1.15)`, opacity: 1, offset: .45 },
    { transform: `translate(${dx}px,${dy}px) scale(.35)`, opacity: .9 }
  ], { duration: 650, easing: 'cubic-bezier(.5,0,.3,1)' });
  let done = false;
  const finish = () => { if (done) return; done = true; dot.remove(); bump(); };
  anim.onfinish = finish;
  setTimeout(finish, 800);   // vangnet als de browser de animatie pauzeert
}

function addToCart(product) {
  if (!(product.price > 0)) return;
  const key = product.slug || product.variantId || product.title;
  const existing = cart.find(i => i.key === key);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      key:       key,
      variantId: product.variantId,
      title:     product.title,
      coll:      product.collectionLabel,
      price:     product.price,
      image:     product.images[0]?.url || null,
      qty:       1,
    });
  }
  saveCart();
  updateCartUI();
  animateAddToCart();
  showToast(`${product.title} toegevoegd`);
}

function removeFromCart(cartKey) {
  cart = cart.filter(i => String(i.key || i.variantId) !== String(cartKey));
  saveCart();
  updateCartUI();
}

function changeQty(cartKey, delta) {
  const item = cart.find(i => String(i.key || i.variantId) === String(cartKey));
  if (!item) return;
  item.qty = Math.max(0, item.qty + delta);
  if (item.qty === 0) cart = cart.filter(i => String(i.key || i.variantId) !== String(cartKey));
  saveCart();
  updateCartUI();
}

function updateCartUI() {
  const total  = cart.reduce((s, i) => s + i.qty, 0);
  const bubble = document.getElementById('cartBubble');
  if (bubble) {
    bubble.textContent = total;
    bubble.classList.toggle('show', total > 0);
  }

  const badge = document.getElementById('cartCountBadge');
  if (badge) badge.textContent = `${total} item${total !== 1 ? 's' : ''}`;

  const itemsEl = document.getElementById('cartItems');
  if (!itemsEl) return;

  if (cart.length === 0) {
    itemsEl.innerHTML = `
      <div class="cart-empty">
        <svg viewBox="0 0 24 24"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0"/></svg>
        <p>Uw winkelwagen is leeg.<br>Voeg een product toe om te beginnen.</p>
      </div>`;
    const footer = document.getElementById('cartFooter');
    if (footer) footer.style.display = 'none';
    return;
  }

  const footer = document.getElementById('cartFooter');
  if (footer) footer.style.display = '';
  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);

  itemsEl.innerHTML = cart.map(item => {
    const ck = item.key || item.variantId;
    return `
    <div class="cart-item" data-vid="${ck}">
      ${item.image
        ? `<img class="ci-img" src="${item.image}" alt="${item.title}">`
        : `<div class="ci-img" style="background:var(--sand)"></div>`
      }
      <div class="ci-info">
        ${item.coll ? `<div class="ci-coll">${item.coll}</div>` : ''}
        <div class="ci-name">${item.title}</div>
        <div class="ci-qty">
          <button data-qty-dec="${ck}" aria-label="Min">−</button>
          <span>${item.qty}</span>
          <button data-qty-inc="${ck}" aria-label="Plus">+</button>
        </div>
        <button class="ci-remove" data-remove="${ck}">Verwijderen</button>
      </div>
      <div class="ci-price">${formatPrice(item.price * item.qty)}</div>
    </div>`;
  }).join('');

  itemsEl.querySelectorAll('[data-qty-dec]').forEach(btn =>
    btn.addEventListener('click', () => changeQty(btn.dataset.qtyDec, -1)));
  itemsEl.querySelectorAll('[data-qty-inc]').forEach(btn =>
    btn.addEventListener('click', () => changeQty(btn.dataset.qtyInc, +1)));
  itemsEl.querySelectorAll('[data-remove]').forEach(btn =>
    btn.addEventListener('click', () => removeFromCart(btn.dataset.remove)));

  if (document.getElementById('cartSubtotal'))
    document.getElementById('cartSubtotal').textContent = formatPrice(subtotal);
  if (document.getElementById('cartTotal'))
    document.getElementById('cartTotal').textContent = formatPrice(subtotal);
}

function openCart() {
  document.getElementById('cartOverlay').classList.add('open');
  document.getElementById('cartPanel').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeCart() {
  document.getElementById('cartOverlay').classList.remove('open');
  document.getElementById('cartPanel').classList.remove('open');
  document.body.style.overflow = '';
}

/* ---- Offerte systeem ---- */
var offerteSubmitting = false;

function generateOfferteNr() {
  var d = new Date();
  var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
  var date = '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
  var rand = Math.floor(1000 + Math.random() * 9000);
  return 'YAL-' + date + '-' + rand;
}

function openOfferteForm() {
  if (cart.length === 0) return;
  closeCart();

  var overlay = document.getElementById('offerteOverlay');
  if (!overlay) return;

  var subtotal = cart.reduce(function (s, i) { return s + i.price * i.qty; }, 0);

  var itemsHtml = cart.map(function (item) {
    return '<div class="off-item">' +
      (item.image ? '<img class="off-item-img" src="' + item.image + '" alt="' + item.title + '">' : '<div class="off-item-img off-item-ph"></div>') +
      '<div class="off-item-info">' +
        '<div class="off-item-name">' + item.title + '</div>' +
        (item.coll ? '<div class="off-item-coll">' + item.coll + '</div>' : '') +
        '<div class="off-item-meta">' + item.qty + '&times; ' + formatPrice(item.price) + '</div>' +
      '</div>' +
      '<div class="off-item-total">' + formatPrice(item.price * item.qty) + '</div>' +
    '</div>';
  }).join('');

  document.getElementById('offerteItems').innerHTML = itemsHtml;
  document.getElementById('offerteTotal').textContent = formatPrice(subtotal);

  var form = document.getElementById('offerteForm');
  if (form) form.reset();
  document.getElementById('offerteStep1').style.display = '';
  document.getElementById('offerteStep2').style.display = 'none';
  var errEl = document.getElementById('offerteError');
  if (errEl) errEl.style.display = 'none';

  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeOfferteForm() {
  if (offerteSubmitting) return;
  var overlay = document.getElementById('offerteOverlay');
  if (overlay) overlay.classList.remove('open');
  document.body.style.overflow = '';
}

function buildWebshopAutoresponse(naam, email, telefoon, opmerking, offerteNr, subtotal) {
  var firstName = (naam || '').split(' ')[0] || 'klant';
  var datum = new Date().toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
  var exclBtw = subtotal / 1.21;
  var btwBedrag = subtotal - exclBtw;
  var productRows = cart.map(function (item) {
    return '<tr>' +
      '<td style="padding:16px 24px;border-bottom:1px solid #edeae5;font-size:14px;line-height:1.5;color:#201f1d">' +
        '<span style="font-weight:600">' + item.title + '</span>' +
        (item.coll ? '<br><span style="color:#9a9590;font-size:12px">' + item.coll + '</span>' : '') +
      '</td>' +
      '<td style="padding:16px 16px;border-bottom:1px solid #edeae5;font-size:14px;text-align:center;color:#6b6560">' + item.qty + '</td>' +
      '<td style="padding:16px 16px;border-bottom:1px solid #edeae5;font-size:14px;text-align:right;color:#6b6560">' + formatPrice(item.price) + '</td>' +
      '<td style="padding:16px 24px;border-bottom:1px solid #edeae5;font-size:14px;text-align:right;font-weight:600;color:#201f1d">' + formatPrice(item.price * item.qty) + '</td>' +
    '</tr>';
  }).join('');

  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>' +
    '<body style="margin:0;padding:0;background:#edebe6;-webkit-text-size-adjust:100%">' +
    '<div style="max-width:620px;margin:0 auto;font-family:Helvetica Neue,Helvetica,Arial,sans-serif;color:#201f1d">' +

    '<div style="background:#ffffff;padding:0;border-bottom:2px solid #b5613a">' +
      '<table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' +
        '<td style="padding:32px 32px 28px">' +
          '<h1 style="margin:0;font-size:24px;font-weight:700;color:#201f1d;letter-spacing:0.5px;font-family:Georgia,Times New Roman,serif">Yalcin</h1>' +
          '<p style="margin:4px 0 0;font-size:10px;color:#9a9590;letter-spacing:3px;text-transform:uppercase;font-weight:500">Tapijt &amp; Woninginrichting</p>' +
        '</td>' +
        '<td style="padding:32px 32px 28px;text-align:right;vertical-align:bottom">' +
          '<p style="margin:0;font-size:11px;color:#9a9590;line-height:1.6">Apeldoornselaan 243<br>2573 LJ \'s-Gravenhage<br>070-390 70 20</p>' +
        '</td>' +
      '</tr></table>' +
    '</div>' +

    '<div style="background:#ffffff;padding:40px 32px 36px">' +
      '<h2 style="margin:0 0 4px;font-size:24px;font-weight:700;color:#201f1d;font-family:Georgia,Times New Roman,serif">Bedankt, ' + firstName + '</h2>' +
      '<p style="margin:0 0 28px;font-size:14px;color:#9a9590">Uw offerteaanvraag is ontvangen en wordt verwerkt</p>' +

      '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:32px"><tr>' +
        '<td style="background:#f8f6f2;padding:16px 24px;border-radius:8px;border-left:3px solid #b5613a">' +
          '<table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' +
            '<td><span style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#9a9590;font-weight:600">Offertenummer</span><br><span style="font-size:16px;font-weight:700;color:#201f1d">' + offerteNr + '</span></td>' +
            '<td style="text-align:right"><span style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#9a9590;font-weight:600">Datum</span><br><span style="font-size:14px;color:#201f1d">' + datum + '</span></td>' +
          '</tr></table>' +
        '</td>' +
      '</tr></table>' +

      '<p style="margin:0 0 28px;font-size:15px;color:#4a4844;line-height:1.7">Wij nemen binnen <strong style="color:#201f1d">een werkdag</strong> contact met u op voor een vrijblijvende offerte op maat. Bij deze e-mail vindt u een PDF met het overzicht van uw aanvraag.</p>' +

      '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:8px">' +
        '<tr style="border-bottom:2px solid #b5613a">' +
          '<td style="padding:10px 24px;font-size:11px;font-weight:600;color:#b5613a;text-transform:uppercase;letter-spacing:1.5px">Omschrijving</td>' +
          '<td style="padding:10px 16px;font-size:11px;font-weight:600;color:#b5613a;text-transform:uppercase;letter-spacing:1.5px;text-align:center">Aantal</td>' +
          '<td style="padding:10px 16px;font-size:11px;font-weight:600;color:#b5613a;text-transform:uppercase;letter-spacing:1.5px;text-align:right">Prijs/stuk</td>' +
          '<td style="padding:10px 24px;font-size:11px;font-weight:600;color:#b5613a;text-transform:uppercase;letter-spacing:1.5px;text-align:right">Totaal</td>' +
        '</tr>' +
        productRows +
      '</table>' +

      '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:32px">' +
        '<tr><td colspan="2" style="padding:0;border-bottom:1px solid #edeae5"></td></tr>' +
        '<tr><td style="padding:10px 24px;font-size:13px;color:#6b6560;text-align:right">Subtotaal excl. BTW</td><td style="padding:10px 24px;font-size:13px;color:#201f1d;text-align:right;width:110px">' + formatPrice(exclBtw) + '</td></tr>' +
        '<tr><td style="padding:4px 24px;font-size:13px;color:#6b6560;text-align:right">BTW 21%</td><td style="padding:4px 24px;font-size:13px;color:#201f1d;text-align:right">' + formatPrice(btwBedrag) + '</td></tr>' +
        '<tr><td colspan="2" style="padding:8px 0 0"><table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' +
          '<td style="background:#b5613a;padding:14px 24px;font-size:14px;font-weight:700;color:#ffffff;text-align:right;border-radius:6px 0 0 6px">Totaal incl. BTW</td>' +
          '<td style="background:#b5613a;padding:14px 24px;font-size:18px;font-weight:700;color:#ffffff;text-align:right;width:110px;border-radius:0 6px 6px 0">' + formatPrice(subtotal) + '</td>' +
        '</tr></table></td></tr>' +
      '</table>' +

      (opmerking ? '<div style="padding:16px 20px;background:#f8f6f2;border-radius:8px;border-left:3px solid #b5613a;margin-bottom:28px"><p style="margin:0 0 4px;font-size:11px;font-weight:600;color:#b5613a;text-transform:uppercase;letter-spacing:1px">Opmerking</p><p style="margin:0;font-size:14px;color:#201f1d;line-height:1.6">' + opmerking + '</p></div>' : '') +

      '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f8f6f2;border-radius:8px;overflow:hidden">' +
        '<tr><td style="padding:16px 24px;font-size:14px;color:#201f1d;line-height:1.8">' +
          '<strong style="color:#201f1d">' + naam + '</strong><br>' +
          '<span style="color:#6b6560">' + email + '</span><br>' +
          '<span style="color:#6b6560">' + telefoon + '</span>' +
        '</td></tr>' +
      '</table>' +
    '</div>' +

    '<div style="background:#ffffff;padding:0;border-top:2px solid #b5613a">' +
      '<div style="padding:28px 32px;text-align:center">' +
        '<p style="margin:0 0 6px;font-size:15px;font-weight:600;color:#201f1d;font-family:Georgia,Times New Roman,serif">Yalcin Tapijt &amp; Woninginrichting</p>' +
        '<p style="margin:0 0 4px;font-size:12px;color:#9a9590">Apeldoornselaan 243, 2573 LJ \'s-Gravenhage</p>' +
        '<p style="margin:0 0 16px;font-size:12px;color:#9a9590">070-390 70 20 &nbsp;&middot;&nbsp; info@yalcininterieur.nl</p>' +
        '<table width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-top:1px solid #edeae5;padding-top:16px;text-align:center">' +
          '<p style="margin:0 0 4px;font-size:11px;color:#9a9590">KvK 27259012 &nbsp;&middot;&nbsp; BTW NL002303149B50</p>' +
          '<p style="margin:0 0 12px;font-size:11px;color:#9a9590">IBAN NL92ABNA0431399905</p>' +
          '<p style="margin:0;font-size:11px;color:#9a9590">Deze offerte is vrijblijvend en 30 dagen geldig.</p>' +
        '</td></tr></table>' +
      '</div>' +
    '</div>' +

  '</div></body></html>';
}

function submitOfferte(e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }

  var naam = (document.getElementById('offNaam').value || '').trim();
  var email = (document.getElementById('offEmail').value || '').trim();
  var telefoon = (document.getElementById('offTelefoon').value || '').trim();
  var opmerking = (document.getElementById('offOpmerking').value || '').trim();

  var valid = naam.length > 1 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) && telefoon.length > 5;
  document.getElementById('offNaam').classList.toggle('err', naam.length < 2);
  document.getElementById('offEmail').classList.toggle('err', !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email));
  document.getElementById('offTelefoon').classList.toggle('err', telefoon.length < 6);

  var errEl = document.getElementById('offerteError');
  if (!valid) {
    if (errEl) { errEl.textContent = 'Vul uw naam, een geldig e-mailadres en telefoonnummer in.'; errEl.style.display = ''; }
    return;
  }
  if (errEl) errEl.style.display = 'none';

  var offerteNr = generateOfferteNr();
  var subtotal = cart.reduce(function (s, i) { return s + i.price * i.qty; }, 0);

  var details = cart.map(function (item) {
    return item.title + ' (' + (item.coll || '') + ') — ' + item.qty + 'x ' + formatPrice(item.price) + ' = ' + formatPrice(item.price * item.qty);
  }).join('\n');

  var btn = document.getElementById('offerteSubmitBtn');
  if (btn.disabled || offerteSubmitting) return;
  offerteSubmitting = true;
  btn.disabled = true;
  var btnOriginal = btn.innerHTML;
  btn.textContent = 'Versturen...';

  var datum = new Date().toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
  var productRowsNotif = cart.map(function (item) {
    return '<tr><td style="padding:12px 20px;border-bottom:1px solid #ebe7e0;font-size:14px">' +
      '<strong>' + item.title + '</strong>' + (item.coll ? ' <span style="color:#9a9590">(' + item.coll + ')</span>' : '') +
      '</td><td style="padding:12px 12px;border-bottom:1px solid #ebe7e0;font-size:14px;text-align:center">' + item.qty + 'x</td>' +
      '<td style="padding:12px 20px;border-bottom:1px solid #ebe7e0;font-size:14px;text-align:right;font-weight:600">' + formatPrice(item.price * item.qty) + '</td></tr>';
  }).join('');

  var notifHtml = '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="margin:0;padding:0;background:#edebe6">' +
    '<div style="max-width:620px;margin:0 auto;font-family:Helvetica Neue,Helvetica,Arial,sans-serif;color:#201f1d">' +
    '<div style="background:#b5613a;padding:24px 32px">' +
      '<h1 style="margin:0;font-size:18px;color:#fff;font-weight:600">Nieuwe webshop offerte</h1>' +
      '<p style="margin:6px 0 0;font-size:13px;color:rgba(255,255,255,0.75)">' + offerteNr + ' &nbsp;&middot;&nbsp; ' + datum + '</p>' +
    '</div>' +
    '<div style="background:#ffffff;padding:28px 32px">' +
      '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f8f6f2;border-radius:8px;margin-bottom:24px"><tr>' +
        '<td style="padding:16px 24px;font-size:14px;line-height:1.8">' +
          '<strong style="font-size:16px">' + naam + '</strong><br>' +
          '<a href="mailto:' + email + '" style="color:#b5613a;text-decoration:none">' + email + '</a><br>' +
          '<a href="tel:' + telefoon + '" style="color:#b5613a;text-decoration:none">' + telefoon + '</a>' +
          (opmerking ? '<br><br><span style="color:#6b6560;font-size:13px">Opmerking:</span><br>' + opmerking : '') +
        '</td>' +
      '</tr></table>' +
      '<table width="100%" cellpadding="0" cellspacing="0" border="0">' +
        '<tr style="border-bottom:2px solid #b5613a"><td style="padding:10px 24px;font-size:11px;font-weight:600;color:#b5613a;text-transform:uppercase;letter-spacing:1.5px">Product</td><td style="padding:10px 16px;font-size:11px;font-weight:600;color:#b5613a;text-transform:uppercase;letter-spacing:1.5px;text-align:center">Aantal</td><td style="padding:10px 24px;font-size:11px;font-weight:600;color:#b5613a;text-transform:uppercase;letter-spacing:1.5px;text-align:right">Prijs</td></tr>' +
        productRowsNotif +
      '</table>' +
      '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:4px">' +
        '<tr><td colspan="2" style="padding:0;border-bottom:1px solid #edeae5"></td></tr>' +
        '<tr><td style="padding:8px 24px;font-size:13px;color:#6b6560;text-align:right">Excl. BTW</td><td style="padding:8px 24px;font-size:13px;text-align:right;width:100px">' + formatPrice(subtotal / 1.21) + '</td></tr>' +
        '<tr><td style="padding:4px 24px;font-size:13px;color:#6b6560;text-align:right">BTW 21%</td><td style="padding:4px 24px;font-size:13px;text-align:right">' + formatPrice(subtotal - subtotal / 1.21) + '</td></tr>' +
        '<tr><td style="background:#b5613a;padding:12px 24px;font-size:14px;font-weight:700;color:#fff;text-align:right;border-radius:6px 0 0 6px">Totaal incl. BTW</td><td style="background:#b5613a;padding:12px 24px;font-size:16px;font-weight:700;color:#fff;text-align:right;width:100px;border-radius:0 6px 6px 0">' + formatPrice(subtotal) + '</td></tr>' +
      '</table>' +
    '</div>' +
    '<div style="background:#ffffff;padding:16px 32px;text-align:center;border-top:1px solid #edeae5">' +
      '<p style="margin:0;font-size:11px;color:#9a9590">Yalcin Tapijt &amp; Woninginrichting &nbsp;&middot;&nbsp; KvK 27259012</p>' +
    '</div>' +
  '</div></body></html>';

  var body = {
    subject: 'Webshop offerte ' + offerteNr,
    naam: naam,
    email: email,
    telefoon: telefoon,
    offerteNr: offerteNr,
    opmerking: opmerking || '',
    producten: cart.map(function (item) {
      return { title: item.title, qty: item.qty, prijsPerStuk: item.price, prijsTotaal: item.price * item.qty };
    }),
    totaal: formatPrice(subtotal),
    notificationHtml: notifHtml,
    autoresponseHtml: buildWebshopAutoresponse(naam, email, telefoon, opmerking, offerteNr, subtotal),
    autoresponseSubject: 'Uw offerte ' + offerteNr + ' bij Yalcin Woninginrichting'
  };

  fetch('/api/offerte', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  .then(function (r) {
    if (!r.ok) throw new Error('http ' + r.status);
    return r.json();
  })
  .then(function (j) {
    if (!j.success) throw new Error('niet verstuurd');
    showOfferteConfirmation(offerteNr, naam, email, telefoon, opmerking, subtotal);
  })
  .catch(function (err) {
    console.error('Offerte submit error:', err);
    offerteSubmitting = false;
    btn.disabled = false;
    btn.innerHTML = btnOriginal;
    if (errEl) { errEl.textContent = 'Versturen is niet gelukt. Probeer het later opnieuw of bel ons op 070 390 7020.'; errEl.style.display = ''; }
  });
}

function showOfferteConfirmation(offerteNr, naam, email, telefoon, opmerking, subtotal) {
  offerteSubmitting = false;
  document.getElementById('offerteStep1').style.display = 'none';
  var step2 = document.getElementById('offerteStep2');
  step2.style.display = '';

  document.getElementById('offerteNrDisplay').textContent = offerteNr;
  var firstName = (naam || '').split(' ')[0];
  var heading = document.getElementById('offSuccessHeading');
  if (heading && firstName) heading.textContent = 'Bedankt voor uw aanvraag, ' + firstName;
  var emailEl = document.getElementById('offSuccessEmail');
  if (emailEl && email) emailEl.textContent = 'Een bevestiging is verzonden naar ' + email;

  step2._offerteData = { offerteNr: offerteNr, naam: naam, email: email, telefoon: telefoon, opmerking: opmerking, subtotal: subtotal, items: JSON.parse(JSON.stringify(cart)) };

  cart = [];
  saveCart();
  updateCartUI();
}

function downloadOffertePDF() {
  var step2 = document.getElementById('offerteStep2');
  var data = step2._offerteData;
  if (!data || typeof jspdf === 'undefined') return;

  var doc = new jspdf.jsPDF();
  var y = 20;
  var lm = 20;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('Offerte', lm, y);
  y += 10;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text('Yalcin Tapijt & Woninginrichting', lm, y);
  y += 5;
  doc.text('Apeldoornselaan 243, 2573 LJ Den Haag', lm, y);
  y += 5;
  doc.text('070 390 7020  |  info@yalcininterieur.nl', lm, y);
  y += 12;

  doc.setDrawColor(200);
  doc.line(lm, y, 190, y);
  y += 10;

  doc.setTextColor(0);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Offertenummer:', lm, y);
  doc.setFont('helvetica', 'normal');
  doc.text(data.offerteNr, 70, y);
  y += 7;
  doc.setFont('helvetica', 'bold');
  doc.text('Datum:', lm, y);
  doc.setFont('helvetica', 'normal');
  doc.text(new Date().toLocaleDateString('nl-NL'), 70, y);
  y += 12;

  doc.setFont('helvetica', 'bold');
  doc.text('Klantgegevens', lm, y);
  y += 7;
  doc.setFont('helvetica', 'normal');
  doc.text('Naam: ' + data.naam, lm, y); y += 6;
  doc.text('E-mail: ' + data.email, lm, y); y += 6;
  doc.text('Telefoon: ' + data.telefoon, lm, y); y += 6;
  if (data.opmerking) { doc.text('Opmerking: ' + data.opmerking, lm, y); y += 6; }
  y += 8;

  doc.setDrawColor(200);
  doc.line(lm, y, 190, y);
  y += 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Product', lm, y);
  doc.text('Aantal', 120, y);
  doc.text('Prijs', 145, y);
  doc.text('Subtotaal', 170, y);
  y += 3;
  doc.setDrawColor(220);
  doc.line(lm, y, 190, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  data.items.forEach(function (item) {
    if (y > 260) { doc.addPage(); y = 20; }
    var name = item.title;
    if (name.length > 35) name = name.substring(0, 33) + '...';
    doc.text(name, lm, y);
    doc.text('' + item.qty, 125, y);
    doc.text(formatPrice(item.price), 145, y);
    doc.text(formatPrice(item.price * item.qty), 170, y);
    y += 7;
  });

  y += 4;
  doc.setDrawColor(200);
  doc.line(lm, y, 190, y);
  y += 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Totaal (incl. btw):', lm, y);
  doc.text(formatPrice(data.subtotal), 170, y);
  y += 14;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(120);
  doc.text('Deze offerte is vrijblijvend. Prijzen zijn indicatief en inclusief btw.', lm, y);
  y += 5;
  doc.text('Neem contact met ons op voor een definitieve prijsopgave op maat.', lm, y);

  doc.save('Offerte-' + data.offerteNr + '.pdf');
}

/* ---- Toast ---- */
function showToast(msg) {
  let toast = document.getElementById('cartToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'cartToast';
    toast.className = 'cart-toast';
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg> ${msg}`;
  toast.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.remove('show'), 2800);
}

/* ---- Categorie kiezen (tabs + categoriekaarten) ---- */
function setCategory(filter, scroll) {
  activeFilter = filter;
  document.querySelectorAll('.ftab').forEach(t => {
    const on = t.dataset.filter === filter;
    t.classList.toggle('on', on);
    t.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  document.querySelectorAll('.cat-card').forEach(c => {
    const on = c.dataset.filter === filter;
    c.classList.toggle('on', on);
    c.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  refreshColorOptions();
  applyFilter();
  if (scroll) {
    const bar = document.querySelector('.filter-bar');
    if (bar) window.scrollTo({ top: bar.getBoundingClientRect().top + window.scrollY - 70, behavior: 'smooth' });
  }
}

/* Vaste sfeerfoto per categorie (productfoto's van leveranciers passen daar niet bij) */
const CAT_PHOTOS = {
  'pvc-vloeren':          ['assets/photo/pvc-vloer-woonkamer.jpg'],
  'laminaat':             ['assets/photo/laminaat-woonkamer.jpg'],
  'parket':               ['assets/photo/vloer.jpg'],
  'gordijnen':            ['assets/photo/Firefly-2.jpg'],
  'tapijt':               ['assets/photo/Firefly-3.jpg', 'center 85%'],
  'vloerbedekking-voorraad': ['assets/products/pvc-click-eiken-natuur.jpg']
};

function setupCategoryCards() {
  document.querySelectorAll('.cat-card').forEach(card => {
    const coll  = card.dataset.filter;
    const items = allProducts.filter(p => p.collection === coll);
    const pic = CAT_PHOTOS[coll];
    if (pic) {
      const el = card.querySelector('.cat-img');
      el.style.backgroundImage = `url("${pic[0]}")`;
      if (pic[1]) el.style.backgroundPosition = pic[1];
    }
    card.querySelector('.cat-count').textContent = `${items.length} producten`;
    card.setAttribute('aria-pressed', 'false');
    card.addEventListener('click', () => setCategory(activeFilter === coll ? 'all' : coll, true));
  });
}

/* ---- Kleurfilter (meerdere kleuren, met bolletje) ---- */
const COLOR_FALLBACK = {
  'eiken': '#c9a36b', 'naturel': '#d9c3a0', 'licht': '#e6dccb', 'wit': '#f4f1ea',
  'bruin': '#7a5a3f', 'grijze eiken': '#888070', 'donker': '#3f3a35', 'zwart': '#26231f',
  'grijs': '#9a9893', 'warm eiken': '#b08060'
};
function colorHex(name) {
  const p = allProducts.find(x => x.specs?.kleur === name && x.specs?.kleurHex);
  return p ? p.specs.kleurHex : (COLOR_FALLBACK[name.toLowerCase()] || '#cfc7b8');
}

let refreshColorOptions = () => {};
function setupColorFilter() {
  const btn   = document.getElementById('colorBtn');
  const panel = document.getElementById('colorPanel');
  const label = document.getElementById('colorBtnLabel');
  if (!btn || !panel) return;

  const build = () => {
    const counts = {};
    allProducts.forEach(p => {
      const k = p.specs?.kleur;
      if (k && (activeFilter === 'all' || p.collection === activeFilter)) counts[k] = (counts[k] || 0) + 1;
    });
    [...colorFilter].forEach(c => { if (!counts[c]) colorFilter.delete(c); });
    const colors = Object.keys(counts).sort((a, b) => a.localeCompare(b, 'nl'));
    panel.innerHTML = (colors.length ? colors.map(c => `
    <label class="color-opt">
      <input type="checkbox" value="${c}"${colorFilter.has(c) ? ' checked' : ''}>
      <span class="color-dot" style="background:${colorHex(c)}"></span>
      <span class="color-name">${c}</span>
      <span class="color-n">${counts[c]}</span>
    </label>`).join('') : '<p class="color-none">Geen kleurinformatie in deze categorie</p>') + `<button type="button" class="color-clear" id="colorClear">Wis kleurkeuze</button>`;
    updateLabel();
  };
  refreshColorOptions = build;

  function updateLabel() {
    const n = colorFilter.size;
    label.textContent = n === 0 ? 'Alle kleuren' : n === 1 ? [...colorFilter][0] : `${n} kleuren`;
    btn.classList.toggle('active', n > 0);
  }
  const close = () => { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  const open  = () => {
    const r = btn.getBoundingClientRect();
    panel.style.top  = (r.bottom + 6) + 'px';
    panel.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 268)) + 'px';
    panel.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
  };

  btn.addEventListener('click', e => { e.stopPropagation(); panel.hidden ? open() : close(); });
  panel.addEventListener('click', e => e.stopPropagation());
  panel.addEventListener('change', e => {
    const cb = e.target;
    if (cb.type !== 'checkbox') return;
    cb.checked ? colorFilter.add(cb.value) : colorFilter.delete(cb.value);
    updateLabel();
    applyFilter();
  });
  panel.addEventListener('click', e => {
    if (e.target.id !== 'colorClear') return;
    colorFilter.clear();
    panel.querySelectorAll('input').forEach(i => { i.checked = false; });
    updateLabel();
    applyFilter();
  });
  build();
  document.addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  let lastW = window.innerWidth;
  window.addEventListener('resize', () => { if (window.innerWidth !== lastW) { lastW = window.innerWidth; close(); } });
}

/* ---- Sorteer-dropdown (zelfde stijl als kleurfilter) ---- */
function setupSortDropdown() {
  const btn   = document.getElementById('sortBtn');
  const panel = document.getElementById('sortPanel');
  const label = document.getElementById('sortBtnLabel');
  if (!btn || !panel) return;
  const close = () => { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', e => {
    e.stopPropagation();
    document.getElementById('colorPanel')?.setAttribute('hidden', '');
    if (!panel.hidden) { close(); return; }
    const r = btn.getBoundingClientRect();
    panel.style.top = (r.bottom + 6) + 'px';
    panel.style.left = Math.max(8, Math.min(r.right - 200, window.innerWidth - 208)) + 'px';
    panel.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
  });
  panel.addEventListener('click', e => {
    const opt = e.target.closest('.sort-opt');
    if (!opt) return;
    sortOrder = opt.dataset.sort;
    panel.querySelectorAll('.sort-opt').forEach(o => {
      const on = o === opt;
      o.classList.toggle('on', on);
      o.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    label.textContent = opt.textContent;
    close();
    applyFilter();
  });
  document.addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  let lastW = window.innerWidth;
  window.addEventListener('resize', () => { if (window.innerWidth !== lastW) { lastW = window.innerWidth; close(); } });
}

/* ---- Init ---- */
async function init() {
  if (!document.getElementById('productGrid')) { updateCartUI(); return; }
  renderSkeletons(9);
  updateCartUI();

  try {
    const res = await fetch('products.json?v=12');
    allProducts = await res.json();
    allProducts.forEach(p => { p.images = (p.images || []).filter(i => i && i.url); });
  } catch (err) {
    document.getElementById('productGrid').innerHTML = `
      <div class="shop-empty" style="grid-column:1/-1">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        <p>Producten konden niet worden geladen. Ververs de pagina.</p>
      </div>`;
    document.getElementById('productCount').textContent = '';
    return;
  }

  setupColorFilter();
  setupCategoryCards();

  applyFilter();

  /* Zoeken */
  document.getElementById('searchInput')?.addEventListener('input', e => {
    searchQuery = e.target.value.trim();
    applyFilter();
  });

  /* Filter tabs */
  document.querySelectorAll('.ftab').forEach(tab => {
    tab.addEventListener('click', () => setCategory(tab.dataset.filter));
  });

  /* Sort */
  setupSortDropdown();

  /* Cart */
  document.getElementById('cartBtn')?.addEventListener('click', openCart);
  document.getElementById('cartClose')?.addEventListener('click', closeCart);
  document.getElementById('cartOverlay')?.addEventListener('click', closeCart);
  document.getElementById('checkoutBtn')?.addEventListener('click', openOfferteForm);

  /* Offerte */
  document.getElementById('offerteOverlay')?.addEventListener('click', function (e) { if (e.target === e.currentTarget) closeOfferteForm(); });
  document.getElementById('offerteClose')?.addEventListener('click', closeOfferteForm);
  document.getElementById('offerteSubmitBtn')?.addEventListener('click', submitOfferte);
  document.getElementById('offerteForm')?.addEventListener('submit', function (e) { e.preventDefault(); });
  document.getElementById('offertePdfBtn')?.addEventListener('click', downloadOffertePDF);
  document.getElementById('offerteNewBtn')?.addEventListener('click', function () { closeOfferteForm(); });

  /* Modal */
  document.getElementById('modalOverlay')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) closeModal();
  });
  document.getElementById('modalClose')?.addEventListener('click', closeModal);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeModal(); closeCart(); closeOfferteForm(); }
  });
}

document.addEventListener('DOMContentLoaded', init);
