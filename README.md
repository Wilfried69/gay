# Solaire

Webapp de rencontre entre hommes, sérieuse et vérifiée. HTML, CSS et JavaScript purs, sans framework, pensée d'abord pour le mobile et installable comme une app (PWA).

## Lancer en local

```bash
php -S localhost:8000 -t public
```

Puis ouvrir http://localhost:8000. La caméra (vérification selfie) ne fonctionne qu'en `localhost` ou en HTTPS.

Pour tester sur ton téléphone : sois sur le même Wi-Fi, lance `php -S 0.0.0.0:8000 -t public` et ouvre l'adresse IP de ton ordinateur. Sans HTTPS, la caméra sera bloquée : utilise le bouton « Continuer sans caméra (démo) ».

## Les pages

| Page | Fichier | Rôle |
|---|---|---|
| Accueil | `public/index.html` | Présentation, accès à l'inscription |
| Inscription | `public/inscription.html` | 4 étapes : identité (18 ans minimum), intention et présentation, photos, selfie de vérification avec geste aléatoire |
| Aujourd'hui | `public/app.html` | Page d'accueil après connexion : 3 propositions du jour (points en commun), « Ils vous ont remarqué », dernières conversations, barre d'onglets |
| Voisins | `public/proches.html` | Tous les profils autour de vous, un par ligne (Proche, Voisins, Ailleurs), avec Passer / Intéressé |
| Messages | `public/messages.html` | Toutes les conversations ouvertes |
| Mon profil | `public/profil.html` | Point d'entrée simple : photo, statut, jauge « Fiche complétée », Éditer ma fiche profil, Gérer mon compte |
| Éditer ma fiche | `public/editer.html` | Photos (principale, ajout, retrait), infos, recherche, présentation, intérêts, ma question et réponses reçues, voix ; une ligne par information, un panneau pour la modifier |
| Mon compte | `public/compte.html` | Email, confidentialité, notifications, comptes bloqués, conseils de sécurité, téléchargement des données, déconnexion, suppression |
| Connexion | `public/connexion.html` | Sans mot de passe : lien envoyé par email |
| Conditions / Confidentialité | `public/conditions.html`, `public/confidentialite.html` | Textes courts et clairs (version de travail, à faire relire par un juriste) |
| Profil d'un membre | `public/membre.html?id=maxime` | Ce que l'on voit d'un autre membre : photos, intention, questions, infos, boutons Passer / Intéressé, signaler ou bloquer (démo : Maxime, 29 ans) |
| Conversation | `public/conversation.html?id=maxime` | Ouverte quand l'intérêt est réciproque. Le verre se propose ici : une phrase + lieu + créneau. Liens et numéros refusés tant qu'un verre n'est pas accepté |

## Structure

```
public/
  index.html, inscription.html, profil.html
  manifest.webmanifest   installation sur l'écran d'accueil
  sw.js                  cache hors ligne (changer VERSION à chaque mise en ligne)
  .htaccess              HTTPS, en-têtes de sécurité, cache (Infomaniak / Apache)
  assets/css/app.css     toute la charte : couleurs, typographie, composants
  assets/js/common.js    stockage, photos (redimension + suppression GPS), feuilles, toasts
  assets/js/*.js         un fichier par page + icônes + contenus
  assets/fonts/          Instrument Serif + Instrument Sans, hébergées sur le serveur (aucun appel à Google)
```

## Charte

- Typographies : **Instrument Serif** (titres, italiques dorés) et **Instrument Sans** (texte).
- Couleurs : noir `#0A0A0A` et jaune fluo `#DFFF1F`, thème unique toujours sombre. L'accueil est inversé (fond jaune, texte noir). Tout est en variables dans `app.css` (`:root`).
- Aucun arrondi : angles droits partout.

## Fonctions pour faire parler les membres (démo)

- **En commun** : sur le profil d'un membre, intérêts, intention et signe partagés avec toi.
- **Il t'a remarqué** : repère sur le profil, et rangée « Ils t'ont remarqué » sur Mon profil.
- **Sa question** : chaque membre pose sa propre question sur son profil. Seules les personnes qui montrent leur intérêt peuvent y répondre ; les réponses reçues s'affichent sur Mon profil.
- **Présentation vocale** : 15 s au micro sur Mon profil ; lecteur sur le profil d'un membre (démo : voix de synthèse).
- **Proposer un verre** : depuis la conversation, avec une phrase personnelle, un lieu et un créneau.

- **Clin d'œil** (« Vous m'intriguez ») : un appui sur un profil ou dans Voisins, 10 par jour ; reçus sur Aujourd'hui avec « Renvoyer » ; réciproque, la conversation s'ouvre.

## À venir (serveur PHP + MySQL)

Pour l'instant les données restent dans le navigateur (`localStorage`). Prochaines étapes :
- API PHP : inscription, connexion par lien email, envoi des photos et du selfie.
- Page de modération : file de validation des selfies et des photos.
