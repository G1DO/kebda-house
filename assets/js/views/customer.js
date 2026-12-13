import { customerHeader, customerFooter } from '../layout.js';
import { icon } from '../icons.js';
import { productCard, wireProductEvents, starRating } from '../components.js';
import {
  getState, getProducts, getCategories, getRestaurant, createOrder, quoteOrder,
  validateCoupon, getOrder, subscribe, getActiveOffers, completeOnlinePayment,
} from '../store.js';
import { getCart, clearCart, syncCartPrices } from '../cart.js';
import { STATUS, PAYMENT_METHODS, PAYMENT_STATUS, CATEGORY_ART } from '../data.js';
import {
  toast, printReceipt, statusBadge, paymentBadge, emptyState, whatsappLink, openModal, optionsSummary,
} from '../ui.js';
import {
  esc, money, fmtDateTime, normPhone, timeAgo,
} from '../utils.js';
import {
  pickText, tt, isArabic, itemText, labelOf, customerNameText, orderAddressText, customerNoteText, preferredTimeStatusText,
} from '../i18n.js';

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
  const categories = getCategories({ visibleOnly: true });
  const visibleCategoryIds = new Set(categories.map((c) => c.id));
  const products = getProducts().filter((p) => p.available && !p.hidden && visibleCategoryIds.has(p.categoryId));
  const featured = products.filter((p) => p.featured || p.bestSeller).slice(0, 4);
  const bestSeller = products.find((p) => p.id === 'kebda-classic') || products[0];
  const lastOrder = localStorage.getItem(KEY_ORDER);
  const last = lastOrder ? getOrder(lastOrder) : null;
  const activeOrder = last && !['completed', 'cancelled'].includes(last.status) ? last : null;
  const offers = getActiveOffers();
  const eta = pickText(restaurant.delivery, 'eta');

  root.innerHTML = page('home', `
    <section class="hero">
      <div class="container hero__grid">
        <div class="hero__copy">
          <p class="kicker">${icon('flame', 15)} ${esc(pickText(restaurant, 'heroKicker') || tt('Cairo, since 1998', 'القاهرة، منذ 1998'))}</p>
          <h1>${highlightTitle(pickText(restaurant, 'heroTitle'))}</h1>
          <p class="hero__sub">${esc(pickText(restaurant, 'heroSub'))}</p>
          <div class="hero__cta">
            <a href="#/menu" class="btn btn--primary btn--lg">${tt('Order now', 'اطلب الآن')} ${icon('arrowRight', 18)}</a>
            <a href="#/track" class="btn btn--ghost btn--lg">${icon('receipt', 17)} ${tt('Track an order', 'تتبع طلب')}</a>
          </div>
          <div class="hero__proof">
            <div class="hero__rating">
              ${starRating(5)}
              <strong>4.9</strong>
              <span>· ${tt('2,300+ reviews', 'أكثر من 2,300 تقييم')}</span>
            </div>
            <div class="hero__proof-divider"></div>
            <div class="hero__delivery">${icon('bike', 18)} <span>${tt('Delivery in', 'التوصيل في')} <strong>${esc(eta)}</strong></span></div>
          </div>
          ${activeOrder ? `
            <a class="active-order-strip" href="#/track?order=${encodeURIComponent(activeOrder.number)}">
              <span class="active-order-strip__pulse"></span>
              <span>${tt('Order', 'الطلب')} ${esc(activeOrder.number)} ${tt('is', 'حالته')} <strong>${esc(labelOf(STATUS[activeOrder.status]).toLowerCase())}</strong></span>
              <span class="active-order-strip__link">${tt('Track it', 'تتبعه')} ${icon('arrowRight', 14)}</span>
            </a>
          ` : ''}
        </div>
        <div class="hero__visual">
          <div class="hero__halo"></div>
          <div class="hero__sunburst"></div>
          <img class="hero__dish" src="assets/img/food/kebda.svg" alt="${tt('Kebda sandwich with tahini and pickles', 'ساندوتش كبدة بالطحينة والمخلل')}">
          <span class="hero-sticker hero-sticker--since"><span>${tt('Since', 'منذ')}</span><strong>1998</strong><span>${tt('Cairo', 'القاهرة')}</span></span>
          ${restaurant.delivery.freeOver ? `
            <span class="hero-sticker hero-sticker--free">${icon('bike', 15)}<span>${tt('Free delivery', 'توصيل مجاني')}<br><strong>${tt('over', 'فوق')} ${money(restaurant.delivery.freeOver)}</strong></span></span>
          ` : ''}
          <div class="hero-card">
            <div class="hero-card__art"><img src="${esc(bestSeller?.image || 'assets/img/food/kebda.svg')}" alt=""></div>
            <div>
              <span class="hero-card__eyebrow">${icon('flame', 12)} ${tt('Most ordered', 'الأكثر طلبًا')}</span>
              <strong>${esc(bestSeller ? pickText(bestSeller, 'name') : tt('Classic Kebda', 'كبدة كلاسيك'))}</strong>
              <span class="hero-card__price">${money(bestSeller?.price || 85)} <small>· ${tt('baladi bread', 'عيش بلدي')}</small></span>
            </div>
            <a href="#/menu" class="hero-card__plus" aria-label="${tt('Order the classic', 'اطلب الكلاسيك')}">${icon('plus', 17)}</a>
          </div>
          <span class="hero-sticker hero-sticker--halal">${icon('shield', 14)} ${tt('100% halal', 'حلال 100%')}</span>
        </div>
      </div>
      <div class="container hero__ticker">
        <div class="ticker-track">
          <span>${icon('flame', 15)} ${tt('Grilled to order', 'يُشوى عند الطلب')}</span><span>•</span>
          <span>${icon('book', 15)} ${tt('Fresh baladi bread', 'عيش بلدي طازج')}</span><span>•</span>
          <span>${icon('clock', 15)} ${tt('20-minute kitchen', 'مطبخ في 20 دقيقة')}</span><span>•</span>
          <span>${icon('bike', 15)} ${tt('Delivery & pickup', 'توصيل واستلام')}</span><span>•</span>
          <span>${icon('shield', 15)} ${tt('100% halal', 'حلال 100%')}</span><span>•</span>
          <span>${icon('flame', 15)} ${tt('Grilled to order', 'يُشوى عند الطلب')}</span><span>•</span>
          <span>${icon('book', 15)} ${tt('Fresh baladi bread', 'عيش بلدي طازج')}</span><span>•</span>
          <span>${icon('clock', 15)} ${tt('20-minute kitchen', 'مطبخ في 20 دقيقة')}</span><span>•</span>
          <span>${icon('bike', 15)} ${tt('Delivery & pickup', 'توصيل واستلام')}</span><span>•</span>
        </div>
      </div>
    </section>

    ${offers.length ? `
      <section class="section offers-section" id="offers">
        <div class="container">
          <div class="section-head">
            <div>
              <p class="kicker">${icon('tag', 14)} ${tt('Website-only offers', 'عروض الموقع فقط')}</p>
              <h2>${tt('A little extra with your order.', 'حاجة زيادة مع طلبك.')}</h2>
            </div>
            <span class="badge badge--soft badge--amber">${tt('Not valid in-store', 'غير صالحة داخل المطعم')}</span>
          </div>
          <div class="offer-grid">
            ${offers.map((coupon) => `
              <article class="offer-card">
                <div class="offer-card__top">
                  <span class="offer-card__badge">${icon('tag', 14)} ${coupon.type === 'percent' ? `${coupon.value}%` : money(coupon.value)}</span>
                  <span class="offer-card__code">${esc(coupon.code)}</span>
                </div>
                <h3>${esc(pickText(coupon, 'title') || pickText(coupon, 'description'))}</h3>
                <p>${esc(pickText(coupon, 'description'))}</p>
                <div class="offer-card__foot">
                  <small>${tt('Min order', 'الحد الأدنى')} ${money(coupon.minOrder)}</small>
                  <button type="button" class="btn btn--ghost btn--sm" data-use-offer="${esc(coupon.code)}">${tt('Use this offer', 'استخدم العرض')} ${icon('arrowRight', 14)}</button>
                </div>
              </article>
            `).join('')}
          </div>
          <p class="table-note">${icon('info', 14)} ${tt('Enter the code at checkout. Website offers and coupons do not apply to POS or in-person orders.', 'أدخل الكود عند إتمام الطلب. عروض الموقع والكوبونات لا تنطبق على الكاشير أو الطلبات داخل المطعم.')}</p>
        </div>
      </section>
    ` : ''}

    <section class="section section--favourites">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="kicker">${tt('House favourites', 'مفضلات البيت')}</p>
            <h2>${tt('The classics people come back for', 'الكلاسيكيات اللي الناس بترجع لها')}</h2>
          </div>
          <a href="#/menu" class="link-arrow">${tt('See the full menu', 'شوف المنيو كامل')} ${icon('arrowRight', 16)}</a>
        </div>
        <div class="product-grid product-grid--four">
          ${featured.map((p) => productCard(p)).join('')}
        </div>
      </div>
    </section>

    <section class="ritual">
      <div class="container ritual__grid">
        <div class="ritual__intro">
          <p class="kicker">${tt('The Kebda House ritual', 'طقس بيت الكبدة')}</p>
          <h2>${tt('Picked, grilled, wrapped. No shortcuts.', 'بنختار، بنشوي، بنلف. بدون اختصارات.')}</h2>
          <p>${tt('We cook in small batches through the day — liver on the flat-top, sausage over the flame, hawawshi pressed until the crust crackles. It reaches you hot or it doesn\'t leave the kitchen.', 'بنطبخ على دفعات صغيرة طول اليوم — كبدة على الصاج، سجق على النار، وهواوشي مضغوط لحد ما القشرة تطلع مقرمشة. يوصلك سخن أو مش بيخرج من المطبخ.')}</p>
          <a href="#/menu" class="btn btn--ghost">${tt('Browse the menu', 'تصفح المنيو')} ${icon('arrowRight', 16)}</a>
        </div>
        <ol class="ritual__steps">
          <li><span class="ritual__num">01</span><div><strong>${tt('Choose your heat', 'اختر درجة الحرارة')}</strong><p>${tt('Classic, spicy, or loaded with cheese. Every sandwich is built your way.', 'كلاسيك، حار، أو بالجبنة. كل ساندوتش بيتعمل على مزاجك.')}</p></div><span class="ritual__icon">${icon('utensils', 24)}</span></li>
          <li><span class="ritual__num">02</span><div><strong>${tt('We fire the grill', 'بنولع الشواية')}</strong><p>${tt('Cooked fresh when your order lands — never sitting under a lamp.', 'بيتطبخ طازج لما طلبك يوصل — مش بيقعد تحت لمبة.')}</p></div><span class="ritual__icon">${icon('flame', 24)}</span></li>
          <li><span class="ritual__num">03</span><div><strong>${tt('Hot at your door', 'سخن على بابك')}</strong><p>${tt('Delivery across west Cairo, or pick it up yourself in Mohandessin.', 'توصيل في غرب القاهرة، أو استلمه بنفسك من المهندسين.')}</p></div><span class="ritual__icon">${icon('bike', 24)}</span></li>
        </ol>
      </div>
    </section>

    <section class="section category-section">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="kicker">${tt('Find your craving', 'لاقي اللي نفسك فيه')}</p>
            <h2>${tt('What are you in the mood for?', 'نفسك في إيه النهاردة؟')}</h2>
          </div>
        </div>
        <div class="category-grid">
          ${categories.map((cat, i) => `
            <a class="category-tile category-tile--${(i % 3) + 1}" href="#/menu?cat=${encodeURIComponent(cat.id)}">
              <span class="category-tile__emoji category-tile__emoji--art"><img src="assets/img/food/${CATEGORY_ART[cat.id] || 'platter'}.svg" alt=""></span>
              <span class="category-tile__copy">
                <strong>${esc(pickText(cat, 'name'))}</strong>
                <small>${esc(pickText(cat, 'description'))}</small>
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
            <img src="assets/img/food/sausage.svg" alt="${tt('Grilled sausage sandwich illustration', 'رسم ساندوتش سجق مشوي')}">
          </div>
          <div class="story__badge">
            <strong>26</strong>
            <span>${tt('years on the same corner', 'سنة على نفس الناصية')}</span>
          </div>
          <span class="story__scribble">${tt('min el balad', 'من البلد')}</span>
        </div>
        <div class="story__copy">
          <p class="kicker">${tt('Our story', 'حكايتنا')}</p>
          <h2>${tt('Street food manners, restaurant standards.', 'أصول الشارع، بمعايير مطعم.')}</h2>
          <p>${tt('Kebda House started as a six-seat counter in Mohandessin in 1998. Same corner, same family, same insistence on bread that arrives warm and liver that never tastes like it waited.', 'بيت الكبدة بدأ كبار بست كراسي في المهندسين سنة 1998. نفس الناصية، نفس العيلة، ونفس الإصرار على عيش يوصل سخن وكبدة عمرها ما طعمها طعم اللي استنى.')}</p>
          <p>${tt('Today we still cook the way baba taught us — cumin, garlic, green chili, and a clean grill — just with a website that actually works at 1 a.m.', 'لغاية النهاردة بنطبخ زي ما بابا علمنا — كمون وثوم وفلفل أخضر وشواية نضيفة — بس بموقع بيشتغل فعلًا الساعة 1 بالليل.')}</p>
          <div class="story__facts">
            <div><strong>26</strong><span>${tt('years of practice', 'سنة خبرة')}</span></div>
            <div><strong>100%</strong><span>${tt('fresh, never frozen', 'طازج، مش مجمد')}</span></div>
            <div><strong>1</strong><span>${tt('family recipe', 'وصفة العيلة')}</span></div>
          </div>
          <a href="#/menu" class="link-arrow">${tt('Taste the original', 'دوق الأصل')} ${icon('arrowRight', 16)}</a>
        </div>
      </div>
    </section>

    <section class="section reviews-section">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="kicker">${tt('Word on the street', 'كلام الناس')}</p>
            <h2>${tt('“This is my Friday order.”', '«ده طلب الجمعة بتاعي.»')}</h2>
          </div>
          <span class="reviews-score">${starRating(5)} <strong>4.9</strong> · ${tt('2,300+ reviews', 'أكثر من 2,300 تقييم')}</span>
        </div>
        <div class="review-grid">
          <figure class="review-card">
            <div class="review-card__stars">${starRating(5)}</div>
            <blockquote>${tt('“The spicy kebda is not a joke. Warm bread, crunchy pickles, and the tahini actually tastes like tahini. My Friday order is sorted.”', '«الكبدة الحارة مش هزار. عيش سخن، مخلل مقرمش، والطحينة طعمها طحينة فعلًا. طلب الجمعة اتحل.»')}</blockquote>
            <figcaption><span class="avatar avatar--brick">NH</span><div><strong>${tt('Nour Hassan', 'نور حسن')}</strong><span>${tt('Mohandessin · regular since 2019', 'المهندسين · من 2019')}</span></div></figcaption>
          </figure>
          <figure class="review-card review-card--accent">
            <div class="review-card__stars">${starRating(5)}</div>
            <blockquote>${tt('“Ordered for the office at 11 p.m. Arrived hot, everything labelled, nothing missing. That never happens.”', '«طلبت للشغل 11 بالليل. وصل سخن، كل حاجة متسمية، مفيش حاجة ناقصة. ده عمره ما بيحصل.»')}</blockquote>
            <figcaption><span class="avatar avatar--amber">OF</span><div><strong>${tt('Omar Farouk', 'عمر فاروق')}</strong><span>${tt('Dokki · office order', 'الدقي · طلب شغل')}</span></div></figcaption>
          </figure>
          <figure class="review-card">
            <div class="review-card__stars">${starRating(4)}</div>
            <blockquote>${tt('“Hawawshi crust is the star. I ask for extra spicy and they actually listen. Pickup is always ready on time.”', '«قشرة الهواوشي هي النجم. بطلب حار زيادة وبيسمعوا الكلام. الاستلام دايمًا جاهز في الوقت.»')}</blockquote>
            <figcaption><span class="avatar avatar--green">SI</span><div><strong>${tt('Salma Ibrahim', 'سلمى إبراهيم')}</strong><span>${tt('Zamalek · pickup regular', 'الزمالك · استلام دايم')}</span></div></figcaption>
          </figure>
        </div>
      </div>
    </section>

    <section class="visit" id="visit">
      <div class="container visit__grid">
        <div class="visit__copy">
          <p class="kicker">${tt('Come sit with us', 'تعالى اقعد معانا')}</p>
          <h2>${tt('Find the corner.', 'لاقي الناصية.')}</h2>
          <p class="visit__lede">${tt('A short walk from Gameat El Dowal, look for the red awning and the smell of cumin.', 'على بعد مشوار قصير من جامعة الدول، دور على المظلة الحمرا وريحة الكمون.')}</p>
          <div class="visit__details">
            <div><span class="visit__icon">${icon('pin', 19)}</span><div><strong>${tt('Address', 'العنوان')}</strong><p>${esc(pickText(restaurant, 'address'))}</p><a href="${esc(restaurant.mapUrl)}" target="_blank" rel="noreferrer">${tt('Open in Maps', 'افتح في الخرائط')} ${icon('external', 13)}</a></div></div>
            <div><span class="visit__icon">${icon('clock', 19)}</span><div><strong>${tt('Hours', 'المواعيد')}</strong><p>${esc(pickText(restaurant, 'hours'))}</p><small>${esc(pickText(restaurant, 'closingNote'))}</small></div></div>
            <div><span class="visit__icon">${icon('phone', 19)}</span><div><strong>${tt('Talk to us', 'كلمنا')}</strong><p>${esc(restaurant.phone)}</p><a href="${whatsappLink(restaurant.whatsapp, tt('Hi Kebda House!', 'أهلاً بيت الكبدة!'))}" target="_blank" rel="noreferrer">${tt('WhatsApp us', 'راسلنا واتساب')} ${icon('external', 13)}</a></div></div>
          </div>
        </div>
        <div class="visit__map">
          <div class="map-card">
            <div class="map-card__grid"></div>
            <span class="map-card__road map-card__road--h"></span>
            <span class="map-card__road map-card__road--v"></span>
            <span class="map-card__pin">${icon('pin', 26)}</span>
            <span class="map-card__label">${esc(pickText(restaurant, 'name'))}<br><small>${tt('Batal Ahmed Abdel Aziz', 'بطل أحمد عبد العزيز')}</small></span>
            <span class="map-card__compass">${icon('arrowUpRight', 18)}</span>
            <span class="map-card__tag">${tt('Mohandessin · Giza', 'المهندسين · الجيزة')}</span>
          </div>
          <iframe class="visit__map-embed" src="https://maps.google.com/maps?q=${encodeURIComponent(restaurant.address)}&z=15&output=embed" loading="lazy" title="${tt('Restaurant map', 'خريطة المطعم')}" referrerpolicy="no-referrer-when-downgrade"></iframe>
          <div class="visit__mini-cards">
            <div>${icon('bag', 18)}<strong>${tt('Pickup', 'استلام')}</strong><span>${tt('Ready in', 'جاهز في')} ${esc(pickText(restaurant, 'prepTime'))}</span></div>
            <div>${icon('bike', 18)}<strong>${tt('Delivery', 'توصيل')}</strong><span>${esc(eta)} · ${tt('from', 'من')} ${money(Math.min(...restaurant.delivery.areas.map((a) => restaurant.delivery.mode === 'flat' ? (Number(restaurant.delivery.flatFee) || 0) : a.fee)))}</span></div>
            <div>${icon('calendar', 18)}<strong>${tt('Open daily', 'مفتوح يوميًا')}</strong><span>${esc(pickText(restaurant, 'hours'))}</span></div>
          </div>
        </div>
      </div>
    </section>

    <section class="cta-band">
      <div class="container cta-band__inner">
        <div>
          <p class="kicker">${tt('Hungry yet?', 'جعان؟')}</p>
          <h2>${tt('Skip the queue. We\'ll fire the grill.', 'سيبك من الطابور. إحنا هنولع الشواية.')}</h2>
          <p>${tt('Delivery or pickup — order in under a minute, no account needed.', 'توصيل أو استلام — اطلب في أقل من دقيقة، بدون حساب.')}</p>
        </div>
        <div class="cta-band__actions">
          <a href="#/menu" class="btn btn--cream btn--lg">${tt('Order online', 'اطلب أونلاين')} ${icon('arrowRight', 18)}</a>
          <a href="tel:${esc(restaurant.phone.replace(/\s/g, ''))}" class="btn btn--outline-cream btn--lg">${icon('phone', 17)} ${tt('Call us', 'كلمنا')}</a>
        </div>
      </div>
    </section>
  `);

  root.addEventListener('click', (event) => {
    const offer = event.target.closest('[data-use-offer]');
    if (!offer) return;
    try {
      localStorage.setItem('kebda_offer_code_v1', offer.dataset.useOffer);
    } catch {
      /* ignore */
    }
    toast(tt(`${offer.dataset.useOffer} saved for checkout.`, `تم حفظ ${offer.dataset.useOffer} لإتمام الطلب.`), { type: 'success' });
    location.hash = getCart().items.length ? '#/checkout' : '#/menu';
  });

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
  const products = getProducts().filter((p) => categoryIds.has(p.categoryId) && !p.hidden);
  const initialCat = categories.some((c) => c.id === query.cat) ? query.cat : 'all';

  const isOpen = restaurant.isOpen && !restaurant.temporaryClosed;
  root.innerHTML = page('menu', `
    <section class="menu-hero">
      <div class="container menu-hero__inner">
        <div>
          <p class="kicker">${icon('flame', 15)} ${tt('Fresh off the grill', 'طازج من الشواية')}</p>
          <h1>${tt('The menu', 'المنيو')}</h1>
          <p>${tt('Kebda, sausage, hawawshi and the sides that hold it all together. All prices in EGP.', 'كبدة وسجق وهواوشي والمقبلات اللي بتكمل الوجبة. كل الأسعار بالجنيه المصري.')}</p>
        </div>
        <div class="menu-hero__aside">
          <div class="menu-hero__hours">${icon('clock', 18)}<div><strong>${isOpen ? tt('Open now', 'مفتوح الآن') : tt('Currently closed', 'مغلق حاليًا')}</strong><span>${esc(pickText(restaurant, 'hours'))}</span></div></div>
          ${!isOpen ? `<p class="menu-hero__closed">${tt('Browsing only — ordering is paused.', 'تصفح فقط — الطلب متوقف مؤقتًا.')}</p>` : ''}
        </div>
      </div>
    </section>
    <section class="menu-page">
      <div class="container">
        <div class="menu-toolbar">
          <div class="chip-row" data-category-chips>
            <button type="button" class="chip ${initialCat === 'all' ? 'is-active' : ''}" data-cat="all">${tt('All', 'الكل')} <span>${products.length}</span></button>
            ${categories.map((cat) => {
              const count = products.filter((p) => p.categoryId === cat.id).length;
              return `<button type="button" class="chip ${initialCat === cat.id ? 'is-active' : ''}" data-cat="${esc(cat.id)}"><img class="chip-art" src="assets/img/food/${CATEGORY_ART[cat.id] || 'platter'}.svg" alt=""> ${esc(pickText(cat, 'name'))} <span>${count}</span></button>`;
            }).join('')}
          </div>
          <label class="search-field">
            ${icon('search', 17)}
            <input type="search" placeholder="${tt('Search the menu…', 'ابحث في المنيو…')}" data-menu-search aria-label="${tt('Search the menu', 'ابحث في المنيو')}">
          </label>
        </div>
        <div class="menu-result-meta">
          <span data-result-count>${products.length} ${tt('items', 'صنف')}</span>
          <span class="menu-result-meta__note">${icon('check', 14)} ${tt('Made fresh to order · no account needed', 'يُحضر طازجًا · بدون حساب')}</span>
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
      const haystack = `${p.name} ${p.nameAr || ''} ${p.description} ${p.descriptionAr || ''} ${cat?.name || ''} ${cat?.nameAr || ''}`.toLowerCase();
      return catOk && haystack.includes(search.trim().toLowerCase());
    });
    grid.innerHTML = filtered.length
      ? filtered.map((p) => productCard(p)).join('')
      : emptyState({
        iconName: 'search',
        title: tt('No dishes match that search', 'لا توجد أطباق مطابقة'),
        text: tt('Try a different word, or clear the category filter.', 'جرب كلمة تانية أو امسح فلتر القسم.'),
        action: `<button class="btn btn--ghost" type="button" data-clear-filters>${tt('Clear filters', 'مسح الفلاتر')}</button>`,
      });
    countEl.textContent = `${filtered.length} ${tt('items', 'صنف')}`;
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
        <strong>${esc(itemText(item))}</strong>
        ${item.options?.length ? `<span>${optionsSummary(item.options)}</span>` : ''}
        <span class="summary-item__unit">${money(item.unitPrice)} ${tt('each', 'للقطعة')}</span>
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
  const feeForArea = (area) => restaurant.delivery.mode === 'flat' ? (Number(restaurant.delivery.flatFee) || 0) : (area?.fee || 0);
  const offers = getActiveOffers();
  let initialOffer = '';
  try {
    initialOffer = localStorage.getItem('kebda_offer_code_v1') || '';
  } catch {
    initialOffer = '';
  }

  root.innerHTML = page('menu', `
    <section class="checkout-page">
      <div class="container">
        <div class="checkout-head">
          <a href="#/menu" class="back-link">${icon('arrowLeft', 16)} ${tt('Back to menu', 'رجوع للمنيو')}</a>
          <h1>${tt('Almost on the grill.', 'قربت على الشواية.')}</h1>
          <p>${tt('Guest checkout — no account needed. We only use your details for this order.', 'طلب كضيف — بدون حساب. نستخدم بياناتك لهذا الطلب فقط.')}</p>
        </div>
        <div class="checkout-grid">
          <form class="checkout-form" data-checkout-form novalidate>
            <section class="form-card">
              <div class="form-card__head">
                <span class="form-card__num">1</span>
                <div><h2>${tt('How would you like it?', 'تحب طلبك إزاي؟')}</h2><p>${tt('Delivery across west Cairo, or pick it up hot from Mohandessin.', 'توصيل في غرب القاهرة، أو استلمه سخن من المهندسين.')}</p></div>
              </div>
              <div class="segmented segmented--two" data-order-type>
                <label class="segment ${orderType === 'delivery' ? 'is-active' : ''}">
                  <input type="radio" name="order-type" value="delivery" ${orderType === 'delivery' ? 'checked' : ''}>
                  ${icon('bike', 19)}
                  <span><strong>${tt('Delivery', 'توصيل')}</strong><small>${esc(pickText(restaurant.delivery, 'eta'))} · ${tt('from', 'من')} ${money(Math.min(...areas.map((a) => feeForArea(a))))}</small></span>
                </label>
                <label class="segment ${orderType === 'pickup' ? 'is-active' : ''}">
                  <input type="radio" name="order-type" value="pickup" ${orderType === 'pickup' ? 'checked' : ''}>
                  ${icon('bag', 19)}
                  <span><strong>${tt('Pickup', 'استلام')}</strong><small>${tt('Ready in', 'جاهز في')} ${esc(pickText(restaurant, 'prepTime'))} · ${tt('no fee', 'بدون رسوم')}</small></span>
                </label>
              </div>
              <div class="delivery-fields" data-delivery-fields>
                <div class="field-row">
                  <label class="field">
                    <span>${tt('Delivery area', 'منطقة التوصيل')}</span>
                    <select class="input" data-area-select>
                      ${areas.map((area) => `<option value="${esc(area.name)}" ${area.name === defaultArea ? 'selected' : ''}>${esc(pickText(area, 'name'))} — ${money(feeForArea(area))}</option>`).join('')}
                    </select>
                  </label>
                  <div class="field field--info">
                    <span>${tt('Delivery fee', 'رسوم التوصيل')}</span>
                    <strong data-delivery-fee>${money(feeForArea(areas[0]))}</strong>
                    <small data-free-delivery-note></small>
                  </div>
                </div>
                <label class="field">
                  <span>${tt('Street address', 'العنوان')} <em>*</em></span>
                  <input class="input" type="text" name="address" placeholder="${tt('Building, street, floor, apartment', 'العمارة، الشارع، الدور، الشقة')}" autocomplete="street-address">
                  <small class="field-error" data-error-for="address"></small>
                </label>
              </div>
              <div class="pickup-fields" data-pickup-fields hidden>
                <div class="pickup-note">
                  <span class="pickup-note__icon">${icon('pin', 19)}</span>
                  <div><strong>${tt('Pickup from', 'الاستلام من')} ${esc(pickText(restaurant, 'name'))}</strong><p>${esc(pickText(restaurant, 'address'))}</p><a href="${esc(restaurant.mapUrl)}" target="_blank" rel="noreferrer">${tt('Get directions', 'احصل على الاتجاهات')} ${icon('external', 13)}</a></div>
                </div>
              </div>
            </section>

            <section class="form-card">
              <div class="form-card__head">
                <span class="form-card__num">2</span>
                <div><h2>${tt('Your details', 'بياناتك')}</h2><p>${tt('So we can call you when the grill is done.', 'عشان نكلمك لما الأكل يجهز.')}</p></div>
              </div>
              <div class="field-row">
                <label class="field">
                  <span>${tt('Full name', 'الاسم بالكامل')} <em>*</em></span>
                  <input class="input" type="text" name="name" placeholder="${tt('e.g. Nour Hassan', 'مثال: نور حسن')}" autocomplete="name">
                  <small class="field-error" data-error-for="name"></small>
                </label>
                <label class="field">
                  <span>${tt('Phone number', 'رقم الهاتف')} <em>*</em></span>
                  <input class="input" type="tel" name="phone" placeholder="0100 000 0000" inputmode="tel" autocomplete="tel">
                  <small class="field-error" data-error-for="phone"></small>
                </label>
              </div>
              <div class="field-row">
                <label class="field">
                  <span>${tt('Preferred time', 'الوقت المطلوب')}</span>
                  <select class="input" name="preferred">
                    <option value="asap">${tt('As soon as possible', 'في أقرب وقت')}</option>
                    <option value="15">${tt('In 15 minutes', 'بعد 15 دقيقة')}</option>
                    <option value="30">${tt('In 30 minutes', 'بعد 30 دقيقة')}</option>
                    <option value="45">${tt('In 45 minutes', 'بعد 45 دقيقة')}</option>
                    <option value="60">${tt('In 1 hour', 'بعد ساعة')}</option>
                  </select>
                  <small>${tt('The restaurant will confirm your preferred time.', 'المطعم سيؤكد الوقت المطلوب.')}</small>
                </label>
                <label class="field">
                  <span>${tt('Order note', 'ملاحظة على الطلب')} <small>(${tt('optional', 'اختياري')})</small></span>
                  <input class="input" type="text" name="notes" placeholder="${tt('e.g. no spicy sauce, extra napkins', 'مثال: بدون شطة، مناديل زيادة')}">
                </label>
              </div>
            </section>

            <section class="form-card">
              <div class="form-card__head">
                <span class="form-card__num">3</span>
                <div><h2>${tt('Payment', 'الدفع')}</h2><p>${tt('Online payment in this prototype is a simulated Paymob gateway — no money moves.', 'الدفع الأونلاين في النموذج ده محاكاة لبوابة Paymob — مفيش فلوس بتتحرك.')}</p></div>
              </div>
              <div class="pay-options" data-pay-options>
                <label class="pay-option is-selected">
                  <input type="radio" name="payment" value="cash" checked>
                  <span class="pay-option__icon">${icon('cash', 20)}</span>
                  <span><strong>${tt('Cash', 'كاش')}</strong><small data-cash-label>${orderType === 'delivery' ? tt('Pay the driver on delivery', 'ادفع للسواق عند التوصيل') : tt('Pay when you pick up', 'ادفع عند الاستلام')}</small></span>
                  <span class="pay-option__check">${icon('check', 13)}</span>
                </label>
                <label class="pay-option">
                  <input type="radio" name="payment" value="online">
                  <span class="pay-option__icon">${icon('card', 20)}</span>
                  <span><strong>${tt('Pay online', 'ادفع أونلاين')}</strong><small>${tt('Paymob demo gateway · success or failure', 'بوابة Paymob تجريبية · نجاح أو فشل')}</small></span>
                  <span class="pay-option__check">${icon('check', 13)}</span>
                </label>
              </div>
            </section>

            <button type="submit" class="btn btn--primary btn--lg btn--block checkout-submit" data-submit-btn>
              ${tt('Place order', 'تأكيد الطلب')} · <span data-submit-total>${money(quoteOrder({ items: cart.items, type: orderType, areaName: defaultArea }).total)}</span>
            </button>
            <p class="checkout-terms">${tt('By placing this order you agree to our demo terms. This is an interactive prototype; no real order will be prepared.', 'بتأكيد الطلب أنت موافق على شروط العرض. ده نموذج تفاعلي؛ مفيش طلب حقيقي هيتحضر.')}</p>
          </form>

          <aside class="checkout-summary">
            <div class="summary-card">
              <div class="summary-card__head">
                <h2>${tt('Your order', 'طلبك')}</h2>
                <a href="#/menu" class="link-btn link-btn--muted">${tt('Edit cart', 'تعديل السلة')}</a>
              </div>
              <ul class="summary-list" data-summary-items>
                ${cart.items.map(checkoutItemRow).join('')}
              </ul>
              <div class="coupon-box">
                <label for="coupon-input">${tt('Coupon code', 'كود الخصم')}</label>
                <div class="coupon-row">
                  <input id="coupon-input" class="input" type="text" placeholder="${tt('Try WELCOME10', 'جرب WELCOME10')}" data-coupon-input autocomplete="off">
                  <button type="button" class="btn btn--dark btn--sm" data-apply-coupon>${tt('Apply', 'تطبيق')}</button>
                </div>
                <p class="coupon-message" data-coupon-message></p>
              </div>
              ${offers.length ? `
                <div class="checkout-offers">
                  <p class="checkout-offers__title">${icon('tag', 13)} ${tt('Website-only offers', 'عروض الموقع فقط')}</p>
                  ${offers.map((offer) => `
                    <button type="button" class="checkout-offer" data-checkout-offer="${esc(offer.code)}">
                      <span><strong>${esc(pickText(offer, 'title') || offer.code)}</strong><small>${esc(pickText(offer, 'description'))} · ${tt('min', 'الحد الأدنى')} ${money(offer.minOrder)}</small></span>
                      <span class="checkout-offer__code">${esc(offer.code)}</span>
                    </button>
                  `).join('')}
                  <p class="checkout-offers__note">${tt('Coupons apply to website orders only, never to POS or in-person sales.', 'الكوبونات للموقع فقط، ولا تنطبق على الكاشير أو البيع داخل المطعم.')}</p>
                </div>
              ` : ''}
              <div class="summary-totals" data-summary-totals></div>
              <div class="summary-badges">
                <span>${icon('shield', 14)} ${tt('Secure demo checkout', 'دفع تجريبي آمن')}</span>
                <span>${icon('clock', 14)} ${tt('Freshly made', 'طازج')}</span>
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
      <div><span>${tt('Subtotal', 'المجموع الفرعي')}</span><strong>${money(q.subtotal)}</strong></div>
      ${q.discount ? `<div class="summary-totals__discount"><span>${tt('Discount', 'الخصم')} · ${esc(isArabic() && q.discount.codeAr ? q.discount.codeAr : q.discount.code)}</span><strong>−${money(q.discount.amount)}</strong></div>` : ''}
      <div><span>${orderType === 'delivery' ? tt('Delivery', 'التوصيل') : tt('Pickup', 'الاستلام')}</span><strong>${q.deliveryFee ? money(q.deliveryFee) : tt('Free', 'مجاني')}</strong></div>
      ${q.tax ? `<div><span>${tt('Tax', 'الضريبة')}</span><strong>${money(q.tax)}</strong></div>` : ''}
      <div class="summary-totals__grand"><span>${tt('Total', 'الإجمالي')}</span><strong>${money(q.total)}</strong></div>
      ${orderType === 'delivery' ? `<p class="summary-totals__note">${q.minOrderMet ? tt('Delivery minimum met.', 'تم الوصول للحد الأدنى للتوصيل.') : tt(`Add ${money(q.minOrder - q.subtotal)} more to reach the ${money(q.minOrder)} delivery minimum.`, `أضف ${money(q.minOrder - q.subtotal)} للوصول للحد الأدنى ${money(q.minOrder)} للتوصيل.`)}</p>` : ''}
    `;
    submitTotal.textContent = money(q.total);
    const openNow = restaurant.isOpen && !restaurant.temporaryClosed;
    const unavailable = !openNow || !q.minOrderMet;
    submitBtn.disabled = unavailable || submitting;
    submitBtn.title = !openNow ? tt('Restaurant is closed', 'المطعم مغلق') : !q.minOrderMet ? tt('Delivery minimum not met', 'الحد الأدنى للتوصيل غير مكتمل') : '';
    deliveryFeeEl.textContent = orderType === 'delivery' ? (q.deliveryFee ? money(q.deliveryFee) : tt('Free', 'مجاني')) : '—';
    freeNoteEl.textContent = orderType === 'delivery' && restaurant.delivery.freeOver
      ? tt(`Free over ${money(restaurant.delivery.freeOver)}`, `مجاني فوق ${money(restaurant.delivery.freeOver)}`)
      : '';
    if (appliedCoupon) {
      if (!q.discount) {
        appliedCoupon = null;
        couponInput.value = '';
        couponMessage.className = 'coupon-message coupon-message--error';
        couponMessage.textContent = tt('That coupon no longer applies to this cart.', 'هذا الكوبون لم يعد ينطبق على سلتك.');
      } else {
        couponMessage.className = 'coupon-message coupon-message--ok';
        couponMessage.innerHTML = `${icon('checkCircle', 13)} <span>${tt(`${esc(appliedCoupon.code)} applied — saving ${money(q.discount.amount)}`, `تم تطبيق ${esc(appliedCoupon.code)} — وفرت ${money(q.discount.amount)}`)}</span> <button type="button" class="link-btn" data-remove-coupon>${tt('Remove', 'إزالة')}</button>`;
      }
    }
    cashLabel.textContent = orderType === 'delivery' ? tt('Pay the driver on delivery', 'ادفع للسواق عند التوصيل') : tt('Pay when you pick up', 'ادفع عند الاستلام');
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
  const applyCouponCode = (code, { silent = false } = {}) => {
    const q = quoteOrder({ items: currentCart().items, type: orderType, areaName: areaSelect.value });
    const result = validateCoupon(code, q.subtotal);
    if (!result.ok) {
      appliedCoupon = null;
      couponMessage.className = 'coupon-message coupon-message--error';
      couponMessage.textContent = result.message;
      renderSummary();
      return false;
    }
    appliedCoupon = { code: result.coupon.code };
    couponMessage.className = 'coupon-message coupon-message--ok';
    couponInput.value = result.coupon.code;
    renderSummary();
    if (!silent) toast(tt(`${result.coupon.code} applied — you saved ${money(result.amount)}`, `تم تطبيق ${result.coupon.code} — وفرت ${money(result.amount)}`), { type: 'success' });
    return true;
  };

  root.querySelector('[data-apply-coupon]').addEventListener('click', () => {
    applyCouponCode(couponInput.value);
  });
  couponInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      root.querySelector('[data-apply-coupon]').click();
    }
  });
  root.addEventListener('click', (event) => {
    const offerBtn = event.target.closest('[data-checkout-offer]');
    if (offerBtn) {
      if (applyCouponCode(offerBtn.dataset.checkoutOffer)) {
        try {
          localStorage.setItem('kebda_offer_code_v1', offerBtn.dataset.checkoutOffer);
        } catch {
          /* ignore */
        }
      }
      return;
    }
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
    if (name.length < 2) { setError('name', tt('Please enter your name.', 'أدخل اسمك.')); valid = false; }
    if (phone.length < 10 || phone.length > 15) { setError('phone', tt('Enter a valid phone number.', 'أدخل رقم هاتف صالحًا.')); valid = false; }
    if (orderType === 'delivery' && address.length < 6) { setError('address', tt('Please enter a full delivery address.', 'أدخل عنوان توصيل كاملًا.')); valid = false; }
    if (!valid) {
      form.querySelector('.has-error input')?.focus();
      return;
    }
    const currentRestaurant = getRestaurant();
    if (!currentRestaurant.isOpen || currentRestaurant.temporaryClosed) {
      toast(tt('The kitchen is currently closed.', 'المطبخ مغلق حاليًا.'), { type: 'error' });
      return;
    }
    syncCartPrices();
    const unavailable = currentCart().items.find((item) => {
      const product = getState().products.find((p) => p.id === item.productId);
      return !product || product.archived || product.hidden || !product.available;
    });
    if (unavailable) {
      toast(tt(`${unavailable.name} is no longer available. Please remove it from your cart.`, `${unavailable.name} لم يعد متاحًا. الرجاء إزالته من السلة.`), { type: 'error' });
      return;
    }
    const q = quote();
    if (!q.minOrderMet) {
      toast(tt(`Delivery minimum is ${money(q.minOrder)}.`, `الحد الأدنى للتوصيل ${money(q.minOrder)}.`), { type: 'error' });
      return;
    }
    submitting = true;
    const current = currentCart();
    const order = createOrder({
      source: 'website',
      type: orderType,
      items: current.items,
      customer: { name, phone, address, area: areaSelect.value, notes },
      couponCode: appliedCoupon?.code,
      paymentMethod,
      paymentStatus: 'pending',
      preferredTime: preferredValue === 'asap' ? 'ASAP' : `${preferredValue} minutes`,
    });
    clearCart();
    try {
      localStorage.setItem(KEY_ORDER, order.id);
      localStorage.removeItem('kebda_offer_code_v1');
    } catch {
      /* ignore */
    }
    location.hash = `#/confirmation/${order.id}`;
    if (paymentMethod === 'online') {
      setTimeout(() => {
        const fresh = getOrder(order.id);
        if (fresh) openPaymentGateway(fresh);
      }, 320);
    } else {
      toast(tt('Order placed. Pay the driver or at pickup.', 'تم تسجيل الطلب. ادفع للسواق أو عند الاستلام.'), { type: 'success' });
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
  if (initialOffer) {
    const q = quote();
    if (q.subtotal >= 0) applyCouponCode(initialOffer, { silent: true });
  }
  return () => document.removeEventListener('cart:change', onChange);
}

/* ---------------------------- Paymob simulation ---------------------------- */

function openPaymentGateway(order, { onComplete } = {}) {
  const current = getOrder(order.id);
  if (!current) return;
  let settled = false;
  openModal({
    title: tt('Paymob secure checkout', 'دفع آمن مع Paymob'),
    subtitle: tt('Demo gateway — no real money moves and no card details are stored.', 'بوابة تجريبية — مفيش فلوس حقيقية وبيانات البطاقة لا تُحفظ.'),
    size: 'sm',
    iconName: 'shield',
    body: `
      <div class="paymob-demo">
        <div class="paymob-demo__head">
          <span class="paymob-demo__logo">${icon('lock', 16)} Paymob</span>
          <span class="badge badge--soft badge--amber">${tt('Demo mode', 'وضع تجريبي')}</span>
        </div>
        <div class="paymob-demo__amount">
          <span>${tt('Amount due', 'المبلغ المطلوب')}</span>
          <strong>${money(current.total)}</strong>
          <small>${esc(current.number)} · ${tt('Website order', 'طلب من الموقع')}</small>
        </div>
        <label class="field"><span>${tt('Card number', 'رقم البطاقة')}</span><input class="input" value="4242 4242 4242 4242" readonly dir="ltr"></label>
        <div class="field-row">
          <label class="field"><span>${tt('Expiry', 'الانتهاء')}</span><input class="input" value="12 / 30" readonly dir="ltr"></label>
          <label class="field"><span>CVV</span><input class="input" value="•••" readonly dir="ltr"></label>
        </div>
        <p class="form-hint">${icon('info', 14)} ${tt('Use either button to show how the order only becomes paid after Paymob confirms. A failed attempt can be retried from the same order — no duplicate order is created.', 'استخدم أي زر لتوضيح أن الطلب لا يصبح مدفوعًا إلا بعد تأكيد Paymob. المحاولة الفاشلة يمكن إعادتها من نفس الطلب — بدون إنشاء طلب مكرر.')}</p>
        <div class="paymob-demo__actions">
          <button type="button" class="btn btn--primary btn--block" data-gateway-success>${icon('check', 16)} ${tt('Pay', 'ادفع')} ${money(current.total)}</button>
          <button type="button" class="btn btn--danger-ghost btn--block" data-gateway-fail>${tt('Simulate declined payment', 'محاكاة رفض الدفع')}</button>
          <button type="button" class="btn btn--ghost btn--block" data-gateway-later>${tt('Pay later', 'ادفع لاحقًا')}</button>
        </div>
      </div>
    `,
    onMount(overlay, close) {
      const success = () => {
        if (settled) return;
        settled = true;
        const result = completeOnlinePayment(current.id, { success: true });
        close();
        if (result.ok) {
          toast(tt('Payment confirmed. The order is paid.', 'تم تأكيد الدفع. الطلب مدفوع.'), { type: 'success' });
        }
        onComplete?.(result);
      };
      const fail = () => {
        if (settled) return;
        settled = true;
        const result = completeOnlinePayment(current.id, { success: false, note: 'Card declined in demo gateway' });
        close();
        toast(tt('Payment declined. You can retry from the order page.', 'تم رفض الدفع. يمكنك المحاولة مرة أخرى من صفحة الطلب.'), { type: 'error' });
        onComplete?.(result);
      };
      overlay.querySelector('[data-gateway-success]').addEventListener('click', success);
      overlay.querySelector('[data-gateway-fail]').addEventListener('click', fail);
      overlay.querySelector('[data-gateway-later]').addEventListener('click', () => {
        close();
        toast(tt('Order saved as payment pending. Complete it from the order page.', 'تم حفظ الطلب بدفع معلق. أكمله من صفحة الطلب.'), { type: 'info' });
      });
    },
    onClose() {
      if (!settled) onComplete?.({ ok: false, cancelled: true });
    },
  });
}

/* ------------------------------- Confirmation ------------------------------ */

function preferredTimeText(value) {
  if (!value) return '';
  if (value === 'ASAP') return tt('As soon as possible', 'في أقرب وقت');
  if (value === '15' || value === '15 minutes') return tt('In 15 minutes', 'بعد 15 دقيقة');
  if (value === '30' || value === '30 minutes') return tt('In 30 minutes', 'بعد 30 دقيقة');
  if (value === '45' || value === '45 minutes') return tt('In 45 minutes', 'بعد 45 دقيقة');
  if (value === '60' || value === '60 minutes') return tt('In 1 hour', 'بعد ساعة');
  return value;
}

function orderProgress(order) {
  const isDelivery = order.type === 'delivery';
  const steps = [
    { key: 'new', label: tt('Received', 'تم الاستلام') },
    { key: 'accepted', label: tt('Confirmed', 'تم التأكيد') },
    { key: 'preparing', label: tt('On the grill', 'على الشواية') },
    { key: 'ready', label: isDelivery ? tt('Packed', 'تم التغليف') : tt('Ready', 'جاهز') },
    ...(isDelivery ? [{ key: 'out_for_delivery', label: tt('On the way', 'في الطريق') }] : []),
    { key: 'completed', label: tt('Completed', 'مكتمل') },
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
  const cancelled = order.status === 'cancelled';
  const rejected = !!order.rejected;
  const isDelivery = order.type === 'delivery';
  const eta = isDelivery ? pickText(restaurant.delivery, 'eta') : pickText(restaurant, 'prepTime');
  const lastUpdate = order.statusHistory[order.statusHistory.length - 1];
  const onlineUnpaid = order.source === 'website' && order.payment.method === 'online' && ['pending', 'failed'].includes(order.payment.status);
  const customerName = customerNameText(order.customer);
  return `
    ${confirmation ? `
      <div class="confirmation-head">
        <span class="success-check">${icon('check', 34)}</span>
        <p class="kicker">${tt('Order received', 'تم استلام الطلب')}</p>
        <h1>${tt('Shukran', 'شكرًا')}، ${esc(customerName.split(' ')[0] || tt('friend', 'يا صديقي'))}!</h1>
        <p>${tt('Your order', 'طلبك')} <strong>${esc(order.number)}</strong> ${tt('is with the kitchen. We\'ll start grilling right away.', 'وصل للمطبخ. هنبدأ الشوي على طول.')}</p>
        <div class="confirmation-meta">
          <div><span>${tt('Order', 'الطلب')}</span><strong>${esc(order.number)}</strong></div>
          <div><span>${isDelivery ? tt('Delivery ETA', 'وقت التوصيل') : tt('Pickup in', 'الاستلام في')}</span><strong>${eta}</strong></div>
          <div><span>${tt('Total', 'الإجمالي')}</span><strong>${money(order.total)}</strong></div>
          <div><span>${tt('Payment', 'الدفع')}</span><strong>${esc(labelOf(PAYMENT_METHODS[order.payment.method], order.payment.method))}</strong></div>
        </div>
        <div class="confirmation-actions">
          <a class="btn btn--primary" href="#/track?order=${encodeURIComponent(order.number)}">${tt('Track this order', 'تتبع هذا الطلب')} ${icon('arrowRight', 16)}</a>
          <a class="btn btn--ghost" href="#/menu">${tt('Back to menu', 'رجوع للمنيو')}</a>
        </div>
      </div>
    ` : ''}
    ${onlineUnpaid ? `
      <div class="payment-pending-banner">
        <span class="payment-pending-banner__icon">${icon('card', 20)}</span>
        <div>
          <strong>${order.payment.status === 'failed' ? tt('Payment failed', 'فشل الدفع') : tt('Payment is still pending', 'الدفع ما زال معلقًا')}</strong>
          <p>${tt('This order is saved. Retry the payment below — it updates the same order instead of creating a duplicate.', 'الطلب محفوظ. أعد المحاولة بالأسفل — سيتم تحديث نفس الطلب وليس إنشاء طلب مكرر.')}</p>
        </div>
        <button type="button" class="btn btn--primary btn--sm" data-retry-payment="${esc(order.id)}">${icon('refresh', 14)} ${tt('Retry payment', 'إعادة الدفع')}</button>
      </div>
    ` : ''}
    <div class="track-card ${cancelled ? 'track-card--cancelled' : ''}">
      <div class="track-card__head">
        <div>
          <span class="track-card__eyebrow">${tt('Order', 'الطلب')} ${esc(order.number)}</span>
          <h2>${confirmation ? tt('Order details', 'تفاصيل الطلب') : (cancelled ? (rejected ? tt('This order was rejected', 'تم رفض هذا الطلب') : tt('This order was cancelled', 'تم إلغاء هذا الطلب')) : labelOf(STATUS[order.status], order.status))}</h2>
          <p>${cancelled
            ? `${rejected ? tt('Rejected', 'تم الرفض') : tt('Cancelled', 'تم الإلغاء')} ${timeAgo(lastUpdate?.at)}${order.cancelReason ? ` — ${esc(isArabic() ? order.cancelReasonAr || order.cancelReason : order.cancelReason)}` : ''}`
            : `${tt('Placed', 'تم الطلب')} ${fmtDateTime(order.createdAt)} · ${tt('last update', 'آخر تحديث')} ${timeAgo(lastUpdate?.at)}`}</p>
        </div>
        <div class="track-card__badges">
          ${statusBadge(order.status, { rejected })}
          ${paymentBadge(order.payment.status)}
        </div>
      </div>
      ${!cancelled ? `
        ${orderProgress(order)}
        <div class="track-card__eta">
          ${icon('clock', 17)}
          <span>${order.status === 'ready' ? (isDelivery ? tt('Packed and waiting for the driver.', 'متغلف وفي انتظار السواق.') : tt('Ready for pickup at Kebda House.', 'جاهز للاستلام من بيت الكبدة.')) : order.status === 'out_for_delivery' ? tt(`On the way — arriving within ${eta}.`, `في الطريق — يصل خلال ${eta}.`) : order.status === 'completed' ? tt('Completed — we hope you enjoyed it.', 'مكتمل — نتمنى تكون عجبتك.') : tt(`Estimated ${isDelivery ? 'delivery' : 'pickup'}: ${eta}`, `الوقت المتوقع ${isDelivery ? 'للتوصيل' : 'للاستلام'}: ${eta}`)}</span>
        </div>
      ` : ''}
      <div class="track-card__grid">
        <div class="track-block">
          <h3>${icon('bag', 16)} ${tt('Your items', 'أصنافك')}</h3>
          <ul class="track-items">
            ${order.items.map((item) => `
              <li>
                <span class="track-items__qty">${item.qty}×</span>
                <div><strong>${esc(itemText(item))}</strong>${item.options?.length ? `<span>${item.options.map((o) => esc(tt(o.choiceName, o.choiceNameAr || o.choiceName))).join(', ')}</span>` : ''}${item.notes ? `<span>“${esc(item.notes)}”</span>` : ''}</div>
                <span>${money(item.lineTotal)}</span>
              </li>
            `).join('')}
          </ul>
          <div class="track-totals">
            <div><span>${tt('Subtotal', 'المجموع الفرعي')}</span><span>${money(order.subtotal)}</span></div>
            ${order.discount ? `<div><span>${tt('Discount', 'الخصم')} (${esc(isArabic() && order.discount.codeAr ? order.discount.codeAr : order.discount.code)})</span><span>−${money(order.discount.amount)}</span></div>` : ''}
            ${order.deliveryFee ? `<div><span>${tt('Delivery', 'التوصيل')}</span><span>${money(order.deliveryFee)}</span></div>` : ''}
            ${order.tax ? `<div><span>${tt('Tax', 'الضريبة')}</span><span>${money(order.tax)}</span></div>` : ''}
            <div class="track-totals__grand"><span>${tt('Total', 'الإجمالي')}</span><span>${money(order.total)}</span></div>
          </div>
        </div>
        <div class="track-block">
          <h3>${isDelivery ? icon('bike', 16) : icon('bag', 16)} ${isDelivery ? tt('Delivery details', 'بيانات التوصيل') : tt('Pickup details', 'بيانات الاستلام')}</h3>
          <div class="track-customer">
            <p><strong>${esc(customerName)}</strong></p>
            <p>${esc(order.customer.phone)}</p>
            ${isDelivery ? `<p>${esc(orderAddressText(order, restaurant))}</p>` : `<p>${esc(pickText(restaurant, 'address'))}</p>`}
            ${order.preferredTime ? `<p class="track-customer__note">${tt('Preferred time', 'الوقت المطلوب')}: ${esc(preferredTimeText(order.preferredTime))}${order.preferredTimeStatus && order.preferredTimeStatus !== 'none' ? ` <span class="preferred-time-state">${esc(preferredTimeStatusText(order.preferredTimeStatus))}</span>` : ''}</p>` : ''}
            ${order.customer.notes ? `<p class="track-customer__note">${tt('Note', 'ملاحظة')}: ${esc(customerNoteText(order))}</p>` : ''}
          </div>
          <div class="track-contact">
            <a class="btn btn--ghost btn--sm" href="tel:${esc(restaurant.phone.replace(/\s/g, ''))}">${icon('phone', 15)} ${tt('Call restaurant', 'كلم المطعم')}</a>
            <a class="btn btn--ghost btn--sm" href="${whatsappLink(restaurant.whatsapp, tt(`Hi, I'm asking about order ${order.number}`, `أهلاً، بستفسر عن طلب ${order.number}`))}" target="_blank" rel="noreferrer">${icon('message', 15)} WhatsApp</a>
          </div>
          <button type="button" class="link-btn link-btn--muted" data-print-order="${esc(order.id)}">${icon('printer', 14)} ${tt('Print receipt', 'اطبع الإيصال')}</button>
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
        <div data-confirmation-card>${orderStatusCard(order, { confirmation: true })}</div>
        <div class="confirmation-next">
          <div>${icon('bell', 18)}<div><strong>${tt('What happens next?', 'إيه اللي جاي؟')}</strong><p>${tt('Our team confirms the order, the kitchen starts grilling, and you can refresh the tracking page any time for a live status.', 'فريقنا بيأكد الطلب، المطبخ بيبدأ الشوي، وتقدر تحدث صفحة التتبع في أي وقت للحالة الحية.')}</p></div></div>
          <div>${icon('receipt', 18)}<div><strong>${tt('Keep your order number', 'احفظ رقم طلبك')}</strong><p>${esc(order.number)} — ${tt('save it or use your phone number on the', 'احفظه أو استخدم رقم هاتفك في')} <a href="#/track">${tt('tracking page', 'صفحة التتبع')}</a>.</p></div></div>
        </div>
      </div>
    </section>
  `);

  const card = root.querySelector('[data-confirmation-card]');
  const refresh = () => {
    const fresh = getOrder(order.id);
    if (fresh) card.innerHTML = orderStatusCard(fresh, { confirmation: true });
  };

  const unsubscribe = subscribe((meta) => {
    if (!meta) return;
    if (['sync', 'order.status', 'order.cancelled', 'order.paid', 'order.refunded', 'order.payment_failed'].includes(meta.type)) refresh();
  });

  root.addEventListener('click', (event) => {
    const print = event.target.closest('[data-print-order]');
    if (print) {
      const target = getOrder(print.dataset.printOrder);
      if (target) printReceipt(target, { mode: 'customer' });
      return;
    }
    const retry = event.target.closest('[data-retry-payment]');
    if (retry) {
      const target = getOrder(retry.dataset.retryPayment);
      if (target) openPaymentGateway(target);
    }
  });

  return () => unsubscribe();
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
          <p class="kicker">${icon('clock', 15)} ${tt('Live order updates', 'تحديثات حية للطلب')}</p>
          <h1>${tt('Where\'s my order?', 'طلبك فين؟')}</h1>
          <p>${tt('Enter your order number or the phone number you ordered with. No account needed.', 'أدخل رقم الطلب أو رقم الهاتف اللي طلبت بيه. بدون حساب.')}</p>
          <form class="track-search" data-track-form>
            <label class="search-field search-field--lg">
              ${icon('search', 19)}
              <input type="search" name="q" placeholder="${tt('KB-1031 or 0100 000 0000', 'KB-1031 أو 0100 000 0000')}" value="${esc(query.order || '')}" aria-label="${tt('Order number or phone number', 'رقم الطلب أو الهاتف')}">
            </label>
            <button type="submit" class="btn btn--primary">${tt('Track order', 'تتبع الطلب')} ${icon('arrowRight', 16)}</button>
          </form>
          ${last && !currentOrder ? `
            <button type="button" class="track-last" data-track-last="${esc(last.number)}">
              ${icon('receipt', 15)} ${tt('Track your last order', 'تتبع آخر طلب')} <strong>${esc(last.number)}</strong>
            </button>
          ` : ''}
        </div>
        <div data-track-result>
          ${currentOrder ? orderStatusCard(currentOrder) : ''}
          ${!currentOrder && query.order && !matches.length ? emptyState({
            iconName: 'search',
            title: tt('No order found', 'لا يوجد طلب'),
            text: tt(`We couldn't find an order for “${query.order}”. Check the number or call us on ${restaurant.phone}.`, `مقدرناش نلاقي طلب لـ «${query.order}». راجع الرقم أو كلمنا على ${restaurant.phone}.`),
            action: `<a class="btn btn--ghost" href="${whatsappLink(restaurant.whatsapp, tt('Hi, I need help finding my order', 'أهلاً، محتاج مساعدة في طلبي'))}" target="_blank" rel="noreferrer">${icon('message', 15)} ${tt('Message us', 'راسلنا')}</a>`,
          }) : ''}
          ${matches.length ? `
            <div class="track-matches">
              <h2>${tt(`${matches.length} ${matches.length === 1 ? 'order' : 'orders'} found`, `تم العثور على ${matches.length} طلب`)}</h2>
              ${matches.map((o) => `
                <a class="track-match" href="#/track?order=${encodeURIComponent(o.number)}">
                  <div><strong>${esc(o.number)}</strong><span>${fmtDateTime(o.createdAt)}</span></div>
                  <div class="track-match__right">${statusBadge(o.status, { rejected: o.rejected })}<span>${money(o.total)}</span>${icon('chevronRight', 16)}</div>
                </a>
              `).join('')}
            </div>
          ` : ''}
          ${!query.order && !last ? `
            <div class="track-help">
              <div>${icon('receipt', 20)}<div><strong>${tt('Your order number', 'رقم طلبك')}</strong><p>${tt('It looks like KB-1031 and is shown on your confirmation screen and receipt.', 'بيبدأ بـ KB-1031 وبيظهر في شاشة التأكيد والإيصال.')}</p></div></div>
              <div>${icon('phone', 20)}<div><strong>${tt('Ordered by phone?', 'طلبت بالتليفون؟')}</strong><p>${tt('Use the same phone number you gave us at checkout.', 'استخدم نفس رقم الهاتف اللي أدخلته عند الطلب.')}</p></div></div>
              <div>${icon('message', 20)}<div><strong>${tt('Still stuck?', 'لسه محتاج مساعدة؟')}</strong><p><a href="${whatsappLink(restaurant.whatsapp, tt('Hi, I need help with my order', 'أهلاً، محتاج مساعدة في طلبي'))}" target="_blank" rel="noreferrer">${tt('WhatsApp us', 'راسلنا واتساب')}</a> ${tt('or call', 'أو كلم')} ${esc(restaurant.phone)}.</p></div></div>
            </div>
          ` : ''}
        </div>
      </div>
    </section>
  `);

  let unsubscribe = null;
  let renderedStatus = currentOrder?.status || null;
  let renderedPayment = currentOrder?.payment.status || null;
  let renderedTime = currentOrder?.preferredTimeStatus || null;
  const result = root.querySelector('[data-track-result]');

  if (currentOrder) {
    unsubscribe = subscribeTrack(currentOrder.id, (fresh) => {
      if (!fresh) return;
      if (fresh.status !== renderedStatus || fresh.payment.status !== renderedPayment || fresh.preferredTimeStatus !== renderedTime) {
        const previous = renderedStatus;
        renderedStatus = fresh.status;
        renderedPayment = fresh.payment.status;
        renderedTime = fresh.preferredTimeStatus;
        result.innerHTML = orderStatusCard(fresh);
        if (previous !== fresh.status) {
          toast(`${tt('Order', 'الطلب')} ${fresh.number}: ${labelOf(STATUS[fresh.status], fresh.status)}`, { type: 'info', title: tt('Order update', 'تحديث الطلب') });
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
      if (target) printReceipt(target, { mode: 'customer' });
      return;
    }
    const retry = event.target.closest('[data-retry-payment]');
    if (retry) {
      const target = getOrder(retry.dataset.retryPayment);
      if (target) {
        openPaymentGateway(target, {
          onComplete: () => {
            const fresh = getOrder(target.id);
            if (fresh) result.innerHTML = orderStatusCard(fresh);
          },
        });
      }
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
    if (!['sync', 'order.status', 'order.cancelled', 'order.paid', 'order.refunded', 'order.payment_failed', 'order.customer_updated'].includes(meta.type)) return;
    cb(getOrder(orderId));
  });
}
