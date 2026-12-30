'use strict';

const { PassThrough } = require('node:stream');
const { getConfig, toInt } = require('../src/config/env');
const { createLogger } = require('../src/config/logger');

describe('config/env', () => {
  test('toInt parses valid positive integers and falls back otherwise', () => {
    expect(toInt('8080', 3000)).toBe(8080);
    expect(toInt('-5', 3000)).toBe(3000);
    expect(toInt('abc', 3000)).toBe(3000);
    expect(toInt(undefined, 3000)).toBe(3000);
  });

  test('getConfig returns sane defaults in development', () => {
    const cfg = getConfig({ NODE_ENV: 'development' });
    expect(cfg.port).toBe(3000);
    expect(cfg.deployEnv).toBe('development');
    expect(cfg.jwtSecret).toContain('dev-only');
    expect(cfg.db.ssl).toBe(false);
    expect(cfg.metricsEnabled).toBe(true);
  });

  test('getConfig respects production env overrides and disables fallback secret', () => {
    const cfg = getConfig({
      NODE_ENV: 'production',
      APP_PORT: '4000',
      DEPLOY_ENV: 'staging',
      DB_SSL: 'true',
      METRICS_ENABLED: 'false',
      SEED_DEMO_DATA: 'false',
    });
    expect(cfg.port).toBe(4000);
    expect(cfg.deployEnv).toBe('staging');
    expect(cfg.jwtSecret).toBe('');
    expect(cfg.db.ssl).toEqual({ rejectUnauthorized: false });
    expect(cfg.metricsEnabled).toBe(false);
    expect(cfg.seed.demoData).toBe(false);
  });
});

describe('config/logger', () => {
  test('emits JSON structured logs honoring log level', () => {
    const lines = [];
    const stream = new PassThrough();
    stream.on('data', (chunk) => lines.push(chunk.toString()));

    const logger = createLogger({ level: 'warn', service: 'svc', env: 'test', stream });
    expect(logger.debug('skip')).toBeNull();
    expect(logger.info('skip')).toBeNull();
    const warnEntry = logger.warn('hello warn', { code: 'W1' });
    const errEntry = logger.error('hello error', { code: 'E1' });

    expect(warnEntry.level).toBe('WARN');
    expect(errEntry.level).toBe('ERROR');
    expect(lines.length).toBe(2);
    const parsed = JSON.parse(lines[0]);
    expect(parsed.service).toBe('svc');
    expect(parsed.message).toBe('hello warn');
    expect(parsed.code).toBe('W1');
  });
});
