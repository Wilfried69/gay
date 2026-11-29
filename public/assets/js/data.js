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
export const CHILDREN = ['Oui', 'Non', 'Un jour, peut-être', 'Je ne sais pas encore'];
export const ZODIAC = ['Bélier', 'Taureau', 'Gémeaux', 'Cancer', 'Lion', 'Vierge', 'Balance', 'Scorpion', 'Sagittaire', 'Capricorne', 'Verseau', 'Poissons'];

export const PROMPTS = [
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
    district: '4e', // arrondissement : pas de distance affichée
    verified: true,
    intention: 'durable',
    position: 'Actif',
    couple: 'Ouvert',
    visibility: 'Out',
    zodiac: 'Bélier',
    job: 'Visual merchandiser',
    height: '1,20 m',
    weight: '30 kg',
    languages: ['Français', 'Anglais'],
    children: 'Un jour, peut-être',
    prompts: [
      { q: 'On s’entendra si', a: 'Vous préférez une vraie conversation à cent messages.' },
    ],
    interests: ['Cuisine', 'Voyages', 'Cinéma', 'Course à pied'],
    photos: [
      ['#2B2622', '#7A6A5C'],
      ['#1F2428', '#5E6B74'],
      ['#2A2620', '#6F6656'],
    ],
    likedYou: true, // « Il t'a remarqué »
    // Sa question : seules les personnes qui montrent leur intérêt peuvent y répondre
    question: 'Le dernier endroit qui vous a donné envie de partir ?',
    // Démo : la présentation vocale est lue par la synthèse vocale du téléphone
    voice: { duration: 14, script: 'Salut, moi c’est Maxime. J’aime cuisiner pour les gens que j’aime, et je cherche quelqu’un avec qui prendre le temps.' },
  },
  karim: {
    id: 'karim', firstName: 'Karim', age: 31, city: 'Lyon', district: '3e', verified: true,
    intention: 'serieux', position: 'Versatile', couple: 'À discuter', visibility: 'Out', zodiac: 'Balance',
    job: 'Médecin', height: '1,76 m', weight: '72 kg', languages: ['Français', 'Arabe'], children: 'Oui',
    prompts: [{ q: 'On s’entendra si', a: 'Vous aimez les longues marches et les silences confortables.' }],
    interests: ['Musique', 'Lecture', 'Randonnée'],
    photos: [['#22262B', '#66737D']],
    likedYou: true,
    question: 'Votre chanson pour un dimanche matin ?',
    answerToMe: 'Les cafés de la Croix-Rousse le matin. On s’y croirait en vacances.',
  },
  thomas: {
    id: 'thomas', firstName: 'Thomas', age: 35, city: 'Lyon', district: '2e', verified: true,
    intention: 'durable', position: 'Passif', couple: 'Exclusif', visibility: 'Out auprès des proches', zodiac: 'Cancer',
    job: 'Avocat', height: '1,85 m', weight: '84 kg', languages: ['Français'], children: 'Non',
    prompts: [{ q: 'Je suis fier de', a: 'Avoir appris à dire ce que je ressens.' }],
    interests: ['Vin', 'Théâtre', 'Cuisine'],
    photos: [['#2C2A22', '#857F60']],
    likedYou: true,
    answerToMe: 'Le vieux Lyon un soir de novembre, quand les rues sont vides.',
  },
  hugo: {
    id: 'hugo', firstName: 'Hugo', age: 27, city: 'Lyon', district: '4e', verified: true,
    intention: 'amitie', position: 'Versatile', couple: 'Ouvert', visibility: 'Out', zodiac: 'Gémeaux',
    job: 'Musicien', height: '1,74 m', weight: '66 kg', languages: ['Français', 'Anglais'], children: 'Non',
    prompts: [{ q: 'Mon plus beau voyage', a: 'Lisbonne, un carnet, aucun plan.' }],
    interests: ['Musique', 'Voyages', 'Danse'],
    photos: [['#2E2A35', '#7F7890']],
    likedYou: false,
  },
  romain: {
    id: 'romain', firstName: 'Romain', age: 33, city: 'Lyon', district: '1er', verified: true,
    intention: 'durable', position: 'Actif', couple: 'Exclusif', visibility: 'Out', zodiac: 'Vierge',
    job: 'Libraire', height: '1,78 m', weight: '74 kg', languages: ['Français', 'Espagnol'], children: 'Non',
    prompts: [{ q: 'On s’entendra si', a: 'Vous aimez les librairies où l’on se perd.' }],
    interests: ['Lecture', 'Cuisine', 'Théâtre'],
    photos: [['#2A2421', '#80695A']],
    likedYou: false,
  },
  nathan: {
    id: 'nathan', firstName: 'Nathan', age: 30, city: 'Lyon', district: '9e', verified: true,
    intention: 'serieux', position: 'Versatile', couple: 'Ouvert', visibility: 'Out', zodiac: 'Lion',
    job: 'Kinésithérapeute', height: '1,82 m', weight: '78 kg', languages: ['Français'], children: 'Non',
    prompts: [{ q: 'Je suis fier de', a: 'Avoir couru mon premier marathon à Lyon.' }],
    interests: ['Course à pied', 'Voyages', 'Cuisine'],
    photos: [['#1F2621', '#5E7466']],
    likedYou: false,
  },
  adrien: {
    id: 'adrien', firstName: 'Adrien', age: 28, city: 'Lyon', district: '4e', verified: true,
    intention: 'durable', position: 'Actif', couple: 'Ouvert', visibility: 'Out', zodiac: 'Taureau',
    job: 'Graphiste', height: '1,79 m', weight: '70 kg', languages: ['Français', 'Anglais'], children: 'Non',
    prompts: [{ q: 'Mon plus beau voyage', a: 'Le Japon en train de nuit.' }],
    interests: ['Cuisine', 'Voyages', 'Art'],
    photos: [['#272330', '#6F6884']],
    likedYou: false,
    passedYou: true, // a fait « Passer » sur vous : jamais mis en avant
  },
  louis: {
    id: 'louis', firstName: 'Louis', age: 36, city: 'Villeurbanne', district: '', verified: true,
    intention: 'durable', position: 'Passif', couple: 'Exclusif', visibility: 'Discret', zodiac: 'Poissons',
    job: 'Ingénieur', height: '1,75 m', weight: '73 kg', languages: ['Français'], children: 'Oui',
    prompts: [{ q: 'On s’entendra si', a: 'Vous aimez les dimanches lents.' }],
    interests: ['Cuisine', 'Jardinage'],
    photos: [['#262626', '#6E6E6E']],
    likedYou: false,
  },
};

// Lieux proposés à l'inscription et arrondissements voisins (pour classer les propositions par proximité)
export const PLACES = [
  ...['1er', '2e', '3e', '4e', '5e', '6e', '7e', '8e', '9e'].map((d) => ({ city: 'Lyon', district: d, label: `Lyon ${d}` })),
  { city: 'Villeurbanne', district: '', label: 'Villeurbanne' },
];
export const NEIGHBORS = {
  'Lyon 1er': ['Lyon 2e', 'Lyon 3e', 'Lyon 4e', 'Lyon 5e', 'Lyon 6e'],
  'Lyon 2e': ['Lyon 1er', 'Lyon 3e', 'Lyon 5e', 'Lyon 7e'],
  'Lyon 3e': ['Lyon 1er', 'Lyon 2e', 'Lyon 6e', 'Lyon 7e', 'Lyon 8e', 'Villeurbanne'],
  'Lyon 4e': ['Lyon 1er', 'Lyon 9e'],
  'Lyon 5e': ['Lyon 1er', 'Lyon 2e', 'Lyon 9e'],
  'Lyon 6e': ['Lyon 1er', 'Lyon 3e', 'Villeurbanne'],
  'Lyon 7e': ['Lyon 2e', 'Lyon 3e', 'Lyon 8e'],
  'Lyon 8e': ['Lyon 3e', 'Lyon 7e'],
  'Lyon 9e': ['Lyon 1er', 'Lyon 4e', 'Lyon 5e'],
  Villeurbanne: ['Lyon 3e', 'Lyon 6e'],
};

// Question du jour (la même pour tous, change chaque jour côté serveur)
// (la « question du jour » commune a été remplacée par une question propre à chaque membre)

// Profil de démonstration utilisé pour les points communs tant qu'on n'est pas inscrit
export const DEMO_ME = {
  city: 'Lyon', district: '4e', intention: 'durable', couple: 'Ouvert', position: 'Passif', visibility: 'Out auprès des proches',
  zodiac: 'Bélier', children: 'Non', languages: ['Français', 'Espagnol'], interests: ['Cuisine', 'Voyages', 'Lecture'],
};

// Démo : réponses automatiques dans la conversation
export const DEMO_REPLIES = {
  maxime: [
    'Salut ! Content que ce soit réciproque.',
    'Bélier aussi, alors… on va avoir du caractère tous les deux.',
    'Tu cuisines quoi, quand tu veux impressionner quelqu’un ?',
    'J’adore. On en reparle autour d’un verre ?',
    'Avec plaisir.',
  ],
};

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
