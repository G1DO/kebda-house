/**
 * Lightweight bilingual layer for the Kebda House prototype.
 * English is the source language; Arabic is provided inline with tt().
 * Data records carry *Ar fields and are read through pickText()/labelOf().
 */
import { icon } from './icons.js';

const LANG_KEY = 'kebda_house_lang_v1';
const RTL_LANGS = ['ar'];

function detectLang() {
  try {
    const query = new URLSearchParams(window.location.search).get('lang');
    if (query === 'ar' || query === 'en') return query;
  } catch {
    /* no URLSearchParams */
  }
  try {
    const stored = localStorage.getItem(LANG_KEY);
    if (stored === 'ar' || stored === 'en') return stored;
  } catch {
    /* storage unavailable */
  }
  const nav = String(navigator.language || navigator.userLanguage || 'en').toLowerCase();
  return nav.startsWith('ar') ? 'ar' : 'en';
}

let lang = detectLang();

export function getLang() {
  return lang;
}

export function isArabic() {
  return lang === 'ar';
}

export function isRtl() {
  return RTL_LANGS.includes(lang);
}

export function langLocale() {
  return lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-EG';
}

/** Inline translation: English source text plus its Arabic counterpart. */
export function tt(english, arabic) {
  return lang === 'ar' ? arabic : english;
}

/** Pick a field from a record that may have an Arabic twin (name/nameAr). */
export function pickText(record, field = 'name') {
  if (!record) return '';
  const primary = record[field] ?? '';
  const arabic = record[`${field}Ar`] ?? '';
  if (lang === 'ar') return arabic || primary;
  return primary || arabic;
}

/** Pick label/labelAr from status, source, type, payment, role metadata. */
export function labelOf(meta, fallback = '') {
  if (!meta) return fallback;
  if (typeof meta === 'string') return meta;
  return lang === 'ar' ? (meta.labelAr || meta.label || fallback) : (meta.label || meta.labelAr || fallback);
}

/** Display an order-item snapshot in the active language. */
export function itemText(item, field = 'name') {
  if (!item) return '';
  return lang === 'ar' ? (item[`${field}Ar`] || item[field] || '') : (item[field] || item[`${field}Ar`] || '');
}

function applyDocument() {
  const root = document.documentElement;
  root.lang = lang;
  root.dir = isRtl() ? 'rtl' : 'ltr';
  root.classList.toggle('lang-ar', lang === 'ar');
  root.classList.toggle('lang-en', lang !== 'ar');
  const meta = document.querySelector('meta[name="description"]');
  if (meta) {
    meta.setAttribute(
      'content',
      lang === 'ar'
        ? 'بيت الكبدة — مطبخ الشارع المصري. اطلب كبدة وسجق وهواوشي أونلاين للتوصيل أو الاستلام. نموذج تفاعلي لنظام إدارة مطعم.'
        : 'Kebda House — Egyptian street kitchen. Order kebda, sausage and hawawshi online for delivery or pickup. Interactive restaurant management prototype.'
    );
  }
}

export function initLang() {
  applyDocument();
}

export function setLang(next) {
  if (next !== 'ar' && next !== 'en') return;
  if (next === lang) return;
  lang = next;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* ignore */
  }
  applyDocument();
  window.dispatchEvent(new CustomEvent('lang:change', { detail: { lang } }));
}

export function toggleLang() {
  setLang(lang === 'ar' ? 'en' : 'ar');
}

export function oppositeLangLabel() {
  return lang === 'ar' ? 'English' : 'العربية';
}

export function langButtonLabel() {
  return lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية';
}

export function langToggleHtml(extraClass = '') {
  return `<button type="button" class="lang-btn ${extraClass}" data-lang-toggle aria-label="${langButtonLabel()}" title="${langButtonLabel()}">
    ${icon('globe', 15)}<span>${oppositeLangLabel()}</span>
  </button>`;
}

/** Common brand/entity helpers used across views. */
export function restaurantName(restaurant) {
  return pickText(restaurant, 'name');
}

export function restaurantTagline(restaurant) {
  return pickText(restaurant, 'tagline');
}

export function restaurantAddress(restaurant) {
  return pickText(restaurant, 'address');
}

export function restaurantHours(restaurant) {
  return pickText(restaurant, 'hours');
}

export function restaurantDescription(restaurant) {
  return pickText(restaurant, 'description');
}

export function statusMeta(status) {
  return status;
}

export function itemOptionText(option) {
  return lang === 'ar' ? (option?.choiceNameAr || option?.choiceName || '') : (option?.choiceName || option?.choiceNameAr || '');
}

export function orderAddressText(order, restaurant) {
  const address = customerAddressText(order);
  const area = areaText(restaurant, order?.customer?.area);
  if (area && !address.includes(area)) return `${address}${address ? ', ' : ''}${area}`;
  return address;
}

export function areaText(restaurant, name) {
  if (!isArabic() || !name) return name || '';
  const area = restaurant?.delivery?.areas?.find((a) => a.name === name);
  return area?.nameAr || name;
}

export function customerAddressText(order) {
  if (!order?.customer) return '';
  return lang === 'ar'
    ? (order.customer.addressAr || order.customer.address || '')
    : (order.customer.address || order.customer.addressAr || '');
}

export function customerNoteText(order) {
  if (!order?.customer) return '';
  return lang === 'ar' ? (order.customer.notesAr || order.customer.notes || '') : (order.customer.notes || '');
}

export function customerNameText(customer) {
  if (!customer) return '';
  return lang === 'ar' ? (customer.nameAr || customer.name || '') : (customer.name || customer.nameAr || '');
}

export function preferredTimeStatusText(status) {
  if (status === 'confirmed') return tt('Confirmed', 'مؤكد');
  if (status === 'declined') return tt('Declined', 'مرفوض');
  if (status === 'none') return tt('As soon as possible', 'في أقرب وقت');
  return tt('Requested — awaiting confirmation', 'مطلوب — في انتظار التأكيد');
}

export function preferredTimeText(value) {
  if (!value) return '';
  if (value === 'ASAP' || value === 'asap') return tt('As soon as possible', 'في أقرب وقت');
  if (value === '15' || value === '15 minutes') return tt('In 15 minutes', 'بعد 15 دقيقة');
  if (value === '30' || value === '30 minutes') return tt('In 30 minutes', 'بعد 30 دقيقة');
  if (value === '45' || value === '45 minutes') return tt('In 45 minutes', 'بعد 45 دقيقة');
  if (value === '60' || value === '60 minutes') return tt('In 1 hour', 'بعد ساعة');
  return value;
}
