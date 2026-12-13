MISE À JOUR — 12 décembre 2026
Versions : Eau 3.23.0 ; Plan72h 4.6.0 ; Mon Ankira 0.13.0 (Alimentation intégrée 3.8.0 inchangée).

1. Décompressez l'archive correspondant au dépôt. Déposez TOUT le contenu extrait à la racine du dépôt GitHub existant, avec les sous-dossiers. index.html doit rester à la racine du dépôt, sans dossier supplémentaire englobant. Validez le commit et attendez la fin du déploiement GitHub Pages.
2. Pour Mon Ankira, remplacez aussi le dossier modules complet : il contient Eau et Plan72h intégrés. Les dépôts Eau et Plan72h autonomes se mettent à jour séparément avec leurs archives. Les trois autres dépôts ne sont pas modifiés par cette livraison.
3. Dans Supabase > SQL Editor, exécutez UNE FOIS le fichier CONFIG_SUPABASE.sql fourni dans Mon Ankira et Eau. Il complète le circuit d'accompagnement V28/V29 existant pour autoriser water_advice. Il ne supprime aucune table ou donnée et ne modifie pas les droits des comptes. Plan72h utilise le type inventory_analysis existant. Si les tables d'accompagnement V28/V29 ne sont pas présentes, le script s'arrête explicitement : installer d'abord ce circuit existant.
4. Le formulaire conseiller demande l'e-mail d'un compte client déjà autorisé dans Supabase et son code reçu par e-mail. Aucune nouvelle fonction serveur à déployer si ankira-accompagnement V28/V29 est déjà opérationnelle. La configuration publique existante a été reprise ; aucune clé privée n'est incluse.
5. Ouvrez la PWA en ligne après déploiement et utilisez son mécanisme de mise à jour, puis fermez et rouvrez l'application. Les versions et caches ont changé. Ne videz pas les données du site : elles contiennent les inventaires, réglages et historiques.
6. Vérifiez un envoi réel au conseiller avec votre compte autorisé, puis sa présence dans le portail administrateur. Les tests de livraison n'ont pas envoyé de demande de production.

PARTAGE DES DONNÉES
Conservez Eau, Plan72h et Mon Ankira sur la même origine HTTPS pour reprendre les stocks. Les modules intégrés garantissent cette origine commune. Un domaine différent ou un autre navigateur possède un stockage distinct. Les demandes au conseiller vont dans Supabase ; la reprise des stocks entre applications reste locale au navigateur.
Les nouvelles adresses et les nouveaux itinéraires nécessitent une connexion. Aucun trajet à vol d'oiseau n'est présenté comme un trajet routier. Les estimations déjà calculées et enregistrées restent consultables hors connexion.

MODIFICATIONS
Eau : réglages d'accompagnement simplifiés ; déclaration du récupérateur dans Eau de pluie ; migration conservatrice ; suivi des filtres dans les équipements ; explication sur les limites du traitement ; suppression visuelle des relevés/analyses du carnet et de la case de résumé du foyer ; navigation sans réactivation automatique d'anciens conseils ; formulaire conseiller authentifié.
Mon Ankira : bouton Contacter mon conseiller ; bilan carbone dynamique avec potentiel mensuel/annuel et équivalence voiture ; données alimentaires distinctes ; effet collectif selon le nombre d'adhérents ; Eau et Plan72h intégrés mis à jour.
Plan72h : formulaire conseiller sans code ; rubrique Mieux utiliser avant d'acheter simplifiée ; reprise des réserves Eau ; départ manuel et points de repli vérifiés avant enregistrement ; itinéraires selon transport ; toutes les lignes d'inventaire dans le choix du sac ; quantités prévues supérieures au stock avec avertissement ; historique des pesées masqué mais conservé.

Voir VERIFICATIONS.txt pour les tests et limites.
