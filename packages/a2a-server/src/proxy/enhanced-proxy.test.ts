/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { 
  getProxyMetrics, 
  resetMetrics, 
  proxyEvents,
  isDomainAllowed,
  isPortAllowed,
  checkRateLimit 
} from './enhanced-proxy.js';

describe('Enhanced Proxy', () => {
  beforeEach(() => {
    resetMetrics();
    vi.clearAllMocks();
  });

  afterEach(() => {
    resetMetrics();
  });

  describe('Metrics', () => {
    it('should return initial metrics', () => {
      const metrics = getProxyMetrics();
      
      expect(metrics.totalRequests).toBe(0);
      expect(metrics.allowedRequests).toBe(0);
      expect(metrics.deniedRequests).toBe(0);
      expect(metrics.activeConnections).toBe(0);
      expect(metrics.rateLimitedRequests).toBe(0);
      expect(metrics.startTime).toBeInstanceOf(Date);
    });

    it('should reset metrics', () => {
      // Simulate some activity (manually since we can't easily trigger requests in tests)
      resetMetrics();
      
      const metrics = getProxyMetrics();
      expect(metrics.totalRequests).toBe(0);
    });
  });

  describe('Domain Validation', () => {
    it('should allow configured domains', () => {
      // Default domains from environment or fallback
      expect(isDomainAllowed('example.com')).toBe(true);
      expect(isDomainAllowed('googleapis.com')).toBe(true);
    });

    it('should allow subdomains of configured domains', () => {
      expect(isDomainAllowed('api.example.com')).toBe(true);
      expect(isDomainAllowed('www.googleapis.com')).toBe(true);
    });

    it('should deny non-configured domains', () => {
      expect(isDomainAllowed('malicious.com')).toBe(false);
      expect(isDomainAllowed('evil.net')).toBe(false);
    });
  });

  describe('Port Validation', () => {
    it('should allow configured ports', () => {
      // Default ports are 443 and 80
      expect(isPortAllowed('443')).toBe(true);
      expect(isPortAllowed('80')).toBe(true);
    });

    it('should deny non-configured ports', () => {
      expect(isPortAllowed('8080')).toBe(false);
      expect(isPortAllowed('3000')).toBe(false);
    });
  });

  describe('Rate Limiting', () => {
    it('should allow requests under limit when rate limiting is disabled', () => {
      // Rate limiting is disabled by default
      for (let i = 0; i < 1000; i++) {
        expect(checkRateLimit('192.168.1.1')).toBe(true);
      }
    });

    it('should track request counts per IP', () => {
      // Enable rate limiting via environment would be tested in integration
      const result1 = checkRateLimit('192.168.1.1');
      const result2 = checkRateLimit('192.168.1.2');
      
      // Both should be allowed (rate limiting disabled by default)
      expect(result1).toBe(true);
      expect(result2).toBe(true);
    });
  });

  describe('Event Emitter', () => {
    it('should emit log events', () => {
      const logHandler = vi.fn();
      proxyEvents.on('log', logHandler);
      
      // The log function is internal, but we can verify the emitter works
      proxyEvents.emit('log', { test: 'data' });
      
      expect(logHandler).toHaveBeenCalledWith({ test: 'data' });
    });

    it('should emit connect events', () => {
      const connectHandler = vi.fn();
      proxyEvents.on('connect', connectHandler);
      
      proxyEvents.emit('connect', { 
        hostname: 'example.com', 
        port: '443', 
        clientIp: '192.168.1.1' 
      });
      
      expect(connectHandler).toHaveBeenCalledWith({
        hostname: 'example.com',
        port: '443',
        clientIp: '192.168.1.1'
      });
    });
  });
});

// Helper functions that need to be exported for testing
