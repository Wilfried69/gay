// Contenus fixes de l'app. Les données des membres viendront de l'API PHP.

export const INTENTIONS = [
  { id: 'durable', label: 'Relation' },
  { id: 'serieux', label: 'Des rencontres sérieuses' },
  { id: 'amitie', label: "L'amitié d'abord" },
];

// Position (facultatif, jamais utilisé comme filtre public sans accord)
export const POSITIONS = ['Actif', 'Passif', 'Versatile'];

// Champs facultatifs du profil
export const VISIBILITY = ['Out', 'Out auprès des proches', 'Discret'];
export const COUPLE = ['Exclusif', 'Ouvert', 'À discuter'];
export const LANGUAGES = ['Français', 'Anglais', 'Espagnol', 'Italien', 'Allemand', 'Portugais', 'Arabe', 'Langue des signes'];
export const ZODIAC = ['Bélier', 'Taureau', 'Gémeaux', 'Cancer', 'Lion', 'Vierge', 'Balance', 'Scorpion', 'Sagittaire', 'Capricorne', 'Verseau', 'Poissons'];

export const PROMPTS = [
  'Ce que je cherche',
  'On s’entendra si',
  'Je suis fier de',
  'Mon plus beau voyage',
];

export const INTERESTS = [
  'Cuisine', 'Voyages', 'Cinéma', 'Lecture', 'Musique', 'Sport', 'Randonnée',
  'Art', 'Vin', 'Théâtre', 'Photo', 'Jardinage', 'Danse', 'Jeux de société', 'Course à pied',
];

// Geste tiré au hasard : empêche d'envoyer une photo préparée à l'avance.
export const GESTURES = [
  { ico: '✋', label: 'Main ouverte à côté du visage' },
  { ico: '✌️', label: 'Deux doigts sous le menton' },
  { ico: '👍', label: 'Pouce levé près de la joue' },
  { ico: '☝️', label: 'Index pointé vers le haut' },
];

// Lieux proposés (seul l'arrondissement est affiché, jamais la position)
export const PLACES = [
  ...['1er', '2e', '3e', '4e', '5e', '6e', '7e', '8e', '9e'].map((d) => ({ city: 'Lyon', district: d, label: `Lyon ${d}` })),
  { city: 'Villeurbanne', district: '', label: 'Villeurbanne' },
];

// Les membres viennent du serveur (api/?r=home, nearby, member).

// Proposer un verre : créneaux rapides
export const COFFEE_SLOTS = ['Ce soir', 'Demain midi', 'Samedi après-midi', 'Dimanche matin'];

export const REPORT_REASONS = [
  'Faux profil',
  'Photos inappropriées',
  'Propos déplacés ou harcèlement',
  'Arnaque ou demande d’argent',
  'Semble mineur',
  'Autre',
];
