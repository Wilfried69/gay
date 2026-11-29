// Outils partagés par les 3 pages.
import { SILHOUETTE } from './icons.js';

export const $ = (sel, el = document) => el.querySelector(sel);
export const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

/* ---------- Stockage local (maquette, avant l'API PHP) ---------- */
const KEY = 'solaire:v1';
const DEFAULTS = {
  user: null,               // { firstName, birthdate, email, intention, bio, prompt, interests, photos: [thumb] }
  verification: 'none',     // none | pending | verified | rejected
  settings: { discreet: false, paused: false },
};

export function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...DEFAULTS, ...saved, settings: { ...DEFAULTS.settings, ...saved.settings } };
  } catch {
    return structuredClone(DEFAULTS);
  }
}
export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}
export function reset() {
  try { localStorage.removeItem(KEY); } catch { /* rien */ }
}

/* ---------- Mode discret ---------- */
export function applySettings(settings) {
  // Mode discret : un titre d'onglet neutre.
  document.title = settings.discreet ? 'Carnet' : (document.body.dataset.title || 'Solaire');
}

/* ---------- Âge ---------- */
export function ageFrom(birthdate) {
  const b = new Date(birthdate);
  if (Number.isNaN(b.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
  return age;
}

/* ---------- Portrait (photo ou silhouette) ---------- */
export function portrait(src, cls = '', label = 'Photo de profil') {
  return `<div class="portrait ${cls}" style="--a:#2E2822;--b:#9C8466" role="img" aria-label="${esc(label)}">${
    src ? `<img src="${esc(src)}" alt="">` : SILHOUETTE
  }</div>`;
}

/* ---------- Toast ---------- */
export function toast(msg) {
  $$('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 2700);
}

/* ---------- Feuille du bas ---------- */
export function openSheet(html) {
  const layer = document.createElement('div');
  layer.innerHTML = `<div class="backdrop" data-close></div>
    <div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  document.body.append(layer);
  const sheet = $('.sheet', layer);
  const prev = document.activeElement;
  const close = () => { layer.remove(); document.removeEventListener('keydown', onKey); prev?.focus?.(); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  layer.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close(); });
  sheet.querySelector('button, input, a')?.focus();
  return { sheet, close };
}

/* ---------- Photos : redimension + suppression des métadonnées ---------- */
// Le passage par un canvas supprime les données EXIF (dont la position GPS).
export async function processPhoto(file, max = 1600) {
  const img = await loadImage(file);
  const big = drawScaled(img, max);
  const thumb = drawScaled(img, 800);
  const blob = await encode(big);
  return { blob, thumb: thumb.toDataURL(webpOk() ? 'image/webp' : 'image/jpeg', 0.78) };
}
async function loadImage(file) {
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* repli */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}
function drawScaled(img, max) {
  const w = img.width, h = img.height;
  const k = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c;
}
let _webp;
function webpOk() {
  if (_webp === undefined) {
    const c = document.createElement('canvas'); c.width = c.height = 1;
    _webp = c.toDataURL('image/webp').startsWith('data:image/webp');
  }
  return _webp;
}
function encode(canvas) {
  return new Promise((r) => canvas.toBlob(r, webpOk() ? 'image/webp' : 'image/jpeg', 0.82));
}

/* ---------- PWA ---------- */
export function registerSW() {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
}

/* ---------- Barre d'onglets (pages connectées) ---------- */
const TAB_ICONS = {
  today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="13" r="5"/><path d="M3 18h18M12 3v3M4.9 6.9l2.1 2.1M19.1 6.9 17 9"/></svg>',
  nearby: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><rect x="11" y="11" width="2" height="2" fill="currentColor" stroke="none"/></svg>',
  messages: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="miter" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  profile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/></svg>',
};
export function tabbar(active, badges = {}) {
  const tabs = [['today', 'app.html', 'Aujourd’hui'], ['nearby', 'proches.html', 'Voisins'], ['messages', 'messages.html', 'Messages'], ['profile', 'profil.html', 'Mon profil']];
  return `<nav class="tabbar" aria-label="Navigation principale">${tabs.map(([k, href, label]) => `
    <a class="tab" href="${href}" ${k === active ? 'aria-current="page"' : ''}>${TAB_ICONS[k]}<span>${label}</span>${badges[k] ? `<i class="pip" aria-label="${badges[k]} nouveau${badges[k] > 1 ? 'x' : ''}"></i>` : ''}</a>`).join('')}
  </nav>`;
}

/* ---------- API du serveur ---------- */
// api('home'), api('like', { body: { id } }), api('me/photo', { form }) ; GET par défaut, POST dès qu'il y a un corps.
export async function api(route, { body, form, query, method, quiet } = {}) {
  const url = new URL('api/', location.href);
  url.searchParams.set('r', route);
  for (const [k, v] of Object.entries(query || {})) url.searchParams.set(k, v);
  const opts = { method: method || (body || form ? 'POST' : 'GET'), credentials: 'same-origin', headers: { 'X-Solaire': '1' } };
  if (form) opts.body = form;
  else if (body) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
  let res;
  try { res = await fetch(url, opts); } catch { throw new Error('Pas de connexion. Vérifiez votre réseau.'); }
  const data = await res.json().catch(() => null);
  if (res.status === 401 && !quiet) { location.replace('index.html'); throw new Error('Session expirée'); }
  if (!res.ok) throw Object.assign(new Error(data?.error || 'Une erreur est survenue.'), { status: res.status });
  return data;
}
// Message d'erreur lisible pour l'utilisateur
export const oops = (e) => toast(e?.message || 'Une erreur est survenue.');

// Vignette photo (span, utilisable dans un lien) ; silhouette si pas de photo
export const photoBox = (url, cls = '', label = '') =>
  `<span class="portrait ${cls}" style="--a:#2E2822;--b:#9C8466"${label ? ` role="img" aria-label="${esc(label)}"` : ''}>${url ? `<img src="${esc(url)}" alt="" loading="lazy">` : SILHOUETTE}</span>`;

// Écran de chargement discret
export const loading = (el) => { el.innerHTML = '<div class="loading" role="status" aria-label="Chargement"><i></i><i></i><i></i></div>'; };
