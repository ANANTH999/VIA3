<!--  -->

# Deployment and Infrastructure Guide

This document provides operational guidance for deploying and running the VIA 3 platform. It covers environment confguration, service dependencies, container orchestration (Kubernetes), autoscaling policies, logging and monitoring. Its goal is to ensure reliable, secure and cost‑efcient operation across development, staging and production environments.

## 1 Environment confguration

### 1.1 Confguration management

Use environment variables (12‑factor style) to confgure each service. Maintain separate .env fles for development, staging and production, but never commit secrets to source control. Recommended environment variables include:


| Variable  | Description  |
| --- | --- |
| APP_ENV | development , staging or production  |
| <img src="https://web-api.textin.com/ocr_image/external/301055a0e78eff84.jpg"> | PostgreSQL connection string (includes username, password, host port, database name)  |
| <img src="https://web-api.textin.com/ocr_image/external/578069cc0f4d3e89.jpg"> | Chroma or FAISS service URL  |
| NEO4J_URI | Neo4j bolt URI  |
| <img src="https://web-api.textin.com/ocr_image/external/8618e771e97ea82e.jpg"> | Credentials for graph DB  |
| REDIS_URL | Redis server URL  |
| OBJECT_STORAGE_URL | S3 or MinIO endpoint  |
| OBJECT_STORAGE_BUCKET | Bucket/container name  |
| LLM_PROVIDER | Provider identifer ( openai , anthropic , etc.)  |
| LLM_API_KEY | Key or token for selected LLM provider  |
| JWT_SECRET | Secret for signing and verifying JWTs  |
| CORS_ALLOWED_ORIGINS | Comma‑separated list of allowed origins  |
| LOG_LEVEL | debug , info , warning , error  |


Secrets are injected via Kubernetes Secrets or a secrets manager (e.g., HashiCorp Vault, AWS Secrets Manager). For local development, use a .env fle loaded by the application.

### 1.2 Service dependency confguration

Services communicate over HTTP/JSON using secure transport (TLS). Each service reads environment variables that specify the endpoints of other services. For example, the generation service reads

,

<!-- 1 -->

ANALYSIS_SERVICE_URL and QA_SERVICE_URL to know where to send requests. Centralising confguration via environment variables simplifes deployment across diferent clusters and avoids hard‑coded addresses.

### 1.3 Database migrations

Manage schema changes with a tool such as Alembic (Python) or Flyway. Each service that owns database tables should maintain its own migration scripts. On startup, services run migrations to ensure the schema is up to date.

# 2 Container orchestration with Kubernetes

## 2.1 Cluster overview

Deploy VIA’s microservices to a Kubernetes cluster with separate namespaces for each environment.Use managed Kubernetes services (Amazon EKS, Google GKE, Azure AKS) when available to reduce operational overhead. The FRS specifes that the backend runs on a “Kubernetes cluster with auto‑scaling” and must support horizontal scaling of nodes.12

## 2.2 Namespace layout

Create namespaces per environment (e.g., via-dev , via-staging , via-prod ). Within each namespace, group resources by service using labels $(app=ingestion$  , $\text {app=analysis}$ , etc.). Use network policies to restrict inter‑service communication to only what is needed.

## 2.3 Container images

• Base images should be slim (e.g., python:3.10-slim ) with non‑root users for security.

• Build each service’s Docker image via a multi‑stage Dockerfle: frst stage installs dependencies and runs tests; second stage copies only necessary fles to reduce fnal image size.

• Tag images with semantic version numbers and commit hashes.

## 2.4 Resource requests and limits

Defne resources.requests (minimum) and resources.limits (maximum) for CPU and memory in each deployment manifest. Start with conservative defaults (e.g., 500 m CPU, 512 Mi memory) and adjust based on load testing. For GPU‑dependent workloads (image generation), create separate deployments with nvidia.com/gpu resource requests.

## 2.5 Deployment objects

Use Deployment objects for stateless services (ingestion, generation, analysis, QA, export, workshop)and StatefulSet objects for stateful components (if necessary, although most rely on external databases). Each deployment defnes a template for pods and a desired replica count. Rolling updates ensure zero downtime when new versions are deployed.

Example snippet for the QA service:

apiVersion: apps/v1

kind: Deployment

<!-- 2 -->


| metadata:<br>name: qa-service<br>namespace: via-prod<br>spec:<br>replicas: 3<br>selector:<br>matchLabels:<br>app: qa-service<br>strategy:<br>type: RollingUpdate<br>rollingUpdate:<br>maxUnavailable: 1<br>maxSurge: 1<br>template:<br>metadata:<br>labels:<br>app: qa-service<br>spec:<br>containers:<br>- name: qa-service<br>image: ghcr.io/org/qa-service:1.2.3<br>resources:<br>requests:<br>cpu: 500m<br>memory: 512Mi<br>limits:<br>cpu: 1<br>memory: 1Gi<br>envFrom:<br>- secretRef:<br>name: qa-service-secrets  |
| --- |


## 2.6 Autoscaling

Confgure HorizontalPodAutoscaler (HPA) objects to scale pod replicas based on metrics such as CPU utilisation, memory and custom queue length. For example, scale the generation service between 3 and 20 replicas when CPU usage exceeds 70 %. Similarly, use Cluster Autoscaler on cloud providers to add/remove nodes when pods cannot be scheduled. GPU workloads use node‑selectors and taints to schedule on GPU nodes; autoscalers manage GPU node pools separately.1

## 2.7 Ingress and service mesh

Use Ingress resources with a controller (e.g., NGINX Ingress Controller) to route external trafc to services. Alternatively, adopt a service mesh (Istio or Linkerd) for mTLS between services, trafc management, retries and circuit breaking. The gateway should enforce HTTPS, request limits and authentication at the edge.

## 2.8 Secrets and confg maps

Store sensitive values (API keys, database passwords) in Kubernetes Secrets. Non‑sensitive confguration (e.g., feature fags, default limits) goes into ConfgMaps. Mount these as environment variables or fles inside pods. Use tools like Sealed Secrets or external secret stores for additional security.

<!-- 3 -->

# 3 Logging and monitoring

## 3.1 Logging

Implement structured logging using JSON format. Each log entry should include timestamp ,service , request_id , user_id (if available), level and message . In production, forward logs to a central aggregator like ELK Stack (Elasticsearch, Logstash, Kibana), Grafana Loki or a managed service (e.g., AWS CloudWatch). Apply retention policies and restrict access to logs containing sensitive information.

## 3.2 Metrics and tracing

• Metrics – Expose Prometheus metrics from each service using instrumentation libraries (e.g.,Prometheus client for Python). Collect request counts, latency, error rates, queue lengths, CPU and memory usage. Create dashboards in Grafana to visualise service performance, QA pass/fail rates and workshop engagement.

• Tracing – Implement distributed tracing with OpenTelemetry. Generate spans for incoming API calls, downstream HTTP requests (e.g., to LLM providers) and database queries. Export traces to Jaeger or Zipkin to identify latency bottlenecks and debug cross‑service fows.

## 3.3 Alerting

Defne alert rules in Prometheus or Alertmanager. Typical alerts include:

• Pod restart loops, crash loops or unscheduled pods.

• High error rates on APIs (e.g., $5xx>2\%).$ 

• Slow response times (p95 latency &gt; defned threshold).

• Low GPU node availability or GPU job queue backlog.

• High QA failure rates indicating content quality issues.

• Disk usage thresholds for database and object storage.

Alerts route to an on‑call system (PagerDuty or Opsgenie) with escalation policies.

# 4 CI/CD pipeline

Automate build and deployment using a continuous integration/continuous deployment pipeline:

1. Code commits trigger unit tests, linting and static analysis.

2. Build stage – Build Docker images; run integration tests against dependent services via Docker Compose or TestContainers.

3. Security scanning – Scan images for vulnerabilities (Trivy, Snyk). Reject builds with critical CVEs.

4. Push to registry – Push versioned images to a container registry (GitHub Packages, Docker Hub or ECR).

5. Deploy stage – Use GitOps tools (ArgoCD, Flux) or CI/CD pipelines to apply Kubernetes manifests. Promote from staging to production after successful smoke tests.

6. Rollback – Support rollbacks to previous versions via Deployment rollouts or Helm releases.

<!-- 4 -->

# 5 Backups and disaster recovery

• Database backups – Enable automated snapshots and point‑in‑time recovery for PostgreSQL.Test restoration procedures regularly.

• Object storage – Confgure versioning and lifecycle policies; replicate data across regions.

• Knowledge graph – Use Neo4j’s backup tools or transaction log shipping. Consider multi‑region clusters for high availability.

• Confguration repository – Store Kubernetes manifests and environment fles in a version‑controlled, secure repository. Use multiple branches for each environment.

# 6 Security hardening

• Least privilege – Assign minimal RBAC permissions to service accounts. Limit cluster‑admin privileges to a small set of operators.

• Network policies – Restrict pod‑to‑pod trafc to necessary ports; block ingress from untrusted sources.

• Container isolation – Run each service in its own container; avoid privileged mode. Use seccomp and AppArmor profles.

• Image provenance – Use signed images and verify signatures before deploying (e.g., Cosign,Notary).

• API rate limiting – Confgure the API Gateway to throttle excessive requests and protect against DDoS attacks.

# 7 Local development environment

Provide a docker‑compose fle that spins up all services with development settings. Developers can run docker-compose up to bring up the stack locally, including Postgres, Redis, Chroma and Neo4j. For front‑end work, run the React development server and connect to the back‑end APIs via environment variables (e.g., REACT_APP_API_URL=http://localhost:8000 ). Use minikube or kind for local Kubernetes testing.

# 8 Conclusion

These deployment and infrastructure guidelines ensure that the VIA 3 platform is confgurable, scalable and secure. By following these practices—environment‑based confguration, container orchestration with Kubernetes, proper autoscaling, observability and security hardening—operations teams can deliver a reliable service that meets the high‑availability and performance requirements specifed in the FRS. Managed Kubernetes platforms and GitOps tooling further reduce operational burden, while thorough monitoring and backup strategies protect against outages and data loss. 

12 via-frs-comprehensive 3.0.md

fle:///home/oai/share/via-frs-comprehensive%203.0.md

<!-- 5 -->

