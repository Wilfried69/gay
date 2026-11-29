// Champs de la fiche profil : définition commune à « Mon profil » (jauge) et à l'éditeur.
import { INTENTIONS, PROMPTS, INTERESTS, POSITIONS, VISIBILITY, COUPLE, ZODIAC, LANGUAGES, CHILDREN, PLACES } from './data.js';

export const placeLabel = (u) => (u.city ? `${u.city}${u.district ? ` ${u.district}` : ''}` : '');

// type : choice (un choix), multi (plusieurs), text, number, prompt (question + réponse), question
export const SECTIONS = [
  { title: 'À propos de moi', fields: [
    { key: 'place', label: 'Où j’habite', type: 'choice', options: PLACES.map((p) => p.label), get: placeLabel, hint: 'Seul l’arrondissement est affiché, jamais votre position.' },
    { key: 'job', label: 'Métier', type: 'text', max: 40, placeholder: 'Votre métier' },
    { key: 'height', label: 'Taille', type: 'number', unit: 'cm', min: 100, max: 230, format: (v) => `${(v / 100).toFixed(2).replace('.', ',')} m` },
    { key: 'weight', label: 'Poids', type: 'number', unit: 'kg', min: 30, max: 250, format: (v) => `${v} kg`, optional: true },
    { key: 'languages', label: 'Langues', type: 'multi', options: LANGUAGES, maxPick: 4 },
    { key: 'children', label: 'Enfants', type: 'choice', options: CHILDREN },
    { key: 'zodiac', label: 'Signe astro', type: 'choice', options: ZODIAC, optional: true },
  ] },
  { title: 'Ce que je recherche', fields: [
    { key: 'intention', label: 'Recherche', type: 'choice', options: INTENTIONS.map((i) => i.label), toValue: (l) => INTENTIONS.find((i) => i.label === l)?.id, get: (u) => INTENTIONS.find((i) => i.id === u.intention)?.label },
    { key: 'couple', label: 'La relation pour moi', type: 'choice', options: COUPLE },
    { key: 'position', label: 'Position', type: 'choice', options: POSITIONS, optional: true, private: true },
    { key: 'visibility', label: 'Visibilité', type: 'choice', options: VISIBILITY, optional: true, private: true },
  ] },
  { title: 'Ma présentation', fields: [
    { key: 'prompt', label: 'Question de présentation', type: 'prompt', options: PROMPTS, get: (u) => u.answer ? `${u.prompt} : ${u.answer}` : '' },
    { key: 'interests', label: 'Intérêts', type: 'multi', options: INTERESTS, maxPick: 5 },
    { key: 'question', label: 'Ma question', type: 'question', hint: 'Seules les personnes qui montrent leur intérêt pourront y répondre.' },
  ] },
];

export const valueOf = (f, u) => {
  if (f.get) return f.get(u) || '';
  const v = u[f.key];
  if (Array.isArray(v)) return v.join(', ');
  if (v == null || v === '') return '';
  return f.format ? f.format(v) : String(v);
};

// Jauge « Fiche complétée » : photos (2 mini), voix et tous les champs non facultatifs
export function completion(u) {
  const fields = SECTIONS.flatMap((s) => s.fields).filter((f) => !f.optional);
  const done = fields.filter((f) => valueOf(f, u)).length + ((u.photos || []).length >= 2 ? 1 : 0) + (u.voice ? 1 : 0);
  return Math.round((done / (fields.length + 2)) * 100);
}
