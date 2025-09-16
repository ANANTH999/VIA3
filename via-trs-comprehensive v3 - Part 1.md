# Visual Intelligence Architect (VIA)
## Technical Requirements Specification (TRS) v2.0 — **COMPREHENSIVE EDITION**

---

## Table of Contents
1. [Introduction](#1-introduction)
2. [System Architecture](#2-system-architecture)
3. [Technology Stack](#3-technology-stack)
4. [Database Design](#4-database-design)
5. [LLM Integration Architecture](#5-llm-integration-architecture)
6. [Agent System Implementation](#6-agent-system-implementation)
7. [API Design](#7-api-design)
8. [Security Architecture](#8-security-architecture)
9. [Performance Engineering](#9-performance-engineering)
10. [Frontend Architecture](#10-frontend-architecture)
11. [Backend Services](#11-backend-services)
12. [Infrastructure & Deployment](#12-infrastructure--deployment)
13. [Integration Specifications](#13-integration-specifications)
14. [Testing Strategy](#14-testing-strategy)
15. [Monitoring & Observability](#15-monitoring--observability)
16. [Development Guidelines](#16-development-guidelines)

---

## 1. Introduction

### 1.1 Purpose
This Technical Requirements Specification defines the complete technical architecture, implementation details, and engineering standards for building the Visual Intelligence Architect (VIA) system. It serves as the authoritative technical reference for all development activities.

### 1.2 Scope
This document covers:
- Complete system architecture with microservices design
- Multi-database strategy (PostgreSQL, Neo4j, ChromaDB, Redis)
- LLM integration with user-provided API keys
- Support for commercial and open-source LLMs
- Agent orchestration implementation
- Security and compliance requirements
- Performance optimization strategies
- Deployment and scaling specifications

### 1.3 Technical Principles
| Principle | Description |
|-----------|-------------|
| **API-First Design** | All functionality exposed through well-documented APIs |
| **Microservices Architecture** | Loosely coupled services for scalability and maintainability |
| **Database Polyglot** | Right database for right purpose (relational, graph, vector, cache) |
| **LLM Agnostic** | Support any LLM provider through unified interface |
| **Security by Design** | Security considerations in every architectural decision |
| **Cloud Native** | Built for Kubernetes and container orchestration |
| **Event-Driven** | Asynchronous processing for better performance |
| **Observable** | Comprehensive monitoring and tracing built-in |

---

## 2. System Architecture

### 2.1 High-Level Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        DT[Desktop App<br/>Tauri]
        WB[Web Browser<br/>React PWA]
        MB[Mobile Browser<br/>Responsive]
    end
    
    subgraph "API Gateway"
        AG[Kong/Traefik<br/>API Gateway]
        AUTH[Auth Service<br/>OAuth2/SAML]
    end
    
    subgraph "Application Layer"
        AS[Agent Orchestrator<br/>FastAPI + LangChain]
        CS[Content Service<br/>FastAPI]
        WS[Workshop Service<br/>FastAPI + WebSocket]
        ES[Export Service<br/>FastAPI]
        QS[Quality Service<br/>FastAPI]
    end
    
    subgraph "AI Layer"
        LLM[LLM Router<br/>LiteLLM]
        VE[Vector Engine<br/>ChromaDB]
        GE[Graph Engine<br/>Neo4j]
    end
    
    subgraph "Data Layer"
        PG[(PostgreSQL<br/>Transactional)]
        NEO[(Neo4j<br/>Graph)]
        CHROMA[(ChromaDB<br/>Vectors)]
        REDIS[(Redis<br/>Cache/Queue)]
        S3[(S3/Minio<br/>Object Storage)]
    end
    
    subgraph "External Services"
        LLM_APIS[LLM APIs<br/>OpenAI/Anthropic/OSS]
        STORAGE[Cloud Storage<br/>Google/Dropbox]
        EXPORT[Export APIs<br/>Google/Microsoft]
    end
    
    DT --> AG
    WB --> AG
    MB --> AG
    
    AG --> AUTH
    AG --> AS
    AG --> CS
    AG --> WS
    AG --> ES
    AG --> QS
    
    AS --> LLM
    AS --> VE
    AS --> GE
    
    CS --> PG
    CS --> S3
    
    WS --> REDIS
    WS --> PG
    
    ES --> S3
    ES --> EXPORT
    
    QS --> PG
    QS --> NEO
    
    LLM --> LLM_APIS
    VE --> CHROMA
    GE --> NEO
    
    CS --> STORAGE
```

### 2.2 Component Architecture

| Component | Technology | Purpose | Scaling Strategy |
|-----------|------------|---------|------------------|
| **API Gateway** | Kong or Traefik | Request routing, rate limiting, authentication | Horizontal with load balancer |
| **Agent Orchestrator** | FastAPI + LangChain | Coordinate AI agents, manage conversations | Horizontal with session affinity |
| **Content Service** | FastAPI | File processing, content management | Horizontal with shared storage |
| **Workshop Service** | FastAPI + WebSocket | Real-time facilitation, live features | Horizontal with Redis pub/sub |
| **Export Service** | FastAPI + Celery | Async export generation, format conversion | Worker pool with queue |
| **Quality Service** | FastAPI | Content validation, compliance checking | Horizontal stateless |
| **LLM Router** | LiteLLM | Unified LLM interface, provider abstraction | Horizontal with circuit breakers |
| **Vector Engine** | ChromaDB API | Semantic search, embeddings | Cluster mode |
| **Graph Engine** | Neo4j Bolt | Pattern matching, relationships | Causal cluster |

### 2.3 Data Flow Architecture

```yaml
Input Flow:
  1. Client uploads files to API Gateway
  2. Gateway authenticates and routes to Content Service
  3. Content Service stores files in S3
  4. Content Service queues processing job
  5. Agent Orchestrator picks up job
  6. Document Analysis Agent extracts content
  7. Content stored in PostgreSQL
  8. Embeddings generated and stored in ChromaDB
  9. Entities and relationships extracted to Neo4j

Generation Flow:
  1. Client requests content generation
  2. Agent Orchestrator creates session
  3. Strategic Intelligence Agent queries Neo4j for patterns
  4. Content Generation Agent creates narrative
  5. Visual Design Agent applies styling
  6. Quality Assurance Agent validates
  7. Output stored in S3
  8. Metadata saved to PostgreSQL
  9. Client receives download URL

Real-time Flow:
  1. Facilitator creates workshop session
  2. WebSocket connection established
  3. Participants join via session code
  4. Events published to Redis pub/sub
  5. All clients receive updates
  6. State persisted to PostgreSQL
  7. Analytics logged to time-series DB
```

---

## 3. Technology Stack

### 3.1 Frontend Technologies

| Layer | Technology | Version | Purpose |
|-------|------------|---------|---------|
| **Desktop Framework** | Tauri | 1.5+ | Native desktop app wrapper |
| **Web Framework** | React | 18+ | UI components and state management |
| **State Management** | Zustand | 4+ | Lightweight state management |
| **UI Components** | Ant Design Pro | 5+ | Enterprise component library |
| **Styling** | TailwindCSS | 3+ | Utility-first CSS framework |
| **Charting** | D3.js + Recharts | Latest | Data visualizations |
| **Diagramming** | React Flow | 11+ | Mind maps and diagrams |
| **Rich Text** | Lexical | Latest | Advanced text editing |
| **WebSocket** | Socket.io Client | 4+ | Real-time communication |
| **PWA** | Workbox | 7+ | Offline capability |
| **Testing** | Jest + React Testing Library | Latest | Unit and integration tests |

### 3.2 Backend Technologies

| Layer | Technology | Version | Purpose |
|-------|------------|---------|---------|
| **Language** | Python | 3.11+ | Primary backend language |
| **Web Framework** | FastAPI | 0.104+ | High-performance async API |
| **AI Orchestration** | LangChain | 0.1+ | Agent management and chaining |
| **LLM Router** | LiteLLM | 1.0+ | Unified LLM interface |
| **Task Queue** | Celery | 5.3+ | Async task processing |
| **WebSocket** | FastAPI WebSocket | Built-in | Real-time communication |
| **ORM** | SQLAlchemy | 2.0+ | Database abstraction |
| **File Processing** | pypdf, python-docx, openpyxl | Latest | Document parsing |
| **Image Processing** | Pillow, OpenCV | Latest | Image manipulation |
| **Testing** | pytest + pytest-asyncio | Latest | Testing framework |

### 3.3 Database Technologies

| Database | Technology | Version | Purpose | Deployment |
|----------|------------|---------|---------|------------|
| **Primary DB** | PostgreSQL | 15+ | Transactional data, user management | Primary-replica with streaming replication |
| **Graph DB** | Neo4j | 5+ | Knowledge graph, patterns, relationships | Causal cluster (3+ nodes) |
| **Vector DB** | ChromaDB | 0.4+ | Embeddings, semantic search | Distributed mode |
| **Cache/Queue** | Redis | 7+ | Session cache, pub/sub, queues | Redis Cluster |
| **Object Storage** | MinIO/S3 | Latest | File storage, exports | Multi-node with erasure coding |
| **Search** | Elasticsearch | 8+ | Full-text search (optional) | Cluster with sharding |

### 3.4 Infrastructure Technologies

| Component | Technology | Purpose |
|-----------|------------|---------|
| **Container Runtime** | Docker | Application packaging |
| **Orchestration** | Kubernetes | Container orchestration |
| **Service Mesh** | Istio (optional) | Advanced traffic management |
| **API Gateway** | Kong or Traefik | API management |
| **Load Balancer** | NGINX | Layer 7 load balancing |
| **Message Queue** | RabbitMQ or Kafka | Event streaming (future) |
| **Monitoring** | Prometheus + Grafana | Metrics and dashboards |
| **Logging** | ELK Stack or Loki | Centralized logging |
| **Tracing** | Jaeger | Distributed tracing |

---

## 4. Database Design

### 4.1 PostgreSQL Schema (Primary Database)

```sql
-- Core User and Organization Tables
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL,
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    full_name VARCHAR(255) NOT NULL,
    organization_id UUID REFERENCES organizations(id),
    role VARCHAR(50) NOT NULL,
    preferences JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_login TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT true
);

-- API Key Management (User-Provided Keys)
CREATE TABLE llm_api_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL, -- 'openai', 'anthropic', 'huggingface', 'together', 'local'
    model_id VARCHAR(100) NOT NULL, -- 'gpt-4', 'claude-3-opus', 'llama-2-70b', etc.
    encrypted_key TEXT NOT NULL, -- AES-256 encrypted
    key_name VARCHAR(100), -- User-friendly name
    is_active BOOLEAN DEFAULT true,
    usage_limit_usd DECIMAL(10,2),
    current_usage_usd DECIMAL(10,2) DEFAULT 0,
    rate_limit_rpm INTEGER, -- Requests per minute
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_used TIMESTAMPTZ,
    UNIQUE(user_id, provider, key_name)
);

-- Projects and Sessions
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL,
    user_id UUID REFERENCES users(id),
    organization_id UUID REFERENCES organizations(id),
    settings JSONB DEFAULT '{}',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    is_archived BOOLEAN DEFAULT false
);

CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id),
    type VARCHAR(50) NOT NULL,
    status VARCHAR(50) DEFAULT 'active',
    conversation_history JSONB DEFAULT '[]',
    agent_states JSONB DEFAULT '{}',
    total_tokens INTEGER DEFAULT 0,
    total_cost DECIMAL(10,4) DEFAULT 0,
    llm_provider VARCHAR(50),
    llm_model VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- Agent Execution Tracking
CREATE TABLE agent_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES sessions(id),
    agent_name VARCHAR(50) NOT NULL,
    execution_type VARCHAR(50),
    input_data JSONB NOT NULL,
    output_data JSONB,
    status VARCHAR(30) DEFAULT 'queued',
    start_time TIMESTAMPTZ,
    end_time TIMESTAMPTZ,
    duration_ms INTEGER,
    tokens_used INTEGER DEFAULT 0,
    cost DECIMAL(8,4) DEFAULT 0,
    llm_provider VARCHAR(50),
    llm_model VARCHAR(100),
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Content and Outputs
CREATE TABLE content_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id),
    session_id UUID REFERENCES sessions(id),
    type VARCHAR(50) NOT NULL,
    title VARCHAR(255),
    content JSONB NOT NULL,
    metadata JSONB DEFAULT '{}',
    quality_score DECIMAL(3,2),
    version INTEGER DEFAULT 1,
    is_final BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- File Storage References
CREATE TABLE files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id),
    filename VARCHAR(255) NOT NULL,
    file_type VARCHAR(50),
    file_size BIGINT,
    storage_path TEXT NOT NULL,
    checksum VARCHAR(64),
    metadata JSONB DEFAULT '{}',
    uploaded_by UUID REFERENCES users(id),
    uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- Workshop Management
CREATE TABLE workshops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id),
    title VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL,
    duration_minutes INTEGER,
    participant_config JSONB,
    agenda JSONB NOT NULL,
    materials JSONB,
    energy_curve JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE workshop_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workshop_id UUID REFERENCES workshops(id),
    session_code VARCHAR(10) UNIQUE NOT NULL,
    facilitator_id UUID REFERENCES users(id),
    status VARCHAR(30) DEFAULT 'preparing',
    start_time TIMESTAMPTZ,
    end_time TIMESTAMPTZ,
    participant_count INTEGER DEFAULT 0,
    live_state JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for Performance
CREATE INDEX idx_users_org ON users(organization_id);
CREATE INDEX idx_llm_keys_user_active ON llm_api_keys(user_id, is_active);
CREATE INDEX idx_projects_user ON projects(user_id);
CREATE INDEX idx_sessions_project ON sessions(project_id);
CREATE INDEX idx_agent_exec_session ON agent_executions(session_id);
CREATE INDEX idx_content_project ON content_items(project_id);
CREATE INDEX idx_files_project ON files(project_id);
CREATE INDEX idx_workshop_sessions_code ON workshop_sessions(session_code);
```

### 4.2 Neo4j Graph Schema

```cypher
// Node Types
// User nodes
CREATE CONSTRAINT user_id IF NOT EXISTS FOR (u:User) REQUIRE u.id IS UNIQUE;

// Content nodes
CREATE CONSTRAINT content_id IF NOT EXISTS FOR (c:Content) REQUIRE c.id IS UNIQUE;

// Framework nodes
CREATE CONSTRAINT framework_name IF NOT EXISTS FOR (f:Framework) REQUIRE f.name IS UNIQUE;

// Pattern nodes
CREATE CONSTRAINT pattern_id IF NOT EXISTS FOR (p:Pattern) REQUIRE p.id IS UNIQUE;

// Concept nodes (extracted entities)
CREATE CONSTRAINT concept_name IF NOT EXISTS FOR (c:Concept) REQUIRE c.name IS UNIQUE;

// Case nodes
CREATE CONSTRAINT case_id IF NOT EXISTS FOR (c:Case) REQUIRE c.id IS UNIQUE;

// Insight nodes
CREATE CONSTRAINT insight_id IF NOT EXISTS FOR (i:Insight) REQUIRE i.id IS UNIQUE;

// Company nodes
CREATE CONSTRAINT company_name IF NOT EXISTS FOR (c:Company) REQUIRE c.name IS UNIQUE;

// Industry nodes
CREATE CONSTRAINT industry_name IF NOT EXISTS FOR (i:Industry) REQUIRE i.name IS UNIQUE;

// Relationships
// Content creation and usage
(:User)-[:CREATED]->(:Content)
(:Content)-[:USES_FRAMEWORK]->(:Framework)
(:Content)-[:MENTIONS]->(:Concept)
(:Content)-[:REFERENCES]->(:Company)
(:Content)-[:TARGETS]->(:Industry)

// Pattern relationships
(:Case)-[:EXHIBITS_PATTERN]->(:Pattern)
(:Pattern)-[:SIMILAR_TO {score: 0.85}]->(:Pattern)
(:Framework)-[:EFFECTIVE_FOR]->(:Pattern)

// Learning relationships
(:Insight)-[:EXTRACTED_FROM]->(:Content)
(:Insight)-[:VALIDATES]->(:Pattern)
(:User)-[:LEARNED]->(:Insight)

// Framework relationships
(:Framework)-[:COMBINES_WITH {effectiveness: 0.9}]->(:Framework)
(:Framework)-[:ALTERNATIVE_TO]->(:Framework)
(:Framework)-[:PARENT_OF]->(:Framework)

// Outcome tracking
(:Content)-[:RESULTED_IN]->(:Outcome)
(:Workshop)-[:GENERATED]->(:Insight)

// Example queries
// Find patterns in successful tech transformations
MATCH (c:Case)-[:EXHIBITS_PATTERN]->(p:Pattern)
WHERE c.industry = 'Technology' AND c.success_score > 0.8
RETURN p.name, COUNT(c) as frequency
ORDER BY frequency DESC

// Recommend frameworks based on context
MATCH (c:Content)-[:USES_FRAMEWORK]->(f:Framework)
WHERE c.type = $contentType AND c.industry = $industry
WITH f, COUNT(c) as usage_count
MATCH (f)-[:COMBINES_WITH]->(f2:Framework)
RETURN f.name, f2.name, usage_count
ORDER BY usage_count DESC
```

### 4.3 ChromaDB Vector Schema

```python
# Collection schemas for ChromaDB

# Document chunks collection
documents_collection = {
    "name": "documents",
    "metadata": {
        "description": "Document chunks with embeddings"
    },
    "schema": {
        "document_id": "string",
        "chunk_id": "string", 
        "project_id": "string",
        "user_id": "string",
        "content": "string",
        "embedding": "vector[1536]",  # OpenAI ada-002 dimension
        "metadata": {
            "source_file": "string",
            "page_number": "int",
            "chunk_index": "int",
            "timestamp": "datetime"
        }
    }
}

# Frameworks collection
frameworks_collection = {
    "name": "frameworks",
    "metadata": {
        "description": "Framework descriptions and use cases"
    },
    "schema": {
        "framework_id": "string",
        "name": "string",
        "description": "string",
        "use_cases": "string",
        "embedding": "vector[1536]",
        "metadata": {
            "category": "string",
            "source": "string",
            "effectiveness_score": "float"
        }
    }
}

# Insights collection  
insights_collection = {
    "name": "executive_insights",
    "metadata": {
        "description": "Anonymized executive insights"
    },
    "schema": {
        "insight_id": "string",
        "content": "string",
        "embedding": "vector[1536]",
        "metadata": {
            "workshop_id": "string",
            "themes": "array[string]",
            "industry": "string",
            "timestamp": "datetime",
            "confidence": "float"
        }
    }
}

# Semantic search configuration
search_config = {
    "similarity_metric": "cosine",
    "top_k": 10,
    "include_metadata": True,
    "include_distances": True
}
```

### 4.4 Redis Data Structures

```yaml
# Cache Keys
cache:
  user:preferences:{user_id}  # User preferences cache
  session:state:{session_id}  # Active session state
  llm:response:{hash}        # LLM response cache
  export:status:{job_id}     # Export job status

# Pub/Sub Channels  
channels:
  workshop:{session_code}    # Workshop real-time updates
  agent:status:{session_id}  # Agent execution status
  export:progress:{job_id}   # Export progress updates

# Queues
queues:
  agent:high                 # High priority agent tasks
  agent:normal              # Normal priority agent tasks
  export:jobs               # Export job queue
  email:notifications       # Email notification queue

# Rate Limiting
rate_limit:
  user:{user_id}:api        # API rate limiting
  llm:{provider}:{key_id}   # LLM API rate limiting

# Session Storage
session:
  workshop:{code}:state     # Workshop live state
  workshop:{code}:participants # Participant list
  chat:{session_id}:messages # Chat message history
```

---

## 5. LLM Integration Architecture

### 5.1 Multi-Provider LLM Support

```python
# LLM Provider Configuration
LLM_PROVIDERS = {
    "openai": {
        "models": ["gpt-4", "gpt-4-turbo", "gpt-3.5-turbo"],
        "endpoint": "https://api.openai.com/v1",
        "auth_header": "Authorization",
        "auth_prefix": "Bearer",
        "max_tokens": 128000,
        "supports_functions": True,
        "supports_vision": True
    },
    "anthropic": {
        "models": ["claude-3-opus", "claude-3-sonnet", "claude-3-haiku"],
        "endpoint": "https://api.anthropic.com/v1",
        "auth_header": "x-api-key",
        "auth_prefix": "",
        "max_tokens": 200000,
        "supports_functions": False,
        "supports_vision": True
    },
    "huggingface": {
        "models": ["meta-llama/Llama-2-70b-chat-hf", "mistralai/Mixtral-8x7B-Instruct-v0.1"],
        "endpoint": "https://api-inference.huggingface.co/models",
        "auth_header": "Authorization",
        "auth_prefix": "Bearer",
        "max_tokens": 4096,
        "supports_functions": False,
        "supports_vision": False
    },
    "together": {
        "models": ["meta-llama/Llama-2-70b-chat-hf", "NousResearch/Nous-Hermes-2-Mixtral-8x7B-DPO"],
        "endpoint": "https://api.together.xyz/v1",
        "auth_header": "Authorization", 
        "auth_prefix": "Bearer",
        "max_tokens": 32768,
        "supports_functions": False,
        "supports_vision": False
    },
    "local": {
        "models": ["llama2", "mistral", "mixtral", "phi-2"],
        "endpoint": "http://localhost:11434/api", # Ollama
        "auth_header": None,
        "auth_prefix": None,
        "max_tokens": 4096,
        "supports_functions": False,
        "supports_vision": False
    },
    "custom": {
        "models": [], # User-defined
        "endpoint": "", # User-provided
        "auth_header": "Authorization",
        "auth_prefix": "Bearer",
        "max_tokens": 4096,
        "supports_functions": False,
        "supports_vision": False
    }
}
```

### 5.2 LLM Router Implementation

```python
from abc import ABC, abstractmethod
from typing import Dict, List, Optional, Any
import litellm
from tenacity import retry, stop_after_attempt, wait_exponential

class LLMRouter:
    """
    Unified interface for all LLM providers with user-provided keys
    """
    
    def __init__(self):
        self.providers = {}
        self.fallback_chain = []
        
    def register_user_key(
        self, 
        user_id: str,
        provider: str,
        model: str,
        api_key: str,
        custom_endpoint: Optional[str] = None
    ):
        """Register a user's API key for a specific provider/model"""
        key_id = f"{user_id}:{provider}:{model}"
        
        # Configure LiteLLM for this key
        if provider == "custom" and custom_endpoint:
            litellm.api_base = custom_endpoint
            
        self.providers[key_id] = {
            "provider": provider,
            "model": model,
            "api_key": api_key,
            "endpoint": custom_endpoint or LLM_PROVIDERS[provider]["endpoint"]
        }
        
    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=4, max=10)
    )
    async def complete(
        self,
        user_id: str,
        messages: List[Dict[str, str]],
        preferred_provider: Optional[str] = None,
        preferred_model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: Optional[int] = None,
        **kwargs
    ) -> Dict[str, Any]:
        """
        Execute completion with automatic fallback
        """
        # Get user's available providers
        user_providers = [
            p for p in self.providers.keys() 
            if p.startswith(f"{user_id}:")
        ]
        
        if not user_providers:
            raise ValueError("No LLM API keys configured for user")
            
        # Try preferred provider first
        if preferred_provider and preferred_model:
            key_id = f"{user_id}:{preferred_provider}:{preferred_model}"
            if key_id in self.providers:
                user_providers = [key_id] + [p for p in user_providers if p != key_id]
                
        # Try each provider in order
        for key_id in user_providers:
            provider_config = self.providers[key_id]
            
            try:
                # Use LiteLLM for unified interface
                response = await litellm.acompletion(
                    model=f"{provider_config['provider']}/{provider_config['model']}",
                    messages=messages,
                    api_key=provider_config['api_key'],
                    temperature=temperature,
                    max_tokens=max_tokens or self._get_max_tokens(provider_config['provider']),
                    **kwargs
                )
                
                # Track usage
                await self._track_usage(
                    user_id,
                    provider_config['provider'],
                    provider_config['model'],
                    response.usage
                )
                
                return {
                    "content": response.choices[0].message.content,
                    "usage": response.usage.dict(),
                    "provider": provider_config['provider'],
                    "model": provider_config['model']
                }
                
            except Exception as e:
                # Log error and try next provider
                logger.warning(f"Provider {key_id} failed: {str(e)}")
                continue
                
        raise Exception("All LLM providers failed")
        
    def _get_max_tokens(self, provider: str) -> int:
        """Get max tokens for provider"""
        return LLM_PROVIDERS.get(provider, {}).get("max_tokens", 4096)
        
    async def _track_usage(
        self,
        user_id: str,
        provider: str,
        model: str,
        usage: Dict[str, int]
    ):
        """Track API usage and costs"""
        # Calculate approximate cost
        cost = self._calculate_cost(provider, model, usage)
        
        # Update database
        await db.execute(
            """
            UPDATE llm_api_keys 
            SET current_usage_usd = current_usage_usd + $1,
                last_used = NOW()
            WHERE user_id = $2 AND provider = $3
            """,
            cost, user_id, provider
        )
        
    def _calculate_cost(
        self,
        provider: str,
        model: str,
        usage: Dict[str, int]
    ) -> float:
        """Calculate cost based on token usage"""
        # Cost per 1K tokens (approximate)
        COSTS = {
            "openai": {
                "gpt-4": {"input": 0.03, "output": 0.06},
                "gpt-3.5-turbo": {"input": 0.001, "output": 0.002}
            },
            "anthropic": {
                "claude-3-opus": {"input": 0.015, "output": 0.075},
                "claude-3-sonnet": {"input": 0.003, "output": 0.015}
            }
            # Add more providers
        }
        
        provider_costs = COSTS.get(provider, {}).get(model, {"input": 0.001, "output": 0.001})
        
        input_cost = (usage.get("prompt_tokens", 0) / 1000) * provider_costs["input"]
        output_cost = (usage.get("completion_tokens", 0) / 1000) * provider_costs["output"]
        
        return input_cost + output_cost
```

### 5.3 Agent-Specific LLM Configuration

```python
# Agent LLM preferences
AGENT_LLM_PREFERENCES = {
    "orchestrator": {
        "preferred_models": ["gpt-4", "claude-3-opus"],
        "temperature": 0.7,
        "requires_functions": True
    },
    "document_analysis": {
        "preferred_models": ["gpt-4-turbo", "claude-3-sonnet"],
        "temperature": 0.3,
        "requires_vision": True
    },
    "strategic_intelligence": {
        "preferred_models": ["gpt-4", "claude-3-opus"],
        "temperature": 0.8,
        "requires_reasoning": True
    },
    "visual_design": {
        "preferred_models": ["gpt-4", "claude-3-sonnet"],
        "temperature": 0.9,
        "requires_creativity": True
    },
    "content_generation": {
        "preferred_models": ["gpt-4", "claude-3-opus", "llama-2-70b"],
        "temperature": 0.7,
        "supports_long_context": True
    },
    "quality_assurance": {
        "preferred_models": ["gpt-4", "claude-3-opus"],
        "temperature": 0.1,
        "requires_precision": True
    },
    "cultural_adaptation": {
        "preferred_models": ["gpt-4", "claude-3-opus"],
        "temperature": 0.6,
        "requires_cultural_knowledge": True
    }
}
```

---

## 6. Agent System Implementation

### 6.1 Agent Base Class

```python
from abc import ABC, abstractmethod
from typing import Dict, Any, Optional, List
import asyncio
from pydantic import BaseModel

class AgentMessage(BaseModel):
    """Typed message for inter-agent communication"""
    from_agent: str
    to_agent: str
    message_type: str
    content: Dict[str, Any]
    correlation_id: str
    timestamp: float

class BaseAgent(ABC):
    """Base class for all VIA agents"""
    
    def __init__(
        self,
        name: str,
        llm_router: LLMRouter,
        system_prompt: str
    ):
        self.name = name
        self.llm_router = llm_router
        self.system_prompt = system_prompt
        self.state = {}  # Agent's filing cabinet
        self.message_queue = asyncio.Queue()
        
    @abstractmethod
    async def process(
        self,
        input_data: Dict[str, Any],
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Main processing method for the agent"""
        pass
        
    async def receive_message(self, message: AgentMessage):
        """Receive message from another agent"""
        await self.message_queue.put(message)
        
    async def send_message(
        self,
        to_agent: str,
        message_type: str,
        content: Dict[str, Any]
    ):
        """Send message to another agent"""
        message = AgentMessage(
            from_agent=self.name,
            to_agent=to_agent,
            message_type=message_type,
            content=content,
            correlation_id=context.get("correlation_id"),
            timestamp=time.time()
        )
        
        # Route through orchestrator
        await self.orchestrator.route_message(message)
        
    def save_state(self, key: str, value: Any):
        """Save to agent's filing cabinet"""
        self.state[key] = value
        # Persist to database
        asyncio.create_task(self._persist_state(key, value))
        
    def get_state(self, key: str) -> Any:
        """Retrieve from agent's filing cabinet"""
        return self.state.get(key)
        
    async def _persist_state(self, key: str, value: Any):
        """Persist state to database"""
        await db.execute(
            """
            INSERT INTO agent_states (session_id, agent_name, state_key, state_data)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (session_id, agent_name, state_key)
            DO UPDATE SET state_data = $4, updated_at = NOW()
            """,
            self.context["session_id"], self.name, key, json.dumps(value)
        )
        
    async def call_llm(
        self,
        messages: List[Dict[str, str]],
        **kwargs
    ) -> str:
        """Call LLM with agent-specific configuration"""
        # Get agent preferences
        prefs = AGENT_LLM_PREFERENCES.get(self.name, {})
        
        # Add system prompt
        full_messages = [
            {"role": "system", "content": self.system_prompt}
        ] + messages
        
        # Call with preferences
        response = await self.llm_router.complete(
            user_id=self.context["user_id"],
            messages=full_messages,
            temperature=prefs.get("temperature", 0.7),
            **kwargs
        )
        
        return response["content"]
```

### 6.2 Orchestrator Agent Implementation

```python
class OrchestratorAgent(BaseAgent):
    """Master coordinator for all agents"""
    
    def __init__(self, llm_router: LLMRouter):
        super().__init__(
            name="orchestrator",
            llm_router=llm_router,
            system_prompt=ORCHESTRATOR_SYSTEM_PROMPT
        )
        self.agents = {}
        self.active_sessions = {}
        
    def register_agent(self, agent: BaseAgent):
        """Register an agent with the orchestrator"""
        self.agents[agent.name] = agent
        agent.orchestrator = self
        
    async def process(
        self,
        input_data: Dict[str, Any],
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Main orchestration logic"""
        
        # Determine task type and required agents
        task_analysis = await self._analyze_task(input_data)
        
        # Create execution plan
        execution_plan = await self._create_execution_plan(
            task_analysis,
            context
        )
        
        # Execute plan
        results = await self._execute_plan(execution_plan, input_data, context)
        
        # Aggregate results
        final_output = await self._aggregate_results(results)
        
        # Quality check must run last
        qa_result = await self.agents["quality_assurance"].process(
            final_output,
            context
        )
        
        if not qa_result["passed"]:
            raise QualityCheckFailed(qa_result["issues"])
            
        return final_output
        
    async def _analyze_task(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Analyze the task to determine requirements"""
        analysis_prompt = f"""
        Analyze this request and determine:
        1. Task type (presentation, workshop, case study, etc.)
        2. Required agents and their sequence
        3. Any special requirements
        
        Request: {json.dumps(input_data)}
        """
        
        response = await self.call_llm([
            {"role": "user", "content": analysis_prompt}
        ])
        
        return json.loads(response)
        
    async def _create_execution_plan(
        self,
        task_analysis: Dict[str, Any],
        context: Dict[str, Any]
    ) -> List[Dict[str, Any]]:
        """Create detailed execution plan"""
        
        plan = []
        
        # Always start with document analysis if files present
        if "files" in task_analysis:
            plan.append({
                "agent": "document_analysis",
                "parallel": False,
                "required": True
            })
            
        # Add task-specific agents
        if task_analysis["type"] == "presentation":
            plan.extend([
                {"agent": "strategic_intelligence", "parallel": False},
                {"agent": "content_generation", "parallel": False},
                {"agent": "visual_design", "parallel": True}
            ])
        elif task_analysis["type"] == "workshop":
            plan.extend([
                {"agent": "strategic_intelligence", "parallel": False},
                {"agent": "content_generation", "parallel": False},
                {"agent": "workshop_design", "parallel": False}
            ])
            
        # Add cultural adaptation if needed
        if context.get("target_regions"):
            plan.append({
                "agent": "cultural_adaptation",
                "parallel": True
            })
            
        # Quality assurance always runs last
        plan.append({
            "agent": "quality_assurance",
            "parallel": False,
            "required": True
        })
        
        return plan
        
    async def _execute_plan(
        self,
        plan: List[Dict[str, Any]],
        input_data: Dict[str, Any],
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Execute the plan with parallel support"""
        
        results = {}
        current_data = input_data
        
        for step in plan:
            if step["parallel"]:
                # Execute in parallel with previous results
                task = asyncio.create_task(
                    self.agents[step["agent"]].process(
                        current_data,
                        context
                    )
                )
                results[step["agent"]] = task
            else:
                # Wait for any parallel tasks
                if results:
                    parallel_results = await asyncio.gather(
                        *[r for r in results.values() if isinstance(r, asyncio.Task)]
                    )
                    # Merge results
                    for r in parallel_results:
                        current_data.update(r)
                        
                # Execute sequentially
                result = await self.agents[step["agent"]].process(
                    current_data,
                    context
                )
                current_data.update(result)
                results[step["agent"]] = result
                
        return results
        
    async def route_message(self, message: AgentMessage):
        """Route messages between agents"""
        target_agent = self.agents.get(message.to_agent)
        if target_agent:
            await target_agent.receive_message(message)
        else:
            logger.error(f"Unknown agent: {message.to_agent}")
```

### 6.3 Document Analysis Agent

```python
class DocumentAnalysisAgent(BaseAgent):
    """Extract and structure content from files"""
    
    def __init__(self, llm_router: LLMRouter):
        super().__init__(
            name="document_analysis",
            llm_router=llm_router,
            system_prompt=DOCUMENT_ANALYSIS_PROMPT
        )
        
    async def process(
        self,
        input_data: Dict[str, Any],
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Process uploaded files"""
        
        files = input_data.get("files", [])
        extracted_content = []
        
        for file_info in files:
            # Load file from storage
            file_content = await self._load_file(file_info["storage_path"])
            
            # Extract based on type
            if file_info["file_type"] == "pdf":
                content = await self._extract_pdf(file_content)
            elif file_info["file_type"] in ["pptx", "ppt"]:
                content = await self._extract_presentation(file_content)
            elif file_info["file_type"] in ["docx", "doc"]:
                content = await self._extract_document(file_content)
            elif file_info["file_type"] in ["xlsx", "xls"]:
                content = await self._extract_spreadsheet(file_content)
            elif file_info["file_type"] in ["jpg", "png", "jpeg"]:
                content = await self._extract_image(file_content)
            else:
                content = await self._extract_text(file_content)
                
            # Structure the content
            structured = await self._structure_content(content)
            
            # Extract entities for graph
            entities = await self._extract_entities(structured)
            
            # Generate embeddings
            embeddings = await self._generate_embeddings(structured)
            
            extracted_content.append({
                "file_id": file_info["id"],
                "structured_content": structured,
                "entities": entities,
                "embeddings": embeddings
            })
            
        # Save to state
        self.save_state("extracted_content", extracted_content)
        
        # Store in databases
        await self._store_content(extracted_content, context)
        
        return {
            "extracted_content": extracted_content,
            "summary": await self._generate_summary(extracted_content)
        }
        
    async def _extract_pdf(self, file_content: bytes) -> Dict[str, Any]:
        """Extract content from PDF"""
        import fitz  # PyMuPDF
        
        doc = fitz.open(stream=file_content, filetype="pdf")
        content = {
            "text": "",
            "images": [],
            "tables": [],
            "metadata": doc.metadata
        }
        
        for page_num, page in enumerate(doc):
            # Extract text
            content["text"] += page.get_text()
            
            # Extract images
            image_list = page.get_images()
            for img in image_list:
                xref = img[0]
                pix = fitz.Pixmap(doc, xref)
                content["images"].append({
                    "page": page_num,
                    "data": pix.tobytes()
                })
                
            # Extract tables (using LLM)
            if "table" in page.get_text().lower():
                table_text = page.get_text()
                table_data = await self._extract_table_with_llm(table_text)
                if table_data:
                    content["tables"].append({
                        "page": page_num,
                        "data": table_data
                    })
                    
        return content
        
    async def _extract_entities(self, content: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Extract named entities for graph database"""
        
        prompt = f"""
        Extract key entities from this content:
        - Companies/Organizations
        - People
        - Frameworks/Methodologies  
        - Industries
        - Concepts
        - Technologies
        
        Content: {content['text'][:3000]}
        
        Return as JSON list with type and name.
        """
        
        response = await self.call_llm([
            {"role": "user", "content": prompt}
        ])
        
        return json.loads(response)
        
    async def _store_content(
        self,
        extracted_content: List[Dict[str, Any]],
        context: Dict[str, Any]
    ):
        """Store extracted content in appropriate databases"""
        
        # Store in PostgreSQL
        for content in extracted_content:
            await db.execute(
                """
                INSERT INTO extracted_content 
                (file_id, content_data, entities, created_at)
                VALUES ($1, $2, $3, NOW())
                """,
                content["file_id"],
                json.dumps(content["structured_content"]),
                json.dumps(content["entities"])
            )
            
        # Store in Neo4j
        async with neo4j_driver.session() as session:
            for content in extracted_content:
                for entity in content["entities"]:
                    await session.run(
                        f"""
                        MERGE (e:{entity['type']} {{name: $name}})
                        SET e.updated_at = datetime()
                        """,
                        name=entity["name"]
                    )
                    
        # Store embeddings in ChromaDB
        for content in extracted_content:
            await chroma_client.add(
                collection_name="documents",
                documents=[content["structured_content"]["text"]],
                metadatas=[{
                    "file_id": content["file_id"],
                    "project_id": context["project_id"]
                }],
                ids=[f"{content['file_id']}_chunk_{i}" for i in range(len(chunks))]
            )
```

### 6.4 Quality Assurance Agent

```python
class QualityAssuranceAgent(BaseAgent):
    """Ensure zero placeholders and quality standards"""
    
    # Placeholder patterns to detect
    PLACEHOLDER_PATTERNS = [
        r'\[.*(?:insert|placeholder|todo|tbd|tba).*\]',
        r'lorem\s+ipsum',
        r'example\.com',
        r'test@example',
        r'<.*(?:placeholder|sample).*>',
        r'(?:xxx+|XXX+)',
        r'(?:company|organization)\s+(?:a|b|c|name)',
        r'\.\.\.',
        r'(?:john|jane)\s+doe',
        r'your\s+(?:company|name|title)\s+here',
        r'dummy\s+(?:data|text|content)',
        r'sample\s+(?:text|data|content)',
        r'default\s+(?:value|text)',
        r'foo\s*bar'
    ]
    
    def __init__(self, llm_router: LLMRouter):
        super().__init__(
            name="quality_assurance",
            llm_router=llm_router,
            system_prompt=QUALITY_ASSURANCE_PROMPT
        )
        
    async def process(
        self,
        input_data: Dict[str, Any],
        context: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Comprehensive quality checks"""
        
        issues = []
        
        # 1. Zero placeholder check
        placeholder_issues = await self._check_placeholders(input_data)
        issues.extend(placeholder_issues)
        
        # 2. Source verification
        source_issues = await self._verify_sources(input_data)
        issues.extend(source_issues)
        
        # 3. Harvard standards compliance
        standards_issues = await self._check_standards(input_data)
        issues.extend(standards_issues)
        
        # 4. Accessibility compliance
        accessibility_issues = await self._check_accessibility(input_data)
        issues.extend(accessibility_issues)
        
        # 5. Cultural sensitivity
        if context.get("target_regions"):
            cultural_issues = await self._check_cultural_sensitivity(
                input_data,
                context["target_regions"]
            )
            issues.extend(cultural_issues)
            
        # 6. Data accuracy
        accuracy_issues = await self._verify_data_accuracy(input_data)
        issues.extend(accuracy_issues)
        
        # Calculate quality score
        quality_score = self._calculate_quality_score(issues)
        
        # Block if critical issues
        critical_issues = [i for i in issues if i["severity"] == "critical"]
        
        return {
            "passed": len(critical_issues) == 0,
            "quality_score": quality_score,
            "issues": issues,
            "critical_issues": critical_issues,
            "recommendations": await self._generate_recommendations(issues)
        }
        
    async def _check_placeholders(
        self,
        content: Dict[str, Any]
    ) -> List[Dict[str, Any]]:
        """Detect any placeholder content"""
        
        issues = []
        
        # Recursively check all text content
        def check_text(obj, path=""):
            if isinstance(obj, str):
                for pattern in self.PLACEHOLDER_PATTERNS:
                    matches = re.finditer(pattern, obj, re.IGNORECASE)
                    for match in matches:
                        issues.append({
                            "type": "placeholder",
                            "severity": "critical",
                            "location": path,
                            "text": match.group(),
                            "suggestion": "Replace with actual content"
                        })
            elif isinstance(obj, dict):
                for key, value in obj.items():
                    check_text(value, f"{path}.{key}")
            elif isinstance(obj, list):
                for i, item in enumerate(obj):
                    check_text(item, f"{path}[{i}]")
                    
        check_text(content)
        
        # Use LLM for semantic placeholder detection
        if "content" in content:
            llm_check = await self.call_llm([
                {"role": "user", "content": f"""
                Check if this content contains any placeholders, 
                generic examples, or unfinished sections:
                
                {json.dumps(content['content'][:1000])}
                
                Return JSON: {{"has_placeholders": bool, "found": []}}
                """}
            ])
            
            llm_result = json.loads(llm_check)
            if llm_result["has_placeholders"]:
                for found in llm_result["found"]:
                    issues.append({
                        "type": "semantic_placeholder",
                        "severity": "critical",
                        "location": "content",
                        "text": found,
                        "suggestion": "Replace with specific content"
                    })
                    
        return issues
        
    async def _verify_sources(
        self,
        content: Dict[str, Any]
    ) -> List[Dict[str, Any]]:
        """Verify all data has proper sources"""
        
        issues = []
        
        # Check for numerical claims without sources
        numbers_pattern = r'\b\d+(?:\.\d+)?%?\b'
        
        def check_numbers(obj, path=""):
            if isinstance(obj, str):
                # Find numbers
                numbers = re.findall(numbers_pattern, obj)
                if numbers:
                    # Check if source is nearby
                    has_source = any(
                        keyword in obj.lower() 
                        for keyword in ["source:", "according to", "based on", "("]
                    )
                    if not has_source:
                        issues.append({
                            "type": "unsourced_data",
                            "severity": "high",
                            "location": path,
                            "text": f"Numbers without source: {numbers}",
                            "suggestion": "Add source citation"
                        })
                        
        # Recursively check content
        check_numbers(content)
        
        return issues
        
    def _calculate_quality_score(
        self,
        issues: List[Dict[str, Any]]
    ) -> float:
        """Calculate overall quality score"""
        
        # Start with perfect score
        score = 1.0
        
        # Deduct for issues
        for issue in issues:
            if issue["severity"] == "critical":
                score -= 0.2
            elif issue["severity"] == "high":
                score -= 0.1
            elif issue["severity"] == "medium":
                score -= 0.05
            elif issue["severity"] == "low":
                score -= 0.02
                
        return max(0.0, score)
```

---

## 7. API Design

### 7.1 RESTful API Endpoints

```yaml
# Authentication
POST   /api/v1/auth/login
POST   /api/v1/auth/logout
POST   /api/v1/auth/refresh
POST   /api/v1/auth/register

# User Management  
GET    /api/v1/users/me
PUT    /api/v1/users/me
GET    /api/v1/users/{user_id}
DELETE /api/v1/users/{user_id}

# API Key Management
GET    /api/v1/api-keys
POST   /api/v1/api-keys
PUT    /api/v1/api-keys/{key_id}
DELETE /api/v1/api-keys/{key_id}
POST   /api/v1/api-keys/test

# Projects
GET    /api/v1/projects
POST   /api/v1/projects
GET    /api/v1/projects/{project_id}
PUT    /api/v1/projects/{project_id}
DELETE /api/v1/projects/{project_id}

# Content Generation
POST   /api/v1/generate/presentation
POST   /api/v1/generate/workshop
POST   /api/v1/generate/case-study
POST   /api/v1/generate/assessment
POST   /api/v1/generate/graphic
POST   /api/v1/generate/interactive

# Sessions
GET    /api/v1/sessions
GET    /api/v1/sessions/{session_id}
GET    /api/v1/sessions/{session_id}/status
POST   /api/v1/sessions/{session_id}/cancel

# Files
POST   /api/v1/files/upload
GET    /api/v1/files/{file_id}
DELETE /api/v1/files/{file_id}
POST   /api/v1/files/batch-upload

# Workshops (Real-time)
POST   /api/v1/workshops
GET    /api/v1/workshops/{workshop_id}
POST   /api/v1/workshops/{workshop_id}/sessions
GET    /api/v1/workshops/join/{session_code}

# Export
POST   /api/v1/export/{content_id}
GET    /api/v1/export/status/{job_id}
GET    /api/v1/export/download/{job_id}

# AI Features
POST   /api/v1/ai/suggest
POST   /api/v1/ai/chat
POST   /api/v1/ai/remix
GET    /api/v1/ai/frameworks

# Analytics
GET    /api/v1/analytics/usage
GET    /api/v1/analytics/quality
GET    /api/v1/analytics/patterns

# Health
GET    /api/v1/health
GET    /api/v1/health/ready
GET    /api/v1/health/live
```

### 7.2 WebSocket API

```yaml
# Workshop Real-time Events
connection: /ws/workshop/{session_code}

# Client -> Server Events
workshop:join
  data: {participant_name, participant_id}
  
workshop:leave
  data: {participant_id}
  
activity:complete
  data: {activity_id, responses}
  
poll:vote
  data: {poll_id, choice}
  
energy:report
  data: {level, feedback}
  
# Server -> Client Events  
workshop:state
  data: {current_activity, time_remaining, participants}
  
activity:start
  data: {activity_id, type, duration}
  
poll:results
  data: {poll_id, results}
  
energy:update
  data: {overall_level, suggestions}
  
participant:joined
  data: {participant_id, name}
  
participant:left
  data: {participant_id}
```

### 7.3 API Response Format

```json
// Success Response
{
  "success": true,
  "data": {
    // Response data
  },
  "metadata": {
    "timestamp": "2024-01-01T00:00:00Z",
    "request_id": "uuid",
    "version": "1.0"
  }
}

// Error Response
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input provided",
    "details": [
      {
        "field": "title",
        "message": "Title is required"
      }
    ]
  },
  "metadata": {
    "timestamp": "2024-01-01T00:00:00Z",
    "request_id": "uuid",
    "version": "1.0"
  }
}

// Paginated Response
{
  "success": true,
  "data": [],
  "pagination": {
    "total": 100,
    "page": 1,
    "per_page": 20,
    "total_pages": 5
  },
  "metadata": {}
}
```

---

## 8. Security Architecture

### 8.1 Authentication & Authorization

```python
# JWT Token Structure
{
  "sub": "user_id",
  "email": "user@example.com", 
  "org_id": "organization_id",
  "role": "professor",
  "permissions": ["create", "read", "update", "delete"],
  "exp": 1234567890,
  "iat": 1234567890,
  "jti": "unique_token_id"
}

# Permission Model
ROLE_PERMISSIONS = {
    "admin": ["*"],
    "professor": [
        "projects:create",
        "projects:read:own",
        "projects:update:own",
        "projects:delete:own",
        "workshops:create",
        "workshops:facilitate",
        "content:generate",
        "api_keys:manage:own"
    ],
    "facilitator": [
        "projects:read:shared",
        "workshops:facilitate",
        "content:generate:limited"
    ],
    "participant": [
        "workshops:join",
        "content:read:shared"
    ]
}

# API Key Encryption
from cryptography.fernet import Fernet

class APIKeyManager:
    def __init__(self, master_key: str):
        self.cipher = Fernet(master_key.encode())
        
    def encrypt_key(self, api_key: str) -> str:
        """Encrypt API key for storage"""
        return self.cipher.encrypt(api_key.encode()).decode()
        
    def decrypt_key(self, encrypted_key: str) -> str:
        """Decrypt API key for use"""
        return self.cipher.decrypt(encrypted_key.encode()).decode()
```

### 8.2 Security Headers

```python
SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "X-XSS-Protection": "1; mode=block",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "Content-Security-Policy": "default-src 'self'; script-src 'self' 'unsafe-inline'",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()"
}
```

### 8.3 Input Validation

```python
from pydantic import BaseModel, validator, Field
from typing import Optional, List
import re

class ContentGenerationRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    type: str = Field(..., regex="^(presentation|workshop|case_study|assessment)$")
    files: Optional[List[str]] = Field(default=[], max_items=50)
    prompt: Optional[str] = Field(default="", max_length=100000)
    settings: Optional[dict] = Field(default={})
    
    @validator('title')
    def sanitize_title(cls, v):
        # Remove any potential XSS
        return re.sub(r'<[^>]*>', '', v)
        
    @validator('files')
    def validate_files(cls, v):
        # Ensure all files are valid UUIDs
        uuid_pattern = re.compile(
            r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        )
        for file_id in v:
            if not uuid_pattern.match(file_id):
                raise ValueError(f"Invalid file ID: {file_id}")
        return v
```

### 8.4 Rate Limiting

```python
from typing import Dict, Optional
import time

class RateLimiter:
    def __init__(self, redis_client):
        self.redis = redis_client
        
    async def check_rate_limit(
        self,
        key: str,
        limit: int,
        window: int = 60
    ) -> Dict[str, any]:
        """Check if request is within rate limit"""
        
        current = int(time.time())
        window_start = current - window
        
        # Remove old entries
        await self.redis.zremrangebyscore(key, 0, window_start)
        
        # Count requests in window
        request_count = await self.redis.zcard(key)
        
        if request_count >= limit:
            return {
                "allowed": False,
                "limit": limit,
                "remaining": 0,
                "reset": window_start + window
            }
            
        # Add current request
        await self.redis.zadd(key, {str(current): current})
        await self.redis.expire(key, window)
        
        return {
            "allowed": True,
            "limit": limit,
            "remaining": limit - request_count - 1,
            "reset": window_start + window
        }

# Rate limit configuration
RATE_LIMITS = {
    "api_global": {"limit": 1000, "window": 60},  # 1000 req/min
    "content_generation": {"limit": 10, "window": 60},  # 10 req/min
    "llm_calls": {"limit": 100, "window": 60},  # 100 req/min
    "file_upload": {"limit": 50, "window": 300}  # 50 files/5min
}
```

---

## 9. Performance Engineering

### 9.1 Caching Strategy

```python
# Multi-layer caching
CACHE_CONFIG = {
    "browser": {
        "static_assets": "max-age=31536000",  # 1 year
        "api_responses": "max-age=300",  # 5 minutes
        "user_content": "private, max-age=3600"  # 1 hour
    },
    "cdn": {
        "static_assets": True,
        "generated_content": True,
        "api_responses": False
    },
    "redis": {
        "session_data": 3600,  # 1 hour
        "llm_responses": 1800,  # 30 minutes
        "user_preferences": 86400,  # 1 day
        "generated_content": 7200  # 2 hours
    },
    "application": {
        "frameworks": "in_memory",
        "templates": "in_memory",
        "static_data": "in_memory"
    }
}

class CacheManager:
    def __init__(self, redis_client):
        self.redis = redis_client
        self.local_cache = {}
        
    async def get_or_set(
        self,
        key: str,
        getter_func,
        ttl: int = 3600
    ):
        """Get from cache or compute and cache"""
        
        # Check local cache first
        if key in self.local_cache:
            return self.local_cache[key]
            
        # Check Redis
        cached = await self.redis.get(key)
        if cached:
            value = json.loads(cached)
            self.local_cache[key] = value
            return value
            
        # Compute value
        value = await getter_func()
        
        # Store in both caches
        await self.redis.setex(key, ttl, json.dumps(value))
        self.local_cache[key] = value
        
        return value
```

### 9.2 Database Optimization

```sql
-- Partitioning for large tables
CREATE TABLE agent_executions_2024_01 PARTITION OF agent_executions
    FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');

-- Materialized views for analytics
CREATE MATERIALIZED VIEW daily_usage_stats AS
SELECT 
    DATE(created_at) as date,
    COUNT(DISTINCT user_id) as unique_users,
    COUNT(*) as total_sessions,
    AVG(total_tokens) as avg_tokens,
    SUM(total_cost) as total_cost
FROM sessions
WHERE created_at >= CURRENT_DATE - INTERVAL '90 days'
GROUP BY DATE(created_at);

CREATE INDEX ON daily_usage_stats (date DESC);

-- Query optimization examples
-- Use covering indexes
CREATE INDEX idx_sessions_covering 
ON sessions(project_id, status, created_at) 
INCLUDE (total_tokens, total_cost);

-- Use partial indexes for common queries
CREATE INDEX idx_active_sessions 
ON sessions(project_id, created_at) 
WHERE status = 'active';
```

### 9.3 Async Processing

```python
from celery import Celery
from celery.result import AsyncResult

# Celery configuration
celery_app = Celery(
    'via',
    broker='redis://localhost:6379/0',
    backend='redis://localhost:6379/1'
)

celery_app.conf.update(
    task_serializer='json',
    accept_content=['json'],
    result_serializer='json',
    timezone='UTC',
    enable_utc=True,
    task_routes={
        'via.tasks.generate_content': {'queue': 'generation'},
        'via.tasks.export_content': {'queue': 'export'},
        'via.tasks.process_files': {'queue': 'processing'}
    },
    task_annotations={
        'via.tasks.generate_content': {'rate_limit': '10/m'},
        'via.tasks.export_content': {'rate_limit': '30/m'}
    }
)

@celery_app.task(bind=True, max_retries=3)
def generate_content_task(self, session_id: str, request_data: dict):
    """Async content generation task"""
    try:
        # Process content
        result = process_content_sync(session_id, request_data)
        return result
    except Exception as exc:
        # Retry with exponential backoff
        raise self.retry(exc=exc, countdown=2 ** self.request.retries)

# Task monitoring
class TaskMonitor:
    def __init__(self):
        self.tasks = {}
        
    def start_task(self, task_type: str, session_id: str) -> str:
        """Start async task and track"""
        
        if task_type == "content_generation":
            task = generate_content_task.delay(session_id, {})
        elif task_type == "export":
            task = export_content_task.delay(session_id, {})
            
        self.tasks[task.id] = {
            "type": task_type,
            "session_id": session_id,
            "status": "pending",
            "started_at": time.time()
        }
        
        return task.id
        
    def get_status(self, task_id: str) -> dict:
        """Get task status"""
        
        result = AsyncResult(task_id)
        
        return {
            "task_id": task_id,
            "status": result.status,
            "result": result.result if result.ready() else None,
            "error": str(result.info) if result.failed() else None
        }
```

### 9.4 Load Balancing Strategy

```yaml
# Kubernetes Service Configuration
apiVersion: v1
kind: Service
metadata:
  name: via-api
  annotations:
    service.beta.kubernetes.io/aws-load-balancer-type: "nlb"
spec:
  type: LoadBalancer
  selector:
    app: via-api
  ports:
    - port: 80
      targetPort: 8000
  sessionAffinity: ClientIP
  sessionAffinityConfig:
    clientIP:
      timeoutSeconds: 3600

---
# Horizontal Pod Autoscaler
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: via-api-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: via-api
  minReplicas: 3
  maxReplicas: 50
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
  - type: Pods
    pods:
      metric:
        name: http_requests_per_second
      target:
        type: AverageValue
        averageValue: "100"
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 300
      policies:
      - type: Percent
        value: 10
        periodSeconds: 60
    scaleUp:
      stabilizationWindowSeconds: 0
      policies:
      - type: Percent
        value: 100
        periodSeconds: 15
      - type: Pods
        value: 4
        periodSeconds: 15
      selectPolicy: Max
```

---

## 10. Frontend Architecture

### 10.1 Component Structure

```typescript
// Component hierarchy
src/
├── components/
│   ├── common/
│   │   ├── Button/
│   │   ├── Card/
│   │   ├── Modal/
│   │   └── Loading/
│   ├── layout/
│   │   ├── Header/
│   │   ├── Sidebar/
│   │   └── Footer/
│   ├── generation/
│   │   ├── OutputSelector/
│   │   ├── FileUploader/
│   │   ├── PromptEditor/
│   │   └── SettingsPanel/
│   ├── ai/
│   │   ├── SuggestionsPanel/
│   │   ├── ChatInterface/
│   │   └── RemixPanel/
│   ├── workshop/
│   │   ├── FacilitatorDashboard/
│   │   ├── ParticipantView/
│   │   └── EnergyMonitor/
│   └── export/
│       ├── FormatSelector/
│       ├── ExportProgress/
│       └── DownloadManager/
├── hooks/
│   ├── useAuth.ts
│   ├── useWebSocket.ts
│   ├── useGeneration.ts
│   └── useExport.ts
├── services/
│   ├── api/
│   ├── auth/
│   ├── websocket/
│   └── storage/
├── store/
│   ├── authStore.ts
│   ├── projectStore.ts
│   ├── generationStore.ts
│   └── workshopStore.ts
└── utils/
    ├── validators/
    ├── formatters/
    └── helpers/
```

### 10.2 State Management with Zustand

```typescript
import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

interface GenerationState {
  // State
  currentSession: Session | null;
  generationType: GenerationType;
  files: UploadedFile[];
  prompt: string;
  settings: GenerationSettings;
  progress: GenerationProgress;
  output: GeneratedContent | null;
  
  // Actions
  startGeneration: (type: GenerationType) => Promise<void>;
  uploadFiles: (files: File[]) => Promise<void>;
  updatePrompt: (prompt: string) => void;
  updateSettings: (settings: Partial<GenerationSettings>) => void;
  cancelGeneration: () => Promise<void>;
  reset: () => void;
}

export const useGenerationStore = create<GenerationState>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial state
        currentSession: null,
        generationType: 'presentation',
        files: [],
        prompt: '',
        settings: defaultSettings,
        progress: { status: 'idle', percentage: 0 },
        output: null,
        
        // Actions
        startGeneration: async (type) => {
          set({ generationType: type, progress: { status: 'starting', percentage: 0 } });
          
          try {
            // Create session
            const session = await api.createSession({
              type,
              files: get().files.map(f => f.id),
              prompt: get().prompt,
              settings: get().settings
            });
            
            set({ currentSession: session });
            
            // Poll for progress
            const interval = setInterval(async () => {
              const status = await api.getSessionStatus(session.id);
              
              set({ progress: status.progress });
              
              if (status.status === 'completed') {
                clearInterval(interval);
                set({ output: status.output });
              } else if (status.status === 'failed') {
                clearInterval(interval);
                throw new Error(status.error);
              }
            }, 1000);
            
          } catch (error) {
            set({ progress: { status: 'error', percentage: 0, error: error.message } });
          }
        },
        
        uploadFiles: async (files) => {
          const uploaded = await Promise.all(
            files.map(file => api.uploadFile(file))
          );
          
          set({ files: [...get().files, ...uploaded] });
        },
        
        updatePrompt: (prompt) => set({ prompt }),
        
        updateSettings: (settings) => 
          set({ settings: { ...get().settings, ...settings } }),
          
        cancelGeneration: async () => {
          const session = get().currentSession;
          if (session) {
            await api.cancelSession(session.id);
            set({ currentSession: null, progress: { status: 'cancelled', percentage: 0 } });
          }
        },
        
        reset: () => set({
          currentSession: null,
          files: [],
          prompt: '',
          settings: defaultSettings,
          progress: { status: 'idle', percentage: 0 },
          output: null
        })
      }),
      {
        name: 'generation-store',
        partialize: (state) => ({ 
          settings: state.settings,
          generationType: state.generationType 
        })
      }
    )
  )
);
```

### 10.3 Real-time Workshop Components

```typescript
// WebSocket hook for workshop real-time features
import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

export const useWorkshopSocket = (sessionCode: string) => {
  const socket = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [currentActivity, setCurrentActivity] = useState<Activity | null>(null);
  const [energyLevel, setEnergyLevel] = useState<number>(5);
  
  useEffect(() => {
    // Connect to workshop session
    socket.current = io(`${WS_URL}/workshop/${sessionCode}`, {
      transports: ['websocket'],
      auth: {
        token: getAuthToken()
      }
    });
    
    // Set up event handlers
    socket.current.on('connect', () => {
      setConnected(true);
    });
    
    socket.current.on('workshop:state', (data) => {
      setParticipants(data.participants);
      setCurrentActivity(data.current_activity);
      setEnergyLevel(data.energy_level);
    });
    
    socket.current.on('participant:joined', (participant) => {
      setParticipants(prev => [...prev, participant]);
    });
    
    socket.current.on('activity:start', (activity) => {
      setCurrentActivity(activity);
    });
    
    socket.current.on('energy:update', (data) => {
      setEnergyLevel(data.overall_level);
    });
    
    return () => {
      socket.current?.disconnect();
    };
  }, [sessionCode]);
  
  const sendVote = useCallback((pollId: string, choice: string) => {
    socket.current?.emit('poll:vote', { poll_id: pollId, choice });
  }, []);
  
  const reportEnergy = useCallback((level: number) => {
    socket.current?.emit('energy:report', { level });
  }, []);
  
  return {
    connected,
    participants,
    currentActivity,
    energyLevel,
    sendVote,
    reportEnergy
  };
};

// Facilitator Dashboard Component
export const FacilitatorDashboard: React.FC<{ workshopId: string }> = ({ workshopId }) => {
  const { workshop, session, startSession } = useWorkshop(workshopId);
  const { participants, currentActivity, energyLevel } = useWorkshopSocket(session?.code || '');
  
  return (
    <div className="grid grid-cols-12 gap-4 h-full">
      {/* Main Content */}
      <div className="col-span-8 space-y-4">
        {/* Current Activity */}
        <Card className="p-6">
          <h2 className="text-2xl font-bold mb-4">
            {currentActivity?.title || 'No activity running'}
          </h2>
          
          <div className="flex items-center justify-between">
            <Timer 
              duration={currentActivity?.duration_minutes || 0}
              onComplete={() => handleActivityComplete()}
            />
            
            <div className="flex gap-2">
              <Button onClick={pauseActivity}>Pause</Button>
              <Button onClick={nextActivity} variant="primary">
                Next Activity
              </Button>
            </div>
          </div>
        </Card>
        
        {/* Content Display */}
        <Card className="p-6 flex-1">
          <ActivityContent activity={currentActivity} />
        </Card>
      </div>
      
      {/* Sidebar */}
      <div className="col-span-4 space-y-4">
        {/* Energy Monitor */}
        <Card className="p-4">
          <h3 className="font-semibold mb-2">Energy Level</h3>
          <EnergyGauge level={energyLevel} />
          {energyLevel < 4 && (
            <Alert className="mt-2">
              Low energy detected! Consider an energizer activity.
            </Alert>
          )}
        </Card>
        
        {/* Participants */}
        <Card className="p-4">
          <h3 className="font-semibold mb-2">
            Participants ({participants.length})
          </h3>
          <ParticipantList participants={participants} />
        </Card>
        
        {/* Quick Actions */}
        <Card className="p-4">
          <h3 className="font-semibold mb-2">Quick Actions</h3>
          <div className="space-y-2">
            <Button onClick={launchPoll} className="w-full">
              Launch Poll
            </Button>
            <Button onClick={startBreakout} className="w-full">
              Breakout Rooms
            </Button>
            <Button onClick={captureInsight} className="w-full">
              Capture Insight
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};
```

### 10.4 AI Assistance Components

```typescript
// AI Suggestions Panel
export const AISuggestionsPanel: React.FC = () => {
  const { suggestions, loading } = useAISuggestions();
  const { acceptSuggestion, dismissSuggestion } = useSuggestionActions();
  
  return (
    <div className="w-80 bg-white border-l border-gray-200 h-full overflow-y-auto">
      <div className="p-4 border-b">
        <h3 className="font-semibold">AI Suggestions</h3>
      </div>
      
      <div className="p-4 space-y-3">
        {loading && <LoadingSpinner />}
        
        {suggestions.map((suggestion) => (
          <SuggestionCard
            key={suggestion.id}
            suggestion={suggestion}
            onAccept={() => acceptSuggestion(suggestion.id)}
            onDismiss={() => dismissSuggestion(suggestion.id)}
          />
        ))}
        
        {!loading && suggestions.length === 0 && (
          <p className="text-gray-500 text-center py-8">
            No suggestions available
          </p>
        )}
      </div>
    </div>
  );
};

// Chat Interface
export const ChatInterface: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<null | HTMLDivElement>(null);
  
  const sendMessage = async () => {
    if (!input.trim()) return;
    
    const userMessage: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: input,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);
    
    try {
      const response = await api.sendChatMessage(input);
      
      const aiMessage: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: response.content,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error('Chat error:', error);
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.role === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            <div
              className={`max-w-xs px-4 py-2 rounded-lg ${
                message.role === 'user'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-100 text-gray-800'
              }`}
            >
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </div>
          </div>
        ))}
        
        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 px-4 py-2 rounded-lg">
              <LoadingDots />
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>
      
      {/* Input */}
      <div className="border-t p-4">
        <form onSubmit={(e) => { e.preventDefault(); sendMessage(); }}>
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for help..."
              className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={loading}
            />
            <Button type="submit" disabled={loading || !input.trim()}>
              Send
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
```

---

## 11. Backend Services

### 11.1 Agent Orchestration Service

```python
# services/orchestration.py
from typing import Dict, Any, List
import asyncio
from fastapi import HTTPException

class OrchestrationService:
    def __init__(
        self,
        llm_router: LLMRouter,
        db_pool: asyncpg.Pool,
        redis_client: aioredis.Redis,
        neo4j_driver: neo4j.AsyncDriver
    ):
        self.llm_router = llm_router
        self.db = db_pool
        self.redis = redis_client
        self.neo4j = neo4j_driver
        
        # Initialize agents
        self.orchestrator = OrchestratorAgent(llm_router)
        self.agents = {
            "document_analysis": DocumentAnalysisAgent(llm_router),
            "strategic_intelligence": StrategicIntelligenceAgent(llm_router),
            "visual_design": VisualDesignAgent(llm_router),
            "content_generation": ContentGenerationAgent(llm_router),
            "quality_assurance": QualityAssuranceAgent(llm_router),
            "cultural_adaptation": CulturalAdaptationAgent(llm_router)
        }
        
        # Register agents with orchestrator
        for agent in self.agents.values():
            self.orchestrator.register_agent(agent)
            
    async def generate_content(
        self,
        user_id: str,
        project_id: str,
        request: ContentGenerationRequest
    ) -> Dict[str, Any]:
        """Main content generation entry point"""
        
        # Create session
        session = await self._create_session(user_id, project_id, request)
        
        try:
            # Set up context
            context = {
                "user_id": user_id,
                "project_id": project_id,
                "session_id": session["id"],
                "target_regions": request.settings.get("regions"),
                "output_format": request.settings.get("format", "pptx")
            }
            
            # Process through orchestrator
            result = await self.orchestrator.process(
                request.dict(),
                context
            )
            
            # Update session
            await self._update_session(session["id"], "completed", result)
            
            return {
                "session_id": session["id"],
                "output": result,
                "quality_score": result.get("quality_score", 0)
            }
            
        except Exception as e:
            # Update session with error
            await self._update_session(session["id"], "failed", {"error": str(e)})
            raise HTTPException(status_code=500, detail=str(e))
            
    async def _create_session(
        self,
        user_id: str,
        project_id: str,
        request: ContentGenerationRequest
    ) -> Dict[str, Any]:
        """Create a new generation session"""
        
        result = await self.db.fetchrow(
            """
            INSERT INTO sessions (project_id, type, status, created_by)
            VALUES ($1, $2, 'active', $3)
            RETURNING id, created_at
            """,
            project_id, request.type, user_id
        )
        
        return {
            "id": result["id"],
            "created_at": result["created_at"]
        }
```

### 11.2 File Processing Service

```python
# services/file_processing.py
import hashlib
from typing import Dict, Any, List
import aiofiles
import magic

class FileProcessingService:
    ALLOWED_MIME_TYPES = {
        'application/pdf',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/plain',
        'text/markdown',
        'text/csv',
        'image/jpeg',
        'image/png',
        'image/svg+xml',
        'video/mp4',
        'video/quicktime'
    }
    
    def __init__(self, storage_service: StorageService, db_pool: asyncpg.Pool):
        self.storage = storage_service
        self.db = db_pool
        
    async def process_upload(
        self,
        file: UploadFile,
        user_id: str,
        project_id: str
    ) -> Dict[str, Any]:
        """Process file upload with validation"""
        
        # Validate file size
        if file.size > 300 * 1024 * 1024:  # 300MB
            raise ValueError("File size exceeds 300MB limit")
            
        # Read file content
        content = await file.read()
        
        # Validate MIME type
        mime_type = magic.from_buffer(content, mime=True)
        if mime_type not in self.ALLOWED_MIME_TYPES:
            raise ValueError(f"File type {mime_type} not allowed")
            
        # Scan for malware
        if not await self._scan_file(content):
            raise ValueError("File failed security scan")
            
        # Calculate checksum
        checksum = hashlib.sha256(content).hexdigest()
        
        # Check for duplicates
        existing = await self.db.fetchrow(
            "SELECT id FROM files WHERE checksum = $1 AND project_id = $2",
            checksum, project_id
        )
        
        if existing:
            return {"file_id": existing["id"], "duplicate": True}
            
        # Store file
        storage_path = await self.storage.store_file(
            content,
            file.filename,
            project_id
        )
        
        # Save to database
        result = await self.db.fetchrow(
            """
            INSERT INTO files 
            (project_id, filename, file_type, file_size, storage_path, checksum, uploaded_by)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id
            """,
            project_id, file.filename, mime_type, file.size, 
            storage_path, checksum, user_id
        )
        
        return {
            "file_id": result["id"],
            "duplicate": False,
            "checksum": checksum
        }
        
    async def _scan_file(self, content: bytes) -> bool:
        """Scan file for malware using ClamAV"""
        # Implementation depends on ClamAV setup
        # This is a placeholder
        return True
```

### 11.3 Workshop Management Service

```python
# services/workshop.py
import secrets
import string
from typing import Dict, Any, Optional

class WorkshopService:
    def __init__(
        self,
        db_pool: asyncpg.Pool,
        redis_client: aioredis.Redis,
        websocket_manager: WebSocketManager
    ):
        self.db = db_pool
        self.redis = redis_client
        self.ws_manager = websocket_manager
        
    async def create_workshop_session(
        self,
        workshop_id: str,
        facilitator_id: str
    ) -> Dict[str, Any]:
        """Create a new workshop session with unique code"""
        
        # Generate unique session code
        session_code = await self._generate_session_code()
        
        # Create session in database
        session = await self.db.fetchrow(
            """
            INSERT INTO workshop_sessions 
            (workshop_id, session_code, facilitator_id, status)
            VALUES ($1, $2, $3, 'preparing')
            RETURNING id, session_code, created_at
            """,
            workshop_id, session_code, facilitator_id
        )
        
        # Initialize session state in Redis
        await self.redis.hset(
            f"workshop:{session_code}:state",
            mapping={
                "workshop_id": workshop_id,
                "session_id": str(session["id"]),
                "facilitator_id": facilitator_id,
                "status": "preparing",
                "current_activity": None,
                "participants": "[]",
                "energy_level": "5"
            }
        )
        
        # Set expiry (24 hours)
        await self.redis.expire(f"workshop:{session_code}:state", 86400)
        
        return {
            "session_id": session["id"],
            "session_code": session_code,
            "join_url": f"/workshop/join/{session_code}"
        }
        
    async def _generate_session_code(self) -> str:
        """Generate unique 6-character session code"""
        
        while True:
            # Generate random code
            code = ''.join(
                secrets.choice(string.ascii_uppercase + string.digits) 
                for _ in range(6)
            )
            
            # Check if unique
            exists = await self.db.fetchval(
                "SELECT EXISTS(SELECT 1 FROM workshop_sessions WHERE session_code = $1)",
                code
            )
            
            if not exists:
                return code
                
    async def join_workshop(
        self,
        session_code: str,
        participant_id: str,
        participant_name: str
    ) -> Dict[str, Any]:
        """Join a workshop session"""
        
        # Get session state
        state = await self.redis.hgetall(f"workshop:{session_code}:state")
        
        if not state:
            raise ValueError("Invalid session code")
            
        if state["status"] not in ["preparing", "active"]:
            raise ValueError("Workshop session is not available")
            
        # Add participant
        participants = json.loads(state["participants"])
        participants.append({
            "id": participant_id,
            "name": participant_name,
            "joined_at": datetime.utcnow().isoformat()
        })
        
        await self.redis.hset(
            f"workshop:{session_code}:state",
            "participants",
            json.dumps(participants)
        )
        
        # Notify via WebSocket
        await self.ws_manager.broadcast(
            f"workshop:{session_code}",
            {
                "event": "participant:joined",
                "data": {
                    "participant_id": participant_id,
                    "name": participant_name
                }
            }
        )
        
        return {
            "workshop_id": state["workshop_id"],
            "session_id": state["session_id"],
            "current_activity": json.loads(state["current_activity"]) if state["current_activity"] else None
        }
        
    async def update_energy_level(
        self,
        session_code: str,
        participant_id: str,
        energy_level: int
    ):
        """Update workshop energy level"""
        
        # Store individual report
        await self.redis.zadd(
            f"workshop:{session_code}:energy",
            {participant_id: energy_level}
        )
        
        # Calculate average
        all_levels = await self.redis.zrange(
            f"workshop:{session_code}:energy",
            0, -1,
            withscores=True
        )
        
        if all_levels:
            avg_level = sum(score for _, score in all_levels) / len(all_levels)
            
            # Update state
            await self.redis.hset(
                f"workshop:{session_code}:state",
                "energy_level",
                str(round(avg_level, 1))
            )
            
            # Broadcast update
            await self.ws_manager.broadcast(
                f"workshop:{session_code}",
                {
                    "event": "energy:update",
                    "data": {
                        "overall_level": round(avg_level, 1),
                        "participant_count": len(all_levels)
                    }
                }
            )
            
            # Check if intervention needed
            if avg_level < 4:
                await self._suggest_energy_intervention(session_code, avg_level)
```

### 11.4 Export Service

```python
# services/export.py
from typing import Dict, Any, List
import asyncio
from concurrent.futures import ThreadPoolExecutor

class ExportService:
    def __init__(
        self,
        db_pool: asyncpg.Pool,
        storage_service: StorageService,
        redis_client: aioredis.Redis
    ):
        self.db = db_pool
        self.storage = storage_service
        self.redis = redis_client
        self.executor = ThreadPoolExecutor(max_workers=4)
        
    async def export_content(
        self,
        content_id: str,
        formats: List[str],
        user_id: str
    ) -> str:
        """Export content to multiple formats"""
        
        # Get content
        content = await self._get_content(content_id)
        
        # Create export job
        job_id = str(uuid.uuid4())
        
        # Initialize job status
        await self.redis.hset(
            f"export:job:{job_id}",
            mapping={
                "status": "processing",
                "formats": json.dumps(formats),
                "progress": "0",
                "created_at": datetime.utcnow().isoformat()
            }
        )
        
        # Process exports asynchronously
        asyncio.create_task(
            self._process_exports(job_id, content, formats, user_id)
        )
        
        return job_id
        
    async def _process_exports(
        self,
        job_id: str,
        content: Dict[str, Any],
        formats: List[str],
        user_id: str
    ):
        """Process export jobs"""
        
        try:
            results = []
            total_formats = len(formats)
            
            for i, format_type in enumerate(formats):
                # Update progress
                progress = int((i / total_formats) * 100)
                await self.redis.hset(
                    f"export:job:{job_id}",
                    "progress",
                    str(progress)
                )
                
                # Export based on format
                if format_type == "pptx":
                    result = await self._export_pptx(content)
                elif format_type == "pdf":
                    result = await self._export_pdf(content)
                elif format_type == "html":
                    result = await self._export_html(content)
                elif format_type == "png":
                    result = await self._export_images(content, "png")
                else:
                    raise ValueError(f"Unsupported format: {format_type}")
                    
                results.append({
                    "format": format_type,
                    "url": result["url"],
                    "size": result["size"]
                })
                
            # Update job status
            await self.redis.hset(
                f"export:job:{job_id}",
                mapping={
                    "status": "completed",
                    "progress": "100",
                    "results": json.dumps(results),
                    "completed_at": datetime.utcnow().isoformat()
                }
            )
            
            # Send notification
            await self._notify_export_complete(user_id, job_id)
            
        except Exception as e:
            # Update job status with error
            await self.redis.hset(
                f"export:job:{job_id}",
                mapping={
                    "status": "failed",
                    "error": str(e),
                    "failed_at": datetime.utcnow().isoformat()
                }
            )
            
    async def _export_pptx(self, content: Dict[str, Any]) -> Dict[str, Any]:
        """Export to PowerPoint format"""
        
        from pptx import Presentation
        from pptx.util import Inches, Pt
        
        # Create presentation
        prs = Presentation()
        
        # Apply theme if available
        if "theme" in content:
            # Apply custom theme
            pass
            
        # Add slides
        for slide_data in content["slides"]:
            # Select layout based on archetype
            layout = self._get_slide_layout(prs, slide_data["archetype"])
            slide = prs.slides.add_slide(layout)
            
            # Populate content
            self._populate_slide(slide, slide_data)
            
        # Save to bytes
        output = io.BytesIO()
        prs.save(output)
        output.seek(0)
        
        # Upload to storage
        filename = f"export_{datetime.utcnow().timestamp()}.pptx"
        url = await self.storage.upload_bytes(output.getvalue(), filename)
        
        return {
            "url": url,
            "size": len(output.getvalue())
        }
```

---

## 12. Infrastructure & Deployment

### 12.1 Docker Configuration

```dockerfile
# Frontend Dockerfile
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci

# Copy source
COPY . .

# Build
RUN npm run build

# Production stage
FROM nginx:alpine

# Copy built files
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy nginx config
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

---
# Backend Dockerfile
FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    g++ \
    libpq-dev \
    tesseract-ocr \
    poppler-utils \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy source
COPY . .

# Run migrations
RUN alembic upgrade head

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### 12.2 Kubernetes Deployment

```yaml
# API Deployment
apiVersion: apps/v1
kind: Deployment
metadata:
  name: via-api
  labels:
    app: via-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: via-api
  template:
    metadata:
      labels:
        app: via-api
    spec:
      containers:
      - name: api
        image: via/api:latest
        ports:
        - containerPort: 8000
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: via-secrets
              key: database-url
        - name: REDIS_URL
          valueFrom:
            secretKeyRef:
              name: via-secrets
              key: redis-url
        - name: NEO4J_URL
          valueFrom:
            secretKeyRef:
              name: via-secrets
              key: neo4j-url
        resources:
          requests:
            memory: "512Mi"
            cpu: "500m"
          limits:
            memory: "2Gi"
            cpu: "2000m"
        livenessProbe:
          httpGet:
            path: /api/v1/health/live
            port: 8000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /api/v1/health/ready
            port: 8000
          initialDelaySeconds: 10
          periodSeconds: 5

---
# Agent Worker Deployment
apiVersion: apps/v1
kind: Deployment
metadata:
  name: via-agent-worker
spec:
  replicas: 5
  selector:
    matchLabels:
      app: via-agent-worker
  template:
    metadata:
      labels:
        app: via-agent-worker
    spec:
      containers:
      - name: worker
        image: via/api:latest
        command: ["celery", "-A", "via.tasks", "worker", "--loglevel=info"]
        env:
        - name: CELERY_BROKER_URL
          valueFrom:
            secretKeyRef:
              name: via-secrets
              key: redis-url
        resources:
          requests:
            memory: "1Gi"
            cpu: "1000m"
          limits:
            memory: "4Gi"
            cpu: "2000m"

---
# PostgreSQL StatefulSet
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: postgres
spec:
  serviceName: postgres
  replicas: 1
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
      - name: postgres
        image: postgres:15
        ports:
        - containerPort: 5432
        env:
        - name: POSTGRES_DB
          value: via
        - name: POSTGRES_USER
          valueFrom:
            secretKeyRef:
              name: postgres-secret
              key: username
        - name: POSTGRES_PASSWORD
          valueFrom:
            secretKeyRef:
              name: postgres-secret
              key: password
        volumeMounts:
        - name: postgres-storage
          mountPath: /var/lib/postgresql/data
  volumeClaimTemplates:
  - metadata:
      name: postgres-storage
    spec:
      accessModes: ["ReadWriteOnce"]
      resources:
        requests:
          storage: 100Gi

---
# Neo4j StatefulSet
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: neo4j
spec:
  serviceName: neo4j
  replicas: 3
  selector:
    matchLabels:
      app: neo4j
  template:
    metadata:
      labels:
        app: neo4j
    spec:
      containers:
      - name: neo4j
        image: neo4j:5-enterprise
        ports:
        - containerPort: 7474
        - containerPort: 7687
        env:
        - name: NEO4J_AUTH
          valueFrom:
            secretKeyRef:
              name: neo4j-secret
              key: auth
        - name: NEO4J_dbms_mode
          value: CORE
        - name: NEO4J_causal__clustering_initial__discovery__members
          value: neo4j-0.neo4j:5000,neo4j-1.neo4j:5000,neo4j-2.neo4j:5000
        volumeMounts:
        - name: neo4j-data
          mountPath: /data
  volumeClaimTemplates:
  - metadata:
      name: neo4j-data
    spec:
      accessModes: ["ReadWriteOnce"]
      resources:
        requests:
          storage: 50Gi
```

### 12.3 Monitoring Stack

```yaml
# Prometheus Configuration
apiVersion: v1
kind: ConfigMap
metadata:
  name: prometheus-config
data:
  prometheus.yml: |
    global:
      scrape_interval: 15s
      evaluation_interval: 15s
    
    scrape_configs:
    - job_name: 'via-api'
      kubernetes_sd_configs:
      - role: pod
      relabel_configs:
      - source_labels: [__meta_kubernetes_pod_label_app]
        action: keep
        regex: via-api
      - source_labels: [__meta_kubernetes_pod_name]
        target_label: instance
    
    - job_name: 'node-exporter'
      kubernetes_sd_configs:
      - role: node
      relabel_configs:
      - source_labels: [__address__]
        regex: '(.*):10250'
        replacement: '${1}:9100'
        target_label: __address__
    
    alerting:
      alertmanagers:
      - static_configs:
        - targets: ['alertmanager:9093']
    
    rule_files:
    - '/etc/prometheus/rules/*.yml'

---
# Grafana Dashboard ConfigMap
apiVersion: v1
kind: ConfigMap
metadata:
  name: grafana-dashboards
data:
  via-dashboard.json: |
    {
      "dashboard": {
        "title": "VIA System Dashboard",
        "panels": [
          {
            "title": "API Request Rate",
            "targets": [
              {
                "expr": "rate(http_requests_total[5m])"
              }
            ]
          },
          {
            "title": "Agent Processing Time",
            "targets": [
              {
                "expr": "histogram_quantile(0.95, agent_processing_duration_seconds_bucket)"
              }
            ]
          },
          {
            "title": "LLM API Usage",
            "targets": [
              {
                "expr": "sum by (provider) (rate(llm_api_calls_total[5m]))"
              }
            ]
          },
          {
            "title": "Active Sessions",
            "targets": [
              {
                "expr": "gauge_active_sessions"
              }
            ]
          }
        ]
      }
    }
```

### 12.4 CI/CD Pipeline

```yaml
# .github/workflows/deploy.yml
name: Deploy VIA

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v3
    
    - name: Set up Python
      uses: actions/setup-python@v4
      with:
        python-version: '3.11'
    
    - name: Install dependencies
      run: |
        pip install -r requirements.txt
        pip install -r requirements-test.txt
    
    - name: Run tests
      run: |
        pytest --cov=via --cov-report=xml
    
    - name: Upload coverage
      uses: codecov/codecov-action@v3
      with:
        file: ./coverage.xml
  
  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v3
    
    - name: Set up Docker Buildx
      uses: docker/setup-buildx-action@v2
    
    - name: Login to Registry
      uses: docker/login-action@v2
      with:
        registry: ${{ secrets.REGISTRY_URL }}
        username: ${{ secrets.REGISTRY_USERNAME }}
        password: ${{ secrets.REGISTRY_PASSWORD }}
    
    - name: Build and push API
      uses: docker/build-push-action@v4
      with:
        context: ./backend
        push: true
        tags: |
          ${{ secrets.REGISTRY_URL }}/via/api:latest
          ${{ secrets.REGISTRY_URL }}/via/api:${{ github.sha }}
    
    - name: Build and push Frontend
      uses: docker/build-push-action@v4
      with:
        context: ./frontend
        push: true
        tags: |
          ${{ secrets.REGISTRY_URL }}/via/frontend:latest
          ${{ secrets.REGISTRY_URL }}/via/frontend:${{ github.sha }}
  
  deploy:
    needs: build
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup kubectl
      uses: azure/setup-kubectl@v3
    
    - name: Deploy to Kubernetes
      env:
        KUBE_CONFIG: ${{ secrets.KUBE_CONFIG }}
      run: |
        echo "$KUBE_CONFIG" | base64 -d > kubeconfig
        export KUBECONFIG=kubeconfig
        
        # Update images
        kubectl set image deployment/via-api api=${{ secrets.REGISTRY_URL }}/via/api:${{ github.sha }}
        kubectl set image deployment/via-frontend frontend=${{ secrets.REGISTRY_URL }}/via/frontend:${{ github.sha }}
        
        # Wait for rollout
        kubectl rollout status deployment/via-api
        kubectl rollout status deployment/via-frontend
```

---

## 13. Integration Specifications

### 13.1 LLM Provider Integration

```python
# integrations/llm_providers.py
from abc import ABC, abstractmethod
from typing import Dict, Any, List, Optional

class BaseLLMProvider(ABC):
    """Base class for LLM provider integrations"""
    
    @abstractmethod
    async def complete(
        self,
        messages: List[Dict[str, str]],
        **kwargs
    ) -> Dict[str, Any]:
        pass
        
    @abstractmethod
    async def embed(
        self,
        texts: List[str]
    ) -> List[List[float]]:
        pass
        
    @abstractmethod
    def validate_api_key(self, api_key: str) -> bool:
        pass

class OpenAIProvider(BaseLLMProvider):
    """OpenAI integration"""
    
    def __init__(self):
        self.base_url = "https://api.openai.com/v1"
        
    async def complete(
        self,
        messages: List[Dict[str, str]],
        api_key: str,
        model: str = "gpt-4",
        **kwargs
    ) -> Dict[str, Any]:
        
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json"
        }
        
        data = {
            "model": model,
            "messages": messages,
            "temperature": kwargs.get("temperature", 0.7),
            "max_tokens": kwargs.get("max_tokens", 4096)
        }
        
        async with aiohttp.ClientSession() as session:
            async with session.post(
                f"{self.base_url}/chat/completions",
                headers=headers,
                json=data
            ) as response:
                result = await response.json()
                
                if response.status != 200:
                    raise Exception(f"OpenAI API error: {result}")
                    
                return {
                    "content": result["choices"][0]["message"]["content"],
                    "usage": result["usage"],
                    "model": model
                }
                
    async def embed(
        self,
        texts: List[str],
        api_key: str,
        model: str = "text-embedding-ada-002"
    ) -> List[List[float]]:
        
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json"
        }
        
        data = {
            "model": model,
            "input": texts
        }
        
        async with aiohttp.ClientSession() as session:
            async with session.post(
                f"{self.base_url}/embeddings",
                headers=headers,
                json=data
            ) as response:
                result = await response.json()
                
                return [item["embedding"] for item in result["data"]]

class AnthropicProvider(BaseLLMProvider):
    """Anthropic Claude integration"""
    
    def __init__(self):
        self.base_url = "https://api.anthropic.com/v1"
        
    async def complete(
        self,
        messages: List[Dict[str, str]],
        api_key: str,
        model: str = "claude-3-opus-20240229",
        **kwargs
    ) -> Dict[str, Any]:
        
        headers = {
            "x-api-key": api_key,
            "anthropic-version": "2023-06-01",
            "Content-Type": "application/json"
        }
        
        # Convert messages to Anthropic format
        system_message = next(
            (m["content"] for m in messages if m["role"] == "system"),
            None
        )
        
        other_messages = [
            m for m in messages if m["role"] != "system"
        ]
        
        data = {
            "model": model,
            "messages": other_messages,
            "max_tokens": kwargs.get("max_tokens", 4096),
            "temperature": kwargs.get("temperature", 0.7)
        }
        
        if system_message:
            data["system"] = system_message
            
        async with aiohttp.ClientSession() as session:
            async with session.post(
                f"{self.base_url}/messages",
                headers=headers,
                json=data
            ) as response:
                result = await response.json()
                
                if response.status != 200:
                    raise Exception(f"Anthropic API error: {result}")
                    
                return {
                    "content": result["content"][0]["text"],
                    "usage": {
                        "prompt_tokens": result["usage"]["input_tokens"],
                        "completion_tokens": result["usage"]["output_tokens"],
                        "total_tokens": result["usage"]["input_tokens"] + result["usage"]["output_tokens"]
                    },
                    "model": model
                }

class HuggingFaceProvider(BaseLLMProvider):
    """HuggingFace Inference Endpoints integration"""
    
    def __init__(self):
        self.base_url = "https://api-inference.huggingface.co/models"
        
    async def complete(
        self,
        messages: List[Dict[str, str]],
        api_key: str,
        model: str = "meta-llama/Llama-2-70b-chat-hf",
        **kwargs
    ) -> Dict[str, Any]:
        
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json"
        }
        
        # Format messages for HF
        prompt = self._format_messages(messages, model)
        
        data = {
            "inputs": prompt,
            "parameters": {
                "max_new_tokens": kwargs.get("max_tokens", 1024),
                "temperature": kwargs.get("temperature", 0.7),
                "do_sample": True
            }
        }
        
        async with aiohttp.ClientSession() as session:
            async with session.post(
                f"{self.base_url}/{model}",
                headers=headers,
                json=data
            ) as response:
                result = await response.json()
                
                if response.status != 200:
                    raise Exception(f"HuggingFace API error: {result}")
                    
                # Extract generated text
                generated_text = result[0]["generated_text"]
                
                # Remove prompt from response
                response_text = generated_text.replace(prompt, "").strip()
                
                # Estimate tokens (rough approximation)
                prompt_tokens = len(prompt.split()) * 1.3
                completion_tokens = len(response_text.split()) * 1.3
                
                return {
                    "content": response_text,
                    "usage": {
                        "prompt_tokens": int(prompt_tokens),
                        "completion_tokens": int(completion_tokens),
                        "total_tokens": int(prompt_tokens + completion_tokens)
                    },
                    "model": model
                }
    
    def _format_messages(self, messages: List[Dict[str, str]], model: str) -> str:
        """Format messages for HuggingFace models"""
        
        if "llama" in model.lower():
            # Llama format
            formatted = ""
            for msg in messages:
                if msg["role"] == "system":
                    formatted += f"<<SYS>>\n{msg['content']}\n<</SYS>>\n\n"
                elif msg["role"] == "user":
                    formatted += f"[INST] {msg['content']} [/INST]"
                elif msg["role"] == "assistant":
                    formatted += f" {msg['content']} "
            return formatted
        else:
            # Generic format
            return "\n".join([f"{msg['role']}: {msg['content']}" for msg in messages])

class OllamaProvider(BaseLLMProvider):
    """Local Ollama integration"""
    
    def __init__(self, base_url: str = "http://localhost:11434"):
        self.base_url = base_url
        
    async def complete(
        self,
        messages: List[Dict[str, str]],
        api_key: str = None,  # Not needed for local
        model: str = "llama2",
        **kwargs
    ) -> Dict[str, Any]:
        
        headers = {"Content-Type": "application/json"}
        
        data = {
            "model": model,
            "messages": messages,
            "stream": False,
            "options": {
                "temperature": kwargs.get("temperature", 0.7),
                "num_predict": kwargs.get("max_tokens", 1024)
            }
        }
        
        async with aiohttp.ClientSession() as session:
            async with session.post(
                f"{self.base_url}/api/chat",
                headers=headers,
                json=data
            ) as response:
                result = await response.json()
                
                if response.status != 200:
                    raise Exception(f"Ollama API error: {result}")
                    
                return {
                    "content": result["message"]["content"],
                    "usage": {
                        "prompt_tokens": result.get("prompt_eval_count", 0),
                        "completion_tokens": result.get("eval_count", 0),
                        "total_tokens": result.get("prompt_eval_count", 0) + result.get("eval_count", 0)
                    },
                    "model": model
                }
    
    async def validate_api_key(self, api_key: str) -> bool:
        """No API key needed for local Ollama"""
        return True

# Provider Registry
LLM_PROVIDERS = {
    "openai": OpenAIProvider(),
    "anthropic": AnthropicProvider(),
    "huggingface": HuggingFaceProvider(),
    "ollama": OllamaProvider(),
    "together": TogetherAIProvider(),
    "perplexity": PerplexityProvider(),
    "cohere": CohereProvider()
}