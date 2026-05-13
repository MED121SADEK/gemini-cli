#!/usr/bin/env node

/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Enhanced Proxy Server for Gemini CLI A2A Server
 * 
 * This proxy extends the basic example proxy with advanced features:
 * - Configurable allowed domains via environment variables
 * - Request logging and metrics
 * - Rate limiting support
 * - Custom authentication hooks
 * - Support for multiple proxy ports
 * - Health check endpoint
 * 
 * Usage:
 *   export GEMINI_SANDBOX_PROXY_COMMAND="node dist/proxy/enhanced-proxy.js"
 *   export PROXY_ALLOWED_DOMAINS="example.com,googleapis.com,api.github.com"
 *   export PROXY_PORT=8877
 *   export PROXY_ENABLE_RATE_LIMIT=true
 *   export PROXY_RATE_LIMIT_REQUESTS=100
 *   export PROXY_RATE_LIMIT_WINDOW_MS=60000
 */

import http from 'node:http';
import net from 'node:net';
import { URL } from 'node:url';
import console from 'node:console';
import { EventEmitter } from 'node:events';

// Configuration from environment variables
const PROXY_PORT = parseInt(process.env['PROXY_PORT'] || '8877', 10);
const ALLOWED_DOMAINS_ENV = process.env['PROXY_ALLOWED_DOMAINS'] || 'example.com,googleapis.com';
const ALLOWED_DOMAINS = ALLOWED_DOMAINS_ENV.split(',').map(d => d.trim()).filter(Boolean);
const ALLOWED_PORTS = (process.env['PROXY_ALLOWED_PORTS'] || '443,80').split(',').map(p => p.trim());
const ENABLE_RATE_LIMIT = process.env['PROXY_ENABLE_RATE_LIMIT'] === 'true';
const RATE_LIMIT_REQUESTS = parseInt(process.env['PROXY_RATE_LIMIT_REQUESTS'] || '100', 10);
const RATE_LIMIT_WINDOW_MS = parseInt(process.env['PROXY_RATE_LIMIT_WINDOW_MS'] || '60000', 10);
const ENABLE_LOGGING = process.env['PROXY_ENABLE_LOGGING'] !== 'false';
const AUTH_TOKEN = process.env['PROXY_AUTH_TOKEN'];

// Metrics and state
interface ProxyMetrics {
  totalRequests: number;
  allowedRequests: number;
  deniedRequests: number;
  activeConnections: number;
  rateLimitedRequests: number;
  startTime: Date;
}

const metrics: ProxyMetrics = {
  totalRequests: 0,
  allowedRequests: 0,
  deniedRequests: 0,
  activeConnections: 0,
  rateLimitedRequests: 0,
  startTime: new Date(),
};

// Rate limiting state
const requestCounts = new Map<string, { count: number; resetTime: number }>();

// Event emitter for proxy events
export const proxyEvents = new EventEmitter();

/**
 * Check if a domain is allowed
 */
export function isDomainAllowed(hostname: string): boolean {
  return ALLOWED_DOMAINS.some(
    (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
  );
}

/**
 * Check if a port is allowed
 */
export function isPortAllowed(port: string): boolean {
  return ALLOWED_PORTS.includes(port);
}

/**
 * Rate limiting check
 */
export function checkRateLimit(clientIp: string): boolean {
  if (!ENABLE_RATE_LIMIT) {
    return true;
  }

  const now = Date.now();
  const clientState = requestCounts.get(clientIp);

  if (!clientState || now > clientState.resetTime) {
    requestCounts.set(clientIp, {
      count: 1,
      resetTime: now + RATE_LIMIT_WINDOW_MS,
    });
    return true;
  }

  if (clientState.count >= RATE_LIMIT_REQUESTS) {
    return false;
  }

  clientState.count++;
  return true;
}

/**
 * Log proxy activity
 */
function log(level: 'info' | 'warn' | 'error', message: string, data?: Record<string, unknown>) {
  if (!ENABLE_LOGGING) {
    return;
  }

  const timestamp = new Date().toISOString();
  const logEntry = {
    timestamp,
    level,
    message,
    ...data,
  };

  if (level === 'error') {
    console.error(`[PROXY] ${JSON.stringify(logEntry)}`);
  } else if (level === 'warn') {
    console.warn(`[PROXY] ${JSON.stringify(logEntry)}`);
  } else {
    console.log(`[PROXY] ${JSON.stringify(logEntry)}`);
  }

  proxyEvents.emit('log', logEntry);
}

/**
 * Get current metrics
 */
export function getProxyMetrics(): ProxyMetrics {
  return { ...metrics };
}

/**
 * Reset metrics (useful for testing)
 */
export function resetMetrics(): void {
  metrics.totalRequests = 0;
  metrics.allowedRequests = 0;
  metrics.deniedRequests = 0;
  metrics.activeConnections = 0;
  metrics.rateLimitedRequests = 0;
  metrics.startTime = new Date();
  requestCounts.clear();
}

// Create HTTP server
const server = http.createServer((req, res) => {
  metrics.totalRequests++;

  // Handle health check endpoint
  if (req.url === '/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'healthy',
      uptime: Date.now() - metrics.startTime.getTime(),
      metrics: getProxyMetrics(),
    }));
    return;
  }

  // Handle metrics endpoint
  if (req.url === '/metrics' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(getProxyMetrics(), null, 2));
    return;
  }

  // Deny all requests other than CONNECT for HTTPS
  log('warn', 'Denying non-CONNECT request', {
    method: req.method,
    url: req.url,
    clientIp: req.socket.remoteAddress,
  });
  
  metrics.deniedRequests++;
  res.writeHead(405, { 'Content-Type': 'text/plain' });
  res.end('Method Not Allowed');
});

server.on('connect', (req, clientSocket, head) => {
  metrics.totalRequests++;
  metrics.activeConnections++;

  const clientIp = req.socket.remoteAddress || 'unknown';
  const { port, hostname } = new URL(`http://${req.url}`);

  log('info', 'CONNECT request received', {
    hostname,
    port,
    clientIp,
  });

  proxyEvents.emit('connect', { hostname, port, clientIp });

  // Check authentication if token is configured
  if (AUTH_TOKEN) {
    const authHeader = req.headers['proxy-authorization'];
    if (!authHeader || authHeader !== `Bearer ${AUTH_TOKEN}`) {
      log('warn', 'Authentication failed', { hostname, port, clientIp });
      metrics.deniedRequests++;
      metrics.activeConnections--;
      clientSocket.end('HTTP/1.1 407 Proxy Authentication Required\r\n\r\n');
      return;
    }
  }

  // Check rate limit
  if (!checkRateLimit(clientIp)) {
    log('warn', 'Rate limit exceeded', { hostname, port, clientIp });
    metrics.rateLimitedRequests++;
    metrics.deniedRequests++;
    metrics.activeConnections--;
    clientSocket.end('HTTP/1.1 429 Too Many Requests\r\n\r\n');
    return;
  }

  // Validate domain and port
  if (isDomainAllowed(hostname) && isPortAllowed(port)) {
    log('info', 'Allowing connection', { hostname, port, clientIp });
    metrics.allowedRequests++;

    // Establish TCP connection to destination
    const serverSocket = net.connect(port, hostname, () => {
      clientSocket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
      serverSocket.write(head);
      
      // Create tunnel between client and destination
      serverSocket.pipe(clientSocket);
      clientSocket.pipe(serverSocket);

      proxyEvents.emit('connection-established', { hostname, port, clientIp });
    });

    serverSocket.on('error', (err) => {
      log('error', 'Error connecting to destination', {
        hostname,
        port,
        clientIp,
        error: err.message,
      });
      metrics.activeConnections--;
      clientSocket.end('HTTP/1.1 502 Bad Gateway\r\n\r\n');
      proxyEvents.emit('connection-error', { hostname, port, clientIp, error: err.message });
    });

    serverSocket.on('close', () => {
      metrics.activeConnections--;
      proxyEvents.emit('connection-closed', { hostname, port, clientIp });
    });
  } else {
    log('warn', 'Denying connection', {
      hostname,
      port,
      clientIp,
      reason: !isDomainAllowed(hostname) ? 'domain not allowed' : 'port not allowed',
    });
    metrics.deniedRequests++;
    metrics.activeConnections--;
    clientSocket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
    proxyEvents.emit('connection-denied', { hostname, port, clientIp });
  }

  clientSocket.on('error', (err) => {
    log('warn', 'Client socket error', {
      hostname,
      port,
      clientIp,
      error: err.message,
    });
    metrics.activeConnections--;
    proxyEvents.emit('client-error', { hostname, port, clientIp, error: err.message });
  });
});

// Handle server errors
server.on('error', (err) => {
  log('error', 'Server error', { error: err.message });
  proxyEvents.emit('server-error', err);
});

// Start server
export function startProxy(port: number = PROXY_PORT): Promise<http.Server> {
  return new Promise((resolve, reject) => {
    server.listen(port, () => {
      const address = server.address();
      const actualPort = typeof address === 'string' ? address : address?.port;
      
      log('info', 'Proxy started', {
        port: actualPort,
        allowedDomains: ALLOWED_DOMAINS,
        allowedPorts: ALLOWED_PORTS,
        rateLimitEnabled: ENABLE_RATE_LIMIT,
        rateLimitRequests: RATE_LIMIT_REQUESTS,
        rateLimitWindowMs: RATE_LIMIT_WINDOW_MS,
      });

      console.log(`[PROXY] Enhanced Proxy listening on port ${actualPort}`);
      console.log(`[PROXY] Allowed domains: ${ALLOWED_DOMAINS.join(', ')}`);
      console.log(`[PROXY] Allowed ports: ${ALLOWED_PORTS.join(', ')}`);
      console.log(`[PROXY] Health check: http://localhost:${actualPort}/health`);
      console.log(`[PROXY] Metrics: http://localhost:${actualPort}/metrics`);
      
      resolve(server);
    });

    server.on('error', reject);
  });
}

// Export for programmatic use
export { server };

// Run as standalone if main module
const isMainModule = process.argv[1]?.endsWith('enhanced-proxy.js') || 
                     process.argv[1]?.endsWith('enhanced-proxy.ts');

if (isMainModule) {
  startProxy().catch((error) => {
    console.error('[PROXY] Failed to start:', error);
    process.exit(1);
  });

  // Handle graceful shutdown
  process.on('SIGINT', () => {
    log('info', 'Shutting down proxy...');
    server.close(() => {
      console.log('[PROXY] Proxy stopped');
      process.exit(0);
    });
  });

  process.on('SIGTERM', () => {
    log('info', 'Received SIGTERM, shutting down...');
    server.close(() => {
      console.log('[PROXY] Proxy stopped');
      process.exit(0);
    });
  });
}
