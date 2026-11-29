// Contenus fixes de l'app. Les données des membres viendront de l'API PHP.

export const INTENTIONS = [
  { id: 'durable', label: 'Une relation durable', hint: 'Construire quelque chose à deux' },
  { id: 'serieux', label: 'Des rencontres sérieuses', hint: 'Prendre le temps de se connaître' },
  { id: 'amitie', label: "L'amitié d'abord", hint: 'Et voir où ça mène' },
];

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
