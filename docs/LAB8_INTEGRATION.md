> Historical integration procedure. Contributions #31–34 and final PR #35 are merged. Do not reapply the transfer ZIPs on current main. Current architecture and acceptance are described in PROJECT_V1.md and ACCEPTANCE.md.

# Lab 8 — ordre d’intégration et critères de livraison

## Base et répartition

Base : livraison Lab 7 sur `main`, commit `5653a964d54ed38158c886f24bb120e9522e8d22`, CI verte. Le backend est déplacé sous `backend/` et React est ajouté sous `frontend/`.

| Ordre | Membre | Branche proposée | Lot |
| --- | --- | --- | --- |
| 1 | Yuba | `lab8/yuba-fondation-react` | Structure workspaces, backend, socle React, session, navigation et thème. |
| 2 | Olivia | `lab8/olivia-incidents` | Liste, filtres, formulaire contrôlé, hook et suppression des signalements. |
| 3 | Kandarp | `lab8/kandarp-dashboard-tests` | Dashboard et tests navigateur sur le vrai backend de test. |
| 4 | Sid Ahmed | `lab8/sid-ahmed-workflow-administration` | Détail, affectations, traitement, commentaires, comptes et catégories. |

Sid Ahmed intervient en dernier. Les contrôles globaux sont déclenchés lorsque son lot complète l’application. Les tests de Kandarp ne peuvent pas encore valider l’application entière avant cette étape.

## Procédure

1. Partir d’un clone propre du bon dépôt ; préserver les changements personnels et les fichiers d’environnement.
2. Récupérer `origin/lab8/integration` contenant les lots précédents effectivement fusionnés.
3. Vérifier son compte GitHub et ses identités Git auteur **et** committer. Ne pas adopter l’identité d’un autre membre.
4. Créer sa branche personnelle depuis cette version à jour.
5. Utiliser le script fourni dans son ZIP, ou contrôler puis appliquer `changes.patch` avec `git apply --index --check` et `git apply --index`.
6. Choisir le patch ou le dossier `files/` ; ne jamais appliquer les deux.
7. Exécuter `npm ci`, les vérifications du lot et examiner les modifications indexées.
8. Commit et push des seuls fichiers du lot, puis PR vers `lab8/integration`. Ne pas inventer de clé Jira.
9. Examiner les changements et les contrôles avant fusion. Le membre suivant récupère la version mise à jour.
10. Après Sid Ahmed, compiler React et lancer lint, tests backend avec couverture et Playwright avant la PR finale vers `main`.

Les scripts s’arrêtent sur une base inattendue, un patch incompatible ou une erreur. Ne pas utiliser `reset --hard`, `git add .`, `npm audit fix --force` ou une réécriture de l’historique pour masquer un problème. Un patch incompatible exige une inspection de l’état Git.

## Contrôles et données

La CI conserve lint et tests backend unitaires pour les lots intermédiaires. Le contrôle final exige les pages des différents lots, compilation React, lint frontend, tests backend avec couverture et Playwright. La cible `main` refuse un assemblage incomplet.

Réussite locale, PR créée, PR fusionnée et CI distante réussie sont des preuves différentes. Une revue d’outil ne remplace pas l’approbation formelle d’un camarade. Les ZIP préparés ne sont pas des contributions déjà soumises.

Les ZIP excluent `.env`, bases de données, navigateurs, rapports de tests et `node_modules`. L’URI Atlas appartient uniquement à `backend/.env`. Les tests globaux emploient un MongoDB temporaire ; aucune étape de remise ne doit nettoyer la base Atlas.
