import express from 'express';
import httpProxy from 'http-proxy';
import morgan from 'morgan';

// Read target URLs from environment variables with sensible defaults
const targets = {
  auth: process.env.AUTH_URL || 'http://localhost:4001',
  project: process.env.PROJECT_URL || 'http://localhost:4002',
  ingestion: process.env.INGESTION_URL || 'http://localhost:4003',
  analysis: process.env.ANALYSIS_URL || 'http://localhost:4004',
  knowledge: process.env.KNOWLEDGE_URL || 'http://localhost:4005',
  generation: process.env.GENERATION_URL || 'http://localhost:4006',
  visual: process.env.VISUAL_URL || 'http://localhost:4007',
  qa: process.env.QA_URL || 'http://localhost:4008',
  export: process.env.EXPORT_URL || 'http://localhost:4009',
  workshop: process.env.WORKSHOP_URL || 'http://localhost:4010',
  graph: process.env.GRAPH_URL || 'http://localhost:4011'
};

const app = express();
app.use(morgan('dev'));

// Helper to proxy a request to a given target
function createServiceProxy(target: string) {
  const proxy = httpProxy.createProxyServer({ target, changeOrigin: true });
  proxy.on('error', (err, req, res) => {
    console.error('Proxy error:', err.message);
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json' });
    }
    res.end(JSON.stringify({ error: 'bad gateway' }));
  });
  return proxy;
}

const proxies = {
  auth: createServiceProxy(targets.auth),
  project: createServiceProxy(targets.project),
  ingestion: createServiceProxy(targets.ingestion),
  analysis: createServiceProxy(targets.analysis),
  knowledge: createServiceProxy(targets.knowledge),
  generation: createServiceProxy(targets.generation),
  visual: createServiceProxy(targets.visual),
  qa: createServiceProxy(targets.qa),
  export: createServiceProxy(targets.export),
  workshop: createServiceProxy(targets.workshop),
  graph: createServiceProxy(targets.graph)
};

// Route mapping
interface RouteMap {
  prefix: string;
  proxyKey: keyof typeof proxies;
}

const routes: RouteMap[] = [
  { prefix: '/api/v1/auth', proxyKey: 'auth' },
  { prefix: '/api/v1/projects', proxyKey: 'project' },
  { prefix: '/api/v1/slides', proxyKey: 'project' },
  { prefix: '/api/v1/blocks', proxyKey: 'project' },
  { prefix: '/api/v1/ingest', proxyKey: 'ingestion' },
  { prefix: '/api/v1/analysis', proxyKey: 'analysis' },
  { prefix: '/api/v1/knowledge', proxyKey: 'knowledge' },
  { prefix: '/api/v1/generate', proxyKey: 'generation' },
  { prefix: '/api/v1/library', proxyKey: 'visual' },
  { prefix: '/api/v1/themes', proxyKey: 'visual' },
  { prefix: '/api/v1/brand-kits', proxyKey: 'visual' },
  { prefix: '/api/v1/qa', proxyKey: 'qa' },
  { prefix: '/api/v1/export', proxyKey: 'export' },
  { prefix: '/api/v1/workshops', proxyKey: 'workshop' },
  { prefix: '/api/v1/graph', proxyKey: 'graph' }
];

// Register proxies
routes.forEach(({ prefix, proxyKey }) => {
  app.use(prefix, (req, res) => {
    // Remove the /api/v1 prefix before forwarding
    req.url = req.originalUrl.replace(/^\/api\/v1/, '');
    proxies[proxyKey].web(req, res);
  });
});

// Health endpoint for the gateway
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

const port = parseInt(process.env.PORT || '4000', 10);
app.listen(port, () => {
  console.log(`Gateway listening on port ${port}`);
});
