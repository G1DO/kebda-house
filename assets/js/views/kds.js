import { icon } from '../icons.js';
import {
  getOrders, getRestaurant, currentStaff, setOrderStatus, subscribe,
} from '../store.js';
import { can, ROLE_META } from '../data.js';
import {
  esc, money, fmtTime, fmtWaiting, minutesSince, isToday,
} from '../utils.js';
import { toast, sourceBadge, statusBadge } from '../ui.js';
import { brandGlyph } from '../layout.js';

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

  document.title = 'Kitchen Display — Kebda House';

  root.innerHTML = `
    <div class="kds-shell">
      <header class="kds-topbar">
        <div class="kds-brand">
          ${brandGlyph(38)}
          <div><strong>${esc(restaurant.name)}</strong><span>Kitchen display · shared station</span></div>
        </div>
        <div class="kds-topbar__clock">
          <span data-kds-date>${esc(new Intl.DateTimeFormat('en-EG', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()))}</span>
          <strong data-kds-clock>${esc(fmtTime(new Date()))}</strong>
        </div>
        <div class="kds-topbar__actions">
          <span class="kds-user">${icon('user', 14)} ${esc((me?.name || 'Kitchen staff').split(' ')[0])} · ${esc(ROLE_META[role]?.label || role)}</span>
          <button type="button" class="kds-pill ${soundEnabled ? 'is-on' : ''}" data-sound-toggle>
            ${icon(soundEnabled ? 'volume' : 'volume', 16)} <span data-sound-label>${soundEnabled ? 'Sound on' : 'Sound off'}</span>
          </button>
          <a href="#/demo" class="kds-pill" title="Switch demo role">${icon('users', 15)} Switch</a>
          ${can(role, 'dashboard') ? `<a href="#/admin" class="kds-pill">${icon('grid', 15)} Admin</a>` : ''}
          <button type="button" class="kds-pill" data-fullscreen>${icon('monitor', 15)} <span>Full screen</span></button>
          <button type="button" class="icon-btn kds-logout" data-logout aria-label="Sign out">${icon('logout', 18)}</button>
        </div>
      </header>

      <div class="kds-statusbar">
        <div class="kds-stat kds-stat--red"><span>${icon('bell', 15)} Incoming</span><strong data-kds-count-new>0</strong></div>
        <div class="kds-stat kds-stat--amber"><span>${icon('flame', 15)} On the grill</span><strong data-kds-count-prep>0</strong></div>
        <div class="kds-stat kds-stat--green"><span>${icon('checkCircle', 15)} Ready to hand off</span><strong data-kds-count-ready>0</strong></div>
        <div class="kds-statusbar__right">
          <span class="live-pill live-pill--green"><span class="live-pill__dot"></span> Live queue</span>
          <span class="kds-last-update">Updated <span data-kds-update>just now</span></span>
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
    const urgency = late >= 25 ? 'is-critical' : late >= 15 ? 'is-late' : '';
    const isNew = new Date(order.createdAt).getTime() > Date.now() - 90000 && ['new', 'accepted'].includes(order.status);
    return `
      <article class="kds-ticket ${urgency} ${isNew ? 'is-fresh' : ''}" data-ticket="${esc(order.id)}">
        <header class="kds-ticket__head">
          <div>
            <strong>${esc(order.number)}</strong>
            <span>${esc(order.type)} · ${esc(order.source)}</span>
          </div>
          <span class="kds-timer">${icon('clock', 13)} ${esc(fmtWaiting(order.createdAt))}</span>
        </header>
        <div class="kds-ticket__meta">
          <span class="badge badge--${order.status === 'new' ? 'red' : order.status === 'accepted' ? 'blue' : order.status === 'preparing' ? 'amber' : 'green'} badge--tiny"><span class="badge__dot"></span>${esc(order.status === 'new' ? 'New' : order.status === 'accepted' ? 'Accepted' : order.status === 'preparing' ? 'Preparing' : 'Ready')}</span>
          <span>${esc(fmtTime(order.createdAt))}</span>
          <span>${esc(order.customer.name || 'Guest')}</span>
          ${order.preferredTime && order.preferredTime !== 'ASAP' ? `<span class="kds-schedule">${icon('clock', 11)} ${esc(order.preferredTime)}</span>` : ''}
        </div>
        <ul class="kds-items">
          ${order.items.map((item) => `
            <li>
              <span class="kds-items__qty">${item.qty}×</span>
              <div>
                <strong>${esc(item.name)}</strong>
                ${item.options?.length ? `<small>${item.options.map((o) => esc(o.choiceName)).join(' · ')}</small>` : ''}
                ${item.notes ? `<em>${esc(item.notes)}</em>` : ''}
              </div>
            </li>
          `).join('')}
        </ul>
        ${order.customer.notes ? `<div class="kds-ticket__note">${icon('info', 13)} ${esc(order.customer.notes)}</div>` : ''}
        <footer class="kds-ticket__foot">
          ${column === 'incoming' ? `<button type="button" class="kds-action kds-action--start" data-kds-status="${esc(order.id)}" data-to="preparing">${icon('flame', 17)} ${order.status === 'new' ? 'Accept & start' : 'Start preparing'}</button>` : ''}
          ${column === 'preparing' ? `<button type="button" class="kds-action kds-action--ready" data-kds-status="${esc(order.id)}" data-to="ready">${icon('check', 17)} Mark ready</button>` : ''}
          ${column === 'ready' ? `<button type="button" class="kds-action kds-action--bump" data-kds-bump="${esc(order.id)}">${icon('checkCircle', 17)} ${order.type === 'delivery' ? 'Hand to driver' : 'Hand off'}</button>` : ''}
          <span class="kds-ticket__price">${money(order.total)}</span>
        </footer>
      </article>
    `;
  }

  function paint() {
    const orders = getOrders();
    const incoming = orders.filter((o) => ['new', 'accepted'].includes(o.status)).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const preparing = orders.filter((o) => o.status === 'preparing').sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const ready = orders.filter((o) => o.status === 'ready').sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    countNew.textContent = incoming.length;
    countPrep.textContent = preparing.length;
    countReady.textContent = ready.length;
    updateEl.textContent = 'just now';
    const columns = [
      { key: 'incoming', title: 'Incoming', icon: 'bell', orders: incoming, empty: 'No new tickets. Take a breath.' },
      { key: 'preparing', title: 'On the grill', icon: 'flame', orders: preparing, empty: 'Nothing on the grill right now.' },
      { key: 'ready', title: 'Ready to hand off', icon: 'checkCircle', orders: ready, empty: 'Nothing waiting for pickup.' },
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

    document.title = incoming.length ? `(${incoming.length}) Kitchen Display — Kebda House` : 'Kitchen Display — Kebda House';

    if (initialized) {
      const currentIncoming = new Set(incoming.map((o) => o.id));
      const fresh = [...currentIncoming].filter((id) => !knownIncoming.has(id));
      if (fresh.length) {
        beep();
        const freshOrders = incoming.filter((o) => fresh.includes(o.id));
        toast(`${fresh.length} new kitchen ticket${fresh.length === 1 ? '' : 's'} — ${freshOrders.map((o) => o.number).join(', ')}`, { type: 'info', title: 'New order' });
      }
      knownIncoming = currentIncoming;
    }
  }

  function paintSound() {
    soundBtn.classList.toggle('is-on', soundEnabled);
    soundLabel.textContent = soundEnabled ? 'Sound on' : 'Sound off';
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
      else toast(`${result.order.number} → ${statusBtn.dataset.to === 'preparing' ? 'Preparing' : 'Ready'}`, { type: 'success' });
      return;
    }
    const bump = event.target.closest('[data-kds-bump]');
    if (bump) {
      const order = getOrders().find((o) => o.id === bump.dataset.kdsBump);
      const nextStatus = order?.type === 'delivery' ? 'out_for_delivery' : 'completed';
      const result = setOrderStatus(bump.dataset.kdsBump, nextStatus);
      if (!result.ok) toast(result.message, { type: 'error' });
      else toast(`${result.order.number} ${nextStatus === 'out_for_delivery' ? 'handed to the driver' : 'completed'}.`, { type: 'success' });
      return;
    }
    if (event.target.closest('[data-sound-toggle]')) {
      soundEnabled = !soundEnabled;
      paintSound();
      if (soundEnabled) {
        ensureAudio();
        beep();
        toast('New-order sound enabled.', { type: 'success' });
      } else {
        toast('Sound muted. The screen will still flash.', { type: 'info' });
      }
      return;
    }
    if (event.target.closest('[data-fullscreen]')) {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => toast('Full screen is not available in this browser.', { type: 'info' }));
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
    if (date) date.textContent = new Intl.DateTimeFormat('en-EG', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
    const update = root.querySelector('[data-kds-update]');
    if (update) update.textContent = 'moments ago';
    paint();
  }, 60000);

  return () => {
    clearInterval(clockTimer);
    unsubscribe();
    root.removeEventListener('click', clickHandler);
    document.removeEventListener('click', enableAudioOnGesture);
    document.title = 'Kebda House — Egyptian Street Kitchen';
  };
}
