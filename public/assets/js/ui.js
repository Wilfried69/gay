// Éléments d'interface partagés entre les pages connectées.
import { esc, photoBox } from './common.js';
import { ICON } from './icons.js';

export const badge = (on, cls = 'verified') => (on ? `<span class="${cls}" title="Profil vérifié">${ICON.verified}</span>` : '');
export const profileLink = (id) => `membre.html?id=${encodeURIComponent(id)}`;

export function timeLabel(at) {
  if (!at) return '';
  const d = new Date(at.replace(' ', 'T')), now = new Date();
  return d.toDateString() === now.toDateString()
    ? d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}
export function lastText(l) {
  if (!l) return 'Dites-lui bonjour';
  if (l.type === 'drink') return 'Proposition : un verre';
  return `${l.from === 'me' ? 'Vous : ' : ''}${l.text}`;
}
// Ligne de conversation (Aujourd'hui, Messages)
export const convRow = (c, withTime = false) => `
  <a class="conv" href="conversation.html?id=${encodeURIComponent(c.id)}">
    ${photoBox(c.photo, 'conv-avatar')}
    <span class="conv-main">
      <span class="conv-name">${esc(c.firstName)}${badge(c.verified)}</span>
      <span class="conv-text">${esc(lastText(c.last))}</span>
    </span>
    <span class="conv-side">
      ${withTime && c.last ? `<time>${timeLabel(c.last.at)}</time>` : ''}
      ${c.unread ? `<i class="conv-dot" aria-label="${c.unread} nouveau${c.unread > 1 ? 'x' : ''} message${c.unread > 1 ? 's' : ''}"></i>` : ''}
    </span>
  </a>`;
