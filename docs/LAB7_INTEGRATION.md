> Historical Lab 7 integration procedure. Contributions #26–29 and final PR #30 are merged. Do not reapply the transfer ZIPs on current main. The later React delivery is documented in PROJECT_V1.md.

# Lab 7 — Intégrer les quatre contributions CIRS

## Base et ordre

Le point de départ connu est le commit `2a7bdc824ef1fefec3776653deb448cb56a0091b` du dépôt `Shyber/devops-lab-nodejs`. Le manifeste de chaque ZIP indique la base exacte vérifiée et les empreintes des fichiers. Les modifications locales du Lab 6 postérieures à ce commit sont intégrées dans le premier lot, sans réécrire leurs preuves historiques.

L’ordre est obligatoire :

1. **Yuba** : socle MongoDB, authentification, comptes et infrastructure commune.
2. **Olivia** : incidents et catégories.
3. **Sid Ahmed** : affectations, traitement et suivi.
4. **Kandarp** : métriques et validation globale.

Les lots sont dépendants. Les trois premiers ne doivent pas être présentés comme une application intégrée validée.

## Procédure pour chaque membre

1. Récupérer la branche d’intégration contenant les lots préalables indiqués.
2. Vérifier qu’aucune modification locale n’est en cours : `git status --short` doit être vide.
3. Vérifier son identité réelle avec `git var GIT_AUTHOR_IDENT` et `git var GIT_COMMITTER_IDENT`. Ne pas utiliser l’identité d’un autre membre.
4. Créer une branche personnelle avec la clé Jira réellement applicable. Ne pas inventer une clé si le ticket du Lab 7 n’est pas encore créé.
5. Depuis la racine du dépôt, contrôler le patch : `git apply --check <chemin-vers-le-patch>`.
6. S’il est applicable, exécuter `git apply <chemin-vers-le-patch>`. Le dossier `files/` du ZIP contient les mêmes sources pour lecture ; **ne pas appliquer le patch puis recopier ces fichiers une seconde fois**.
7. Exécuter `npm ci` si les dépendances ont changé, puis les commandes de vérification du lot.
8. Examiner `git diff` et `git diff --check`, sélectionner les fichiers concernés et créer son commit.
9. Pousser sa branche avec son compte et ouvrir une PR vers la branche d’intégration.
10. Examiner les changements et les contrôles avant fusion. Reprendre le lot suivant depuis cette version intégrée.

Si `git apply --check` échoue, ne pas forcer l’application ou écraser les fichiers. Vérifier le commit de départ et les prérequis, puis adapter le lot à la vraie branche avant de continuer. Si `main` a évolué, les ZIP doivent être rebasés et revérifiés ; le nom de l’archive ne suffit pas à garantir leur compatibilité.

## Contrôles et preuves

Chaque lot exécute ses tests ciblés et le lint applicables à son état. Les contrôles sont annoncés avec leur portée précise. Après le quatrième lot, exécuter tous les tests avec couverture, les vérifications Postman et le parcours navigateur ; ne pas assimiler un test ciblé vert à une validation de livraison.

La CI doit conserver les résultats correspondant au commit testé. Une exécution locale ne prouve pas que GitHub Actions a tourné. Une PR fusionnée ne prouve pas qu’elle a reçu une review formelle. Une base locale de test ne prouve pas que le compte Atlas est configuré.

Les secrets sont exclus des archives et commits. Utiliser uniquement des fichiers d’environnement locaux et les mécanismes de secrets adaptés aux outils réellement employés. Les bases temporaires de tests sont distinctes de la base applicative ; les opérations de nettoyage doivent refuser une cible applicative.
