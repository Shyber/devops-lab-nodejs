# CIRS — Lab 8 : React, Express et MongoDB

Le frontend React du projet CIRS utilise les vraies routes du backend MongoDB du Lab 7. Aucun incident fictif n’est chargé au lancement normal. Le sujet de référence est `TP8.pdf` (14 pages) : les exemples « doctors » sont adaptés aux incidents, avec les identifiants numériques `id` de notre API.

## Structure

```text
frontend/    React + Vite + React Router, composants, hooks et tests Playwright
backend/     Express, authentification, services, modèles Mongoose et tests
docs/        Documentation et anciennes remises datées
package.json Commandes communes et npm workspaces
```

Le backend est déplacé sans réécrire ses contrats. L’interface historique reste à `/app/` ; la nouvelle interface React se trouve à `/ui/`. `GET /api` fournit le point de connexion du sujet, sans ouvrir l’accès aux ressources métier.

## Installer et lancer

Utiliser Node.js 24 et npm depuis la racine. Le projet déclare Node.js 20.19 minimum. Sous PowerShell, utiliser `npm.cmd` si `npm.ps1` est bloqué.

```bash
npm ci
```

Copier **`backend/.env.example` vers `backend/.env`**, renseigner localement `MONGO_URI` et conserver `CIRS_MODE=client`. Ne jamais placer l’URI dans le frontend, une variable `VITE_*`, un commit ou une archive partagée. Si une ancienne installation avait son `.env` à la racine, le conserver et en placer une copie locale dans `backend/.env` : le backend est désormais lancé depuis son workspace.

Premier terminal :

```bash
npm run db:verify
npm run dev:backend
```

Second terminal, à la racine :

```bash
npm run dev:frontend
```

Ouvrir **http://127.0.0.1:5173/ui/**. Vite transmet `/api` à `127.0.0.1:3000`. Un autre backend peut être sélectionné par `CIRS_API_TARGET` pour le processus Vite. Le proxy préserve le Host pour le contrôle d’origine de la première installation.

Pour servir le build avec Express :

```bash
npm run build:frontend
npm start
```

Ouvrir **http://127.0.0.1:3000/ui/**. Les liens directs vers les pages React sont pris en charge. Compiler localement ne constitue pas un déploiement public.

## Parcours et droits

- **USER** : connexion, aperçu de ses signalements, formulaire contrôlé, édition et suppression d’un incident encore `REPORTED` et non affecté.
- **ANALYST** : incidents du campus, affectations, priorités, transitions autorisées, commentaires et notes internes.
- **ADMIN** : traitement, comptes et catégories.
- Les incidents `CLOSED` et `REJECTED` sont en lecture seule. La résolution et le rejet nécessitent une raison publique.
- Les métriques proviennent des données de l’API ; les analystes en ligne sont calculés à partir des sessions valides.

La première installation crée le premier administrateur uniquement depuis le poste local. Une base déjà initialisée conserve ses comptes. Utiliser un compte `USER` pour démontrer la création d’un incident : un administrateur ne contourne pas cette règle.

Les erreurs réseau et HTTP sont affichées. Les formulaires conservent leurs saisies après un échec. La suppression met à jour la liste après confirmation du serveur. Le jeton reste uniquement en mémoire JavaScript ; une actualisation demande une nouvelle connexion ; l’API vérifie aussi son expiration, sa révocation et les droits actuels.

## Vérifier

```bash
npm run lint
npm run practice
npm run modules
npm run test:coverage
npm run build:frontend
npm run test:e2e
```

Les tests backend utilisent un MongoDB temporaire avec transactions. Playwright lance sa propre base isolée, un backend de test et Vite, sans charger `backend/.env` ni accéder à Atlas. Les comptes `example.test` sont uniquement des fixtures temporaires. Le premier lancement peut télécharger un binaire MongoDB.

Installer Chromium si nécessaire : `npx playwright install chromium`. Avec Chrome déjà installé, `CIRS_BROWSER_CHANNEL=chrome` sélectionne ce navigateur pour les tests. La CI utilise Chromium sous Linux. Les scripts ne nettoient pas la base applicative.

## Contributions

Ordre : **Yuba → Olivia → Kandarp → Sid Ahmed**. La branche commune est `lab8/integration`. Les trois premiers lots sont intermédiaires : l’application complète est compilée et testée après le dernier lot. Chaque membre commit avec sa propre identité puis crée une PR vers cette branche. Les ZIP ne constituent pas une preuve de soumission GitHub.

Les quatre contributions ont été fusionnées dans [la PR finale #35](https://github.com/Shyber/devops-lab-nodejs/pull/35), commit `e64ef4e002632bfb690cd755ecf6ef39c251863d`, avec [CI réussie](https://github.com/Shyber/devops-lab-nodejs/actions/runs/47136594580). Les correctifs d’audit ont leur propre branche/PR et leurs propres contrôles. Voir [l’architecture actuelle](docs/PROJECT_V1.md), [les preuves d’acceptation](docs/ACCEPTANCE.md) et [les validations humaines restantes](docs/HUMAN_VALIDATION.md). Les documents des Labs précédents restent historiques.

PropTypes est optionnel dans le sujet. Cette réalisation JavaScript valide les entrées dans les formulaires et dans l’API ; elle ne prétend pas que React 19 exécute les anciens contrôles PropTypes.
