import { isArabic, langLocale, tt } from './i18n.js';

const formatterCache = new Map();

function cachedFormatter(key, factory) {
  if (!formatterCache.has(key)) formatterCache.set(key, factory());
  return formatterCache.get(key);
}

function numberFormatter(maximumFractionDigits = 2) {
  const locale = langLocale();
  return cachedFormatter(`num:${locale}:${maximumFractionDigits}`, () => new Intl.NumberFormat(locale, { maximumFractionDigits }));
}

function dateFormatter(options, name) {
  const locale = langLocale();
  return cachedFormatter(`date:${locale}:${name}`, () => new Intl.DateTimeFormat(locale, options));
}

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function money(value) {
  const n = Number(value) || 0;
  const formatted = numberFormatter(2).format(Math.round(n * 100) / 100);
  return isArabic() ? `${formatted} ج.م` : `EGP ${formatted}`;
}

export function moneyShort(value) {
  const n = Number(value) || 0;
  const formatted = numberFormatter(0).format(n);
  return isArabic() ? `${formatted} ج.م` : `EGP ${formatted}`;
}

export function num(value) {
  return numberFormatter(0).format(Number(value) || 0);
}

export function pct(value, digits = 0) {
  return `${Number(value).toFixed(digits)}%`;
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function nowIso() {
  return new Date().toISOString();
}

export function dayKey(date = new Date()) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function startOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function fmtTime(date) {
  if (!date) return '—';
  return dateFormatter({ hour: 'numeric', minute: '2-digit' }, 'time').format(new Date(date));
}

export function fmtDate(date) {
  if (!date) return '—';
  return dateFormatter({ weekday: 'short', day: 'numeric', month: 'short' }, 'date').format(new Date(date));
}

export function fmtFullDate(date = new Date()) {
  return dateFormatter({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, 'full').format(new Date(date));
}

export function fmtShortDate(date) {
  if (!date) return '—';
  return dateFormatter({ day: 'numeric', month: 'short' }, 'short').format(new Date(date));
}

export function fmtMonth(date) {
  return dateFormatter({ month: 'short', year: 'numeric' }, 'month').format(new Date(date));
}

export function fmtDateTime(date) {
  if (!date) return '—';
  const d = new Date(date);
  return `${dateFormatter({ weekday: 'short', day: 'numeric', month: 'short' }, 'date').format(d)} · ${dateFormatter({ hour: 'numeric', minute: '2-digit' }, 'time').format(d)}`;
}

export function timeAgo(date) {
  if (!date) return '—';
  const diff = Date.now() - new Date(date).getTime();
  const sec = Math.max(0, Math.floor(diff / 1000));
  if (sec < 45) return tt('just now', 'الآن');
  const min = Math.floor(sec / 60);
  if (min < 60) return tt(`${min}m ago`, `قبل ${min} د`);
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return tt(`${hrs}h ago`, `قبل ${hrs} س`);
  const days = Math.floor(hrs / 24);
  if (days < 7) return tt(`${days}d ago`, `قبل ${days} يوم`);
  return fmtShortDate(date);
}

export function minutesSince(date) {
  return Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 60000));
}

export function fmtDuration(mins) {
  const m = Math.max(0, Math.round(mins));
  if (m < 60) return tt(`${m} min`, `${m} دقيقة`);
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem ? tt(`${h}h ${rem}m`, `${h} س ${rem} د`) : tt(`${h}h`, `${h} ساعة`);
}

export function fmtWaiting(date) {
  const m = minutesSince(date);
  if (m < 1) return tt('< 1 min', 'أقل من دقيقة');
  return fmtDuration(m);
}

export function isToday(date) {
  return dayKey(date) === dayKey();
}

export function isSameDay(a, b) {
  return dayKey(a) === dayKey(b);
}

export function normPhone(phone) {
  return String(phone || '').replace(/\D/g, '');
}

export function fmtPhone(phone) {
  const d = normPhone(phone);
  if (d.length === 11) return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`;
  if (d.length === 10) return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
  return String(phone || '');
}

export function sum(arr, fn = (x) => x) {
  return arr.reduce((total, item) => total + (Number(fn(item)) || 0), 0);
}

export function groupBy(arr, fn) {
  return arr.reduce((groups, item) => {
    const key = fn(item);
    (groups[key] ||= []).push(item);
    return groups;
  }, {});
}

export function sortBy(arr, fn, dir = 'asc') {
  const copy = [...arr];
  copy.sort((a, b) => {
    const av = fn(a);
    const bv = fn(b);
    if (av < bv) return dir === 'asc' ? -1 : 1;
    if (av > bv) return dir === 'asc' ? 1 : -1;
    return 0;
  });
  return copy;
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function debounce(fn, wait = 250) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

export function initials(name) {
  return String(name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');
}

export function downloadFile(filename, content, type = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function toCsv(rows) {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          let s = String(cell ?? '');
          if (typeof cell === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(',')
    )
    .join('\r\n');
}

export function safeGet(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function safeSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function plural(count, singular, pluralForm = `${singular}s`) {
  return `${num(count)} ${count === 1 ? singular : pluralForm}`;
}

export function classNames(...names) {
  return names.filter(Boolean).join(' ');
}

export function range(n) {
  return Array.from({ length: n }, (_, i) => i);
}

export function deburr(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function matchSearch(haystack, needle) {
  return deburr(haystack).includes(deburr(needle).trim());
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 12) return tt('Good morning', 'صباح الخير');
  if (h < 18) return tt('Good afternoon', 'مساء الخير');
  return tt('Good evening', 'مساء الخير');
}

export function weekdayName(date) {
  return dateFormatter({ weekday: 'short' }, 'weekday').format(new Date(date));
}
