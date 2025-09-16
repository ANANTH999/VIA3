# Gateway Service

The Gateway Service exposes a unified API for the Visual Intelligence App and proxies requests to the appropriate microservices.  It performs simple routing based on URL prefixes and forwards requests and responses transparently.  In production this would be replaced or complemented by an API gateway such as Traefik, Istio or AWS API Gateway.

## Configuration

The gateway reads target service URLs from environment variables.  Defaults are provided for local development:

- `AUTH_URL` (default `http://localhost:4001`)
- `PROJECT_URL` (default `http://localhost:4002`)
- `INGESTION_URL` (default `http://localhost:4003`)
- `ANALYSIS_URL` (default `http://localhost:4004`)
- `KNOWLEDGE_URL` (default `http://localhost:4005`)
- `GENERATION_URL` (default `http://localhost:4006`)
- `VISUAL_URL` (default `http://localhost:4007`)
- `QA_URL` (default `http://localhost:4008`)
- `EXPORT_URL` (default `http://localhost:4009`)
- `WORKSHOP_URL` (default `http://localhost:4010`)

## Development

Start the gateway on port `4000`:

```bash
cd services/gateway
npm install
npm start
```

Once running the gateway will proxy calls prefixed with `/api/v1/*` to the appropriate service according to the path.
