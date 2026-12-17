# Forever Lively Wallpaper

Fond d'écran taverne 2560×1440 (responsive), trois personnages EU : Zarocks Psyco, Yesumya Maccabées, Iza Mbi. HTML/CSS/JS sans dépendance. Le décor est une stylisation CSS originale ; les personnages seront les rendus 2D de Blizzard, pas des modèles 3D.

## Installation GitHub
1. Créer un client OAuth sur https://develop.battle.net/.
2. Settings → Secrets and variables → Actions → New repository secret : `BLIZZARD_CLIENT_ID` et `BLIZZARD_CLIENT_SECRET`.
3. Settings → Pages → Source : GitHub Actions. Autoriser les écritures du workflow sur la branche principale si nécessaire.
4. Actions → Refresh wallpaper → Run workflow (main). Le cron tourne à la minute 17 de chaque heure UTC ; GitHub peut le retarder.
5. Dans Lively Wallpaper, bouton +, ajouter l'URL https://zarocksx.github.io/foreverLivelyWallpaper/ après déploiement.

## Local
`python -m http.server 8000 --directory public` puis http://localhost:8000. Pour actualiser localement, définir les deux variables d'environnement OAuth et lancer `node scripts/refresh.mjs` depuis la racine (Node 22+). Ne jamais mettre les secrets dans le dépôt. Le navigateur vérifie les mises à jour toutes les 5 minutes et au retour sur la page. Le bouton ◆ masque les informations. Les images précédentes sont conservées si une requête échoue ; si tout échoue le déploiement précédent est conservé. Le dépôt public expose uniquement les données publiques des personnages, pas les secrets. Attention : les fichiers de cache restent dans l'historique Git ; à long terme préférer un cache sur une branche dédiée ou une autre stratégie de stockage.

## Limites
API Forever encore documentée essentiellement par la communauté. Les noms exacts et les rendus n'ont pas été vérifiés avec des identifiants OAuth réels ; les accents sont encodés en UTF-8. Les images peuvent avoir du retard ou un fond opaque. Si le rendu entier manque, le script utilise le meilleur asset disponible. Pas d'animation des personnages eux-mêmes. Les horaires GitHub Actions ne sont pas garantis et les workflows planifiés de dépôts publics inactifs peuvent être désactivés après 60 jours.

Sources : https://wowdb.dev/forever-api ; https://blizzard.pinta.land/forever/ ; https://github.com/christofferbraun/wow-forever-tracker ; https://github.com/lively-community/lively/wiki/Web-Player ; https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages

Projet personnel non affilié à Blizzard Entertainment. World of Warcraft et les rendus associés appartiennent à leurs ayants droit.
