# Solaire

Webapp de rencontre entre hommes, sérieuse et vérifiée. HTML, CSS et JavaScript purs, sans framework, pensée d'abord pour le mobile et installable comme une app (PWA).

## Lancer en local

```bash
php app/seed.php
```

```bash
php -S localhost:8000 -t public
```

Puis ouvrir http://localhost:8000. La base SQLite (`storage/solaire.sqlite`) se crée toute seule ; `app/seed.php` ajoute 8 membres de démonstration.

En local (`env = dev`) :
- le lien de connexion s'affiche à l'écran (et dans `storage/mail.log`) au lieu d'être envoyé par email ;
- « Valider (mode local) » sur Mon profil remplace la modération ;
- les membres de démo répondent aux messages et acceptent les verres ;
- la modération est sur `/moderation.html`, mot de passe `solaire`.

## Mettre en ligne chez Infomaniak

1. **Envoyer le dépôt** sur l'hébergement (dossiers `app/`, `public/`, `storage/`).
2. **Dossier racine du site** (Manager > Hébergement > Sites) : le régler sur `public/`. Les dossiers `app/` et `storage/` ne doivent jamais être accessibles en ligne.
3. **Base MySQL** : la créer dans le Manager, puis copier `app/config.local.example.php` en `app/config.local.php` et remplir les accès, `base_url`, `mail_from` et `admin_password_hash`.
4. **Droits d'écriture** sur `storage/` (photos, selfies, voix).
5. **HTTPS** obligatoire (certificat Let's Encrypt gratuit dans le Manager) : la caméra et le micro en ont besoin.
6. Ouvrir le site : les tables se créent automatiquement au premier appel.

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

## Serveur

- `public/api/index.php` : point d'entrée unique (`api/?r=route`).
- `app/routes/` : auth (inscription, lien email), me (fiche, photos, voix, réglages, export, suppression), social (Aujourd'hui, Voisins, profil, intérêt, clin d'œil, passer, bloquer, signaler), chat (messages, verre), media (fichiers privés), admin (modération).
- `app/lib/` : base de données, sécurité, règles de correspondance, fichiers.
- Sécurité : sessions HttpOnly, écritures en POST avec en-tête dédié, liens de connexion à usage unique (15 min), photos ré-encodées (métadonnées et GPS supprimés), fichiers servis uniquement aux membres connectés, selfies réservés à la modération puis supprimés, liens et numéros refusés.

## À venir

- Notifications push (nouveaux messages, intérêts).
- Envoi d'emails via un service dédié si `mail()` ne suffit pas.
