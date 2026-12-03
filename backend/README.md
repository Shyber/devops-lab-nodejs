# CIRS backend

This directory contains the Lab 7 Express/Mongoose backend. Its source, tests,
legacy interface and scripts were moved together so that their relative imports
remain valid. Run `npm ci` from the repository root to install both workspaces.

Copy `backend/.env.example` to `backend/.env` and provide your MongoDB URI locally.
Do not commit this file. From the root, `npm start` starts the backend and
`npm run dev:frontend` starts Vite in another terminal. The backend waits for a
valid MongoDB connection before accepting requests.

The legacy interface remains at `/app/`. After `npm run build` at the repository
root, the React application is served at `/ui/`, including its nested routes.
`GET /api` is the public connection checkpoint; the existing authentication and
role checks continue to protect the application resources.

Automated tests use an isolated temporary replica set, never the application
Atlas database. Run `npm run test:coverage` from the root for the backend suite.
