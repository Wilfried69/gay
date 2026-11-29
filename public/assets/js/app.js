// Page « Aujourd'hui » : propositions du jour, clins d'œil et intérêts reçus, conversations.
import { $, esc, api, oops, load, save, applySettings, registerSW, tabbar, toast, photoBox, loading } from './common.js';
import { ICON } from './icons.js';
import { WINK_ICON, WINK_MEANING, sendWink, winkMessage } from './wink.js';
import { badge, profileLink, convRow } from './ui.js';

registerSW();
const app = $('#app');
const local = load(); // préférences locales (encart « Comment ça marche »)
let me, home;

const greeting = () => { const h = new Date().getHours(); return h >= 5 && h < 18 ? 'Bonjour' : 'Bonsoir'; };
const today = () => new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

const card = (c) => `
  <a class="day-card" href="${profileLink(c.id)}">
    ${photoBox(c.photo)}
    <span class="day-id">
      ${c.likedYou ? '<span class="noticed">Il vous a remarqué</span>' : c.winkedYou ? '<span class="noticed">Clin d’œil reçu</span>' : ''}
      <span class="day-name">${esc(c.firstName)} <span class="age">${c.age}</span>${badge(c.verified)}</span>
      <span class="day-place">${esc(c.place)}${c.near ? ` · <b>${esc(c.near)}</b>` : ''}</span>
    </span>
    <span class="day-common"><em>${c.commons}</em> en commun</span>
  </a>`;

const winkRow = (c) => `
  <div class="wink-row">
    <a href="${profileLink(c.id)}" aria-label="Voir le profil de ${esc(c.firstName)}">${photoBox(c.photo, 'conv-avatar')}</a>
    <a class="wink-main" href="${profileLink(c.id)}">
      <span class="conv-name">${esc(c.firstName)}, ${c.age} <span class="muted small">· ${esc(c.place)}</span></span>
      <span class="wink-text">${WINK_ICON}Vous fait un clin d’œil · ${WINK_MEANING}</span>
    </a>
    <button class="wink-back" type="button" data-wink-back="${c.id}" data-name="${esc(c.firstName)}">Renvoyer</button>
  </div>`;

function render() {
  const verified = me.verification === 'verified';
  const unread = home.chats.reduce((n, c) => n + (c.unread ? 1 : 0), 0);
  app.innerHTML = `
    <div class="topbar">
      <a class="brand" href="app.html" aria-label="Solaire, aujourd’hui">${ICON.mark}<span class="brand-name">Solaire</span></a>
    </div>

    <header class="hello">
      <p class="eyebrow">${esc(today())}</p>
      <h1 class="title">${greeting()}, <em>${esc(me.firstName)}</em>.</h1>
    </header>

    ${verified ? '' : `
      <div class="notice">
        ${ICON.clock}
        <span><strong>Vérification en cours</strong>Votre profil sera visible après validation. Vous pouvez déjà découvrir les profils.</span>
      </div>`}

    ${local.settings?.guideDone ? '' : `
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

    <section class="block">
      <div class="block-head"><p class="eyebrow">Vos propositions du jour · ${home.proposals.length}</p></div>
      ${home.proposals.length
        ? `<div class="day-row">${home.proposals.map(card).join('')}</div>
           <p class="fineprint">Les plus proches de chez vous d’abord. Nouvelles propositions demain.</p>`
        : '<p class="empty-line">Vous avez tout vu pour aujourd’hui. De nouveaux profils arrivent chaque jour.</p>'}
      <a class="btn btn-ghost btn-block" href="proches.html" style="margin-top:14px">Voir tous les voisins</a>
    </section>

    ${home.winks.length ? `
      <section class="block">
        <p class="eyebrow" style="margin-bottom:12px">Clins d’œil reçus · ${home.winks.length}</p>
        <div class="wink-list">${home.winks.map(winkRow).join('')}</div>
      </section>` : ''}

    ${home.noticed.length ? `
      <section class="block noticed-block">
        <p class="eyebrow">Ils vous ont remarqué · ${home.noticed.length}</p>
        <div class="noticed-row">
          ${home.noticed.map((x) => `<a class="noticed-item" href="${profileLink(x.id)}">${photoBox(x.photo)}<span>${esc(x.firstName)}, ${x.age}</span></a>`).join('')}
        </div>
      </section>` : ''}

    <section class="block">
      <div class="block-head">
        <p class="eyebrow">Conversations</p>
        ${home.chats.length ? '<a class="block-link" href="messages.html">Tout voir</a>' : ''}
      </div>
      ${home.chats.length ? `<div class="conv-list">${home.chats.map((c) => convRow(c)).join('')}</div>`
        : '<p class="empty-line">Quand un intérêt est réciproque, la conversation s’ouvre ici.</p>'}
    </section>

    ${tabbar('today', { messages: unread })}
  `;
}

app.addEventListener('click', async (e) => {
  if (e.target.closest('[data-guide-done]')) {
    local.settings = { ...(local.settings || {}), guideDone: true };
    save(local);
    return render();
  }
  const btn = e.target.closest('[data-wink-back]');
  if (!btn) return;
  btn.disabled = true;
  try {
    const r = await sendWink(btn.dataset.winkBack);
    toast(winkMessage(r, btn.dataset.name));
    if (r === 'mutual') setTimeout(() => (location.href = `conversation.html?id=${btn.dataset.winkBack}`), 900);
    else start();
  } catch (err) { oops(err); btn.disabled = false; }
});

async function start() {
  if (!home) loading(app);
  try {
    [me, home] = await Promise.all([api('me'), api('home')]);
    applySettings(me.settings);
    render();
  } catch (err) { oops(err); }
}
start();
