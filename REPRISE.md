# Reprise : Ma vidéothèque
Mise à jour : 30/12/2026

## Objectif
Application personnelle (PC et téléphone) de suivi des films et séries possédés ou à ajouter, partagée en famille, avec informations et jaquettes automatiques.

## Décisions prises
- Maquette validée le 30/12/2026 (`maquette/maquette.html`) : c'est la référence visuelle.
- GitHub Pages pour l'application, feuille Google pour la liste commune, protégée par un code.
- Disques durs 1, 2 et 3 ; un fichier peut être sur plusieurs disques.
- Toute la famille peut ajouter dans « À ajouter » ; le prénom du demandeur est affiché.
- Pas de robot de veille sur des sites non légaux. À la place : disponibilité en streaming (TMDB / JustWatch).
- L'onglet « À acheter » s'appelle « À ajouter » ; dans la feuille Google, la colonne État garde « À acheter » (`Code.gs` non modifié).
- Note de mise à jour : ajouter une ligne en tête de `NOTES` et changer `VERSION` dans `app.js` à chaque version.
- Collection : tri par derniers ajouts par défaut, classement et filtres repliés sur une ligne (30/12/2026). Un titre acheté prend la date de l'achat comme date d'ajout.

## État actuel
- Version 1.1 (classement replié, « À ajouter », note de mise à jour) : écrite et testée dans Chrome avec des données fictives, à publier avec `publier.bat`.
- En ligne depuis le 30/12/2026 : https://y8wnje-alt.github.io/videotheque/ (dépôt public `videotheque`).
- Confirmé par l'utilisateur : clé TMDB, feuille Google partagée, PC et téléphone.
- Vérifié : règles et script Google (`node tests/tester.js`) ; parcours complet dans Chrome avec TMDB et Google simulés.
- Fait, non vérifié : lecture d'un vrai disque dur, `publier.bat`, logo TMDB.
- En cours : copie de sauvegarde des films entre K et X avec `C:\Applications\copie_films\Copier les films.bat`, prévue le soir du 30/12/2026.

## Fichiers concernés
- `C:\Applications\videotheque\LISEZMOI.md` : mise en service.
- `logique.js` : règles sans affichage. `services.js` : mémoire, TMDB, partage. `app.js` : écrans.
- `google/Code.gs` : à coller dans Apps Script. `sw.js` : hors connexion, version augmentée par `publier.bat`.

## Points ouverts
- Remplir la liste après la copie. Disque 1 : `X:\Films`, `X:\Séries`. Disque 2 : `K:\Vidéos`, `K:\Nouveau dossier`, `K:\The.Last.of.Us.S02.4Klight`.
- Noms mal lus, à corriger à la main ou dans `decouper` (`logique.js`) : année en tête (« 2008 Quantum Of Solace »), mots séparés par « + » et « %28 » (Man of Steel), « Theatrical Cut » (Le Dernier des Mohicans).
- Une liste collée est enregistrée en « Blu-ray », sans numéro de disque : choix du support à ajouter si besoin.
- Conditions complètes de TMDB non lues ; les informations sont rafraîchies tous les 150 jours par prudence.
- `sw.js` de Mon cycle (suivi_regles) efface encore les caches des autres applications. Suivi quotidien corrigé le 30/12/2026.

## Prochaine étape
Lire la dernière ligne du journal dans `C:\Applications\copie_films`, puis lancer la lecture des disques dans l'application.
