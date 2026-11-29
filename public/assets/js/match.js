// Points en commun entre deux profils (utilisé par la page du jour et le profil d'un membre).
import { INTENTIONS, NEIGHBORS } from './data.js';

const POSITIONS_OK = (a, b) => !!a && !!b &&
  (a === 'Versatile' || b === 'Versatile' || (a === 'Actif' && b === 'Passif') || (a === 'Passif' && b === 'Actif'));

export function commons(me, m) {
  const same = (k) => me[k] && m[k] && me[k] === m[k];
  const inter = (k) => (m[k] || []).filter((x) => (me[k] || []).includes(x));
  const intention = INTENTIONS.find((i) => i.id === m.intention)?.label;
  const checks = [
    ['intention', 'Recherche', same('intention') && intention],
    ['couple', 'La relation', same('couple') && m.couple],
    ['position', 'Positions', POSITIONS_OK(me.position, m.position) && 'Compatibles'],
    ['visibility', 'Visibilité', same('visibility') && m.visibility],
    ['children', 'Enfants', same('children') && m.children],
    ['languages', 'Langues', inter('languages').join(', ')],
    ['interests', 'Intérêts', inter('interests').join(' · ')],
    ['city', 'Ville', same('city') && m.city],
  ];
  const shared = checks.filter(([, , v]) => v).map(([key, label, value]) => ({ key, label, value }));
  return { shared, total: checks.length, keys: new Set(shared.map((x) => x.key)) };
}

// Proximité sans distance : même arrondissement, arrondissement voisin, même ville, ailleurs
const placeOf = (p) => (p.district ? `${p.city} ${p.district}` : p.city);
export function proximity(me, m) {
  const a = placeOf(me), b = placeOf(m);
  if (a && a === b) return { rank: 0, label: 'Votre arrondissement' };
  if ((NEIGHBORS[a] || []).includes(b)) return { rank: 1, label: 'Arrondissement voisin' };
  if (me.city && me.city === m.city) return { rank: 2, label: '' };
  return { rank: 3, label: '' };
}
