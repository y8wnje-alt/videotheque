# Reprise : Ma vidéothèque
Mise à jour : 01/01/2027

## Objectif
Application personnelle (PC et téléphone) de suivi des films et séries possédés ou à ajouter, partagée en famille, avec informations et jaquettes automatiques.

## Décisions prises
- Maquette validée le 30/12/2026 (`maquette/maquette.html`) : c'est la référence visuelle.
- GitHub Pages pour l'application, feuille Google pour la liste commune, protégée par un code.
- Plus de numéro de disque dur (01/01/2027) : un film en fichier est simplement « Fichier ». Les anciens numéros restent dans les données (champ `dd`) mais ne sont plus affichés ; `Code.gs` non modifié.
- Toute la famille peut ajouter dans « À ajouter » ; le prénom du demandeur est affiché.
- Pas de robot de veille sur des sites non légaux. À la place : disponibilité en streaming (TMDB / JustWatch).
- L'onglet « À acheter » s'appelle « À ajouter » ; dans la feuille Google, la colonne État garde « À acheter » (`Code.gs` non modifié).
- Note de mise à jour : ajouter une ligne en tête de `NOTES` et changer `VERSION` dans `app.js` à chaque version.
- Collection : tri par derniers ajouts par défaut, classement et filtres repliés sur une ligne (30/12/2026). Un titre acheté prend la date de l'achat comme date d'ajout.

## État actuel
- Version 1.2 (sans numéro de disque dur, bouton « Retirer » avec annulation dans « À ajouter ») : écrite et testée dans Chrome avec des données fictives, publiée le 01/01/2027. Version 1.1 publiée le 30/12/2026.
- En ligne depuis le 30/12/2026 : https://y8wnje-alt.github.io/videotheque/ (dépôt public `videotheque`).
- Confirmé par l'utilisateur : clé TMDB, feuille Google partagée, PC et téléphone.
- Vérifié : règles et script Google (`node tests/tester.js`) ; parcours complet dans Chrome avec TMDB et Google simulés.
- Fait, non vérifié : lecture d'un vrai disque dur, `publier.bat`, logo TMDB.
- En cours : copie de sauvegarde des films entre K et X avec `C:\Applications\copie_films\Copier les films.bat`, prévue le soir du 30/12/2026.

## Version TV (Samsung UE55MU6405U, Tizen 3.0)
- Choix du 01/01/2027 : application installée sur la TV, lisant le disque Y branché dessus. Navigation voulue ensuite : Films / Séries, puis liste ou thème, puis fiche et lecture.
- Confirmé sur la TV : installation (Tizen Studio 6.1 dans `C:\tizen-studio-ide`, `required_version="3.0"`), lecture des films, liste complète avec l'essai 2.2.
- Projet source : `C:\Users\guill\workspace\Test_disque_TV_2`. Mise à jour : remplacer les fichiers, F5 dans Tizen Studio, Run As > Tizen Web Application.
- Essai 2.4 confirmé par l'utilisateur sur la TV le 01/01/2027 : 312 vidéos dans 23 dossiers, lecture, commande depuis le téléphone (`tv.html`).
- Au-delà de 2 Go, cette TV donne un nom vide aux fichiers (247 cas). Solution retenue : lire la page du dossier (XMLHttpRequest sur l'adresse du dossier, lignes `addRow`), 247 noms sur 247 retrouvés. Rien à lancer sur le PC.
- Le lecteur se bloque si deux ordres se chevauchent : un ordre à la fois, sauts additionnés (depuis 2.3).
- Téléphone : `tv.html` + `tv.js` > `Code.gs` (`tele_`, mémoire temporaire, rien dans la feuille) > TV, qui interroge toutes les 3 s. `Code.gs` déployé et site publié.
- `reglages.js` du projet TV contient l'invitation (adresse, code, clé TMDB) : ne jamais le mettre dans ce dépôt public, ni l'écraser lors d'une mise à jour.
- Disque Y : `Films` (166 vidéos, plus Harry Potter, Marvel et MobLand saison 2), `Séries`, `Vids`. `Séries / Last of us` est vide.
- Version TV 3.0 (01/01/2027), même projet Tizen que les essais : affichage Tableau, accueil Films / Séries / Autres vidéos / Outils, liste et thèmes, fiche, saisons et épisodes, reprise de lecture, correction d'une fiche. Confirmée sur la vraie TV par l'utilisateur le 01/01/2027, ouverte sans le PC (Apps > « Ma vidéothèque »).
- Fichiers TV : `disque.js` (lecture du disque), `titres.js` (généré depuis `logique.js` avec Babel, cible Chrome 47), `catalogue.js` (fiches : liste familiale, sinon TMDB, mémorisées sur la TV), `lecteur.js`, `main.js` (écrans, téléphone). Pas de variables CSS ni de grille : navigateur de 2017.
- Titres du disque absents de la liste : affichés sur la TV seulement, la liste n'est jamais modifiée par la TV.
- Ma vidéothèque 1.3 : bouton « Lire sur la TV » dans la fiche (`surTv` dans `app.js`, `Tele` dans `services.js`). À publier avec `publier.bat`. `Code.gs` inchangé depuis le déploiement du 01/01/2027.
- Non retenus pour l'instant : épisode suivant automatique, mémoire de la langue et des sous-titres.
- Certificats TV (auteur et distributeur) : expirent le 01/01/2028, à renouveler en décembre 2027 avec le même `author.p12`.
- Prochaine étape : corriger les titres mal reconnus.

## Fichiers concernés
- `C:\Applications\videotheque\LISEZMOI.md` : mise en service. `Maintenance Ma videotheque.pdf` : paramétrage, pannes, procédures, sauvegarde.
- `logique.js` : règles sans affichage. `services.js` : mémoire, TMDB, partage. `app.js` : écrans.
- `google/Code.gs` : à coller dans Apps Script. `sw.js` : hors connexion, version augmentée par `publier.bat`.

## Points ouverts
- Remplir la liste après la copie. Dossiers à lire : `X:\Films`, `X:\Séries`, `K:\Vidéos`, `K:\Nouveau dossier`, `K:\The.Last.of.Us.S02.4Klight`.
- Noms mal lus, à corriger à la main ou dans `decouper` (`logique.js`) : année en tête (« 2008 Quantum Of Solace »), mots séparés par « + » et « %28 » (Man of Steel), « Theatrical Cut » (Le Dernier des Mohicans).
- Une liste collée est enregistrée en « Blu-ray » : choix du support à ajouter si besoin.
- Conditions complètes de TMDB non lues ; les informations sont rafraîchies tous les 150 jours par prudence.
- `sw.js` de Mon cycle (suivi_regles) efface encore les caches des autres applications. Suivi quotidien corrigé le 30/12/2026.

## Prochaine étape
Lire la dernière ligne du journal dans `C:\Applications\copie_films`, puis lancer la lecture des disques dans l'application.
