# Visual Service

The Visual Service provides block library definitions, themes and rendering helpers to the frontend canvas editor.  It is a simple read‑only service in this initial version.  Future versions may perform layout calculations, image optimisation and template selection.

## Endpoints

- `GET /library` – Retrieve the list of block types and their default properties.
- `GET /themes` – Retrieve available visual themes (colour palettes and typography).
- `GET /health` – Liveness check.

## Development

Start the service on port `4007`:

```bash
cd services/visual-service
npm install
npm start
```
