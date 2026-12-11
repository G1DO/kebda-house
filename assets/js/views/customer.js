import { customerHeader, customerFooter } from '../layout.js';
import { icon } from '../icons.js';
import { productCard, wireProductEvents, starRating } from '../components.js';
import {
  getState, getProducts, getCategories, getRestaurant, createOrder, quoteOrder,
  validateCoupon, getOrder, subscribe,
} from '../store.js';
import { getCart, clearCart, syncCartPrices } from '../cart.js';
import { STATUS, PAYMENT_METHODS, CATEGORY_ART } from '../data.js';
import { toast, printReceipt, statusBadge, paymentBadge, emptyState, whatsappLink } from '../ui.js';
import {
  esc, money, fmtDateTime, normPhone, timeAgo,
} from '../utils.js';

const KEY_ORDER = 'kebda_last_order_v1';

function page(active, content, bodyClass = '') {
  document.body.className = `area-customer ${bodyClass}`;
  return `
    ${customerHeader(active)}
    <main id="main">${content}</main>
    ${customerFooter()}
  `;
}

/* ---------------------------------- Home ---------------------------------- */

export function renderHome(root, { query = {} } = {}) {
  const state = getState();
  const restaurant = state.restaurant;
  const products = getProducts().filter((p) => p.available);
  const categories = getCategories({ visibleOnly: true });
  const featured = products.filter((p) => p.featured || p.bestSeller).slice(0, 4);
  const bestSeller = products.find((p) => p.id === 'kebda-classic') || products[0];
  const lastOrder = localStorage.getItem(KEY_ORDER);
  const last = lastOrder ? getOrder(lastOrder) : null;
  const activeOrder = last && !['completed', 'cancelled'].includes(last.status) ? last : null;

  root.innerHTML = page('home', `
    <section class="hero">
      <div class="container hero__grid">
        <div class="hero__copy">
          <p class="kicker">${icon('flame', 15)} ${esc(restaurant.heroKicker || 'Cairo, since 1998')}</p>
          <h1>${highlightTitle(restaurant.heroTitle)}</h1>
          <p class="hero__sub">${esc(restaurant.heroSub)}</p>
          <div class="hero__cta">
            <a href="#/menu" class="btn btn--primary btn--lg">Order now ${icon('arrowRight', 18)}</a>
            <a href="#/track" class="btn btn--ghost btn--lg">${icon('receipt', 17)} Track an order</a>
          </div>
          <div class="hero__proof">
            <div class="hero__rating">
              ${starRating(5)}
              <strong>4.9</strong>
              <span>· 2,300+ reviews</span>
            </div>
            <div class="hero__proof-divider"></div>
            <div class="hero__delivery">${icon('bike', 18)} <span>Delivery in <strong>${esc(restaurant.delivery.eta)}</strong></span></div>
          </div>
          ${activeOrder ? `
            <a class="active-order-strip" href="#/track?order=${encodeURIComponent(activeOrder.number)}">
              <span class="active-order-strip__pulse"></span>
              <span>Order ${esc(activeOrder.number)} is <strong>${esc(STATUS[activeOrder.status].label.toLowerCase())}</strong></span>
              <span class="active-order-strip__link">Track it ${icon('arrowRight', 14)}</span>
            </a>
          ` : ''}
        </div>
        <div class="hero__visual">
          <div class="hero__halo"></div>
          <div class="hero__sunburst"></div>
          <img class="hero__dish" src="assets/img/food/kebda.svg" alt="Kebda sandwich with tahini and pickles">
          <span class="hero-sticker hero-sticker--since"><span>Since</span><strong>1998</strong><span>Cairo</span></span>
          ${restaurant.delivery.freeOver ? `
            <span class="hero-sticker hero-sticker--free">${icon('bike', 15)}<span>Free delivery<br><strong>over ${money(restaurant.delivery.freeOver)}</strong></span></span>
          ` : ''}
          <div class="hero-card">
            <div class="hero-card__art"><img src="${esc(bestSeller?.image || 'assets/img/food/kebda.svg')}" alt=""></div>
            <div>
              <span class="hero-card__eyebrow">${icon('flame', 12)} Most ordered</span>
              <strong>${esc(bestSeller?.name || 'Classic Kebda')}</strong>
              <span class="hero-card__price">${money(bestSeller?.price || 85)} <small>· baladi bread</small></span>
            </div>
            <a href="#/menu" class="hero-card__plus" aria-label="Order the classic">${icon('plus', 17)}</a>
          </div>
          <span class="hero-sticker hero-sticker--halal">${icon('shield', 14)} 100% halal</span>
        </div>
      </div>
      <div class="container hero__ticker">
        <div class="ticker-track">
          <span>${icon('flame', 15)} Grilled to order</span><span>•</span>
          <span>${icon('book', 15)} Fresh baladi bread</span><span>•</span>
          <span>${icon('clock', 15)} 20-minute kitchen</span><span>•</span>
          <span>${icon('bike', 15)} Delivery & pickup</span><span>•</span>
          <span>${icon('shield', 15)} 100% halal</span><span>•</span>
          <span>${icon('flame', 15)} Grilled to order</span><span>•</span>
          <span>${icon('book', 15)} Fresh baladi bread</span><span>•</span>
          <span>${icon('clock', 15)} 20-minute kitchen</span><span>•</span>
          <span>${icon('bike', 15)} Delivery & pickup</span><span>•</span>
        </div>
      </div>
    </section>

    <section class="section section--favourites">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="kicker">House favourites</p>
            <h2>The classics people come back for</h2>
          </div>
          <a href="#/menu" class="link-arrow">See the full menu ${icon('arrowRight', 16)}</a>
        </div>
        <div class="product-grid product-grid--four">
          ${featured.map((p) => productCard(p)).join('')}
        </div>
      </div>
    </section>

    <section class="ritual">
      <div class="container ritual__grid">
        <div class="ritual__intro">
          <p class="kicker">The Kebda House ritual</p>
          <h2>Picked, grilled, wrapped. No shortcuts.</h2>
          <p>We cook in small batches through the day — liver on the flat-top, sausage over the flame, hawawshi pressed until the crust crackles. It reaches you hot or it doesn't leave the kitchen.</p>
          <a href="#/menu" class="btn btn--ghost">Browse the menu ${icon('arrowRight', 16)}</a>
        </div>
        <ol class="ritual__steps">
          <li><span class="ritual__num">01</span><div><strong>Choose your heat</strong><p>Classic, spicy, or loaded with cheese. Every sandwich is built your way.</p></div><span class="ritual__icon">${icon('utensils', 24)}</span></li>
          <li><span class="ritual__num">02</span><div><strong>We fire the grill</strong><p>Cooked fresh when your order lands — never sitting under a lamp.</p></div><span class="ritual__icon">${icon('flame', 24)}</span></li>
          <li><span class="ritual__num">03</span><div><strong>Hot at your door</strong><p>Delivery across west Cairo, or pick it up yourself in Mohandessin.</p></div><span class="ritual__icon">${icon('bike', 24)}</span></li>
        </ol>
      </div>
    </section>

    <section class="section category-section">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="kicker">Find your craving</p>
            <h2>What are you in the mood for?</h2>
          </div>
        </div>
        <div class="category-grid">
          ${categories.map((cat, i) => `
            <a class="category-tile category-tile--${(i % 3) + 1}" href="#/menu?cat=${encodeURIComponent(cat.id)}">
              <span class="category-tile__emoji category-tile__emoji--art"><img src="assets/img/food/${CATEGORY_ART[cat.id] || 'platter'}.svg" alt=""></span>
              <span class="category-tile__copy">
                <strong>${esc(cat.name)}</strong>
                <small>${esc(cat.description)}</small>
              </span>
              <span class="category-tile__arrow">${icon('arrowUpRight', 17)}</span>
            </a>
          `).join('')}
        </div>
      </div>
    </section>

    <section class="story">
      <div class="container story__grid">
        <div class="story__visual">
          <div class="story__art tint--sausage">
            <img src="assets/img/food/sausage.svg" alt="Grilled sausage sandwich illustration">
          </div>
          <div class="story__badge">
            <strong>26</strong>
            <span>years on the same corner</span>
          </div>
          <span class="story__scribble">min el balad</span>
        </div>
        <div class="story__copy">
          <p class="kicker">Our story</p>
          <h2>Street food manners, restaurant standards.</h2>
          <p>Kebda House started as a six-seat counter in Mohandessin in 1998. Same corner, same family, same insistence on bread that arrives warm and liver that never tastes like it waited.</p>
          <p>Today we still cook the way baba taught us — cumin, garlic, green chili, and a clean grill — just with a website that actually works at 1 a.m.</p>
          <div class="story__facts">
            <div><strong>26</strong><span>years of practice</span></div>
            <div><strong>100%</strong><span>fresh, never frozen</span></div>
            <div><strong>1</strong><span>family recipe</span></div>
          </div>
          <a href="#/menu" class="link-arrow">Taste the original ${icon('arrowRight', 16)}</a>
        </div>
      </div>
    </section>

    <section class="section reviews-section">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="kicker">Word on the street</p>
            <h2>“This is my Friday order.”</h2>
          </div>
          <span class="reviews-score">${starRating(5)} <strong>4.9</strong> · 2,300+ reviews</span>
        </div>
        <div class="review-grid">
          <figure class="review-card">
            <div class="review-card__stars">${starRating(5)}</div>
            <blockquote>“The spicy kebda is not a joke. Warm bread, crunchy pickles, and the tahini actually tastes like tahini. My Friday order is sorted.”</blockquote>
            <figcaption><span class="avatar avatar--brick">NH</span><div><strong>Nour Hassan</strong><span>Mohandessin · regular since 2019</span></div></figcaption>
          </figure>
          <figure class="review-card review-card--accent">
            <div class="review-card__stars">${starRating(5)}</div>
            <blockquote>“Ordered for the office at 11 p.m. Arrived hot, everything labelled, nothing missing. That never happens.”</blockquote>
            <figcaption><span class="avatar avatar--amber">OF</span><div><strong>Omar Farouk</strong><span>Dokki · office order</span></div></figcaption>
          </figure>
          <figure class="review-card">
            <div class="review-card__stars">${starRating(4)}</div>
            <blockquote>“Hawawshi crust is the star. I ask for extra spicy and they actually listen. Pickup is always ready on time.”</blockquote>
            <figcaption><span class="avatar avatar--green">SI</span><div><strong>Salma Ibrahim</strong><span>Zamalek · pickup regular</span></div></figcaption>
          </figure>
        </div>
      </div>
    </section>

    <section class="visit" id="visit">
      <div class="container visit__grid">
        <div class="visit__copy">
          <p class="kicker">Come sit with us</p>
          <h2>Find the corner.</h2>
          <p class="visit__lede">A short walk from Gameat El Dowal, look for the red awning and the smell of cumin.</p>
          <div class="visit__details">
            <div><span class="visit__icon">${icon('pin', 19)}</span><div><strong>Address</strong><p>${esc(restaurant.address)}</p><a href="${esc(restaurant.mapUrl)}" target="_blank" rel="noreferrer">Open in Maps ${icon('external', 13)}</a></div></div>
            <div><span class="visit__icon">${icon('clock', 19)}</span><div><strong>Hours</strong><p>${esc(restaurant.hours)}</p><small>${esc(restaurant.closingNote)}</small></div></div>
            <div><span class="visit__icon">${icon('phone', 19)}</span><div><strong>Talk to us</strong><p>${esc(restaurant.phone)}</p><a href="${whatsappLink(restaurant.whatsapp, 'Hi Kebda House!')}" target="_blank" rel="noreferrer">WhatsApp us ${icon('external', 13)}</a></div></div>
          </div>
        </div>
        <div class="visit__map">
          <div class="map-card">
            <div class="map-card__grid"></div>
            <span class="map-card__road map-card__road--h"></span>
            <span class="map-card__road map-card__road--v"></span>
            <span class="map-card__pin">${icon('pin', 26)}</span>
            <span class="map-card__label">Kebda House<br><small>Batal Ahmed Abdel Aziz</small></span>
            <span class="map-card__compass">${icon('arrowUpRight', 18)}</span>
            <span class="map-card__tag">Mohandessin · Giza</span>
          </div>
          <div class="visit__mini-cards">
            <div>${icon('bag', 18)}<strong>Pickup</strong><span>Ready in 15–20 min</span></div>
            <div>${icon('bike', 18)}<strong>Delivery</strong><span>${esc(restaurant.delivery.eta)} · from ${money(Math.min(...restaurant.delivery.areas.map((a) => a.fee)))}</span></div>
            <div>${icon('calendar', 18)}<strong>Open daily</strong><span>${esc(restaurant.hours)}</span></div>
          </div>
        </div>
      </div>
    </section>

    <section class="cta-band">
      <div class="container cta-band__inner">
        <div>
          <p class="kicker">Hungry yet?</p>
          <h2>Skip the queue. We'll fire the grill.</h2>
          <p>Delivery or pickup — order in under a minute, no account needed.</p>
        </div>
        <div class="cta-band__actions">
          <a href="#/menu" class="btn btn--cream btn--lg">Order online ${icon('arrowRight', 18)}</a>
          <a href="tel:${esc(restaurant.phone.replace(/\s/g, ''))}" class="btn btn--outline-cream btn--lg">${icon('phone', 17)} Call us</a>
        </div>
      </div>
    </section>
  `);

  wireProductEvents(root);
  return null;
}

function highlightTitle(title) {
  const words = String(title || '').split(' ');
  if (words.length < 4) return esc(title);
  const idx = Math.max(0, words.length - 3);
  const before = words.slice(0, idx).join(' ');
  const after = words.slice(idx).join(' ');
  return `${esc(before)} <em>${esc(after)}</em>`;
}

/* ---------------------------------- Menu ---------------------------------- */

export function renderMenu(root, { query = {} } = {}) {
  const state = getState();
  const restaurant = state.restaurant;
  const categories = getCategories({ visibleOnly: true });
  const categoryIds = new Set(categories.map((c) => c.id));
  const products = getProducts().filter((p) => categoryIds.has(p.categoryId));
  const initialCat = categories.some((c) => c.id === query.cat) ? query.cat : 'all';

  root.innerHTML = page('menu', `
    <section class="menu-hero">
      <div class="container menu-hero__inner">
        <div>
          <p class="kicker">${icon('flame', 15)} Fresh off the grill</p>
          <h1>The menu</h1>
          <p>Kebda, sausage, hawawshi and the sides that hold it all together. All prices in EGP.</p>
        </div>
        <div class="menu-hero__aside">
          <div class="menu-hero__hours">${icon('clock', 18)}<div><strong>${restaurant.isOpen ? 'Open now' : 'Currently closed'}</strong><span>${esc(restaurant.hours)}</span></div></div>
          ${!restaurant.isOpen ? '<p class="menu-hero__closed">Browsing only — ordering is paused.</p>' : ''}
        </div>
      </div>
    </section>
    <section class="menu-page">
      <div class="container">
        <div class="menu-toolbar">
          <div class="chip-row" data-category-chips>
            <button type="button" class="chip ${initialCat === 'all' ? 'is-active' : ''}" data-cat="all">All <span>${products.length}</span></button>
            ${categories.map((cat) => {
              const count = products.filter((p) => p.categoryId === cat.id).length;
              return `<button type="button" class="chip ${initialCat === cat.id ? 'is-active' : ''}" data-cat="${esc(cat.id)}"><img class="chip-art" src="assets/img/food/${CATEGORY_ART[cat.id] || 'platter'}.svg" alt=""> ${esc(cat.name)} <span>${count}</span></button>`;
            }).join('')}
          </div>
          <label class="search-field">
            ${icon('search', 17)}
            <input type="search" placeholder="Search the menu…" data-menu-search aria-label="Search the menu">
          </label>
        </div>
        <div class="menu-result-meta">
          <span data-result-count>${products.length} items</span>
          <span class="menu-result-meta__note">${icon('check', 14)} Made fresh to order · no account needed</span>
        </div>
        <div class="product-grid" data-menu-grid></div>
      </div>
    </section>
  `);

  let activeCat = initialCat;
  let search = '';
  const grid = root.querySelector('[data-menu-grid]');
  const countEl = root.querySelector('[data-result-count]');

  const renderGrid = () => {
    const filtered = products.filter((p) => {
      const catOk = activeCat === 'all' || p.categoryId === activeCat;
      const cat = categories.find((c) => c.id === p.categoryId);
      const haystack = `${p.name} ${p.description} ${cat?.name || ''}`.toLowerCase();
      return catOk && haystack.includes(search.trim().toLowerCase());
    });
    grid.innerHTML = filtered.length
      ? filtered.map((p) => productCard(p)).join('')
      : emptyState({
        iconName: 'search',
        title: 'No dishes match that search',
        text: 'Try a different word, or clear the category filter.',
        action: '<button class="btn btn--ghost" type="button" data-clear-filters>Clear filters</button>',
      });
    countEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'item' : 'items'}`;
  };
  renderGrid();

  wireProductEvents(root);
  root.querySelector('[data-category-chips]').addEventListener('click', (event) => {
    const chip = event.target.closest('[data-cat]');
    if (!chip) return;
    activeCat = chip.dataset.cat;
    root.querySelectorAll('[data-cat]').forEach((c) => c.classList.toggle('is-active', c === chip));
    renderGrid();
  });
  let debounceTimer;
  root.querySelector('[data-menu-search]').addEventListener('input', (event) => {
    clearTimeout(debounceTimer);
    search = event.target.value;
    debounceTimer = setTimeout(renderGrid, 120);
  });
  root.addEventListener('click', (event) => {
    if (event.target.closest('[data-clear-filters]')) {
      activeCat = 'all';
      search = '';
      root.querySelector('[data-menu-search]').value = '';
      root.querySelectorAll('[data-cat]').forEach((c) => c.classList.toggle('is-active', c.dataset.cat === 'all'));
      renderGrid();
    }
  });
  return () => clearTimeout(debounceTimer);
}

/* -------------------------------- Checkout -------------------------------- */

function checkoutItemRow(item) {
  return `
    <li class="summary-item">
      <span class="summary-item__qty">${item.qty}×</span>
      <div class="summary-item__main">
        <strong>${esc(item.name)}</strong>
        ${item.options?.length ? `<span>${item.options.map((o) => esc(o.choiceName)).join(', ')}</span>` : ''}
        ${item.notes ? `<span>“${esc(item.notes)}”</span>` : ''}
      </div>
      <span class="summary-item__price">${money(item.lineTotal)}</span>
    </li>
  `;
}

export function renderCheckout(root, { query = {} } = {}) {
  const restaurant = getRestaurant();
  syncCartPrices();
  const cart = getCart();
  if (!cart.items.length) {
    root.innerHTML = page('menu', `
      <section class="simple-page">
        <div class="container">
          ${emptyState({
            iconName: 'bag',
            title: 'Your cart is empty',
            text: 'The grill is hot, but there is nothing to cook yet.',
            action: '<a class="btn btn--primary" href="#/menu">Browse the menu</a>',
          })}
        </div>
      </section>
    `);
    return null;
  }

  let orderType = query.type === 'pickup' ? 'pickup' : 'delivery';
  let appliedCoupon = null;
  let paymentMethod = 'cash';
  let submitting = false;
  const areas = restaurant.delivery.areas;
  const defaultArea = areas[0]?.name || '';

  root.innerHTML = page('menu', `
    <section class="checkout-page">
      <div class="container">
        <div class="checkout-head">
          <a href="#/menu" class="back-link">${icon('arrowLeft', 16)} Back to menu</a>
          <h1>Almost on the grill.</h1>
          <p>Guest checkout — no account needed. We only use your details for this order.</p>
        </div>
        <div class="checkout-grid">
          <form class="checkout-form" data-checkout-form novalidate>
            <section class="form-card">
              <div class="form-card__head">
                <span class="form-card__num">1</span>
                <div><h2>How would you like it?</h2><p>Delivery across west Cairo, or pick it up hot from Mohandessin.</p></div>
              </div>
              <div class="segmented segmented--two" data-order-type>
                <label class="segment ${orderType === 'delivery' ? 'is-active' : ''}">
                  <input type="radio" name="order-type" value="delivery" ${orderType === 'delivery' ? 'checked' : ''}>
                  ${icon('bike', 19)}
                  <span><strong>Delivery</strong><small>${esc(restaurant.delivery.eta)} · from ${money(Math.min(...areas.map((a) => a.fee)))}</small></span>
                </label>
                <label class="segment ${orderType === 'pickup' ? 'is-active' : ''}">
                  <input type="radio" name="order-type" value="pickup" ${orderType === 'pickup' ? 'checked' : ''}>
                  ${icon('bag', 19)}
                  <span><strong>Pickup</strong><small>Ready in 15–20 min · no fee</small></span>
                </label>
              </div>
              <div class="delivery-fields" data-delivery-fields>
                <div class="field-row">
                  <label class="field">
                    <span>Delivery area</span>
                    <select class="input" data-area-select>
                      ${areas.map((area) => `<option value="${esc(area.name)}" ${area.name === defaultArea ? 'selected' : ''}>${esc(area.name)} — ${money(area.fee)}</option>`).join('')}
                    </select>
                  </label>
                  <div class="field field--info">
                    <span>Delivery fee</span>
                    <strong data-delivery-fee>${money(areas[0]?.fee || 0)}</strong>
                    <small data-free-delivery-note></small>
                  </div>
                </div>
                <label class="field">
                  <span>Street address <em>*</em></span>
                  <input class="input" type="text" name="address" placeholder="Building, street, floor, apartment" autocomplete="street-address">
                  <small class="field-error" data-error-for="address"></small>
                </label>
              </div>
              <div class="pickup-fields" data-pickup-fields hidden>
                <div class="pickup-note">
                  <span class="pickup-note__icon">${icon('pin', 19)}</span>
                  <div><strong>Pickup from Kebda House</strong><p>${esc(restaurant.address)}</p><a href="${esc(restaurant.mapUrl)}" target="_blank" rel="noreferrer">Get directions ${icon('external', 13)}</a></div>
                </div>
              </div>
            </section>

            <section class="form-card">
              <div class="form-card__head">
                <span class="form-card__num">2</span>
                <div><h2>Your details</h2><p>So we can call you when the grill is done.</p></div>
              </div>
              <div class="field-row">
                <label class="field">
                  <span>Full name <em>*</em></span>
                  <input class="input" type="text" name="name" placeholder="e.g. Nour Hassan" autocomplete="name">
                  <small class="field-error" data-error-for="name"></small>
                </label>
                <label class="field">
                  <span>Phone number <em>*</em></span>
                  <input class="input" type="tel" name="phone" placeholder="0100 000 0000" inputmode="tel" autocomplete="tel">
                  <small class="field-error" data-error-for="phone"></small>
                </label>
              </div>
              <div class="field-row">
                <label class="field">
                  <span>Preferred time</span>
                  <select class="input" name="preferred">
                    <option value="asap">As soon as possible</option>
                    <option value="15">In 15 minutes</option>
                    <option value="30">In 30 minutes</option>
                    <option value="45">In 45 minutes</option>
                    <option value="60">In 1 hour</option>
                  </select>
                </label>
                <label class="field">
                  <span>Order note <small>(optional)</small></span>
                  <input class="input" type="text" name="notes" placeholder="e.g. no spicy sauce, extra napkins">
                </label>
              </div>
            </section>

            <section class="form-card">
              <div class="form-card__head">
                <span class="form-card__num">3</span>
                <div><h2>Payment</h2><p>Online payment in this prototype is a simulated gateway — no money moves.</p></div>
              </div>
              <div class="pay-options" data-pay-options>
                <label class="pay-option is-selected">
                  <input type="radio" name="payment" value="cash" checked>
                  <span class="pay-option__icon">${icon('cash', 20)}</span>
                  <span><strong>Cash</strong><small data-cash-label>${orderType === 'delivery' ? 'Pay the driver on delivery' : 'Pay when you pick up'}</small></span>
                  <span class="pay-option__check">${icon('check', 13)}</span>
                </label>
                <label class="pay-option">
                  <input type="radio" name="payment" value="online">
                  <span class="pay-option__icon">${icon('card', 20)}</span>
                  <span><strong>Pay online</strong><small>Demo card gateway · instant approval</small></span>
                  <span class="pay-option__check">${icon('check', 13)}</span>
                </label>
              </div>
            </section>

            <button type="submit" class="btn btn--primary btn--lg btn--block checkout-submit" data-submit-btn>
              Place order · <span data-submit-total>${money(quoteOrder({ items: cart.items, type: orderType, areaName: defaultArea }).total)}</span>
            </button>
            <p class="checkout-terms">By placing this order you agree to our demo terms. This is an interactive prototype; no real order will be prepared.</p>
          </form>

          <aside class="checkout-summary">
            <div class="summary-card">
              <div class="summary-card__head">
                <h2>Your order</h2>
                <a href="#/menu" class="link-btn link-btn--muted">Edit cart</a>
              </div>
              <ul class="summary-list" data-summary-items>
                ${cart.items.map(checkoutItemRow).join('')}
              </ul>
              <div class="coupon-box">
                <label for="coupon-input">Coupon code</label>
                <div class="coupon-row">
                  <input id="coupon-input" class="input" type="text" placeholder="Try WELCOME10" data-coupon-input autocomplete="off">
                  <button type="button" class="btn btn--dark btn--sm" data-apply-coupon>Apply</button>
                </div>
                <p class="coupon-message" data-coupon-message></p>
              </div>
              <div class="summary-totals" data-summary-totals></div>
              <div class="summary-badges">
                <span>${icon('shield', 14)} Secure demo checkout</span>
                <span>${icon('clock', 14)} Freshly made</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  `);

  const form = root.querySelector('[data-checkout-form]');
  const areaSelect = root.querySelector('[data-area-select]');
  const deliveryFields = root.querySelector('[data-delivery-fields]');
  const pickupFields = root.querySelector('[data-pickup-fields]');
  const summaryItems = root.querySelector('[data-summary-items]');
  const summaryTotals = root.querySelector('[data-summary-totals]');
  const couponInput = root.querySelector('[data-coupon-input]');
  const couponMessage = root.querySelector('[data-coupon-message]');
  const submitBtn = root.querySelector('[data-submit-btn]');
  const submitTotal = root.querySelector('[data-submit-total]');
  const cashLabel = root.querySelector('[data-cash-label]');
  const deliveryFeeEl = root.querySelector('[data-delivery-fee]');
  const freeNoteEl = root.querySelector('[data-free-delivery-note]');

  const currentCart = () => getCart();

  function quote() {
    const current = currentCart();
    return quoteOrder({
      items: current.items,
      type: orderType,
      areaName: areaSelect.value,
      couponCode: appliedCoupon?.code,
    });
  }

  function renderSummary() {
    const current = currentCart();
    summaryItems.innerHTML = current.items.map(checkoutItemRow).join('');
    const q = quote();
    summaryTotals.innerHTML = `
      <div><span>Subtotal</span><strong>${money(q.subtotal)}</strong></div>
      ${q.discount ? `<div class="summary-totals__discount"><span>Discount · ${esc(q.discount.code)}</span><strong>−${money(q.discount.amount)}</strong></div>` : ''}
      <div><span>${orderType === 'delivery' ? 'Delivery' : 'Pickup'}</span><strong>${q.deliveryFee ? money(q.deliveryFee) : 'Free'}</strong></div>
      ${q.tax ? `<div><span>Tax</span><strong>${money(q.tax)}</strong></div>` : ''}
      <div class="summary-totals__grand"><span>Total</span><strong>${money(q.total)}</strong></div>
      ${orderType === 'delivery' ? `<p class="summary-totals__note">${q.minOrderMet ? `Delivery minimum met.` : `Add ${money(q.minOrder - q.subtotal)} more to reach the ${money(q.minOrder)} delivery minimum.`}</p>` : ''}
    `;
    submitTotal.textContent = money(q.total);
    const unavailable = !restaurant.isOpen || !q.minOrderMet;
    submitBtn.disabled = unavailable || submitting;
    submitBtn.title = !restaurant.isOpen ? 'Restaurant is closed' : !q.minOrderMet ? 'Delivery minimum not met' : '';
    deliveryFeeEl.textContent = orderType === 'delivery' ? (q.deliveryFee ? money(q.deliveryFee) : 'Free') : '—';
    freeNoteEl.textContent = orderType === 'delivery' && restaurant.delivery.freeOver
      ? `Free over ${money(restaurant.delivery.freeOver)}`
      : '';
    if (appliedCoupon) {
      if (!q.discount) {
        appliedCoupon = null;
        couponInput.value = '';
        couponMessage.className = 'coupon-message coupon-message--error';
        couponMessage.textContent = 'That coupon no longer applies to this cart.';
      } else {
        couponMessage.className = 'coupon-message coupon-message--ok';
        couponMessage.innerHTML = `${icon('checkCircle', 13)} <span>${esc(appliedCoupon.code)} applied — saving ${money(q.discount.amount)}</span> <button type="button" class="link-btn" data-remove-coupon>Remove</button>`;
      }
    }
    cashLabel.textContent = orderType === 'delivery' ? 'Pay the driver on delivery' : 'Pay when you pick up';
  }

  function setOrderType(next) {
    orderType = next;
    root.querySelectorAll('[data-order-type] .segment').forEach((seg) => {
      const input = seg.querySelector('input');
      seg.classList.toggle('is-active', input.value === next);
    });
    deliveryFields.hidden = next !== 'delivery';
    pickupFields.hidden = next === 'delivery';
    renderSummary();
  }

  root.querySelector('[data-order-type]').addEventListener('change', (event) => {
    if (event.target.name === 'order-type') setOrderType(event.target.value);
  });
  areaSelect.addEventListener('change', renderSummary);
  root.querySelector('[data-pay-options]').addEventListener('change', (event) => {
    if (event.target.name !== 'payment') return;
    paymentMethod = event.target.value;
    root.querySelectorAll('.pay-option').forEach((el) => {
      el.classList.toggle('is-selected', el.querySelector('input').checked);
    });
  });
  root.querySelector('[data-apply-coupon]').addEventListener('click', () => {
    const q = quoteOrder({ items: currentCart().items, type: orderType, areaName: areaSelect.value });
    const result = validateCoupon(couponInput.value, q.subtotal);
    if (!result.ok) {
      appliedCoupon = null;
      couponMessage.className = 'coupon-message coupon-message--error';
      couponMessage.textContent = result.message;
      renderSummary();
      return;
    }
    appliedCoupon = { code: result.coupon.code };
    couponMessage.className = 'coupon-message coupon-message--ok';
    couponInput.value = result.coupon.code;
    renderSummary();
    toast(`${result.coupon.code} applied — you saved ${money(result.amount)}`, { type: 'success' });
  });
  couponInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      root.querySelector('[data-apply-coupon]').click();
    }
  });
  root.addEventListener('click', (event) => {
    if (event.target.closest('[data-remove-coupon]')) {
      appliedCoupon = null;
      couponInput.value = '';
      couponMessage.textContent = '';
      couponMessage.className = 'coupon-message';
      renderSummary();
    }
  });
  form.addEventListener('input', (event) => {
    const field = event.target.closest('.field');
    if (field) {
      field.classList.remove('has-error');
      const error = field.querySelector('.field-error');
      if (error) error.textContent = '';
    }
  });

  const setError = (name, message) => {
    const input = form.querySelector(`[name="${name}"]`);
    if (!input) return;
    const field = input.closest('.field');
    field?.classList.add('has-error');
    const error = field?.querySelector('.field-error');
    if (error) error.textContent = message;
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (submitting) return;
    root.querySelectorAll('.field').forEach((field) => field.classList.remove('has-error'));
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const phone = normPhone(data.get('phone'));
    const address = String(data.get('address') || '').trim();
    const notes = String(data.get('notes') || '').trim();
    const preferredValue = String(data.get('preferred') || 'asap');
    let valid = true;
    if (name.length < 2) { setError('name', 'Please enter your name.'); valid = false; }
    if (phone.length < 10 || phone.length > 15) { setError('phone', 'Enter a valid phone number.'); valid = false; }
    if (orderType === 'delivery' && address.length < 6) { setError('address', 'Please enter a full delivery address.'); valid = false; }
    if (!valid) {
      form.querySelector('.has-error input')?.focus();
      return;
    }
    if (!getRestaurant().isOpen) {
      toast('The kitchen is currently closed.', { type: 'error' });
      return;
    }
    syncCartPrices();
    const unavailable = currentCart().items.find((item) => {
      const product = getState().products.find((p) => p.id === item.productId);
      return !product || product.archived || !product.available;
    });
    if (unavailable) {
      toast(`${unavailable.name} is no longer available. Please remove it from your cart.`, { type: 'error' });
      return;
    }
    const q = quote();
    if (!q.minOrderMet) {
      toast(`Delivery minimum is ${money(q.minOrder)}.`, { type: 'error' });
      return;
    }
    submitting = true;
    const original = submitBtn.innerHTML;
    const current = currentCart();
    const place = () => {
      if (!document.body.contains(form)) return;
      const order = createOrder({
        source: 'website',
        type: orderType,
        items: current.items,
        customer: { name, phone, address, area: areaSelect.value, notes },
        couponCode: appliedCoupon?.code,
        paymentMethod,
        paymentStatus: paymentMethod === 'online' ? 'paid' : 'pending',
        preferredTime: preferredValue === 'asap' ? 'ASAP' : `${preferredValue} minutes`,
      });
      clearCart();
      try {
        localStorage.setItem(KEY_ORDER, order.id);
      } catch {
        /* ignore */
      }
      if (paymentMethod === 'online') {
        toast('Demo payment approved — order confirmed.', { type: 'success' });
      }
      location.hash = `#/confirmation/${order.id}`;
    };
    if (paymentMethod === 'online') {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="btn-spinner"></span> Processing demo payment…';
      setTimeout(place, 900);
    } else {
      place();
    }
  });

  const onChange = () => {
    if (submitting) return;
    if (!currentCart().items.length) {
      location.hash = '#/menu';
      return;
    }
    renderSummary();
  };
  document.addEventListener('cart:change', onChange);

  setOrderType(orderType);
  renderSummary();
  return () => document.removeEventListener('cart:change', onChange);
}

/* ------------------------------- Confirmation ------------------------------ */

function orderProgress(order) {
  const isDelivery = order.type === 'delivery';
  const steps = [
    { key: 'new', label: 'Received' },
    { key: 'accepted', label: 'Confirmed' },
    { key: 'preparing', label: 'On the grill' },
    { key: 'ready', label: isDelivery ? 'Packed' : 'Ready' },
    ...(isDelivery ? [{ key: 'out_for_delivery', label: 'On the way' }] : []),
    { key: 'completed', label: 'Completed' },
  ];
  const currentStep = STATUS[order.status]?.step ?? 0;
  return `
    <div class="order-progress">
      ${steps.map((step, i) => {
        const meta = STATUS[step.key];
        const isDone = meta.step < currentStep || order.status === 'completed';
        const isCurrent = meta.step === currentStep && order.status !== 'completed';
        return `
          <div class="order-progress__step ${isDone ? 'is-done' : ''} ${isCurrent ? 'is-current' : ''}">
            <span class="order-progress__dot">${isDone ? icon('check', 12) : `<span>${i + 1}</span>`}</span>
            <span class="order-progress__label">${step.label}</span>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function orderStatusCard(order, { confirmation = false } = {}) {
  if (!order) return '';
  const restaurant = getRestaurant();
  const meta = STATUS[order.status];
  const cancelled = order.status === 'cancelled';
  const isDelivery = order.type === 'delivery';
  const eta = isDelivery ? restaurant.delivery.eta : '15–20 minutes';
  const created = new Date(order.createdAt);
  const lastUpdate = order.statusHistory[order.statusHistory.length - 1];
  return `
    ${confirmation ? `
      <div class="confirmation-head">
        <span class="success-check">${icon('check', 34)}</span>
        <p class="kicker">Order received</p>
        <h1>Shukran, ${esc(order.customer.name.split(' ')[0] || 'friend')}!</h1>
        <p>Your order <strong>${esc(order.number)}</strong> is with the kitchen. We'll start grilling right away.</p>
        <div class="confirmation-meta">
          <div><span>Order</span><strong>${esc(order.number)}</strong></div>
          <div><span>${isDelivery ? 'Delivery ETA' : 'Pickup in'}</span><strong>${eta}</strong></div>
          <div><span>Total</span><strong>${money(order.total)}</strong></div>
          <div><span>Payment</span><strong>${esc(PAYMENT_METHODS[order.payment.method]?.label || order.payment.method)}</strong></div>
        </div>
        <div class="confirmation-actions">
          <a class="btn btn--primary" href="#/track?order=${encodeURIComponent(order.number)}">Track this order ${icon('arrowRight', 16)}</a>
          <a class="btn btn--ghost" href="#/menu">Back to menu</a>
        </div>
      </div>
    ` : ''}
    <div class="track-card ${cancelled ? 'track-card--cancelled' : ''}">
      <div class="track-card__head">
        <div>
          <span class="track-card__eyebrow">Order ${esc(order.number)}</span>
          <h2>${confirmation ? 'Order details' : (cancelled ? 'This order was cancelled' : STATUS[order.status].customer)}</h2>
          <p>${cancelled
            ? `Cancelled ${timeAgo(lastUpdate?.at)}${order.cancelReason ? ` — ${esc(order.cancelReason)}` : ''}`
            : `Placed ${fmtDateTime(order.createdAt)} · last update ${timeAgo(lastUpdate?.at)}`}</p>
        </div>
        <div class="track-card__badges">
          ${statusBadge(order.status)}
          ${paymentBadge(order.payment.status)}
        </div>
      </div>
      ${!cancelled ? `
        ${orderProgress(order)}
        <div class="track-card__eta">
          ${icon('clock', 17)}
          <span>${order.status === 'ready' ? (isDelivery ? 'Packed and waiting for the driver.' : 'Ready for pickup at Kebda House.') : order.status === 'out_for_delivery' ? `On the way — arriving within ${eta}.` : order.status === 'completed' ? 'Completed — we hope you enjoyed it.' : `Estimated ${isDelivery ? 'delivery' : 'pickup'}: ${eta}`}</span>
        </div>
      ` : ''}
      <div class="track-card__grid">
        <div class="track-block">
          <h3>${icon('bag', 16)} Your items</h3>
          <ul class="track-items">
            ${order.items.map((item) => `
              <li>
                <span class="track-items__qty">${item.qty}×</span>
                <div><strong>${esc(item.name)}</strong>${item.options?.length ? `<span>${item.options.map((o) => esc(o.choiceName)).join(', ')}</span>` : ''}${item.notes ? `<span>“${esc(item.notes)}”</span>` : ''}</div>
                <span>${money(item.lineTotal)}</span>
              </li>
            `).join('')}
          </ul>
          <div class="track-totals">
            <div><span>Subtotal</span><span>${money(order.subtotal)}</span></div>
            ${order.discount ? `<div><span>Discount (${esc(order.discount.code)})</span><span>−${money(order.discount.amount)}</span></div>` : ''}
            ${order.deliveryFee ? `<div><span>Delivery</span><span>${money(order.deliveryFee)}</span></div>` : ''}
            ${order.tax ? `<div><span>Tax</span><span>${money(order.tax)}</span></div>` : ''}
            <div class="track-totals__grand"><span>Total</span><span>${money(order.total)}</span></div>
          </div>
        </div>
        <div class="track-block">
          <h3>${isDelivery ? icon('bike', 16) : icon('bag', 16)} ${isDelivery ? 'Delivery details' : 'Pickup details'}</h3>
          <div class="track-customer">
            <p><strong>${esc(order.customer.name)}</strong></p>
            <p>${esc(order.customer.phone)}</p>
            ${isDelivery ? `<p>${esc(order.customer.address)}${order.customer.area ? `, ${esc(order.customer.area)}` : ''}</p>` : `<p>${esc(restaurant.address)}</p>`}
            ${order.customer.notes ? `<p class="track-customer__note">Note: ${esc(order.customer.notes)}</p>` : ''}
          </div>
          <div class="track-contact">
            <a class="btn btn--ghost btn--sm" href="tel:${esc(restaurant.phone.replace(/\s/g, ''))}">${icon('phone', 15)} Call restaurant</a>
            <a class="btn btn--ghost btn--sm" href="${whatsappLink(restaurant.whatsapp, `Hi, I'm asking about order ${order.number}`)}" target="_blank" rel="noreferrer">${icon('message', 15)} WhatsApp</a>
          </div>
          <button type="button" class="link-btn link-btn--muted" data-print-order="${esc(order.id)}">${icon('printer', 14)} Print receipt</button>
        </div>
      </div>
    </div>
  `;
}

export function renderConfirmation(root, { params } = {}) {
  const order = getOrder(params.id);
  if (!order) {
    location.hash = '#/track';
    return null;
  }
  root.innerHTML = page('track', `
    <section class="confirmation-page">
      <div class="container container--narrow">
        ${orderStatusCard(order, { confirmation: true })}
        <div class="confirmation-next">
          <div>${icon('bell', 18)}<div><strong>What happens next?</strong><p>Our team confirms the order, the kitchen starts grilling, and you can refresh the tracking page any time for a live status.</p></div></div>
          <div>${icon('receipt', 18)}<div><strong>Keep your order number</strong><p>${esc(order.number)} — save it or use your phone number on the <a href="#/track">tracking page</a>.</p></div></div>
        </div>
      </div>
    </section>
  `);
  root.addEventListener('click', (event) => {
    const print = event.target.closest('[data-print-order]');
    if (print) {
      const target = getOrder(print.dataset.printOrder);
      if (target) printReceipt(target);
    }
  });
  return null;
}

/* --------------------------------- Track ---------------------------------- */

function lastOrderFromStorage() {
  try {
    const id = localStorage.getItem(KEY_ORDER);
    return id ? getOrder(id) : null;
  } catch {
    return null;
  }
}

export function renderTrack(root, { query = {} } = {}) {
  const restaurant = getRestaurant();
  const last = lastOrderFromStorage();
  let currentOrder = query.order ? (getOrderByNumberSafe(query.order) || getOrderSafe(query.order)) : null;
  let matches = [];
  if (query.order && !currentOrder) {
    const phone = normPhone(query.order);
    if (phone.length >= 10) {
      matches = getState().orders
        .filter((o) => o.customer.phone === phone)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
  }

  root.innerHTML = page('track', `
    <section class="track-page">
      <div class="container container--narrow">
        <div class="track-hero">
          <p class="kicker">${icon('clock', 15)} Live order updates</p>
          <h1>Where's my order?</h1>
          <p>Enter your order number or the phone number you ordered with. No account needed.</p>
          <form class="track-search" data-track-form>
            <label class="search-field search-field--lg">
              ${icon('search', 19)}
              <input type="search" name="q" placeholder="KB-1031 or 0100 000 0000" value="${esc(query.order || '')}" aria-label="Order number or phone number">
            </label>
            <button type="submit" class="btn btn--primary">Track order ${icon('arrowRight', 16)}</button>
          </form>
          ${last && !currentOrder ? `
            <button type="button" class="track-last" data-track-last="${esc(last.number)}">
              ${icon('receipt', 15)} Track your last order <strong>${esc(last.number)}</strong>
            </button>
          ` : ''}
        </div>
        <div data-track-result>
          ${currentOrder ? orderStatusCard(currentOrder) : ''}
          ${!currentOrder && query.order && !matches.length ? emptyState({
            iconName: 'search',
            title: 'No order found',
            text: `We couldn't find an order for “${query.order}”. Check the number or call us on ${restaurant.phone}.`,
            action: `<a class="btn btn--ghost" href="${whatsappLink(restaurant.whatsapp, 'Hi, I need help finding my order')}" target="_blank" rel="noreferrer">${icon('message', 15)} Message us</a>`,
          }) : ''}
          ${matches.length ? `
            <div class="track-matches">
              <h2>${matches.length} order${matches.length === 1 ? '' : 's'} found</h2>
              ${matches.map((o) => `
                <a class="track-match" href="#/track?order=${encodeURIComponent(o.number)}">
                  <div><strong>${esc(o.number)}</strong><span>${fmtDateTime(o.createdAt)}</span></div>
                  <div class="track-match__right">${statusBadge(o.status)}<span>${money(o.total)}</span>${icon('chevronRight', 16)}</div>
                </a>
              `).join('')}
            </div>
          ` : ''}
          ${!query.order && !last ? `
            <div class="track-help">
              <div>${icon('receipt', 20)}<div><strong>Your order number</strong><p>It looks like KB-1031 and is shown on your confirmation screen and receipt.</p></div></div>
              <div>${icon('phone', 20)}<div><strong>Ordered by phone?</strong><p>Use the same phone number you gave us at checkout.</p></div></div>
              <div>${icon('message', 20)}<div><strong>Still stuck?</strong><p><a href="${whatsappLink(restaurant.whatsapp, 'Hi, I need help with my order')}" target="_blank" rel="noreferrer">WhatsApp us</a> or call ${esc(restaurant.phone)}.</p></div></div>
            </div>
          ` : ''}
        </div>
      </div>
    </section>
  `);

  let unsubscribe = null;
  let renderedStatus = currentOrder?.status || null;
  let renderedPayment = currentOrder?.payment.status || null;
  const result = root.querySelector('[data-track-result]');

  if (currentOrder) {
    unsubscribe = subscribeTrack(currentOrder.id, (fresh) => {
      if (!fresh) return;
      if (fresh.status !== renderedStatus || fresh.payment.status !== renderedPayment) {
        const previous = renderedStatus;
        renderedStatus = fresh.status;
        renderedPayment = fresh.payment.status;
        result.innerHTML = orderStatusCard(fresh);
        if (previous !== fresh.status) {
          toast(`Order ${fresh.number}: ${STATUS[fresh.status]?.label || fresh.status}`, { type: 'info', title: 'Order update' });
        }
      }
    });
  }

  root.querySelector('[data-track-form]').addEventListener('submit', (event) => {
    event.preventDefault();
    const value = String(new FormData(event.target).get('q') || '').trim();
    if (!value) return;
    location.hash = `#/track?order=${encodeURIComponent(value)}`;
  });
  root.addEventListener('click', (event) => {
    const lastBtn = event.target.closest('[data-track-last]');
    if (lastBtn) location.hash = `#/track?order=${encodeURIComponent(lastBtn.dataset.trackLast)}`;
    const print = event.target.closest('[data-print-order]');
    if (print) {
      const target = getOrder(print.dataset.printOrder);
      if (target) printReceipt(target);
    }
  });

  return () => unsubscribe?.();
}

function getOrderByNumberSafe(value) {
  const state = getState();
  return state.orders.find((o) => o.number.toLowerCase() === String(value).trim().toLowerCase()) || null;
}

function getOrderSafe(value) {
  const state = getState();
  return state.orders.find((o) => o.id === value) || null;
}

function subscribeTrack(orderId, cb) {
  return subscribe((meta) => {
    if (!meta) return;
    if (!['sync', 'order.status', 'order.cancelled', 'order.paid', 'order.refunded', 'order.customer_updated'].includes(meta.type)) return;
    cb(getOrder(orderId));
  });
}
