// Page « Aujourd'hui » : ce que voit l'utilisateur après sa connexion.
import { $, esc, load, save, applySettings, registerSW, tabbar, toast } from './common.js';
import { ICON, SILHOUETTE } from './icons.js';
import { MEMBERS, DEMO_ME } from './data.js';
import { commons, proximity } from './match.js';
import { WINK_ICON, WINK_MEANING, sendWink, winked, winkMessage } from './wink.js';

const state = load();
applySettings(state.settings);
registerSW();

if (!state.user) location.replace('index.html');

const app = $('#app');
// Démo : les champs absents de votre profil sont complétés par un profil d'exemple
const me = { ...DEMO_ME, ...(state.user || {}) };

// 3 propositions par jour : les plus proches d'abord, puis les plus compatibles.
// Jamais mis en avant : ceux qui ont fait « Passer » sur vous, ceux que vous avez passés ou bloqués.
// (En production, cette sélection est faite par le serveur.)
const excluded = new Set([...(state.passed || []), ...(state.blocked || [])]);
const TODAY = Object.values(MEMBERS)
  .filter((m) => !m.passedYou && !excluded.has(m.id) && !state.chats?.[m.id])
  .map((m) => ({ m, p: proximity(me, m), n: commons(me, m).shared.length }))
  .sort((x, y) => x.p.rank - y.p.rank || y.n - x.n)
  .slice(0, 3);

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Bonsoir' : h < 18 ? 'Bonjour' : 'Bonsoir';
}
const today = () => new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const place = (m) => `${m.city}${m.district ? ` ${m.district}` : ''}`;
const last = (thread) => [...thread].reverse().find((x) => x.type === 'text' || x.type === 'coffee');

function card({ m, p, n }) {
  const [a, b] = m.photos[0];
  return `
    <a class="day-card" href="membre.html?id=${encodeURIComponent(m.id)}">
      <span class="portrait" style="--a:${a};--b:${b}">${SILHOUETTE}</span>
      <span class="day-id">
        ${m.likedYou ? '<span class="noticed">Il vous a remarqué</span>' : ''}
        <span class="day-name">${esc(m.firstName)} <span class="age">${m.age}</span>${m.verified ? `<span class="verified">${ICON.verified}</span>` : ''}</span>
        <span class="day-place">${esc(place(m))}${p.label ? ` · <b>${esc(p.label)}</b>` : ''}</span>
      </span>
      <span class="day-common"><em>${n}</em> en commun</span>
    </a>`;
}

function render() {
  const u = state.user;
  const verified = state.verification === 'verified';
  const noticed = Object.values(MEMBERS).filter((x) => x.likedYou && !excluded.has(x.id));
  const chats = Object.entries(state.chats || {})
    .map(([id, thread]) => ({ m: MEMBERS[id], thread, last: last(thread) }))
    .filter((x) => x.m);

  app.innerHTML = `
    <div class="topbar">
      <a class="brand" href="app.html" aria-label="Solaire, aujourd’hui">${ICON.mark}<span class="brand-name">Solaire</span></a>
    </div>

    <header class="hello">
      <p class="eyebrow">${esc(today())}</p>
      <h1 class="title">${greeting()}, <em>${esc(u.firstName)}</em>.</h1>
    </header>

    ${state.settings.guideDone ? '' : `
      <section class="guide" aria-label="Comment ça marche">
        <p class="eyebrow">Comment ça marche</p>
        <ol class="guide-steps">
          <li><b>Intéressé</b><span>Il est prévenu si c’est réciproque. Répondez à sa question au passage.</span></li>
          <li><b>Clin d’œil</b><span>Un geste léger : « Vous m’intriguez ». 10 par jour.</span></li>
          <li><b>Passer</b><span>Le profil ne vous sera plus proposé.</span></li>
          <li><b>C’est réciproque</b><span>La conversation s’ouvre. Quand le courant passe, proposez un verre.</span></li>
        </ol>
        <button class="btn btn-ghost btn-block" type="button" data-guide-done>J’ai compris</button>
      </section>`}

    ${verified ? '' : `
      <div class="notice">
        ${ICON.clock}
        <span><strong>Vérification en cours</strong>Votre profil sera visible après validation.</span>
      </div>`}

    <section class="block">
      <div class="block-head">
        <p class="eyebrow">Vos propositions du jour · ${TODAY.length}</p>
      </div>
      <div class="day-row">${TODAY.map(card).join('')}</div>
      <p class="fineprint">Nouvelles propositions demain. Prenez le temps de les découvrir.</p>
      <a class="btn btn-ghost btn-block" href="proches.html" style="margin-top:14px">Voir tous les voisins</a>
    </section>

    ${winksBlock()}

    ${noticed.length ? `
      <section class="block noticed-block">
        <p class="eyebrow">Ils vous ont remarqué · ${noticed.length}</p>
        <div class="noticed-row">
          ${noticed.map((x) => `
            <a class="noticed-item" href="membre.html?id=${encodeURIComponent(x.id)}">
              <span class="portrait" style="--a:${x.photos[0][0]};--b:${x.photos[0][1]}">${SILHOUETTE}</span>
              <span>${esc(x.firstName)}, ${x.age}</span>
            </a>`).join('')}
        </div>
      </section>` : ''}

    <section class="block">
      <div class="block-head">
        <p class="eyebrow">Conversations</p>
        ${chats.length ? '<a class="block-link" href="messages.html">Tout voir</a>' : ''}
      </div>
      ${chats.length ? `<div class="conv-list">${chats.slice(0, 3).map(convRow).join('')}</div>`
        : '<p class="empty-line">Quand un intérêt est réciproque, la conversation s’ouvre ici.</p>'}
    </section>

    ${tabbar('today', { messages: chats.filter((c) => c.last?.from === 'them').length })}
  `;
}

/* ---------- Clins d'œil reçus ---------- */
function winksBlock() {
  const list = Object.values(MEMBERS).filter((x) => x.winkedYou && !excluded.has(x.id) && !state.chats?.[x.id]);
  if (!list.length) return '';
  return `
    <section class="block">
      <p class="eyebrow" style="margin-bottom:12px">Clins d’œil reçus · ${list.length}</p>
      <div class="wink-list">${list.map((x) => {
        const [a, b] = x.photos[0];
        return `
        <div class="wink-row">
          <a class="portrait conv-avatar" href="membre.html?id=${encodeURIComponent(x.id)}" style="--a:${a};--b:${b}" aria-label="Voir le profil de ${esc(x.firstName)}">${SILHOUETTE}</a>
          <a class="wink-main" href="membre.html?id=${encodeURIComponent(x.id)}">
            <span class="conv-name">${esc(x.firstName)}, ${x.age} <span class="muted small">· ${esc(place(x))}</span></span>
            <span class="wink-text">${WINK_ICON}Vous fait un clin d’œil · ${WINK_MEANING}</span>
          </a>
          <button class="wink-back" type="button" data-wink-back="${esc(x.id)}">Renvoyer</button>
        </div>`;
      }).join('')}</div>
    </section>`;
}

app.addEventListener('click', (e) => {
  if (e.target.closest('[data-guide-done]')) { state.settings.guideDone = true; save(state); render(); return; }
  const id = e.target.closest('[data-wink-back]')?.dataset.winkBack;
  if (!id) return;
  const r = sendWink(state, id);
  toast(winkMessage(r, MEMBERS[id].firstName));
  if (r === 'mutual') setTimeout(() => (location.href = `conversation.html?id=${encodeURIComponent(id)}`), 900);
  else render();
});

export function convRow({ m, last: l }) {
  const [a, b] = m.photos[0];
  const text = !l ? 'Dites-lui bonjour' : l.type === 'coffee' ? 'Proposition : un verre' : `${l.from === 'me' ? 'Vous : ' : ''}${l.text}`;
  return `
    <a class="conv" href="conversation.html?id=${encodeURIComponent(m.id)}">
      <span class="portrait conv-avatar" style="--a:${a};--b:${b}">${SILHOUETTE}</span>
      <span class="conv-main">
        <span class="conv-name">${esc(m.firstName)}</span>
        <span class="conv-text">${esc(text)}</span>
      </span>
      ${l?.from === 'them' ? '<i class="conv-dot" aria-label="Nouveau message"></i>' : ''}
    </a>`;
}

render();
