# Auth Service

The Auth Service is responsible for user registration, authentication and token issuance.  It exposes a minimal API used by the frontend and other services to verify user identity.  In this initial implementation user data is stored in memory; in a production deployment you should back the service with a persistent store and connect to the Project Service to resolve organisation and role information.

## Endpoints

- `POST /register` – Create a new user.  Expects `{ email, name, password }` and returns a JWT on success.
- `POST /login` – Authenticate a user.  Expects `{ email, password }` and returns a JWT on success.
- `GET /health` – Liveness check.

## Tokens

Issued tokens are JSON Web Tokens (JWTs) signed with an in‑memory secret.  They contain a `sub` claim with the user ID and an `org` claim with the organisation ID (if available).  Tokens expire after 1 hour by default.  See `src/index.ts` for the implementation.

## Development

Install dependencies and start the service via:

```bash
cd services/auth-service
npm install
npm start
```

This will launch the service on port `4001`.  Modify the `PORT` environment variable to change the port.
