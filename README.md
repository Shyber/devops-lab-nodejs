# CIRS — Lab 7 : MongoDB, Mongoose et MVC

Cette version fait évoluer le projet des Labs 2 à 6 vers MongoDB. Le besoin reste le même : un utilisateur du campus signale un incident ; l’équipe informatique l’affecte, suit son traitement et conserve son historique.

Le frontend existant est conservé. La création d’un frontend React appartient au Lab 8. Les anciennes archives et les chiffres des Labs précédents sont des preuves datées ; ils ne constituent pas les résultats du Lab 7.

## Démarrer l’application intégrée

Utiliser Node.js 24 et npm. Sur Windows, `npm.cmd` fonctionne si le lanceur PowerShell `npm.ps1` est bloqué.

```text
npm ci
```

Copier `.env.example` vers un fichier local `.env`, puis renseigner l’URI MongoDB sans jamais la commiter. Le serveur doit attendre une connexion valide avant de démarrer. Ouvrir ensuite `http://127.0.0.1:3000/app/`.

```text
npm start
```

Une installation propre ne crée ni faux comptes ni incidents préchargés. Le formulaire de première installation crée le premier administrateur ; celui-ci ajoute les autres comptes. Les cinq catégories standard peuvent être adaptées. Les comptes USER déposent les signalements ; ANALYST et ADMIN assurent les actions informatiques ; ADMIN gère aussi comptes et catégories.

Les données de cette version sont conservées dans MongoDB. L’ancienne base SQLite du Lab 6 n’est ni importée automatiquement ni supprimée. Le lancement local ne constitue pas un déploiement chez un client.

## Connexion Atlas et vérifications

Le sujet demande d’abord de vérifier Atlas avec le pilote natif, puis de travailler avec les modèles Mongoose. Une connexion `MongoClient` réussie ne connecte pas automatiquement Mongoose : la connexion utilisée par les modèles est attendue explicitement.

Un résultat local obtenu avec un MongoDB temporaire ne prouve pas une connexion à Atlas. Pour la preuve Atlas, conserver le nom non secret de la base, le message de connexion réellement observé et une inspection `mongosh` de la base choisie. Masquer les identifiants, URI et données personnelles dans les captures. Ne jamais présenter un message d’exemple comme une exécution réelle.

## Organisation du code

```text
Route HTTP → contrôle d’accès → contrôleur → service/modèle Mongoose → MongoDB
```

Les routes relient les chemins aux fonctions. Les contrôleurs organisent les réponses, les services portent les opérations métier et les modèles définissent les données. Les middlewares et contrôleurs asynchrones transmettent leurs erreurs au gestionnaire Express.

Les identifiants publics numériques, les chemins d’API et les formats attendus par l’interface sont conservés. Les champs internes MongoDB ne doivent pas remplacer ces contrats. Les modifications liées à l’historique sont réalisées ensemble dans des transactions. Une session, son expiration, sa révocation et le rôle actuel sont contrôlés côté serveur ; masquer un bouton ne constitue pas une protection d’accès.

## Tests

```text
npm run lint
npm run practice
npm run modules
npm run test:coverage
```

Les tests unitaires ciblent des règles sans base ni HTTP. Les tests d’intégration traversent Express, les contrôleurs, les modèles et une base MongoDB temporaire isolée, configurée en replica set pour les transactions. Les tests ne doivent jamais nettoyer la base applicative Atlas. Les dépendances et leurs versions résolues figurent dans `package-lock.json`.

Les résultats à annoncer sont ceux des sorties réellement conservées pour cette version. Les commandes et preuves propres à chaque contribution sont précisées dans le README de son ZIP. Les premiers lots ne représentent pas une application complète : les contrôles d’un lot et le contrôle de livraison globale ont des portées différentes.

## Contributions de l’équipe

Les quatre archives s’appliquent dans l’ordre **Yuba → Olivia → Sid Ahmed → Kandarp**. Elles contiennent les changements à intégrer, leurs sources, un patch et un manifeste d’intégrité. Le README de chaque archive précise les lots préalables et la version de départ.

Chaque membre utilise sa propre branche et sa propre identité GitHub. Les archives sont un moyen de transport ; ce sont les fichiers du projet, et non le ZIP complet, qui sont commités. Aucune exécution par un outil ne doit être décrite comme une action personnelle passée d’un membre. Les PR sont examinées avant intégration ; l’application complète est validée avant la fusion finale vers `main`.

Voir [la procédure d’intégration](docs/LAB7_INTEGRATION.md). Les documents d’anciennes remises présents dans `docs/` restent historiques lorsqu’ils décrivent SQLite ou des résultats antérieurs.
