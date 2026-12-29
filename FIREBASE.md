# Activer les comptes et les amis

Firebase est un service de Google. Il garde tes données en ligne, pour que ton iPhone et ton Mac aient les mêmes. Il est gratuit à cette taille, sans carte bancaire.

À faire **après** avoir mis l'app en ligne (voir `LISEZMOI.md`). Compte 15 à 20 minutes, une seule fois. Les noms des boutons peuvent changer un peu, ou être en français.

## 1. Créer le projet

1. Va sur https://console.firebase.google.com et connecte-toi avec un compte Google.
2. Crée un projet, nommé `pousse`.
3. Google Analytics : **désactive-le**, l'app n'en a pas besoin.
4. Reste sur l'offre gratuite **Spark**. Si on te demande une carte, tu n'es pas au bon endroit : reviens en arrière.

## 2. Autoriser mail + mot de passe

1. Menu de gauche : **Security**, puis **Authentication**, puis **Get started**.
2. Onglet **Sign-in method**, puis **Email/Password**.
3. Active la première ligne seulement, puis **Save**.

## 3. Créer la base de données

1. Menu de gauche : **Databases & Storage**, puis **Firestore**, puis **Create database**.
2. Choisis **Standard edition**.
3. Lieu : une ville ou région d'Europe. On ne peut plus le changer après.
4. Choisis **Production mode** (tout est fermé au départ), puis termine.

## 4. Coller les règles (très important)

Ce sont elles qui empêchent les autres de lire tes données.

1. Dans Firestore, ouvre l'onglet **Rules**.
2. Efface tout ce qui est écrit.
3. Ouvre `regles-firestore.txt`, copie **tout**, colle, puis **Publish**.

## 5. Relier l'app à ta base

1. Dans Firebase : la roue dentée, puis **Project settings**.
2. Plus bas, « Your apps » : clique sur l'icône **`</>`** (web).
3. Nom : `pousse`. Ne coche pas « Firebase Hosting ». Valide.
4. Un bloc `firebaseConfig` s'affiche. Garde la page ouverte.
5. Sur GitHub, ouvre `js/config.js`, puis clique sur le **crayon**.
6. Recopie les 4 valeurs entre les apostrophes : `apiKey`, `authDomain`, `projectId`, `appId`.
7. **Commit changes**, puis attends une ou deux minutes.

GitHub t'enverra peut-être une alerte à propos de `apiKey`. Pour Firebase, cette clé a le droit d'être visible : ce sont les règles de l'étape 4 qui protègent.

## 6. Vérifier

1. Ouvre l'app sur ton iPhone : Réglages, **Mon compte**, **Créer mon compte**.
2. Sur ton Mac, choisis **J'ai déjà un compte** : tes jardins doivent apparaître.
3. Demande à une amie de créer son compte, puis entre son code dans **Amis**.
4. Elle accepte : vous voyez vos jardins.

## Si ça bloque

- **« Les comptes ne sont pas encore branchés »** : `js/config.js` est encore vide, ou l'app n'est pas à jour. Attends deux minutes, ferme-la et rouvre-la.
- **Impossible de créer un compte** : vérifie l'étape 2.
- **Le compte marche, mais rien n'arrive sur l'autre appareil** : vérifie les étapes 3 et 4.

## Bon à savoir

- Tu ne vois jamais les mots de passe de tes amis. Mais comme propriétaire du projet, tu peux voir leur adresse mail et leurs heures dans Firebase. Dis-le-leur.
- Ne donne l'accès au projet Firebase à personne.
