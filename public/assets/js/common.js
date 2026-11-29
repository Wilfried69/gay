// Outils partagés par les 3 pages.
import { SILHOUETTE } from './icons.js';

export const $ = (sel, el = document) => el.querySelector(sel);
export const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

/* ---------- Stockage local (maquette, avant l'API PHP) ---------- */
const KEY = 'alcove:v1';
const DEFAULTS = {
  user: null,               // { firstName, birthdate, email, intention, bio, prompt, interests, photos: [thumb] }
  verification: 'none',     // none | pending | verified | rejected
  settings: { discreet: false, showDistance: true, paused: false, theme: 'auto' },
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

/* ---------- Thème et mode discret ---------- */
export function applySettings(settings) {
  const root = document.documentElement;
  if (settings.theme === 'auto') delete root.dataset.theme; else root.dataset.theme = settings.theme;
  // Mode discret : un titre d'onglet neutre.
  document.title = settings.discreet ? 'Carnet' : (document.body.dataset.title || 'Alcôve');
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
