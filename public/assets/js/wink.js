// Clin d'œil : un geste léger en un appui, qui veut dire « Vous m'intriguez ». Limite et réciprocité gérées par le serveur.
import { api } from './common.js';

export const WINK_LIMIT = 10;
export const WINK_MEANING = 'Vous m’intriguez';
export const WINK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="miter" aria-hidden="true"><circle cx="12" cy="12" r="9"/><rect x="7.4" y="8.4" width="2.6" height="2.6" fill="currentColor" stroke="none"/><path d="M13.8 10.6l1.8-1.8 1.8 1.8"/><path d="M8 14.2c1 2 2.4 3 4 3s3-1 4-3"/></svg>';

// Résultat : 'already' | 'limit' | 'sent' | 'mutual'
export async function sendWink(id) { return (await api('wink', { body: { id } })).result; }
export const winkMessage = (result, name) => ({
  already: `Vous avez déjà fait un clin d’œil à ${name}`,
  limit: `Vous avez utilisé vos ${WINK_LIMIT} clins d’œil du jour`,
  sent: `Clin d’œil envoyé à ${name}`,
  mutual: `C’est réciproque. Écrivez à ${name}`,
}[result]);
