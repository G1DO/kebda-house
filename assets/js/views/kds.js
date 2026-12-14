import { icon } from '../icons.js';
import {
  getOrders, getRestaurant, currentStaff, setOrderStatus, subscribe,
} from '../store.js';
import { staffCan, ROLE_META, SOURCES, ORDER_TYPES, STATUS } from '../data.js';
import {
  esc, money, fmtTime, fmtWaiting, minutesSince, isToday,
} from '../utils.js';
import { toast, sourceBadge, statusBadge } from '../ui.js';
import { brandGlyph } from '../layout.js';
import {
  tt, pickText, labelOf, itemText, langToggleHtml, langLocale, preferredTimeText, customerNameText, customerNoteText,
} from '../i18n.js';

const SOUND_KEY = 'kebda_kds_sound_v1';

function readSoundPreference(defaultValue) {
  try {
    const stored = localStorage.getItem(SOUND_KEY);
    if (stored === 'on') return true;
    if (stored === 'off') return false;
    return defaultValue;
  } catch {
    return defaultValue;
  }
}

export function renderKds(root) {
  document.body.className = 'area-kds';
  const me = currentStaff();
  const role = me?.role || 'kitchen';
  const restaurant = getRestaurant();
  let soundEnabled = readSoundPreference(restaurant.notifications?.sound !== false);
  let audioCtx = null;
  let knownIncoming = new Set(getOrders().filter((o) => ['new', 'accepted'].includes(o.status)).map((o) => o.id));
  let initialized = false;

  document.title = tt('Kitchen Display — Kebda House', 'شاشة المطبخ — بيت الكبدة');

  root.innerHTML = `
    <div class="kds-shell">
      <header class="kds-topbar">
        <div class="kds-brand">
          ${brandGlyph(38)}
          <div><strong>${esc(pickText(restaurant, 'name'))}</strong><span>${tt('Kitchen display · shared station', 'شاشة المطبخ · محطة مشتركة')}</span></div>
        </div>
        <div class="kds-topbar__clock">
          <span data-kds-date>${esc(new Intl.DateTimeFormat(langLocale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()))}</span>
          <strong data-kds-clock>${esc(fmtTime(new Date()))}</strong>
        </div>
        <div class="kds-topbar__actions">
          <span class="kds-user">${icon('user', 14)} ${esc((pickText(me, 'name') || tt('Kitchen staff', 'طاقم المطبخ')).split(' ')[0])} · ${esc(labelOf(ROLE_META[role], role))}</span>
          <button type="button" class="kds-pill ${soundEnabled ? 'is-on' : ''}" data-sound-toggle>
            ${icon(soundEnabled ? 'volume' : 'volume', 16)} <span data-sound-label>${soundEnabled ? tt('Sound on', 'الصوت شغال') : tt('Sound off', 'الصوت مقفول')}</span>
          </button>
          ${langToggleHtml()}
          <a href="#/demo" class="kds-pill" title="${tt('Switch demo role', 'تغيير دور العرض')}">${icon('users', 15)} ${tt('Switch', 'تبديل')}</a>
          ${staffCan(me, 'dashboard') ? `<a href="#/admin" class="kds-pill">${icon('grid', 15)} ${tt('Admin', 'الإدارة')}</a>` : ''}
          <button type="button" class="kds-pill" data-fullscreen>${icon('monitor', 15)} <span>${tt('Full screen', 'شاشة كاملة')}</span></button>
          <button type="button" class="icon-btn kds-logout" data-logout aria-label="${tt('Sign out', 'تسجيل الخروج')}">${icon('logout', 18)}</button>
        </div>
      </header>

      <div class="kds-statusbar">
        <div class="kds-stat kds-stat--red"><span>${icon('bell', 15)} ${tt('Incoming', 'واردة')}</span><strong data-kds-count-new>0</strong></div>
        <div class="kds-stat kds-stat--amber"><span>${icon('flame', 15)} ${tt('On the grill', 'على الشواية')}</span><strong data-kds-count-prep>0</strong></div>
        <div class="kds-stat kds-stat--green"><span>${icon('checkCircle', 15)} ${tt('Ready to hand off', 'جاهز للتسليم')}</span><strong data-kds-count-ready>0</strong></div>
        <div class="kds-statusbar__right">
          <span class="live-pill live-pill--green"><span class="live-pill__dot"></span> ${tt('Live queue', 'قائمة حية')}</span>
          <span class="kds-last-update">${tt('Updated', 'آخر تحديث')} <span data-kds-update>${tt('just now', 'الآن')}</span></span>
        </div>
      </div>

      <main id="main" class="kds-board" data-kds-board tabindex="-1"></main>
    </div>
  `;

  const board = root.querySelector('[data-kds-board]');
  const countNew = root.querySelector('[data-kds-count-new]');
  const countPrep = root.querySelector('[data-kds-count-prep]');
  const countReady = root.querySelector('[data-kds-count-ready]');
  const updateEl = root.querySelector('[data-kds-update]');
  const soundLabel = root.querySelector('[data-sound-label]');
  const soundBtn = root.querySelector('[data-sound-toggle]');

  function ensureAudio() {
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function beep() {
    if (!soundEnabled) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.18, 0.36].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = i === 2 ? 880 : 660;
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.18, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.14);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.16);
    });
  }

  function ticketCard(order, column) {
    const late = minutesSince(order.createdAt);
    const lateAfter = Number(restaurant.notifications?.delayMinutes) || 15;
    const urgency = late >= lateAfter + 10 ? 'is-critical' : late >= lateAfter ? 'is-late' : '';
    const isNew = new Date(order.createdAt).getTime() > Date.now() - 90000 && ['new', 'accepted'].includes(order.status);
    return `
      <article class="kds-ticket ${urgency} ${isNew ? 'is-fresh' : ''}" data-ticket="${esc(order.id)}">
        <header class="kds-ticket__head">
          <div>
            <strong>${esc(order.number)}</strong>
            <span>${esc(labelOf(ORDER_TYPES[order.type], order.type))} · ${esc(labelOf(SOURCES[order.source], order.source))}</span>
            ${order.sourceRef ? `<small class="kds-source-ref">${esc(order.sourceRef)}</small>` : ''}
          </div>
          <span class="kds-timer">${icon('clock', 13)} ${esc(fmtWaiting(order.createdAt))}</span>
        </header>
        <div class="kds-ticket__meta">
          <span class="badge badge--${order.status === 'new' ? 'red' : order.status === 'accepted' ? 'blue' : order.status === 'preparing' ? 'amber' : 'green'} badge--tiny"><span class="badge__dot"></span>${esc(labelOf(STATUS[order.status], order.status))}</span>
          <span>${esc(fmtTime(order.createdAt))}</span>
          <span>${esc(customerNameText(order.customer) || tt('Guest', 'ضيف'))}</span>
          ${order.preferredTime ? `<span class="kds-schedule">${icon('clock', 11)} ${esc(preferredTimeText(order.preferredTime))}</span>` : ''}
          ${order.payment.method === 'online' && ['pending', 'failed'].includes(order.payment.status) ? `<span class="kds-pay-warning">${icon('alert', 11)} ${order.payment.status === 'failed' ? tt('Payment failed', 'الدفع فشل') : tt('Payment pending', 'الدفع معلق')}</span>` : ''}
        </div>
        <ul class="kds-items">
          ${order.items.map((item) => `
            <li>
              <span class="kds-items__qty">${item.qty}×</span>
              <div>
                <strong>${esc(itemText(item))}</strong>
                ${item.options?.length ? `<small>${item.options.map((o) => esc(tt(o.choiceName, o.choiceNameAr || o.choiceName))).join(' · ')}</small>` : ''}
                ${item.notes ? `<em>${esc(item.notes)}</em>` : ''}
              </div>
            </li>
          `).join('')}
        </ul>
        ${order.customer.notes ? `<div class="kds-ticket__note">${icon('info', 13)} ${esc(customerNoteText(order))}</div>` : ''}
        <footer class="kds-ticket__foot">
          ${column === 'incoming' ? `<button type="button" class="kds-action kds-action--start" data-kds-status="${esc(order.id)}" data-to="preparing">${icon('flame', 17)} ${order.status === 'new' ? tt('Accept & start', 'قبول وبدء') : tt('Start preparing', 'بدء التحضير')}</button>` : ''}
          ${column === 'preparing' ? `<button type="button" class="kds-action kds-action--ready" data-kds-status="${esc(order.id)}" data-to="ready">${icon('check', 17)} ${tt('Mark ready', 'تحديد كجاهز')}</button>` : ''}
          ${column === 'ready' ? `<button type="button" class="kds-action kds-action--bump" data-kds-bump="${esc(order.id)}">${icon('checkCircle', 17)} ${order.type === 'delivery' ? tt('Hand to driver', 'تسليم للسواق') : tt('Hand off', 'تسليم')}</button>` : ''}
          <span class="kds-ticket__price">${money(order.total)}</span>
        </footer>
      </article>
    `;
  }

  function paint() {
    const orders = getOrders().filter((o) => !(o.source === 'website'
      && o.payment.method === 'online'
      && ['pending', 'failed'].includes(o.payment.status)));
    const incoming = orders.filter((o) => ['new', 'accepted'].includes(o.status)).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const preparing = orders.filter((o) => o.status === 'preparing').sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const ready = orders.filter((o) => o.status === 'ready').sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    countNew.textContent = incoming.length;
    countPrep.textContent = preparing.length;
    countReady.textContent = ready.length;
    updateEl.textContent = tt('just now', 'الآن');
    const columns = [
      { key: 'incoming', title: tt('Incoming', 'واردة'), icon: 'bell', orders: incoming, empty: tt('No new tickets. Take a breath.', 'لا تذاكر جديدة. خد نفسك.') },
      { key: 'preparing', title: tt('On the grill', 'على الشواية'), icon: 'flame', orders: preparing, empty: tt('Nothing on the grill right now.', 'لا شيء على الشواية الآن.') },
      { key: 'ready', title: tt('Ready to hand off', 'جاهز للتسليم'), icon: 'checkCircle', orders: ready, empty: tt('Nothing waiting for pickup.', 'لا شيء في انتظار التسليم.') },
    ];
    board.innerHTML = columns.map((column) => `
      <section class="kds-column kds-column--${column.key}">
        <header class="kds-column__head">
          <span>${icon(column.icon, 16)} ${column.title}</span>
          <strong>${column.orders.length}</strong>
        </header>
        <div class="kds-column__list">
          ${column.orders.map((order) => ticketCard(order, column.key)).join('') || `<div class="kds-column__empty">${icon('checkCircle', 20)}<span>${column.empty}</span></div>`}
        </div>
      </section>
    `).join('');

    document.title = incoming.length
      ? tt(`(${incoming.length}) Kitchen Display — Kebda House`, `(${incoming.length}) شاشة المطبخ — بيت الكبدة`)
      : tt('Kitchen Display — Kebda House', 'شاشة المطبخ — بيت الكبدة');

    if (initialized) {
      const currentIncoming = new Set(incoming.map((o) => o.id));
      const fresh = [...currentIncoming].filter((id) => !knownIncoming.has(id));
      if (fresh.length) {
        beep();
        const freshOrders = incoming.filter((o) => fresh.includes(o.id));
        toast(tt(`${fresh.length} new kitchen ticket${fresh.length === 1 ? '' : 's'} — ${freshOrders.map((o) => o.number).join(', ')}`, `${fresh.length} تذكرة مطبخ جديدة — ${freshOrders.map((o) => o.number).join(', ')}`), { type: 'info', title: tt('New order', 'طلب جديد') });
      }
      knownIncoming = currentIncoming;
    }
  }

  function paintSound() {
    soundBtn.classList.toggle('is-on', soundEnabled);
    soundLabel.textContent = soundEnabled ? tt('Sound on', 'الصوت شغال') : tt('Sound off', 'الصوت مقفول');
    try {
      localStorage.setItem(SOUND_KEY, soundEnabled ? 'on' : 'off');
    } catch {
      /* ignore */
    }
  }

  paint();
  initialized = true;
  paintSound();

  const clickHandler = (event) => {
    const statusBtn = event.target.closest('[data-kds-status]');
    if (statusBtn) {
      const current = getOrders().find((o) => o.id === statusBtn.dataset.kdsStatus);
      if (current?.status === 'new') {
        const accepted = setOrderStatus(statusBtn.dataset.kdsStatus, 'accepted');
        if (!accepted.ok) {
          toast(accepted.message, { type: 'error' });
          return;
        }
      }
      const result = setOrderStatus(statusBtn.dataset.kdsStatus, statusBtn.dataset.to);
      if (!result.ok) toast(result.message, { type: 'error' });
      else toast(tt(`${result.order.number} → ${statusBtn.dataset.to === 'preparing' ? 'Preparing' : 'Ready'}`, `${result.order.number} → ${statusBtn.dataset.to === 'preparing' ? 'قيد التحضير' : 'جاهز'}`), { type: 'success' });
      return;
    }
    const bump = event.target.closest('[data-kds-bump]');
    if (bump) {
      const order = getOrders().find((o) => o.id === bump.dataset.kdsBump);
      const nextStatus = order?.type === 'delivery' ? 'out_for_delivery' : 'completed';
      const result = setOrderStatus(bump.dataset.kdsBump, nextStatus);
      if (!result.ok) toast(result.message, { type: 'error' });
      else toast(tt(`${result.order.number} ${nextStatus === 'out_for_delivery' ? 'handed to the driver' : 'completed'}.`, `${result.order.number} ${nextStatus === 'out_for_delivery' ? 'تم تسليمه للسواق' : 'اكتمل'}.`), { type: 'success' });
      return;
    }
    if (event.target.closest('[data-sound-toggle]')) {
      soundEnabled = !soundEnabled;
      paintSound();
      if (soundEnabled) {
        ensureAudio();
        beep();
        toast(tt('New-order sound enabled.', 'تم تشغيل صوت الطلبات الجديدة.'), { type: 'success' });
      } else {
        toast(tt('Sound muted. The screen will still flash.', 'تم كتم الصوت. الشاشة ستظل تومض.'), { type: 'info' });
      }
      return;
    }
    if (event.target.closest('[data-fullscreen]')) {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => toast(tt('Full screen is not available in this browser.', 'الشاشة الكاملة غير متاحة في هذا المتصفح.'), { type: 'info' }));
      } else {
        document.exitFullscreen?.();
      }
    }
  };
  root.addEventListener('click', clickHandler);

  const enableAudioOnGesture = () => {
    if (soundEnabled) ensureAudio();
    document.removeEventListener('click', enableAudioOnGesture);
  };
  document.addEventListener('click', enableAudioOnGesture);

  const unsubscribe = subscribe((meta) => {
    if (!meta) return;
    if (['sync', 'order.created', 'order.status', 'order.cancelled', 'demo.reset', 'menu.updated', 'settings.updated'].includes(meta.type)) {
      paint();
    }
  });

  const clockTimer = setInterval(() => {
    const clock = root.querySelector('[data-kds-clock]');
    if (clock) clock.textContent = fmtTime(new Date());
    const date = root.querySelector('[data-kds-date]');
    if (date) date.textContent = new Intl.DateTimeFormat(langLocale(), { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
    const update = root.querySelector('[data-kds-update]');
    if (update) update.textContent = tt('moments ago', 'قبل لحظات');
    paint();
  }, 60000);

  return () => {
    clearInterval(clockTimer);
    unsubscribe();
    root.removeEventListener('click', clickHandler);
    document.removeEventListener('click', enableAudioOnGesture);
    document.title = tt('Kebda House — Egyptian Street Kitchen', 'بيت الكبدة — مطبخ الشارع المصري');
  };
}
