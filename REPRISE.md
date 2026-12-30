# Reprise : Ma vidéothèque
Mise à jour : 30/12/2026

## Objectif
Application personnelle (PC et téléphone) de suivi des films et séries possédés ou à acheter, partagée en famille, avec informations et jaquettes automatiques.

## Décisions prises
- Maquette validée le 30/12/2026 (`maquette/maquette.html`) : c'est la référence visuelle.
- GitHub Pages pour l'application, feuille Google pour la liste commune, protégée par un code.
- Disques durs 1, 2 et 3 ; un fichier peut être sur plusieurs disques.
- Toute la famille peut ajouter dans « À acheter » ; le prénom du demandeur est affiché.
- Pas de robot de veille sur des sites non légaux. À la place : disponibilité en streaming (TMDB / JustWatch).

## État actuel
- Fait et vérifié : règles et script Google (`node tests/tester.js`) ; parcours complet dans Chrome avec deux appareils, TMDB et Google simulés ; ouverture hors connexion.
- Fait, non vérifié : vraie clé TMDB, vrai déploiement Google, scripts .bat sous Windows, vrai téléphone, lecture d'un vrai disque dur, logo TMDB.
- Pas commencé : publication sur GitHub, création de la feuille Google et de la clé TMDB (par l'utilisateur).

## Fichiers concernés
- `C:\Applications\videotheque\LISEZMOI.md` : mise en service.
- `logique.js` : règles sans affichage. `services.js` : mémoire, TMDB, partage. `app.js` : écrans.
- `google/Code.gs` : à coller dans Apps Script. `sw.js` : hors connexion, version augmentée par `publier.bat`.

## Points ouverts
- Conditions complètes de TMDB non lues (page inaccessible) ; les informations sont rafraîchies tous les 150 jours par prudence.
- Le `sw.js` du suivi quotidien efface les caches des autres applications de la même adresse github.io à chaque mise à jour. Sans perte de données, mais elles peuvent ne plus s'ouvrir hors connexion jusqu'à leur mise à jour suivante. À corriger dans suivi_quotidien.

## Prochaine étape
Suivre LISEZMOI.md, étapes 1 à 5, puis corriger ce que le premier essai réel révèle.
