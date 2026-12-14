import { adminShell } from '../../layout.js';
import { icon } from '../../icons.js';
import { getOrders, getShifts, currentStaff, subscribe, getShiftSummary, getState } from '../../store.js';
import { dateRangeFor, STATUS } from '../../data.js';
import {
  esc, money, num, sum, downloadFile, toCsv, dayKey, fmtDateTime,
} from '../../utils.js';
import { toast } from '../../ui.js';
import { kpiCard, barChart, donutChart, relativeDelta, CHART_COLORS } from './common.js';
import { tt, labelOf, isArabic, langLocale } from '../../i18n.js';

const RANGES = [
  { key: 'today', label: 'Today', labelAr: 'اليوم' },
  { key: '7d', label: '7 days', labelAr: '7 أيام' },
  { key: '30d', label: '30 days', labelAr: '30 يومًا' },
  { key: 'month', label: 'This month', labelAr: 'هذا الشهر' },
  { key: 'custom', label: 'Custom', labelAr: 'مخصص' },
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
    title: tt('Reports', 'التقارير'),
    subtitle: tt('Sales, products, payments and cash reconciliation', 'المبيعات والمنتجات والمدفوعات ومطابقة النقدية'),
    content: `
      <section class="card report-filter">
        <div class="report-filter__row">
          <div class="chip-row" data-range-chips>
            ${RANGES.map((r) => `<button type="button" class="chip ${r.key === stateFilters.range ? 'is-active' : ''}" data-range="${r.key}">${tt(r.label, r.labelAr)}</button>`).join('')}
          </div>
          <div class="report-filter__dates" data-custom-dates hidden>
            <label class="field field--inline"><span>${tt('From', 'من')}</span><input class="input input--sm" type="date" data-from value="${stateFilters.from}"></label>
            <label class="field field--inline"><span>${tt('To', 'إلى')}</span><input class="input input--sm" type="date" data-to value="${stateFilters.to}"></label>
            <button type="button" class="btn btn--dark btn--sm" data-apply-custom>${tt('Apply', 'تطبيق')}</button>
          </div>
          <div class="report-filter__actions">
            <button type="button" class="btn btn--ghost btn--sm" data-export-csv>${icon('download', 14)} ${tt('Export CSV', 'تصدير CSV')}</button>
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
    caption.innerHTML = `${icon('calendar', 14)} ${tt('Showing', 'عرض')} <strong>${valid.length}</strong> ${tt('orders', 'طلب')} · ${rangeLabel}`;

    let series;
    if (stateFilters.range === 'today') {
      series = buildHourlySeries(paid);
    } else {
      series = buildDailySeries(paid, range);
    }
    const countSeries = stateFilters.range === 'today'
      ? buildHourlyCountSeries(filtered)
      : buildDailyCountSeries(filtered, range);

    const sourceSegments = [
      { label: tt('Website', 'الموقع'), value: sum(paid.filter((o) => o.source === 'website'), (o) => o.total), count: paid.filter((o) => o.source === 'website').length, color: CHART_COLORS[0] },
      { label: tt('POS', 'الكاشير'), value: sum(paid.filter((o) => o.source === 'pos'), (o) => o.total), count: paid.filter((o) => o.source === 'pos').length, color: CHART_COLORS[1] },
      { label: tt('Talabat', 'طلبات'), value: sum(paid.filter((o) => o.source === 'talabat'), (o) => o.total), count: paid.filter((o) => o.source === 'talabat').length, color: CHART_COLORS[2] },
    ];
    const talabatPaid = paid.filter((o) => o.source === 'talabat');
    const talabatOrders = filtered.filter((o) => o.source === 'talabat');
    const talabatSettled = talabatOrders.filter((o) => o.payment.settlement?.status === 'settled');
    const talabatPending = talabatOrders.filter((o) => o.payment.settlement?.status === 'pending');
    const discountMap = new Map();
    paid.forEach((order) => {
      if (!order.discount) return;
      const entry = discountMap.get(order.discount.code) || { code: order.discount.code, codeAr: order.discount.codeAr, count: 0, amount: 0 };
      entry.count += 1;
      entry.amount += order.discount.amount || 0;
      discountMap.set(order.discount.code, entry);
    });
    const discountsUsed = [...discountMap.values()].sort((a, b) => b.amount - a.amount);
    const cancelMap = new Map();
    cancelled.forEach((order) => {
      const reason = (isArabic() ? order.cancelReasonAr || order.cancelReason : order.cancelReason) || tt('No reason recorded', 'لا يوجد سبب مسجل');
      const entry = cancelMap.get(reason) || { reason, count: 0, total: 0 };
      entry.count += 1;
      entry.total += order.total;
      cancelMap.set(reason, entry);
    });
    const cancellationReasons = [...cancelMap.values()].sort((a, b) => b.count - a.count);
    const typeSegments = [
      { key: 'delivery', label: 'Delivery', labelAr: 'توصيل' },
      { key: 'pickup', label: 'Pickup', labelAr: 'استلام' },
      { key: 'dine-in', label: 'Dine-in', labelAr: 'في الصالة' },
      { key: 'takeaway', label: 'Takeaway', labelAr: 'تيك أواي' },
    ].map((t, i) => ({
      ...t,
      value: sum(paid.filter((o) => o.type === t.key), (o) => o.total),
      count: paid.filter((o) => o.type === t.key).length,
      color: CHART_COLORS[(i + 2) % CHART_COLORS.length],
    })).filter((t) => t.value || t.count);
    const paymentSegments = [
      { key: 'cash', label: 'Cash', labelAr: 'كاش' },
      { key: 'card', label: 'Card', labelAr: 'بطاقة' },
      { key: 'online', label: 'Online', labelAr: 'أونلاين' },
    ].map((p, i) => ({
      ...p,
      value: sum(paid.filter((o) => o.payment.method === p.key), (o) => o.total),
      count: paid.filter((o) => o.payment.method === p.key).length,
      color: CHART_COLORS[(i + 3) % CHART_COLORS.length],
    })).filter((p) => p.value || p.count);

    const productMap = new Map();
    paid.forEach((order) => order.items.forEach((item) => {
      const entry = productMap.get(item.productId) || { name: item.name, nameAr: item.nameAr, art: item.art, qty: 0, revenue: 0 };
      entry.qty += item.qty;
      entry.revenue += item.lineTotal;
      productMap.set(item.productId, entry);
    }));
    const topProducts = [...productMap.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 8);

    const typeTotal = sum(typeSegments, (t) => t.value) || 1;
    const statusCounts = Object.keys(STATUS).filter((key) => key !== 'rejected').map((key) => ({
      key,
      label: STATUS[key].label,
      count: filtered.filter((o) => o.status === key).length,
      tone: STATUS[key].tone,
    }));
    const rangeShifts = getShifts().filter((s) => {
      const opened = new Date(s.openedAt);
      return opened >= range.start && opened <= range.end;
    });

    const currencyPrefix = tt('EGP ', 'ج.م ');
    content.innerHTML = `
      <div class="kpi-grid kpi-grid--reports">
        ${kpiCard({ label: tt('Net sales', 'صافي المبيعات'), value: money(sales), meta: tt(`${paid.length} paid orders · refunds excluded`, `${paid.length} طلب مدفوع · بدون المسترد`), iconName: 'chart', tone: 'brick', delta: prevValid.length ? relativeDelta(sales, prevSales) : null, deltaLabel: tt('vs prev.', 'مقارنة بالسابق') })}
        ${kpiCard({ label: tt('Orders', 'الطلبات'), value: num(valid.length), meta: tt(`${paid.length} paid · ${cancelled.length} cancelled`, `${paid.length} مدفوع · ${cancelled.length} ملغي`), iconName: 'clipboard', tone: 'amber', delta: prevValid.length ? relativeDelta(valid.length, prevValid.length) : null, deltaLabel: tt('vs prev.', 'مقارنة بالسابق') })}
        ${kpiCard({ label: tt('Average ticket', 'متوسط الفاتورة'), value: money(avg), meta: tt(`Best day: ${bestDay(series)}`, `أفضل يوم: ${bestDay(series)}`), iconName: 'receipt', tone: 'olive', delta: prevValid.length ? relativeDelta(avg, prevAvg) : null, deltaLabel: tt('vs prev.', 'مقارنة بالسابق') })}
        ${kpiCard({ label: tt('Discounts given', 'الخصومات الممنوحة'), value: money(discounts), meta: tt(`${money(deliveryFees)} delivery fees collected`, `${money(deliveryFees)} رسوم توصيل محصلة`), iconName: 'tag', tone: 'slate' })}
      </div>

      <div class="report-grid">
        <section class="card report-chart-card">
          <div class="card__head">
            <div><h2>${stateFilters.range === 'today' ? tt('Sales by time of day', 'المبيعات حسب الوقت') : tt('Sales by day', 'المبيعات حسب اليوم')}</h2><p>${tt('Paid orders · selected period', 'الطلبات المدفوعة · الفترة المحددة')}</p></div>
            <span class="report-total">${money(sales)}</span>
          </div>
          ${barChart({ labels: series.labels, values: series.values, height: 220, valuePrefix: currencyPrefix })}
        </section>

        <section class="card">
          <div class="card__head"><div><h2>${tt('Sales by channel', 'المبيعات حسب القناة')}</h2><p>${tt('Website, POS and Talabat', 'الموقع والكاشير وطلبات')}</p></div></div>
          ${donutChart(sourceSegments.map((s) => ({ ...s, display: money(s.value) })), { centerLabel: tt('total sales', 'إجمالي المبيعات'), centerValue: money(sales) })}
        </section>
      </div>

      <section class="card report-chart-card">
        <div class="card__head">
          <div><h2>${stateFilters.range === 'today' ? tt('Orders by time of day', 'الطلبات حسب الوقت') : tt('Orders by day', 'الطلبات حسب اليوم')}</h2><p>${tt('All orders in the period, including cancelled', 'كل الطلبات في الفترة، بما فيها الملغاة')}</p></div>
          <span class="report-total">${num(valid.length + cancelled.length)}</span>
        </div>
        ${barChart({ labels: countSeries.labels, values: countSeries.values, height: 190, color: '#e5a23b', valuePrefix: '' })}
      </section>

      <div class="report-grid report-grid--three">
        <section class="card">
          <div class="card__head"><div><h2>${tt('Order types', 'أنواع الطلبات')}</h2><p>${tt('Where the sales happen', 'من أين تأتي المبيعات')}</p></div></div>
          <ul class="breakdown-list">
            ${typeSegments.map((t) => `
              <li>
                <span class="breakdown-list__dot" style="background:${t.color}"></span>
                <div class="breakdown-list__copy"><strong>${esc(tt(t.label, t.labelAr))}</strong><span>${tt(`${t.count} orders`, `${t.count} طلب`)}</span></div>
                <div class="breakdown-list__bar"><span style="width:${Math.round((t.value / typeTotal) * 100)}%;background:${t.color}"></span></div>
                <strong class="breakdown-list__value">${money(t.value)}</strong>
              </li>
            `).join('') || `<li class="muted">${tt('No orders in this period.', 'لا طلبات في هذه الفترة.')}</li>`}
          </ul>
        </section>
        <section class="card">
          <div class="card__head"><div><h2>${tt('Payment methods', 'طرق الدفع')}</h2><p>${tt('How customers paid', 'كيف دفع العملاء')}</p></div></div>
          <ul class="breakdown-list">
            ${paymentSegments.map((p) => `
              <li>
                <span class="breakdown-list__dot" style="background:${p.color}"></span>
                <div class="breakdown-list__copy"><strong>${esc(tt(p.label, p.labelAr))}</strong><span>${tt(`${p.count} orders`, `${p.count} طلب`)}</span></div>
                <div class="breakdown-list__bar"><span style="width:${Math.round((p.value / (sales || 1)) * 100)}%;background:${p.color}"></span></div>
                <strong class="breakdown-list__value">${money(p.value)}</strong>
              </li>
            `).join('') || `<li class="muted">${tt('No payments in this period.', 'لا مدفوعات في هذه الفترة.')}</li>`}
          </ul>
          ${refundAmount ? `<p class="table-note">${icon('refresh', 13)} ${tt(`${money(refundAmount)} refunded in ${refunds.length} order${refunds.length === 1 ? '' : 's'}.`, `تم استرداد ${money(refundAmount)} في ${refunds.length} طلب.`)}</p>` : ''}
        </section>
        <section class="card">
          <div class="card__head"><div><h2>${tt('Order statuses', 'حالات الطلبات')}</h2><p>${tt('All orders in period', 'كل الطلبات في الفترة')}</p></div></div>
          <ul class="status-count-list">
            ${statusCounts.map((s) => `
              <li><span class="badge badge--${s.tone}"><span class="badge__dot"></span>${esc(labelOf({ label: s.label, labelAr: STATUS[s.key]?.labelAr }, s.label))}</span><strong>${s.count}</strong></li>
            `).join('')}
          </ul>
        </section>
      </div>

      <div class="report-grid report-grid--wide">
        <section class="card card--flush">
          <div class="card__head card__head--pad">
            <div><h2>${tt('Best-selling products', 'الأكثر مبيعًا')}</h2><p>${tt('Ranked by revenue in the selected period.', 'مرتبة حسب الإيراد في الفترة المحددة.')}</p></div>
            <span class="badge badge--soft badge--slate">${tt(`${topProducts.length} products`, `${topProducts.length} منتج`)}</span>
          </div>
          <div class="table-wrap">
            <table class="table table--report-products">
              <thead><tr><th>#</th><th>${tt('Product', 'المنتج')}</th><th>${tt('Units', 'الوحدات')}</th><th>${tt('Revenue', 'الإيراد')}</th><th>${tt('Share', 'الحصة')}</th></tr></thead>
              <tbody>
                ${topProducts.map((product, i) => `
                  <tr>
                    <td><span class="rank-pill">${String(i + 1).padStart(2, '0')}</span></td>
                    <td><div class="menu-product menu-product--sm"><span class="menu-product__art"><img src="assets/img/food/${esc(product.art || 'kebda')}.svg" alt=""></span><strong>${esc(tt(product.name, product.nameAr || product.name))}</strong></div></td>
                    <td>${num(product.qty)}</td>
                    <td><strong>${money(product.revenue)}</strong></td>
                    <td>
                      <div class="share-bar"><span style="width:${Math.round((product.revenue / (sales || 1)) * 100)}%"></span></div>
                      <small>${Math.round((product.revenue / (sales || 1)) * 100)}%</small>
                    </td>
                  </tr>
                `).join('') || `<tr><td colspan="5" class="table-empty">${tt('No product sales in this period.', 'لا مبيعات منتجات في هذه الفترة.')}</td></tr>`}
              </tbody>
            </table>
          </div>
        </section>

        <section class="card">
          <div class="card__head"><div><h2>${tt('Cancellations', 'الإلغاءات')}</h2><p>${tt('With recorded reasons', 'مع الأسباب المسجلة')}</p></div><span class="badge badge--soft badge--red">${cancelled.length}</span></div>
          ${cancellationReasons.length ? `<ul class="reason-summary">${cancellationReasons.slice(0, 4).map((r) => `<li><span>${esc(r.reason)}</span><strong>${r.count}</strong></li>`).join('')}</ul>` : ''}
          <ul class="cancellation-list">
            ${cancelled.slice(0, 6).map((order) => `
              <li>
                <div><strong>${esc(order.number)}</strong><span>${esc(fmtDateTime(order.createdAt))}</span></div>
                <p>${esc((isArabic() ? order.cancelReasonAr || order.cancelReason : order.cancelReason) || tt('No reason recorded', 'لا يوجد سبب مسجل'))}</p>
                <span class="cancellation-list__amount">${money(order.total)}</span>
              </li>
            `).join('') || `<li class="muted small">${tt('No cancellations in this period. Nice.', 'لا إلغاءات في هذه الفترة. تمام.')}</li>`}
          </ul>
        </section>
      </div>

      <div class="report-grid">
        <section class="card">
          <div class="card__head"><div><h2>${tt('Talabat settlement', 'تسوية طلبات')}</h2><p>${tt('Kept separate from cash and Paymob', 'منفصلة عن الكاش وPaymob')}</p></div><span class="badge badge--soft badge--amber">${tt('Marketplace', 'ماركت بليس')}</span></div>
          <div class="settlement-grid">
            <div><span>${tt('Orders', 'الطلبات')}</span><strong>${num(talabatOrders.length)}</strong></div>
            <div><span>${tt('Sales', 'المبيعات')}</span><strong>${money(sum(talabatPaid, (o) => o.total))}</strong></div>
            <div><span>${tt('Settled', 'تمت تسويتها')}</span><strong>${talabatSettled.length}</strong></div>
            <div><span>${tt('Pending', 'معلقة')}</span><strong>${talabatPending.length}</strong></div>
          </div>
          <p class="table-note">${icon('info', 13)} ${tt('Talabat settles directly with the restaurant. These amounts are never added to the cash drawer.', 'طلبات تسوي مباشرة مع المطعم. هذه المبالغ لا تُضاف لدرج النقدية.')}</p>
        </section>
        <section class="card">
          <div class="card__head"><div><h2>${tt('Discounts used', 'الخصومات المستخدمة')}</h2><p>${tt('Website coupons and staff discounts', 'كوبونات الموقع وخصومات الموظفين')}</p></div><span class="badge badge--soft badge--slate">${discountsUsed.length}</span></div>
          <ul class="discount-usage">
            ${discountsUsed.slice(0, 6).map((d) => `
              <li><span><strong>${esc(tt(d.code, d.codeAr || d.code))}</strong><small>${tt(`${d.count} uses`, `${d.count} استخدام`)}</small></span><strong>${money(d.amount)}</strong></li>
            `).join('') || `<li class="muted small">${tt('No discounts in this period.', 'لا خصومات في هذه الفترة.')}</li>`}
          </ul>
        </section>
      </div>

      <section class="card card--flush">
        <div class="card__head card__head--pad">
          <div><h2>${tt('Shift reconciliation', 'مطابقة الورديات')}</h2><p>${tt('Shifts opened in this period.', 'الورديات المفتوحة في هذه الفترة.')}</p></div>
          <a href="#/admin/shifts" class="link-btn">${tt('Open shifts', 'فتح الورديات')} ${icon('arrowRight', 14)}</a>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>${tt('Cashier', 'الكاشير')}</th><th>${tt('Opened', 'فُتحت')}</th><th>${tt('Orders', 'الطلبات')}</th><th>${tt('Cash sales', 'مبيعات كاش')}</th><th>${tt('Expected', 'المتوقع')}</th><th>${tt('Counted', 'المعدود')}</th><th>${tt('Variance', 'الفرق')}</th></tr></thead>
            <tbody>
              ${rangeShifts.map((shift) => {
                const s = shift.status === 'open' ? getShiftSummary(shift) : (shift.summary || {});
                const variance = shift.variance;
                return `
                  <tr>
                    <td>${esc(getState().staff.find((s) => s.id === shift.staffId)?.nameAr || shift.staffName)}</td>
                    <td>${esc(fmtDateTime(shift.openedAt))}</td>
                    <td>${s.ordersCount ?? '—'}</td>
                    <td>${money(s.cashSales || 0)}</td>
                    <td>${shift.expectedCash != null ? money(shift.expectedCash) : tt('Open', 'مفتوحة')}</td>
                    <td>${shift.closingCash != null ? money(shift.closingCash) : '—'}</td>
                    <td>${variance != null ? `<span class="variance ${variance === 0 ? 'variance--ok' : variance > 0 ? 'variance--over' : 'variance--short'}">${variance > 0 ? '+' : ''}${money(variance)}</span>` : '—'}</td>
                  </tr>
                `;
              }).join('') || `<tr><td colspan="7" class="table-empty">${tt('No shifts in this period.', 'لا ورديات في هذه الفترة.')}</td></tr>`}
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
      ['Order', 'Created', 'Source', 'Source reference', 'Type', 'Customer', 'Phone', 'Status', 'Subtotal', 'Discount code', 'Discount', 'Delivery', 'Tax', 'Total', 'Payment method', 'Payment status', 'Payment reference', 'Terminal reference', 'Talabat settlement', 'Cancellation reason'],
      ...filterRange(getOrders(), range).map((o) => [
        o.number, fmtDateTime(o.createdAt), o.source, o.sourceRef || '', o.type, o.customer.name, o.customer.phone,
        o.status, o.subtotal, o.discount?.code || '', o.discount?.amount || 0, o.deliveryFee, o.tax, o.total,
        o.payment.method, o.payment.status, o.payment.reference || '', o.payment.terminalRef || '',
        o.payment.settlement?.status || '', o.cancelReason || '',
      ]),
    ];
    downloadFile(`kebda-orders-${dayKey(range.start)}-${dayKey(range.end)}.csv`, toCsv(rows), 'text/csv;charset=utf-8');
    toast(tt('CSV exported.', 'تم تصدير CSV.'), { type: 'success' });
  });
  paint();
  updateRangeUI();

  const unsubscribe = subscribe((meta) => {
    if (!meta) return;
    if (['sync', 'order.created', 'order.status', 'order.cancelled', 'order.paid', 'order.refunded', 'shift.opened', 'shift.closed', 'demo.reset'].includes(meta.type)) paint();
  });

  return () => unsubscribe();
}

function buildDailyCountSeries(orders, range) {
  const days = [];
  const cursor = new Date(range.start);
  cursor.setHours(0, 0, 0, 0);
  const limit = new Date(range.end);
  limit.setHours(23, 59, 59, 999);
  let guard = 0;
  while (cursor <= limit && guard < 62) {
    const key = dayKey(cursor);
    days.push({
      label: guard > 0 && cursor.getDate() === 1
        ? new Intl.DateTimeFormat(tt('en-EG', 'ar-EG-u-nu-latn'), { month: 'short' }).format(cursor)
        : String(cursor.getDate()),
      value: orders.filter((o) => dayKey(o.createdAt) === key).length,
    });
    cursor.setDate(cursor.getDate() + 1);
    guard += 1;
  }
  return { labels: days.map((d) => d.label), values: days.map((d) => d.value) };
}

function buildHourlyCountSeries(orders) {
  const buckets = [
    { label: tt('12a', '12ص'), from: 0, to: 3 },
    { label: tt('3a', '3ص'), from: 3, to: 6 },
    { label: tt('6a', '6ص'), from: 6, to: 9 },
    { label: tt('9a', '9ص'), from: 9, to: 12 },
    { label: tt('12p', '12م'), from: 12, to: 15 },
    { label: tt('3p', '3م'), from: 15, to: 18 },
    { label: tt('6p', '6م'), from: 18, to: 21 },
    { label: tt('9p', '9م'), from: 21, to: 24 },
  ];
  return {
    labels: buckets.map((b) => b.label),
    values: buckets.map((b) => orders.filter((o) => {
      const h = new Date(o.createdAt).getHours();
      return h >= b.from && h < b.to;
    }).length),
  };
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
        ? new Intl.DateTimeFormat(langLocale(), { month: 'short' }).format(cursor)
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
