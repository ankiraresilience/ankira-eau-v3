EAU V3.22.0 — 12 DÉCEMBRE 2026
- Le bouton Messages du haut est remplacé par la cloche du compteur commun, qui ouvre la rubrique correspondante de Mon Ankira.
- Le tableau de bord commence par Votre situation en un regard et conserve les calculs et indicateurs Eau.
- Un encart Mes notifications, Défis & Conseils est ajouté tout en bas du tableau de bord.
- La boîte de messages native reste disponible pour ses réglages et parcours existants. Les modifications de lecture se reflètent dans le compteur commun.
- Les actions de préparation restent propres à Eau et les gestes d’économie conservent leurs données et calculs partagés avec Mon Ankira.

INSTALLATION
Avant la mise à jour, exportez vos sauvegardes. Décompressez l’archive et déposez tout son contenu à la racine du dépôt GitHub correspondant, fichiers et sous-dossiers compris. Gardez les adresses de publication existantes et votre éventuel CNAME personnalisé.
Mettez également à jour Mon Ankira : ses applications intégrées sont fournies dans modules/. Les mises à jour des dépôts autonomes ne remplacent pas ce dossier.
Après publication GitHub Pages, ouvrez Mon Ankira avec Internet. Appliquez la mise à jour proposée depuis son accueil après avoir enregistré les saisies en cours, puis fermez et rouvrez la PWA.
Les clés existantes du foyer, du stock, de l’inventaire et des économies sont conservées. Ne videz pas les données du navigateur.

COMPTEUR COMMUN ET DONNÉES
La rubrique Mon Ankira #notifications regroupe les messages reçus dans la boîte locale existante, les conseils d’accompagnement mis en cache et les réponses consultant importées dans Plan 72 h. Le compteur affiche les notifications non lues de l’ensemble des modules.
Les copies d’un même conseil identifiées par le même ID de proposition sont regroupées. Le passage lu/non lu et la progression locale des défis sont partagés sur cet appareil. Marquer un message comme lu ne signifie pas que son action est réalisée. Les échanges privés conservent leur parcours sécurisé existant.
Les états de lecture et les déclarations de progression sont enregistrés localement. Cette livraison n’ajoute pas de nouveau serveur d’envoi ni de nouveau fournisseur d’alertes. Les alertes affichées proviennent des messages effectivement reçus par les services déjà raccordés.
Le partage exige exactement la même origine HTTPS et le même navigateur sur le même appareil. Des dépôts différents sur ankiraresilience.github.io partagent cette origine ; ankira.fr et ankiraresilience.github.io ne la partagent pas. Les archives n’ajoutent pas de synchronisation entre téléphones.
Pour les applications autonomes, ouvrez une première fois Mon Ankira dans le même navigateur afin de mémoriser son adresse réelle. À défaut, le lien utilise ANKIRA_MOTHER_URL si défini, sinon ../mon-ankira/. Les trois modules intégrés sont déjà configurés pour leur application mère.
