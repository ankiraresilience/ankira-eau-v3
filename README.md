# Mise à jour du 14 décembre 2026

Consultez le guide LIRE_EN_PREMIER.md livré à la racine du pack. La nouvelle fonction Supabase ankira-device-advisor et sa migration SQL doivent être installées avant cette mise à jour des applications.

LIVRAISON DOSSIERS COMPLETS — 13 décembre 2026
Consultez LIRE_EN_PREMIER.md à la racine du pack global : une nouvelle fonction et un SQL Supabase doivent être déployés avant le partage complet. Les indications ci-dessous concernent la version précédente.

MISE À JOUR — 13 décembre 2026
Versions : Eau 3.24.0 ; Alimentation 3.10 ; Plan72h 4.7 ; Mon Ankira 0.15.0.

1. Décompressez l'archive de chaque application à mettre à jour.
2. Dans le dépôt GitHub existant correspondant, remplacez TOUT le contenu extrait, avec les sous-dossiers. index.html reste à la racine du dépôt. Ne déposez ni le ZIP ni un dossier supplémentaire englobant les fichiers.
3. Pour Mon Ankira, remplacez également le dossier modules complet : il contient les trois versions intégrées. Les dépôts autonomes Eau, Alimentation et Plan72h doivent recevoir leur archive respective.
4. Attendez la fin du déploiement GitHub Pages. Ouvrez ensuite la PWA en ligne pour installer la mise à jour, fermez puis rouvrez l'application. Les versions et caches PWA ont été actualisés.
5. Ne videz pas les données du site : les stocks, historiques et préférences sont conservés dans le navigateur. Les modifications de quantités non validées restent des brouillons temporaires ; validez ou annulez avant de quitter.

Aucun nouveau script SQL ni nouveau service serveur à déployer pour cette livraison. Les configurations des circuits conseiller précédents sont conservées. CONFIG_SUPABASE.sql déjà fourni avec Eau/Mon Ankira concerne uniquement la précédente autorisation water_advice ; inutile de le rejouer s'il a déjà été exécuté.
Le foyer commun, les réserves et les actions partagées utilisent la même origine HTTPS et le même navigateur. Un autre domaine ou un autre appareil possède un stockage distinct.

MODIFICATIONS
- Eau, Alimentation, Plan72h : bouton Menu bleu, texte visible, zone de clic d'au moins 44 px, aide avec flèche à la première utilisation. Fermer l'aide ou ouvrir le menu mémorise sa disparition pour ce module sur ce navigateur.
- À l'entrée de chaque module : une seule occurrence du texte « Le menu « L’essentiel », en haut à gauche, vous guide pour utiliser l’application simplement et efficacement. Une fois les bases maîtrisées, explorez les menus suivants pour aller plus loin, à votre rythme. »
- Menus regroupés : L'essentiel (Tableau de bord, Mes réserves ou Mon inventaire, Mes actions), Mon autonomie au quotidien, Mon accompagnement, Paramètres & données. Outils spécifiques conservés. Accès rapides aux réserves/inventaire et aux actions depuis l'accueil.
- Mes actions réutilise les widgets ou liens vers les données natives : six actions Eau, gestes d'économies, missions alimentaires et leurs historiques/reports, étapes de préparation et tests Plan72h. Aucun nouveau résultat réalisé n'est inventé ; les outils canoniques assurent les validations.
- Eau : champ Budget d'amélioration supprimé. Anciennes valeurs conservées dans les données ; factures, tarifs et calculs d'économies conservés.
- Alimentation : + et − directement sous l'en-tête du lot ; quantité préparée sans enregistrement ; Valider et Annuler. Confirmation uniquement après vérification de l'écriture. Quantités décimales conservées, minimum zéro, lots à zéro conservés.
- Les validations rapides sont sérialisées entre onglets par Web Locks, avec repli IndexedDB. Un lot modifié depuis la préparation déclenche une demande de révision ; les modifications des autres lots sont reprises depuis le dernier enregistrement.
- Navigation interne avec des brouillons : Valider et continuer, Abandonner et continuer ou Rester dans l'inventaire. La fiche détaillée est préparée après cette décision pour éviter de réintroduire l'ancienne quantité. Une correction rapide ne crée pas de repas consommé, perte ou économie.
- Mon Ankira : accueil et fonctionnalités propres conservés ; modules intégrés, numéro de version et cache mis à jour.
