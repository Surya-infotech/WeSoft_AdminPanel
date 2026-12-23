SavoryOps Admin Panel
=====================

React-based administration UI for SavoryOps (subscriptions, businesses, branches, users,
system settings, taxes, currencies, and related operations).

Requirements
------------

- Node.js LTS recommended
- npm (comes with Node)

Environment variables
---------------------

In this folder (next to package.json), copy ".env.example" to ".env" and set:

- VITE_BACKEND_URL: Backend API origin your browser can call (CORS must allow this app).
- VITE_AdminTOKEN_NAME: Name of the localStorage key for the admin token.
- VITE_URL: URL used when redirecting after logout.
- VITE_HOME_URL: Optional overrides for navigation home paths (see .env.example).

Install and run (development)
-----------------------------

  npm install
  npm run dev

The development server listens on port 3100 unless you change "server.port" in vite.config.js.

Other scripts
-------------

  npm run build    Production build output in "dist"
  npm run preview  Preview the production build locally
  npm run lint     Run ESLint

License
-------

See package.json (MIT).
