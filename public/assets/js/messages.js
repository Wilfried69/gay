// Page « Messages » : toutes les conversations ouvertes (intérêt réciproque).
import { $, esc, load, applySettings, registerSW, tabbar } from './common.js';
import { ICON, SILHOUETTE } from './icons.js';
import { MEMBERS } from './data.js';

const state = load();
applySettings(state.settings);
registerSW();

if (!state.user) location.replace('index.html');

const app = $('#app');
const last = (thread) => [...thread].reverse().find((x) => x.type === 'text' || x.type === 'coffee');
const time = (iso) => {
  const d = new Date(iso), now = new Date();
  return d.toDateString() === now.toDateString()
    ? d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};

function row({ m, last: l }) {
  const [a, b] = m.photos[0];
  const text = !l ? 'Dites-lui bonjour' : l.type === 'coffee' ? 'Proposition : un verre' : `${l.from === 'me' ? 'Vous : ' : ''}${l.text}`;
  return `
    <a class="conv" href="conversation.html?id=${encodeURIComponent(m.id)}">
      <span class="portrait conv-avatar" style="--a:${a};--b:${b}">${SILHOUETTE}</span>
      <span class="conv-main">
        <span class="conv-name">${esc(m.firstName)}${m.verified ? `<span class="verified">${ICON.verified}</span>` : ''}</span>
        <span class="conv-text">${esc(text)}</span>
      </span>
      <span class="conv-side">
        ${l ? `<time>${time(l.at)}</time>` : ''}
        ${l?.from === 'them' ? '<i class="conv-dot" aria-label="Nouveau message"></i>' : ''}
      </span>
    </a>`;
}

function render() {
  const chats = Object.entries(state.chats || {})
    .map(([id, thread]) => ({ m: MEMBERS[id], thread, last: last(thread) }))
    .filter((x) => x.m)
    .sort((x, y) => (y.last?.at || '').localeCompare(x.last?.at || ''));

  app.innerHTML = `
    <div class="topbar">
      <h1 class="title">Messages</h1>
    </div>
    ${chats.length
      ? `<div class="conv-list">${chats.map(row).join('')}</div>`
      : `<div class="empty">
           <p class="eyebrow">Pas encore de conversation</p>
           <p class="muted">Quand un intérêt est réciproque, vous pouvez vous écrire ici.</p>
           <a class="btn btn-primary" href="app.html"><span>Voir mes propositions</span></a>
         </div>`}
    ${tabbar('messages')}
  `;
}

render();
