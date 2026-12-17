# Forever Lively Wallpaper

Fond d'écran taverne 2560×1440 (responsive), trois personnages EU : Zarocks Psyco, Yesumya Maccabées, Iza Mbi. HTML/CSS/JS sans dépendance. Le bastion de la Horde associe une illustration fixe, deux braseros procéduraux, des braises et deux lanternes animées. Les 60 images de la lanterne sont regroupées dans `public/lanterne.webp` (10 colonnes × 6 lignes). Le navigateur anime les feux, les lanternes, les bannières et les nuages à 24 images/s maximum et suspend le calcul quand la page est masquée. Blender est inutile dans Lively. Les rendus 2D de Blizzard sont détourés à partir de leur transparence et ancrés au sol. Une légère respiration simule la pose au repos. Le fond d’écran ignore le réglage de réduction des animations de Windows. Les animations reprennent lorsque la page redevient visible.

## Installation GitHub
1. Créer un client OAuth sur https://develop.battle.net/.
2. Settings → Secrets and variables → Actions → New repository secret : `BLIZZARD_CLIENT_ID` et `BLIZZARD_CLIENT_SECRET`.
3. Settings → Pages → Source : GitHub Actions. Autoriser les écritures du workflow sur la branche principale si nécessaire.
4. Actions → Refresh wallpaper → Run workflow (main). Les changements du site sur main déclenchent aussi le déploiement. Le cron tourne à la minute 17 de chaque heure UTC ; GitHub peut le retarder.
5. Dans Lively Wallpaper, bouton +, ajouter l'URL https://zarocksx.github.io/foreverLivelyWallpaper/ après déploiement.

## Formation dans Lively

Après déploiement, ajouter par exemple cette adresse dans Lively pour placer Iza devant, Yesumya derrière à gauche et Zarocks derrière à droite.

`https://zarocksx.github.io/foreverLivelyWallpaper/?p1=Iza+Mbi&p2=Yesumya+Maccab%C3%A9es&p3=Zarocks+Psyco&immersion=1`

- `p1` désigne le premier plan, `p2` la gauche et `p3` la droite. Utiliser un nom complet avec ses accents ou son identifiant interne. Les espaces peuvent être remplacés par des signes +.
- Les places libres ou en double sont complétées dans l’ordre des profils par défaut. Sans paramètres, le premier profil est devant.
- `immersion=1` masque les légendes dès le chargement. Le losange apparaît au survol du coin inférieur gauche.
- Les noms complets hors catalogue sont recherchés automatiquement. Pour afficher Judgement Judy devant, par exemple, remplacer la valeur de `p1` par `Judgement+Judy`. Seuls les profils publics Forever EU disposant d’un rendu en pied sont affichables. Si le profil est introuvable, la place reste libre et le motif apparaît hors immersion.

## Profils à la demande sur GitHub Pages

Les trois profils par défaut continuent de passer par GitHub Actions. Pour chaque autre personnage, le navigateur envoie son nom au Worker `forever-eu-armory.zarocksx.workers.dev`, qui lit la fiche publique EU de Blizzard. Le navigateur charge le PNG directement depuis le serveur de rendu Blizzard. Aucune clé OAuth n’est requise par le Worker. Les équipements apparaissent lorsque Blizzard met à jour son image. Le contrôle a lieu toutes les heures quand le fond est visible. En cas d’échec, la dernière image affichée reste en place et une nouvelle tentative a lieu au prochain contrôle.

Le format de l’armurerie peut changer. Pour tester le relais, exécuter `node --test scripts/lookup.test.mjs`. Après modification du relais ou du lecteur de fiches, lancer `npx wrangler deploy` depuis la racine avec le compte Cloudflare du projet. Les changements sur GitHub Pages et le déploiement du Worker sont indépendants.

## Local

### Profils EU à la demande

Avec Node 22+, lancer `Lancer-Forever.cmd` ou `node scripts/serve.mjs` depuis la racine. Utiliser cette URL dans Lively et modifier les noms complets à volonté.

`http://127.0.0.1:8221/?p1=Zarocks+Psyco&p2=Yesumya+Maccab%C3%A9es&p3=Iza+Mbi&immersion=1`

Le serveur écoute uniquement sur ce PC. Les trois profils par défaut utilisent les données synchronisées par GitHub Pages et disposent d’une copie locale de secours. Les autres noms complets sont recherchés sur l’armurerie publique EU de Blizzard. Les fiches et les PNG sont vérifiés toutes les heures quand le fond est visible. Un échec conserve la dernière image affichée et entraîne une nouvelle tentative au prochain contrôle. Sans premier rendu disponible, la place reste libre. Retirer `immersion=1` pour voir le message d’erreur.

Ce mode local est facultatif. Seule l’adresse en 127.0.0.1 nécessite de relancer le serveur après un redémarrage.

### Aperçu statique
`python -m http.server 8000 --directory public` puis http://localhost:8000. Pour actualiser localement, définir les deux variables d'environnement OAuth et lancer `node scripts/refresh.mjs` depuis la racine (Node 22+). Ne jamais mettre les secrets dans le dépôt. Le navigateur vérifie les mises à jour toutes les 5 minutes et au retour sur la page. Le bouton ◆ masque les informations. Les images précédentes sont conservées si une requête échoue ; si tout échoue le déploiement précédent est conservé. Le dépôt public expose uniquement les données publiques des personnages, pas les secrets. Attention : les fichiers de cache restent dans l'historique Git ; à long terme préférer un cache sur une branche dédiée ou une autre stratégie de stockage.

## Limites
API Forever encore documentée essentiellement par la communauté. Le 17 décembre 2026, les modèles `main-raw` de Yesumya et Iza présentaient des parties transparentes. Le champ `imageKind` de chaque entrée dans `characters.json` permet de choisir `main-sd-raw` pour ces deux personnages à chaque synchronisation. Si la variante demandée manque, le script garde le dernier rendu valide et marque le profil comme partiellement actualisé. Sans ce champ, il privilégie `main-raw`, puis `main-sd-raw`. Les images peuvent avoir du retard ou un fond opaque. Le navigateur ignore les portraits et les rendus entièrement opaques. Les personnages restent des images 2D. Les horaires GitHub Actions ne sont pas garantis et les workflows planifiés de dépôts publics inactifs peuvent être désactivés après 60 jours.

Sources : https://wowdb.dev/forever-api ; https://blizzard.pinta.land/forever/ ; https://github.com/christofferbraun/wow-forever-tracker ; https://github.com/lively-community/lively/wiki/Web-Player ; https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages

Projet personnel non affilié à Blizzard Entertainment. World of Warcraft et les rendus associés appartiennent à leurs ayants droit.
