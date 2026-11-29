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
export const ZODIAC = ['Bélier', 'Taureau', 'Gémeaux', 'Cancer', 'Lion', 'Vierge', 'Balance', 'Scorpion', 'Sagittaire', 'Capricorne', 'Verseau', 'Poissons'];

export const PROMPTS = [
  'Mon dimanche idéal',
  'Ce que je cherche',
  'On s’entendra si',
  'Je suis fier de',
  'Mon plus beau voyage',
];

export const INTERESTS = [
  'Cuisine', 'Voyages', 'Cinéma', 'Lecture', 'Musique', 'Sport', 'Randonnée',
  'Art', 'Vin', 'Théâtre', 'Photo', 'Jardinage', 'Danse', 'Jeux de société',
];

// Geste tiré au hasard : empêche d'envoyer une photo préparée à l'avance.
export const GESTURES = [
  { ico: '✋', label: 'Main ouverte à côté du visage' },
  { ico: '✌️', label: 'Deux doigts sous le menton' },
  { ico: '👍', label: 'Pouce levé près de la joue' },
  { ico: '☝️', label: 'Index pointé vers le haut' },
];

// Membres de démonstration (remplacés plus tard par l'API PHP). Photos : silhouettes, aucune vraie personne.
export const MEMBERS = {
  maxime: {
    id: 'maxime',
    firstName: 'Maxime',
    age: 29,
    city: 'Lyon',
    district: '6e', // arrondissement : pas de distance affichée
    verified: true,
    intention: 'durable',
    position: 'Actif',
    couple: 'Exclusif',
    visibility: 'Out',
    zodiac: 'Bélier',
    facts: [
      ['Métier', 'Architecte d’intérieur'],
      ['Taille', '1,80 m'],
      ['Langues', 'Français, anglais'],
      ['Enfants', 'Un jour, peut-être'],
    ],
    prompts: [
      { q: 'Mon dimanche idéal', a: 'Un marché, un long déjeuner, et personne pressé de partir.' },
      { q: 'On s’entendra si', a: 'Tu préfères une vraie conversation à cent messages.' },
    ],
    interests: ['Cuisine', 'Voyages', 'Cinéma', 'Course à pied'],
    photos: [
      ['#2B2622', '#7A6A5C'],
      ['#1F2428', '#5E6B74'],
      ['#2A2620', '#6F6656'],
    ],
  },
};

export const REPORT_REASONS = [
  'Faux profil',
  'Photos inappropriées',
  'Propos déplacés ou harcèlement',
  'Arnaque ou demande d’argent',
  'Semble mineur',
  'Autre',
];
