# Ma vidéothèque

Films et séries possédés ou à ajouter, liste partagée en famille. PC et téléphone.

## Mise en service (une seule fois)

**1. Clé TMDB (films, jaquettes)** : créer un compte gratuit sur themoviedb.org, puis Paramètres > API, demander une clé « Developer » pour un usage personnel non commercial. Garder la « Clé d'API ».

**2. Liste partagée**
1. Créer une feuille Google vide, par exemple « Vidéothèque ».
2. Extensions > Apps Script. Effacer le contenu, coller tout `google/Code.gs`, enregistrer.
3. Choisir la fonction `installer`, cliquer sur Exécuter, accepter l'autorisation.
4. Déployer > Nouveau déploiement > Application Web. Exécuter en tant que : **Moi**. Accès : **Tout le monde**. Copier l'adresse qui finit par `/exec`.
5. Recharger la feuille, menu **Vidéothèque > Afficher le code**. Copier le code.

**3. Envoi sur GitHub** : créer sur github.com un dépôt public vide `videotheque`, puis lancer `installer_github.bat`.

**4. GitHub Pages** : dans le dépôt, Settings > Pages > Branch : `main`, dossier `/ (root)`, Save. Après 1 à 2 minutes : https://y8wnje-alt.github.io/videotheque/

**5. Réglages** : ouvrir cette adresse, puis Réglages. Saisir le prénom, la clé, l'adresse et le code, puis « Enregistrer et tester ».

**6. Famille et téléphones** : Réglages > Copier l'invitation, l'envoyer à vos proches avec l'adresse du site. Chacun ouvre le site, saisit son prénom et colle l'invitation. Sur Android : menu de Chrome > Ajouter à l'écran d'accueil.

Essai sur le PC sans GitHub : `lancer_pc.bat` (Python nécessaire).

## Sur la TV

- Projet Tizen Studio : `C:\Users\guill\workspace\Test_disque_TV_2`. Après une mise à jour : F5 sur le projet, puis Run As > Tizen Web Application.
- `reglages.js` de ce projet contient l'invitation : il ne doit jamais être copié ici, ce dossier est publié.
- Lancer un film depuis le téléphone ou le PC : ouvrir Ma vidéothèque sur la TV, puis « Lire sur la TV » dans la fiche du titre. Télécommande : `tv.html`.

## Confidentialité

- Le code sur GitHub est public. La liste, la clé et le code de partage n'y sont jamais.
- L'accès à la liste est protégé par le code de 40 caractères, pas par un compte Google. Quiconque reçoit l'invitation peut lire et modifier la liste.
- Invitation envoyée par erreur : menu Vidéothèque > Changer le code, puis inviter à nouveau.

## Bon à savoir

- Lecture d'un dossier de films : sur PC, Chrome ou Edge, onglet À ajouter. Seuls les noms des fichiers sont lus.
- « Vu » et la note sont communs à toute la famille.
- L'application marche sans connexion et envoie les changements au retour du réseau. Si deux personnes modifient le même titre, la dernière modification est gardée.
- La feuille Google se consulte, mais les changements faits directement dedans ne sont pas repris.
- La disponibilité en streaming des titres à ajouter est vérifiée une fois par jour, à l'ouverture de l'onglet.

## Mise à jour

Lancer `publier.bat`. Après une modification de `google/Code.gs` : recoller le fichier, puis Déployer > Gérer les déploiements > Modifier > Nouvelle version (l'adresse reste la même).

Tests : `node tests/tester.js`
