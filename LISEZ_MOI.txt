EAU V3.20.0
Les six actions de préparation sont conservées dans une section repliable, fermée par défaut. Elles gardent leurs identifiants reserve, rotation, explore, backup, filter et plan. Les cases réserve et ressources repérées restent calculées depuis l’inventaire et le carnet ; elles ne peuvent pas être cochées arbitrairement.
Les onze gestes d’économie existants et leurs calculs sont conservés. Mon Ankira réutilise directement ces interfaces et le même enregistrement Eau : les cases de préparation ne créent pas un gain monétaire fictif.
Le bandeau Foyer utilisé, les incitations à installer et le bilan personnalisé du tableau de bord sont retirés de l’affichage.

MISE À JOUR DU 12 DÉCEMBRE 2026

Installation : remplacez les fichiers dans le dépôt GitHub existant, sans changer l’adresse GitHub Pages. Déposez le contenu du ZIP à la racine du dépôt, pas le ZIP lui-même et pas un dossier supplémentaire. Conservez les fichiers de configuration spécifiques à votre hébergement si vous en avez ajouté (par exemple CNAME).

Avant la mise à jour, exportez vos sauvegardes depuis les applications. Cette mise à jour conserve les clés existantes des stocks, du foyer et des actions ; ne videz pas les données du navigateur.

Après publication GitHub Pages, fermez puis rouvrez l’application avec Internet. Mon Ankira signale la mise à jour prête : appliquez-la depuis son accueil, après avoir enregistré les saisies en cours. Les modules intégrés sont mis à jour avec Mon Ankira.

Synchronisation : les modules intégrés à Mon Ankira utilisent ses propres fichiers modules/. Mettez donc également à jour le dépôt Mon Ankira, même si les applications autonomes ont déjà été mises à jour. Pour partager les actions entre applications autonomes et Mon Ankira, utilisez le même navigateur et exactement la même origine HTTPS (protocole, nom d’hôte et port). Les chemins de dépôts peuvent différer : par exemple https://ankiraresilience.github.io/mon-ankira/ et https://ankiraresilience.github.io/ankira-eau-v3/ partagent la même origine. ankira.fr et ankiraresilience.github.io, deux navigateurs ou deux téléphones ne partagent pas ce stockage. Aucun partage entre appareils n’est ajouté dans cette livraison.

RÉFÉRENCES CONSULTÉES
https://www.anses.fr/fr/article/date-limite-consommation-dlc-date-durabilite-minimale-ddm
https://www.anses.fr/fr/article/eau-bouteille-eau-du-robinet-bonnes-pratiques-consommation
https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
Ces sources fondent la distinction entre dates réelles, conditions de conservation et permission d’accès caméra. Elles ne fournissent pas une durée restante pour chaque produit scanné.
