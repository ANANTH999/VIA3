# Visual Intelligence App (VIA)

The Visual Intelligence App (VIA) is a full‑stack application for ingesting, analyzing and generating rich, visual slide decks and documents.  It combines a cloud‑native microservice backend with a modern React frontend.  This repository contains the complete source code, infrastructure configuration, data models and tests necessary to run VIA in development and production.

## Architecture

VIA is organized as a collection of microservices that communicate via REST APIs and an internal event bus.  A gateway service exposes a unified API surface under `/api/v1` and proxies requests to the underlying services.  Long‑running operations such as document ingestion, analysis, generation and export are processed asynchronously and exposed via task endpoints for status tracking.  The core services include:

- **Auth Service** – Handles user registration, login and token issuance.
- **Project Service** – Manages organisations, projects, slides, blocks and notes.  This service owns the primary relational data store.
- **Ingestion Service** – Accepts user‑uploaded files and web links, extracts text and images, and persists them into the knowledge store.
- **Analysis Service** – Performs summarisation, topic extraction and citation generation on ingested content.
- **Knowledge Service** – Provides full‑text and vector search over the knowledge store and emits events for newly added knowledge.
- **Generation Service** – Generates slide outlines, prompts LLMs with chain‑of‑thought options and converts analysis results into draft slides.
- **Visual Service** – Powers the canvas editor, block library and visual editing operations.
- **QA Service** – Runs automated checks to ensure generated slides meet brand guidelines, accessibility rules and citation requirements.
- **Export Service** – Converts projects into PPTX, PDF and DOCX formats with high‑fidelity layout matching.
- **Workshop Service** – Orchestrates collaborative workshop sessions, branching and remix workflows.

Each service lives in its own directory under `services/` with an independent package manifest and TypeScript entry point.  Shared code lives under `shared/` and database migrations live under `scripts/`.  The `frontend/` directory contains the React application.

## Getting Started

To get started locally you will need to install dependencies and start the services.  A typical workflow is:

```bash
cd via-app

## Install dependencies for all services and the frontend
for dir in services/* frontend; do
  (cd $dir && npm install)
done

## Start each service in its own terminal or via a process manager like pm2
cd services/auth-service && npm run start
cd services/project-service && npm run start
# ... etc. for other services

## Start the API gateway
cd services/gateway && npm run start

## Start the frontend
cd frontend && npm run dev
```

Refer to individual service README files for details on available endpoints and configuration.

## Infrastructure

Infrastructure manifests and Terraform modules live under the `infra/` directory (to be added).  You will find Kubernetes deployment files, Helm charts, CI/CD pipelines and documentation to deploy VIA to AWS, GCP or Azure using managed Kubernetes services.  The [Deployment and Infrastructure Guide for VIA 3](../Deployment%20and%20Infrastructure%20Guide%20for%20VIA%203.pdf) document describes the recommended production topology.

## Testing

The `scripts/` directory contains SQL migration files and seed data used to bootstrap a development database.  Tests live alongside the service code in `services/*/tests`.  Acceptance tests are derived from the [Testing and Acceptance Criteria for VIA 3](../Testing%20and%20Acceptance%20Criteria%20for%20VIA%203.pdf) document and will be expanded in subsequent iterations.

## Contributing

This codebase is in active development.  If you wish to contribute or raise issues please open a pull request or file an issue in the appropriate repository.  See the [Comprehensive Design Documents for VIA 3](../Comprehensive%20Design%20Documents%20for%20VIA%203.docx) for additional context and design rationale.
