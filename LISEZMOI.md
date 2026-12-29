# Pousse, mon jardin de révision

Une app web : on l'ouvre avec un lien, puis on l'ajoute à l'écran d'accueil. Elle est gratuite et marche sans internet.

## La mettre en ligne avec GitHub (une seule fois)

1. Va sur https://github.com et crée un compte.
2. En haut à droite : **+** puis **New repository**.
3. Nom : `pousse`. Laisse **Public**, puis **Create repository**.
4. Clique sur **uploading an existing file**.
5. Ouvre ce dossier sur ton Mac, sélectionne **tout ce qu'il y a dedans** (Cmd + A) et glisse-le dans la page.
6. Attends la fin, puis clique sur **Commit changes**.
7. Va dans **Settings**, puis **Pages**. Sous « Branch », choisis **main**, puis **Save**.
8. Après une ou deux minutes, ton app est ici : `https://TON-PSEUDO.github.io/pousse/`

« Public » veut dire que le code est visible. Tes heures et tes jardins, eux, n'y sont pas.

## Les comptes et les amis

L'app marche sans compte. Pour retrouver tes jardins sur tous tes appareils et ajouter des amis, suis ensuite `FIREBASE.md`.

## Mettre une nouvelle version

Refais les étapes 4 à 6 dans ton dépôt, **sauf `js/config.js`** une fois que tu l'as rempli : enlève-le du dossier avant de glisser, sinon il redevient vide.

## L'installer

- **iPhone** : ouvre le lien dans Safari, touche Partager, puis « Sur l'écran d'accueil ».
- **Mac** : ouvre le lien dans Safari, menu Fichier, puis « Ajouter au Dock ».

Commence par l'installer, puis crée tes jardins **dans l'app installée** : Safari et l'app installée n'ont pas la même sauvegarde (sauf si tu es connectée à ton compte).

## Où est quoi ?

| Fichier | Son rôle |
|---|---|
| `index.html` | La page de départ, presque vide |
| `style.css` | Les couleurs, les tailles, les animations |
| `js/images.js` | La liste des dessins |
| `js/hasard.js` | Fabrique les jardins et les îles au hasard |
| `js/donnees.js` | Ce que l'app retient, les pièces, la boutique, les faits sur le cerveau |
| `js/dessin.js` | Assemble les dessins, et dessine le chrono |
| `js/ecrans.js` | Le contenu de chaque écran |
| `js/config.js` | L'adresse de ta base Firebase |
| `js/comptes.js` | Le compte, les amis, la copie entre appareils |
| `js/firebase/` | Le code de Google pour parler à Firebase |
| `regles-firestore.txt` | Qui a le droit de lire quoi |
| `js/app.js` | Le chrono et ce que font les boutons |
| `sw.js` | Permet d'ouvrir l'app sans internet |
| `manifest.webmanifest` | Le nom et l'icône de l'app |
| `img/` | Tous les dessins |

## Petits changements faciles

- **Une couleur** : en haut de `style.css`.
- **Un prix** : la liste `BOUTIQUE` dans `js/donnees.js`.
- **Le nom de l'app** : `index.html` et `manifest.webmanifest`.

Après chaque changement, augmente le numéro `VERSION` dans `sw.js`.

La police Delius est sous licence libre SIL OFL (voir `police/LICENCE.txt`).
