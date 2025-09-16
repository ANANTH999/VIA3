![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.001.png) ![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.002.png)

**Technical Architecture for VIA 3**

This document describes the **overall architecture** of the VIA 3 platform. It is aimed at engineers and architects and explains how the system is decomposed into services, how information flows between them, and which technologies are used to satisfy functional and non‑functional requirements. Every section references requirements from the Functional Requirements Specification (FRS) and Technical Requirements Specification (TRS) where appropriate to justify design choices.

**1High‑level overview**

VIA 3 is built as a **cloud‑native microservices platform**. Each major area of functionality—input processing, analysis, content generation, knowledge management, quality assurance, export, workshop facilitation and user interfaces—is implemented as an independent service. Services communicate over secure HTTP/JSON APIs and publish events via a message broker (Redis Streams or Apache Kafka) for asynchronous workflows. This separation allows the platform to scale individual parts of the system independently, to deploy updates without downtime and to support flexible deployment topologies (e.g., private cloud, hybrid or multiple public clouds). The FRS notes that the platform is designed as a SaaS offering with multiple services and support for “cloud‑native web application with desktop client” and “backend microservices”[  ](file:///home/oai/share/via-frs-comprehensive%203.0.md)[^1].![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.003.png)

At a high level the system contains:

10\. **Frontend Client** – React/Tauri PWA (progressive web app) used in browsers and native shells;

provides the user interface for creating projects, editing slides, running workshops and exporting.

Underlying these services are shared **data stores**:

- **PostgreSQL** – relational database for persistent records (users, projects, slides, blocks, workshops, audit logs). It supports ACID transactions and role‑based security.
- **Chroma** or **FAISS** – vector database for embedding storage and similarity search, enabling semantic retrieval of content and knowledge.
- **Neo4j** – graph database storing relationships between patterns, documents, projects and extracted insights, enabling graph traversal queries for cross‑case learning[ 2 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.004.png)
- **Redis** – used both as a cache (to reduce database load) and as a message queue for event‑driven processes.
- **Object Storage** (S3 compatible) – stores uploaded documents, extracted assets and generated media.

**2Service components**

**2.1Ingestion Service**

The ingestion service receives files via the API Gateway. It performs the following steps:

1. **Virus scanning and validation** – ensures uploaded files are safe and within allowed formats (PDF, PPTX, DOCX, images, audio/video). Files over the configured size limit are rejected (see FR‑005 and FR‑240 in the FRS).
1. **Parsing and chunking** – for documents, uses libraries like Apache PDFBox, python‑pptx, docx2txt; splits content into semantic chunks (pages, slides, paragraphs). For multimedia, extracts audio transcripts and thumbnails.
1. **Classification** – identifies document types (meeting notes, framework template, strategy report, etc.) using NLP models and heuristics; tags them for appropriate pipelines.
1. **Storage** – saves the original file to object storage and metadata to PostgreSQL; writes embeddings to Chroma; emits an ingestion event.

**2.2Analysis Service**

This service subscribes to ingestion events. Its responsibilities include:

- **Keyword extraction and summarisation** – uses LLMs to extract key topics, metrics, frameworks and personas.
- **Vector indexing** – computes embeddings (e.g., OpenAI’s text‑embedding models) and stores them in Chroma for semantic search.
- **Knowledge graph population** – creates nodes and relationships in Neo4j representing patterns, metrics and domain entities[ 2 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.005.png)
- **Classification and intent detection** – categorises content according to the VIA taxonomy (e.g., SWOT, PESTEL, Journey Map).

**2.3Knowledge Management Service**

The  knowledge  management  service  exposes  graph  queries  and  APIs  to  retrieve  patterns, recommended archetypes and best practices. It periodically runs mining jobs to extract anonymised [^2]insights from past projects and workshops, stores them in the pattern library and surfaces trends across industries[  ](file:///home/oai/share/via-frs-comprehensive%203.0.md)[^3]. It also records user feedback and revision history to support continuous learning.![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.006.png)

**2.4Generation Service**

Generation orchestrates LLM calls. It exposes endpoints for:

- **Outline creation** – given a brief and desired format, returns a hierarchical structure of sections, slides and components.
- **Narrative generation** – writes draft text for each slide or section following the outline and guidelines (tone, reading level, banned phrases). It ensures one citation per factual claim as required by QA.
- **Rephrasing, summarisation and translation** – provides on‑demand rewriting of user text, simplifies complex paragraphs and translates content between languages[  ](file:///home/oai/share/via-frs-comprehensive%203.0.md)[^4].![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.007.png)
- **Critique and improvement** – uses models to highlight logical gaps, suggest better visuals and adjust tone, then returns annotated text and instructions for improvement[ 3 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.008.png)

**2.5Visual Design Service**

This service leverages the brand kit to enforce visual consistency. It maintains a library of design tokens (colors, fonts, sizes) and archetype layouts. It provides:

- **Layout suggestions** – given a slide’s content structure, proposes alternative arrangements (two‑column, image‑dominant, KPI tiles, etc.) and chart types.
- **Remix** – offers variations with different visual emphasis or narrative framing (e.g., swapping chart types or changing callout style).
- **Template adaptation** – applies the user’s brand colors, logos and fonts across all slides, ensuring accessible contrast and consistent spacing.

**2.6Quality Assurance (QA) Service**

The QA service enforces **zero‑placeholder** guarantees and other compliance checks. For each draft, it:

**2.7Export Service**

Once a project passes QA, the export service assembles the final deliverables. It:

- **Merges slides, text, charts and images** into a cohesive document.
- **Calls external renderers** (Pandoc, python‑pptx, WeasyPrint, ReportLab) to generate PPTX, PDF, HTML5 and SCORM outputs[  ](file:///home/oai/share/via-frs-comprehensive%203.0.md)[^5].![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.009.png)
- **Writes metadata** such as authors, revision history and citations into the document properties.
- **Uploads outputs** to cloud storage and notifies users. For certain formats (e.g., Google Slides, Keynote), it uses API connectors to create native documents[ 5 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.010.png)

**2.8Workshop Service**

Real‑time collaboration features are provided by the workshop service. It manages session rooms and dashboards and integrates with chat (Slack/Teams). Key functions include:

- **Session creation and authentication** – generates unique codes/links for attendees; handles sign‑in and role assignment (facilitator vs. participant).
- **Live polls and Q&A** – manages question banks, collects votes and displays results in the facilitator dashboard[  ](file:///home/oai/share/via-frs-comprehensive%203.0.md)[^6].![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.011.png)
- **Breakout rooms and timers** – creates sub‑groups, tracks time and signals participants to return to the main session.
- **Energy tracking** – captures reactions and engagement signals; displays an energy curve and pacing suggestions.
- **Whiteboards and annotation** – provides an interactive canvas for participants to sketch ideas; saves snapshots to the knowledge base.

The workshop service uses WebSocket channels (via FastAPI’s websocket support or Socket.IO) for low‑latency updates.

**3Data flow**

The following sequence describes a typical user journey:

1. **Project creation** – A user creates a project via the UI; the Project record is stored in PostgreSQL.
1. **Ingestion** – The user uploads source files; the ingestion service parses them, stores assets and emits ingestion events.
1. **Analysis & knowledge update** – The analysis service processes the ingested content, updates the vector store and graph. Insights and patterns discovered are written back to the knowledge base.
1. **Outline generation** – The generation service produces a narrative outline and recommended archetypes. The user can accept or adjust it.
1. **Drafting and design** – The generation and visual services collaborate: text is drafted, design variations are suggested and applied. The UI presents preview slides with editable blocks.
1. **Quality assurance** – The QA service receives the draft, performs checks and returns a report. The user resolves issues; loops continue until passing.
1. **Export** – The export service produces final documents (PPTX, PDF, etc.) and updates the project

**4Technology choices rationale**

- **FastAPI** – Modern Python web framework offering high throughput, async support and built‑in type hints. It simplifies building lightweight microservices and automatically generates OpenAPI documentation.
- **PostgreSQL** – Mature relational database with strong consistency guarantees and support for advanced features such as JSONB and full‑text search. It is well‑suited for transactional data like projects and audit trails.
- **Chroma / FAISS** – Efficient vector stores for embeddings, enabling semantic retrieval across uploaded content, patterns and knowledge base. They facilitate research‑assistant functionality.
- **Neo4j** – Graph database that naturally models relationships among documents, patterns, frameworks and insights. It supports complex queries to find thematic connections and cross‑industry analogies[ 2 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.012.png)
- **Redis** – In‑memory data store used as a cache to speed up frequent reads and as a message broker to decouple services.
- **Docker & Kubernetes** – Containers encapsulate each service with its dependencies, enabling reproducible deployments. Kubernetes provides orchestration, health checks, rolling updates and auto‑scaling. The FRS calls for a “Kubernetes cluster with auto‑scaling”[  ](file:///home/oai/share/via-frs-comprehensive%203.0.md)[^7]and horizontal scaling of nodes![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.013.png)[ 4 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.014.png)
- **GPU Nodes** – Required for image generation and some heavy LLM models; cluster includes GPU‑enabled nodes that can be scheduled for tasks that need them[ 1 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.015.png)
- **Message broker (Redis/Kafka)** – decouples producers and consumers; supports event‑driven architecture and scaling.

**5Interactions between QA and export services**

The QA and export services are tightly coupled in sequence but remain separate concerns. The export service subscribes to “ready‑for‑export” events emitted by the QA service. When the QA service validates a project and all checks pass, it emits an event with the project ID and export parameters. The export service picks up the event, fetches the latest project state, merges content and assets, and writes output files. If any post‑export validations fail (e.g., PDF accessibility check), the export service reports back to QA so the user can make adjustments. This design avoids circular dependencies while ensuring that no document bypasses the QA gate.

**6Sequence diagram (descriptive)**

The following describes the major interactions:

10. **QA Service** emits  ProjectReadyForExport event.![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.016.png)
10. **Export Service** subscribes to this event; assembles final document; stores outputs; emits ![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.017.png)ProjectExported event.
10. **Frontend** polls or subscribes to updates; notifies user of export completion; user downloads deliverables.
10. (Optional) **Workshop Service** is triggered; invites participants; manages live session.

**7Security considerations**

- **Authentication & Authorisation** – Users authenticate via OAuth2 or SAML. The API Gateway checks JWTs and enforces role‑based access: editing privileges for authors, view‑only for participants, admin rights for facilitators.
- **Data isolation** – Projects and company data are isolated by account; no cross‑account access is allowed. FRS emphasises stand‑alone SaaS operation with enterprise integrations[ 1 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.018.png)
- **Secrets management** – API keys, database passwords and LLM credentials are stored in environment variables managed by Kubernetes Secrets; not checked into code repositories.
- **Network security** – All communications use TLS 1.3; services within the cluster use mutual TLS; ingress controllers enforce rate limiting and WAF rules. Outbound traffic to LLM providers is proxied through secure connectors.
- **Compliance** – The system meets SOC2 TypeII, GDPR/CCPA requirements, and ensures that no proprietary training data leaves the system[ 1 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.019.png)

**8Third‑party integrations**

VIA interacts with a variety of external services:

- **LLM Providers** – OpenAI, Anthropic and others through a provider abstraction layer [1 .](file:///home/oai/share/via-frs-comprehensive%203.0.md)![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.020.png)
- **Storage Providers** – Dropbox, Google Drive, OneDrive for file retrieval and export uploads 1[ .](file:///home/oai/share/via-frs-comprehensive%203.0.md)![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.021.png)
- **Slides and Document Services** – Google Slides and Docs, Apple Keynote, Microsoft Office APIs for creating native outputs[ 5 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.022.png)
- **Collaboration Tools** – Slack, Microsoft Teams, Zoom and Miro for notifications, chat integration and whiteboard sessions[ 6 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.023.png)
- **Calendars and LMS** – Google Calendar, Outlook and LMS APIs for scheduling workshops and distributing learning modules[ 6 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.024.png)

**9Scalability & performance**

The platform is designed to support bursts of heavy workloads (large workshops, batch exports) while maintaining responsiveness for small teams. Key scalability strategies include:

- **Horizontal scaling with Kubernetes** – Services are stateless where possible and can scale horizontally across nodes. Auto‑scaling policies adjust replica counts based on CPU, memory and queue depth[ 4 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.025.png)
- **GPU auto‑scaling** – Image generation and certain LLM calls require GPUs; dedicated GPU nodes are provisioned via node pools and scale based on job queue length[ 1 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.026.png)
- **Caching** – Redis caches expensive computations (e.g., vector search results, LLM responses) to reduce latency.
- **Read replicas** – PostgreSQL read replicas serve read‑heavy operations like analytics and reporting.
- **Content delivery network (CDN)** – Static assets and public exports are served via CDN for low latency worldwide[ 1 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.027.png)

**10Conclusion**

The technical architecture described above satisfies the VIA 3 requirements by using a modular, scalable microservices approach with robust data stores, modern frameworks and strong security. It leverages Kubernetes for deployment and auto‑scaling, uses specialised databases (vector, graph) to power knowledge management and ensures high quality output via a dedicated QA service. This architecture can evolve as new features are added (e.g., more AI models, advanced analytics) and can be deployed in different environments with minimal changes. ![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.028.png)

[1 2 3 4 5 6 ](file:///home/oai/share/via-frs-comprehensive%203.0.md)via-frs-comprehensive 3.0.md![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.029.png)

<file:///home/oai/share/via-frs-comprehensive%203.0.md>![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.030.png)![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.031.png)![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.032.png)![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.033.png)![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.034.png)![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.035.png)![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.036.png)![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.037.png)![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.038.png)![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.039.png)![](Aspose.Words.4e27f6d5-5e68-4f19-a439-b6ee223daea9.040.png)
7

[^1]: 1. **Ingestion Service** – handles user uploads (documents, images, videos), parses and chunks content, classifies document types and stores metadata.
1. 
    **Analysis Service** – performs textual analysis, classification and extraction using language models and vector search; writes results to the knowledge graph and vector store.
1. 
    **Knowledge Management Service** – builds and queries the pattern library, knowledge graph and insights; supports cross‑case learning[ 2 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).
1. 
    **Generation Service** – orchestrates large‑language‑model (LLM) calls to generate outlines, draft content, narrative flows and suggestions. It exposes endpoints to rephrase, critique and

    translate content[ 3 ](file:///home/oai/share/via-frs-comprehensive%203.0.md). 5. **Visual Design Service** – computes brand‑compliant layouts, applies design tokens, remixes templates and proposes visuals. It uses GPT‑based models and heuristics to suggest alternative layouts and charts. 6. **Quality Assurance (QA) Service**– validates that generated content meets defined standards (zero placeholders, citations present, accessibility compliance, brand guidelines and legal notices). Requirements FR‑141 through FR‑160 emphasise automatic checks on placeholders, citations, contrast and readability[ 4 ](file:///home/oai/share/via-frs-comprehensive%203.0.md). 7. **Export Service** – converts projects into multiple output formats (PPTX, PDF, Google Slides, HTML, SCORM, video). It merges text, images and charts into final documents and pushes exports to external integrations[ 5 ](file:///home/oai/share/via-frs-comprehensive%203.0.md). 8. **Workshop Service** – manages real‑time facilitation: session scheduling, breakout rooms, polling, energy tracking, dashboards and interactive whiteboards[ 6 ](file:///home/oai/share/via-frs-comprehensive%203.0.md). 9. **API Gateway & Authentication** – central point for client requests; enforces authentication (OAuth2, SAML, LDAP) and rate limits; exposes GraphQL and REST endpoints.
[^2]: 
[^3]: 
[^4]: 1. **Placeholder detection** – flags any unresolved tokens (e.g.,  [TODO] ,  <Placeholder> ) and blocks progression until replaced[ 4 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).
1. 
    **Citation validation** – checks that every factual statement has at least one citation and that each citation points to a known source (internal document, external source, pattern). It enforces a minimum coverage ratio (e.g., ≥1 citation per four sentences).
1. 
    **Brand and accessibility** – verifies color contrast meets WCAG2.1AA (4.5:1 for body text) and that fonts meet minimum sizes (18pt)[ 4 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).
1. 
    **Content rules** – ensures banned phrases are absent, narrative length is within specified range and frameworks are correctly applied.
1. 
    **Metadata completeness** – validates presence of legal and usage notices, authorship and last modified timestamps.

    Only when all checks pass does the QA service mark the project as ready for export.
[^5]: 
[^6]: status. 8. **Workshop (optional)** – For interactive sessions, the workshop service runs the facilitation features.
[^7]: 1. **User** → **Frontend**: create project.
1. 
    **Frontend** → **API Gateway**: POST /projects (project created in PostgreSQL).
1. 
    **User** → **Frontend**: upload files.
1. 
    **Frontend** → **API Gateway**: POST /projects/{id}/ingest; files stored to object storage; ingestion service emits  FileIngested event.
1. 
    **Analysis Service** subscribes to  FileIngested ; processes, writes embeddings, updates

    knowledge graph. 6. **Generation Service** (on demand): call to /projects/{id}/outline; returns outline. 7. **User** interacts with UI: drag/drop components; requests rephrasing or critiques (calls generation endpoints). 8. **Frontend** → **QA Service**: POST /projects/{id}/qa-check; QA returns list of issues. 9. **User** resolves issues in the UI; loops until QA returns success.