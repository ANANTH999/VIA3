# Graph Service

The Graph Service provides a simple knowledge graph for projects.  It allows
clients to create and manage graph nodes and edges in a relational manner
using PostgreSQL.  All endpoints require authentication via JWT.

### Endpoints

- `GET /graph/nodes?projectId=<uuid>` – List all nodes in a project.
- `POST /graph/nodes` – Create a node with `projectId`, `label` and optional `properties`.
- `GET /graph/nodes/:id` – Retrieve a single node.
- `GET /graph/edges?projectId=<uuid>` – List all edges within a project.
- `POST /graph/edges` – Create an edge with `sourceId`, `targetId`, `relation` and optional `properties`.
- `GET /graph/edges/:id` – Retrieve a single edge.

Nodes and edges are stored in the `graph_nodes` and `graph_edges` tables.
