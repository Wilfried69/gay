// Clin d'œil : un geste léger en un appui, qui veut dire « Vous m'intriguez ».
// 10 par jour, un seul par personne. Réciproque si l'autre vous en a fait un ou s'est montré intéressé.
import { save } from './common.js';
import { MEMBERS } from './data.js';

export const WINK_LIMIT = 10;
export const WINK_MEANING = 'Vous m’intriguez';
// Icône géométrique : un œil ouvert, un œil fermé
export const WINK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="miter" aria-hidden="true"><circle cx="12" cy="12" r="9"/><rect x="7.4" y="8.4" width="2.6" height="2.6" fill="currentColor" stroke="none"/><path d="M13.8 10.6l1.8-1.8 1.8 1.8"/><path d="M8 14.2c1 2 2.4 3 4 3s3-1 4-3"/></svg>';

const today = () => new Date().toISOString().slice(0, 10);
function book(state) {
  if (!state.winks) state.winks = { day: today(), count: 0, sent: [] };
  if (state.winks.day !== today()) { state.winks.day = today(); state.winks.count = 0; }
  return state.winks;
}
export const winked = (state, id) => (state.winks?.sent || []).includes(id);
export const winksLeft = (state) => WINK_LIMIT - book(state).count;

// Résultat : 'already' | 'limit' | 'sent' | 'mutual'
export function sendWink(state, id) {
  const w = book(state);
  if (w.sent.includes(id)) return 'already';
  if (w.count >= WINK_LIMIT) return 'limit';
  w.sent.push(id);
  w.count += 1;
  const m = MEMBERS[id];
  const mutual = !!(m && (m.winkedYou || m.likedYou));
  if (mutual) state.chats = { ...(state.chats || {}), [id]: state.chats?.[id] || [] };
  // Plus tard : envoi à l'API ; le serveur vérifie la limite et la réciprocité.
  save(state);
  return mutual ? 'mutual' : 'sent';
}
export const winkMessage = (result, name) => ({
  already: `Vous avez déjà fait un clin d’œil à ${name}`,
  limit: `Vous avez utilisé vos ${WINK_LIMIT} clins d’œil du jour`,
  sent: `Clin d’œil envoyé à ${name}`,
  mutual: `C’est réciproque. Écrivez à ${name}`,
}[result]);
