# Project Service

The Project Service manages organisations, projects, slides, blocks and notes.  It exposes a REST API for the frontend to create and manage content used by the Visual Intelligence App.  The current implementation uses in‑memory storage for simplicity; in a real deployment this service would persist data to a relational database such as PostgreSQL and enforce access control based on organisation and user roles.

## Endpoints

### Organisations & Projects

- `GET /projects` – List all projects (for the authenticated user).  Returns an array of project summaries.
- `POST /projects` – Create a new project.  Expects `{ name, description? }` in the body and returns the new project.
- `GET /projects/:projectId` – Retrieve a single project with its metadata.
- `PUT /projects/:projectId` – Update a project.  Accepts `{ name?, description? }`.
- `DELETE /projects/:projectId` – Delete a project.

### Slides

- `GET /projects/:projectId/slides` – List all slides for a project.
- `POST /projects/:projectId/slides` – Create a new slide.  Body: `{ title }`.
- `GET /slides/:slideId` – Retrieve a slide with its blocks.
- `PUT /slides/:slideId` – Update a slide’s title or order.
- `DELETE /slides/:slideId` – Delete a slide and its blocks.

### Blocks

- `GET /slides/:slideId/blocks` – List all blocks on a slide.
- `POST /slides/:slideId/blocks` – Create a block.  Body: `{ type, data, x, y, w, h }`.
- `PUT /blocks/:blockId` – Update a block’s data or position.
- `DELETE /blocks/:blockId` – Delete a block.

## Development

Install dependencies and start the service:

```bash
cd services/project-service
npm install
npm start
```

By default the service listens on port `4002`.  Set the `PORT` environment variable to override the default.
