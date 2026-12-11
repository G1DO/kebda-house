import { adminShell } from '../../layout.js';
import { icon } from '../../icons.js';
import { getOrders, getShifts, currentStaff, subscribe, getShiftSummary } from '../../store.js';
import { dateRangeFor, STATUS, can } from '../../data.js';
import {
  esc, money, num, sum, downloadFile, toCsv, dayKey, fmtDateTime, fmtTime, fmtDuration,
} from '../../utils.js';
import { openModal, toast } from '../../ui.js';
import { kpiCard, barChart, donutChart, relativeDelta, CHART_COLORS } from './common.js';

const RANGES = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: '7 days' },
  { key: '30d', label: '30 days' },
  { key: 'month', label: 'This month' },
  { key: 'custom', label: 'Custom' },
];

export function renderAdminReports(root) {
  const me = currentStaff();
  const role = me?.role || 'owner';
  const stateFilters = {
    range: '7d',
    from: dayKey(new Date(Date.now() - 6 * 86400000)),
    to: dayKey(new Date()),
  };

  root.innerHTML = adminShell({
    active: 'reports',
    title: 'Reports',
    subtitle: 'Sales, products, payments and cash reconciliation',
    content: `
      <section class="card report-filter">
        <div class="report-filter__row">
          <div class="chip-row" data-range-chips>
            ${RANGES.map((r) => `<button type="button" class="chip ${r.key === stateFilters.range ? 'is-active' : ''}" data-range="${r.key}">${r.label}</button>`).join('')}
          </div>
          <div class="report-filter__dates" data-custom-dates hidden>
            <label class="field field--inline"><span>From</span><input class="input input--sm" type="date" data-from value="${stateFilters.from}"></label>
            <label class="field field--inline"><span>To</span><input class="input input--sm" type="date" data-to value="${stateFilters.to}"></label>
            <button type="button" class="btn btn--dark btn--sm" data-apply-custom>Apply</button>
          </div>
          <div class="report-filter__actions">
            <button type="button" class="btn btn--ghost btn--sm" data-export-csv>${icon('download', 14)} Export CSV</button>
          </div>
        </div>
        <p class="report-filter__caption" data-range-caption></p>
      </section>
      <div data-report-content></div>
    `,
  });

  const content = root.querySelector('[data-report-content]');
  const chips = root.querySelector('[data-range-chips]');
  const customDates = root.querySelector('[data-custom-dates]');
  const fromInput = root.querySelector('[data-from]');
  const toInput = root.querySelector('[data-to]');
  const caption = root.querySelector('[data-range-caption]');

  const getRange = () => {
    if (stateFilters.range === 'custom') {
      let from = stateFilters.from;
      let to = stateFilters.to;
      if (!from || !to || new Date(from) > new Date(to)) {
        from = dayKey(new Date(Date.now() - 6 * 86400000));
        to = dayKey(new Date());
      }
      return dateRangeFor('custom', { from, to });
    }
    return dateRangeFor(stateFilters.range);
  };

  const filterRange = (orders, range) => orders.filter((o) => {
    const d = new Date(o.createdAt);
    return d >= range.start && d <= range.end;
  });

  const paint = () => {
    const range = getRange();
    const allOrders = getOrders();
    const filtered = filterRange(allOrders, range);
    const valid = filtered.filter((o) => o.status !== 'cancelled');
    const paid = valid.filter((o) => o.payment.status === 'paid');
    const cancelled = filtered.filter((o) => o.status === 'cancelled');
    const sales = sum(paid, (o) => o.total);
    const discounts = sum(paid, (o) => o.discount?.amount || 0);
    const deliveryFees = sum(paid, (o) => o.deliveryFee || 0);
    const avg = paid.length ? sales / paid.length : 0;
    const refunds = valid.filter((o) => o.payment.status === 'refunded');
    const refundAmount = sum(refunds, (o) => o.total);

    const spanMs = range.end.getTime() - range.start.getTime();
    const prevEnd = new Date(range.start.getTime() - 1);
    const prevStart = new Date(prevEnd.getTime() - spanMs);
    const prevRange = { start: prevStart, end: prevEnd };
    const prevValid = filterRange(allOrders, prevRange).filter((o) => o.status !== 'cancelled');
    const prevPaid = prevValid.filter((o) => o.payment.status === 'paid');
    const prevSales = sum(prevPaid, (o) => o.total);
    const prevAvg = prevPaid.length ? prevSales / prevPaid.length : 0;

    const rangeLabel = `${esc(fmtDateTime(range.start).split(' · ')[0])} – ${esc(fmtDateTime(range.end).split(' · ')[0])}`;
    caption.innerHTML = `${icon('calendar', 14)} Showing <strong>${valid.length}</strong> orders · ${rangeLabel}`;

    let series;
    if (stateFilters.range === 'today') {
      series = buildHourlySeries(paid);
    } else {
      series = buildDailySeries(paid, range);
    }

    const sourceSegments = [
      { label: 'Website', value: sum(paid.filter((o) => o.source === 'website'), (o) => o.total), color: CHART_COLORS[0] },
      { label: 'POS', value: sum(paid.filter((o) => o.source === 'pos'), (o) => o.total), color: CHART_COLORS[1] },
    ];
    const typeSegments = [
      { key: 'delivery', label: 'Delivery' },
      { key: 'pickup', label: 'Pickup' },
      { key: 'dine-in', label: 'Dine-in' },
      { key: 'takeaway', label: 'Takeaway' },
    ].map((t, i) => ({
      ...t,
      value: sum(paid.filter((o) => o.type === t.key), (o) => o.total),
      count: paid.filter((o) => o.type === t.key).length,
      color: CHART_COLORS[(i + 2) % CHART_COLORS.length],
    })).filter((t) => t.value || t.count);
    const paymentSegments = [
      { key: 'cash', label: 'Cash' },
      { key: 'card', label: 'Card' },
      { key: 'online', label: 'Online' },
    ].map((p, i) => ({
      ...p,
      value: sum(paid.filter((o) => o.payment.method === p.key), (o) => o.total),
      count: paid.filter((o) => o.payment.method === p.key).length,
      color: CHART_COLORS[(i + 3) % CHART_COLORS.length],
    })).filter((p) => p.value || p.count);

    const productMap = new Map();
    paid.forEach((order) => order.items.forEach((item) => {
      const entry = productMap.get(item.productId) || { name: item.name, art: item.art, qty: 0, revenue: 0 };
      entry.qty += item.qty;
      entry.revenue += item.lineTotal;
      productMap.set(item.productId, entry);
    }));
    const topProducts = [...productMap.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 8);

    const typeTotal = sum(typeSegments, (t) => t.value) || 1;
    const statusCounts = Object.keys(STATUS).map((key) => ({
      key,
      label: STATUS[key].label,
      count: filtered.filter((o) => o.status === key).length,
      tone: STATUS[key].tone,
    }));
    const rangeShifts = getShifts().filter((s) => {
      const opened = new Date(s.openedAt);
      return opened >= range.start && opened <= range.end;
    });

    content.innerHTML = `
      <div class="kpi-grid kpi-grid--reports">
        ${kpiCard({ label: 'Net sales', value: money(sales), meta: `${paid.length} paid orders · refunds excluded`, iconName: 'chart', tone: 'brick', delta: prevValid.length ? relativeDelta(sales, prevSales) : null, deltaLabel: 'vs prev.' })}
        ${kpiCard({ label: 'Orders', value: num(valid.length), meta: `${paid.length} paid · ${cancelled.length} cancelled`, iconName: 'clipboard', tone: 'amber', delta: prevValid.length ? relativeDelta(valid.length, prevValid.length) : null, deltaLabel: 'vs prev.' })}
        ${kpiCard({ label: 'Average ticket', value: money(avg), meta: `Best day: ${bestDay(series)}`, iconName: 'receipt', tone: 'olive', delta: prevValid.length ? relativeDelta(avg, prevAvg) : null, deltaLabel: 'vs prev.' })}
        ${kpiCard({ label: 'Discounts given', value: money(discounts), meta: `${money(deliveryFees)} delivery fees collected`, iconName: 'tag', tone: 'slate' })}
      </div>

      <div class="report-grid">
        <section class="card report-chart-card">
          <div class="card__head">
            <div><h2>${stateFilters.range === 'today' ? 'Sales by time of day' : 'Sales by day'}</h2><p>Paid orders · ${esc(stateFilters.range === 'today' ? 'today' : 'selected period')}</p></div>
            <span class="report-total">${money(sales)}</span>
          </div>
          ${barChart({ labels: series.labels, values: series.values, height: 220, valuePrefix: 'EGP ' })}
        </section>

        <section class="card">
          <div class="card__head"><div><h2>Sales by channel</h2><p>Website vs POS</p></div></div>
          ${donutChart(sourceSegments.map((s) => ({ ...s, display: money(s.value) })), { centerLabel: 'total sales', centerValue: money(sales) })}
        </section>
      </div>

      <div class="report-grid report-grid--three">
        <section class="card">
          <div class="card__head"><div><h2>Order types</h2><p>Where the sales happen</p></div></div>
          <ul class="breakdown-list">
            ${typeSegments.map((t) => `
              <li>
                <span class="breakdown-list__dot" style="background:${t.color}"></span>
                <div class="breakdown-list__copy"><strong>${esc(t.label)}</strong><span>${t.count} orders</span></div>
                <div class="breakdown-list__bar"><span style="width:${Math.round((t.value / typeTotal) * 100)}%;background:${t.color}"></span></div>
                <strong class="breakdown-list__value">${money(t.value)}</strong>
              </li>
            `).join('') || '<li class="muted">No orders in this period.</li>'}
          </ul>
        </section>
        <section class="card">
          <div class="card__head"><div><h2>Payment methods</h2><p>How customers paid</p></div></div>
          <ul class="breakdown-list">
            ${paymentSegments.map((p) => `
              <li>
                <span class="breakdown-list__dot" style="background:${p.color}"></span>
                <div class="breakdown-list__copy"><strong>${esc(p.label)}</strong><span>${p.count} orders</span></div>
                <div class="breakdown-list__bar"><span style="width:${Math.round((p.value / (sales || 1)) * 100)}%;background:${p.color}"></span></div>
                <strong class="breakdown-list__value">${money(p.value)}</strong>
              </li>
            `).join('') || '<li class="muted">No payments in this period.</li>'}
          </ul>
          ${refundAmount ? `<p class="table-note">${icon('refresh', 13)} ${money(refundAmount)} refunded in ${refunds.length} order${refunds.length === 1 ? '' : 's'}.</p>` : ''}
        </section>
        <section class="card">
          <div class="card__head"><div><h2>Order statuses</h2><p>All orders in period</p></div></div>
          <ul class="status-count-list">
            ${statusCounts.map((s) => `
              <li><span class="badge badge--${s.tone}"><span class="badge__dot"></span>${esc(s.label)}</span><strong>${s.count}</strong></li>
            `).join('')}
          </ul>
        </section>
      </div>

      <div class="report-grid report-grid--wide">
        <section class="card card--flush">
          <div class="card__head card__head--pad">
            <div><h2>Best-selling products</h2><p>Ranked by revenue in the selected period.</p></div>
            <span class="badge badge--soft badge--slate">${topProducts.length} products</span>
          </div>
          <div class="table-wrap">
            <table class="table table--report-products">
              <thead><tr><th>#</th><th>Product</th><th>Units</th><th>Revenue</th><th>Share</th></tr></thead>
              <tbody>
                ${topProducts.map((product, i) => `
                  <tr>
                    <td><span class="rank-pill">${String(i + 1).padStart(2, '0')}</span></td>
                    <td><div class="menu-product menu-product--sm"><span class="menu-product__art"><img src="assets/img/food/${esc(product.art || 'kebda')}.svg" alt=""></span><strong>${esc(product.name)}</strong></div></td>
                    <td>${num(product.qty)}</td>
                    <td><strong>${money(product.revenue)}</strong></td>
                    <td>
                      <div class="share-bar"><span style="width:${Math.round((product.revenue / (sales || 1)) * 100)}%"></span></div>
                      <small>${Math.round((product.revenue / (sales || 1)) * 100)}%</small>
                    </td>
                  </tr>
                `).join('') || '<tr><td colspan="5" class="table-empty">No product sales in this period.</td></tr>'}
              </tbody>
            </table>
          </div>
        </section>

        <section class="card">
          <div class="card__head"><div><h2>Cancellations</h2><p>With recorded reasons</p></div><span class="badge badge--soft badge--red">${cancelled.length}</span></div>
          <ul class="cancellation-list">
            ${cancelled.slice(0, 6).map((order) => `
              <li>
                <div><strong>${esc(order.number)}</strong><span>${esc(fmtDateTime(order.createdAt))}</span></div>
                <p>${esc(order.cancelReason || 'No reason recorded')}</p>
                <span class="cancellation-list__amount">${money(order.total)}</span>
              </li>
            `).join('') || '<li class="muted small">No cancellations in this period. Nice.</li>'}
          </ul>
        </section>
      </div>

      <section class="card card--flush">
        <div class="card__head card__head--pad">
          <div><h2>Shift reconciliation</h2><p>Shifts opened in this period.</p></div>
          <a href="#/admin/shifts" class="link-btn">Open shifts ${icon('arrowRight', 14)}</a>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Cashier</th><th>Opened</th><th>Orders</th><th>Cash sales</th><th>Expected</th><th>Counted</th><th>Variance</th></tr></thead>
            <tbody>
              ${rangeShifts.map((shift) => {
                const s = shift.status === 'open' ? getShiftSummary(shift) : (shift.summary || {});
                const variance = shift.variance;
                return `
                  <tr>
                    <td>${esc(shift.staffName)}</td>
                    <td>${esc(fmtDateTime(shift.openedAt))}</td>
                    <td>${s.ordersCount ?? '—'}</td>
                    <td>${money(s.cashSales || 0)}</td>
                    <td>${shift.expectedCash != null ? money(shift.expectedCash) : 'Open'}</td>
                    <td>${shift.closingCash != null ? money(shift.closingCash) : '—'}</td>
                    <td>${variance != null ? `<span class="variance ${variance === 0 ? 'variance--ok' : variance > 0 ? 'variance--over' : 'variance--short'}">${variance > 0 ? '+' : ''}${money(variance)}</span>` : '—'}</td>
                  </tr>
                `;
              }).join('') || '<tr><td colspan="7" class="table-empty">No shifts in this period.</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>
    `;
  };

  const updateRangeUI = () => {
    chips.querySelectorAll('[data-range]').forEach((chip) => chip.classList.toggle('is-active', chip.dataset.range === stateFilters.range));
    customDates.hidden = stateFilters.range !== 'custom';
  };

  chips.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-range]');
    if (!chip) return;
    stateFilters.range = chip.dataset.range;
    updateRangeUI();
    paint();
  });
  root.querySelector('[data-apply-custom]').addEventListener('click', () => {
    stateFilters.from = fromInput.value;
    stateFilters.to = toInput.value;
    paint();
  });
  root.querySelector('[data-export-csv]').addEventListener('click', () => {
    const range = getRange();
    const rows = [
      ['Order', 'Created', 'Source', 'Type', 'Customer', 'Phone', 'Status', 'Subtotal', 'Discount', 'Delivery', 'Tax', 'Total', 'Payment method', 'Payment status'],
      ...filterRange(getOrders(), range).map((o) => [
        o.number, fmtDateTime(o.createdAt), o.source, o.type, o.customer.name, o.customer.phone,
        o.status, o.subtotal, o.discount?.amount || 0, o.deliveryFee, o.tax, o.total, o.payment.method, o.payment.status,
      ]),
    ];
    downloadFile(`kebda-orders-${dayKey(range.start)}-${dayKey(range.end)}.csv`, toCsv(rows), 'text/csv;charset=utf-8');
    toast('CSV exported.', { type: 'success' });
  });
  paint();
  updateRangeUI();

  const unsubscribe = subscribe((meta) => {
    if (!meta) return;
    if (['sync', 'order.created', 'order.status', 'order.cancelled', 'order.paid', 'order.refunded', 'shift.opened', 'shift.closed', 'demo.reset'].includes(meta.type)) paint();
  });

  return () => unsubscribe();
}

function buildDailySeries(orders, range) {
  const days = [];
  const cursor = new Date(range.start);
  cursor.setHours(0, 0, 0, 0);
  const limit = new Date(range.end);
  limit.setHours(23, 59, 59, 999);
  let guard = 0;
  while (cursor <= limit && guard < 62) {
    const key = dayKey(cursor);
    const dayOrders = orders.filter((o) => dayKey(o.createdAt) === key);
    days.push({
      label: guard > 0 && cursor.getDate() === 1
        ? new Intl.DateTimeFormat('en-EG', { month: 'short' }).format(cursor)
        : String(cursor.getDate()),
      value: sum(dayOrders, (o) => o.total),
    });
    cursor.setDate(cursor.getDate() + 1);
    guard += 1;
  }
  return { labels: days.map((d) => d.label), values: days.map((d) => d.value) };
}

function buildHourlySeries(orders) {
  const buckets = [
    { label: '12a', from: 0, to: 3 },
    { label: '3a', from: 3, to: 6 },
    { label: '6a', from: 6, to: 9 },
    { label: '9a', from: 9, to: 12 },
    { label: '12p', from: 12, to: 15 },
    { label: '3p', from: 15, to: 18 },
    { label: '6p', from: 18, to: 21 },
    { label: '9p', from: 21, to: 24 },
  ];
  return {
    labels: buckets.map((b) => b.label),
    values: buckets.map((b) => sum(orders.filter((o) => {
      const h = new Date(o.createdAt).getHours();
      return h >= b.from && h < b.to;
    }), (o) => o.total)),
  };
}

function bestDay(series) {
  if (!series.values.length) return '—';
  const max = Math.max(...series.values);
  const index = series.values.indexOf(max);
  return max ? `${series.labels[index]} · ${money(max)}` : '—';
}
