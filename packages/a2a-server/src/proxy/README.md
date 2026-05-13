# Enhanced Proxy Server

An advanced, configurable proxy server for Gemini CLI sandbox environments with production-ready features.

## Features

- **Configurable Domain Whitelist**: Control which domains can be accessed via environment variables
- **Port Filtering**: Restrict access to specific ports (default: 443, 80)
- **Rate Limiting**: Per-IP rate limiting with configurable limits and windows
- **Authentication Support**: Optional Bearer token authentication
- **Real-time Metrics**: Track requests, connections, and denials
- **Health Check Endpoint**: Monitor proxy status
- **Event Emitter**: Hook into proxy events for logging and monitoring
- **JSON Logging**: Structured logs for easy parsing and analysis

## Installation

The proxy is built into the `@google/gemini-cli-a2a-server` package. Build the package first:

```bash
cd packages/a2a-server
npm run build
```

## Usage

### Basic Usage

Set the `GEMINI_SANDBOX_PROXY_COMMAND` environment variable:

```bash
export GEMINI_SANDBOX_PROXY_COMMAND="node dist/proxy/enhanced-proxy.js"
gemini
```

### Configuration

All configuration is done via environment variables:

```bash
# Proxy port (default: 8877)
export PROXY_PORT=8877

# Comma-separated list of allowed domains (default: example.com,googleapis.com)
export PROXY_ALLOWED_DOMAINS="example.com,googleapis.com,api.github.com"

# Comma-separated list of allowed ports (default: 443,80)
export PROXY_ALLOWED_PORTS="443,80,8080"

# Enable rate limiting (default: false)
export PROXY_ENABLE_RATE_LIMIT=true

# Rate limit: max requests per window (default: 100)
export PROXY_RATE_LIMIT_REQUESTS=100

# Rate limit: window in milliseconds (default: 60000)
export PROXY_RATE_LIMIT_WINDOW_MS=60000

# Enable/disable JSON logging (default: true)
export PROXY_ENABLE_LOGGING=true

# Optional authentication token
export PROXY_AUTH_TOKEN="your-secret-token"
```

### With Docker Sandbox

When using the Docker sandbox, the proxy runs in a separate container:

```bash
export GEMINI_SANDBOX=docker
export GEMINI_SANDBOX_PROXY_COMMAND="node dist/proxy/enhanced-proxy.js"
export PROXY_ALLOWED_DOMAINS="example.com,googleapis.com"
gemini
```

## API Endpoints

### Health Check

```bash
curl http://localhost:8877/health
```

Response:
```json
{
  "status": "healthy",
  "uptime": 1234567,
  "metrics": {
    "totalRequests": 100,
    "allowedRequests": 95,
    "deniedRequests": 5,
    "activeConnections": 2,
    "rateLimitedRequests": 0,
    "startTime": "2025-01-01T00:00:00.000Z"
  }
}
```

### Metrics

```bash
curl http://localhost:8877/metrics
```

Returns detailed metrics in JSON format.

## Programmatic Usage

You can also use the proxy programmatically in your applications:

```typescript
import { startProxy, getProxyMetrics, proxyEvents } from './enhanced-proxy.js';

// Start the proxy
const server = await startProxy(8877);

// Listen for events
proxyEvents.on('connect', ({ hostname, port, clientIp }) => {
  console.log(`Connection attempt: ${hostname}:${port} from ${clientIp}`);
});

proxyEvents.on('connection-denied', ({ hostname, port, clientIp, reason }) => {
  console.warn(`Connection denied: ${hostname}:${port} - ${reason}`);
});

proxyEvents.on('log', (logEntry) => {
  // Send to your logging service
  myLoggingService.send(logEntry);
});

// Get metrics at any time
const metrics = getProxyMetrics();
console.log('Current metrics:', metrics);

// Graceful shutdown
process.on('SIGINT', () => {
  server.close(() => process.exit(0));
});
```

## Security Considerations

1. **Domain Whitelisting**: Always configure `PROXY_ALLOWED_DOMAINS` to restrict access to only necessary domains
2. **Authentication**: Use `PROXY_AUTH_TOKEN` in production environments
3. **Rate Limiting**: Enable rate limiting to prevent abuse
4. **Network Isolation**: When using Docker, the proxy runs in a separate network namespace

## Comparison with Basic Proxy

| Feature | Basic Proxy | Enhanced Proxy |
|---------|-------------|----------------|
| Domain filtering | ✅ | ✅ |
| Port filtering | ❌ | ✅ |
| Rate limiting | ❌ | ✅ |
| Authentication | ❌ | ✅ |
| Metrics endpoint | ❌ | ✅ |
| Health check | ❌ | ✅ |
| Event emitter | ❌ | ✅ |
| JSON logging | ❌ | ✅ |
| Configurable via env | ❌ | ✅ |

## Testing

Run the test suite:

```bash
npm test -- enhanced-proxy.test.ts
```

## Troubleshooting

### Proxy won't start

Check that port 8877 (or your configured port) is not already in use:

```bash
lsof -i :8877
```

### Connections being denied

Verify the domain is in your allowed list:

```bash
echo $PROXY_ALLOWED_DOMAINS
```

Check the proxy logs for denial reasons.

### Rate limiting too aggressive

Increase the rate limit or window:

```bash
export PROXY_RATE_LIMIT_REQUESTS=200
export PROXY_RATE_LIMIT_WINDOW_MS=120000
```

## License

Apache 2.0 - See LICENSE file for details.
