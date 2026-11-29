// Espace « Voisins » : tous les profils autour de vous, à passer ou à marquer d'un intérêt.
import { $, esc, load, save, applySettings, registerSW, toast, tabbar } from './common.js';
import { ICON, SILHOUETTE } from './icons.js';
import { MEMBERS, DEMO_ME } from './data.js';
import { commons, proximity } from './match.js';
import { WINK_ICON, sendWink, winked, winkMessage } from './wink.js';

const state = load();
applySettings(state.settings);
registerSW();

if (!state.user) location.replace('index.html');

const app = $('#app');
// Démo : les champs absents de votre profil sont complétés par un profil d'exemple
const me = { ...DEMO_ME, ...(state.user || {}) };
const place = (m) => `${m.city}${m.district ? ` ${m.district}` : ''}`;
// « Voisins » : même arrondissement puis arrondissements limitrophes ; « Ailleurs » : le reste
const GROUPS = [
  [1, 'Voisins'],
  [2, 'Ailleurs'],
];

// Jamais affichés : ceux qui vous ont passé, ceux que vous avez passés ou bloqués, conversations ouvertes.
// (En production, cette liste vient du serveur.)
function list() {
  const excluded = new Set([...(state.passed || []), ...(state.blocked || [])]);
  return Object.values(MEMBERS)
    .filter((m) => !m.passedYou && !excluded.has(m.id) && !state.chats?.[m.id])
    .map((m) => ({ m, p: proximity(me, m), n: commons(me, m).shared.length, liked: (state.liked || []).includes(m.id) }))
    .sort((x, y) => x.p.rank - y.p.rank || y.n - x.n);
}

function card({ m, n, liked }) {
  const [a, b] = m.photos[0];
  const href = `membre.html?id=${encodeURIComponent(m.id)}`;
  return `
    <article class="near-row" data-id="${esc(m.id)}">
      <a class="near-thumb portrait" href="${href}" style="--a:${a};--b:${b}" aria-label="Voir le profil de ${esc(m.firstName)}">${SILHOUETTE}</a>
      <div class="near-info">
        <a class="near-name" href="${href}">${esc(m.firstName)} <span class="age">${m.age}</span>${m.verified ? `<span class="verified">${ICON.verified}</span>` : ''}</a>
        <span class="near-place">${esc(place(m))}</span>
        <span class="near-meta"><em>${n}</em> en commun${m.likedYou ? ' · <b>Il vous a remarqué</b>' : m.winkedYou ? ' · <b>Clin d’œil reçu</b>' : ''}</span>
        <div class="near-actions">
          ${liked
            ? '<span class="near-sent">Intérêt envoyé</span>'
            : `<button class="near-btn" type="button" data-pass="${esc(m.id)}" aria-label="Passer ${esc(m.firstName)}">Passer</button>
               <button class="near-btn wink ${winked(state, m.id) ? 'on' : ''}" type="button" data-wink="${esc(m.id)}" aria-label="Clin d’œil à ${esc(m.firstName)}">${WINK_ICON}</button>
               <a class="near-btn like" href="${href}&act=like">Intéressé</a>`}
        </div>
      </div>
    </article>`;
}

function render() {
  const items = list();
  const groups = GROUPS.map(([rank, label]) => [label, items.filter((x) => Math.max(1, Math.min(x.p.rank, 2)) === rank)]).filter(([, g]) => g.length);

  app.innerHTML = `
    <div class="topbar">
      <h1 class="title">Voisins</h1>
    </div>
    <p class="muted small" style="margin:-8px 0 22px">Les profils autour de vous${me.district ? `, à partir de ${esc(place(me))}` : ''}. Seul l’arrondissement est affiché, jamais la position.</p>

    ${groups.length ? groups.map(([label, g]) => `
      <section class="near-group">
        <p class="eyebrow">${esc(label)} · ${g.length}</p>
        <div class="near-list">${g.map(card).join('')}</div>
      </section>`).join('')
      : `<div class="empty">
           <p class="eyebrow">Vous avez tout vu</p>
           <p class="muted">De nouveaux profils arrivent chaque jour. Revenez demain.</p>
         </div>`}

    ${tabbar('nearby')}
  `;
}

app.addEventListener('click', (e) => {
  const w = e.target.closest('[data-wink]')?.dataset.wink;
  if (w) {
    const r = sendWink(state, w);
    toast(winkMessage(r, MEMBERS[w].firstName));
    if (r === 'mutual') setTimeout(() => (location.href = `conversation.html?id=${encodeURIComponent(w)}`), 900);
    else render();
    return;
  }
  const id = e.target.closest('[data-pass]')?.dataset.pass;
  if (!id) return;
  const el = app.querySelector(`.near-row[data-id="${CSS.escape(id)}"]`);
  state.passed = [...new Set([...(state.passed || []), id])];
  save(state);
  toast(`${MEMBERS[id]?.firstName || 'Profil'} passé`);
  el?.classList.add('leaving');
  setTimeout(render, 260);
});

render();
