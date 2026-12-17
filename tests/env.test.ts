import { describe, expect, it } from 'vitest';
import { EnvConfigError, maskSecrets, parseEnv } from '../src/index';

const SCHEMA = {
  PORT: { type: 'number', default: 3000, min: 1, max: 65535 },
  DEBUG: { type: 'boolean', default: false },
  API_URL: { type: 'url', required: true },
  API_KEY: { type: 'string', required: true, secret: true },
  MODE: { type: 'enum', choices: ['dev', 'prod'], default: 'dev' },
} as const;

describe('parseEnv', () => {
  it('coerces values and applies defaults', () => {
    const env = parseEnv(SCHEMA, { API_URL: 'https://api.example.test', API_KEY: 'k', PORT: '8080', DEBUG: 'yes' });
    expect(env.PORT).toBe(8080);
    expect(env.DEBUG).toBe(true);
    expect(env.MODE).toBe('dev');
  });

  it('collects all issues before throwing', () => {
    let caught: unknown;
    try { parseEnv(SCHEMA, { PORT: '70000' }); } catch (e) { caught = e; }
    expect(caught).toBeInstanceOf(EnvConfigError);
    const issues = (caught as EnvConfigError).issues;
    expect(issues.some((i) => i.includes('API_URL'))).toBe(true);
    expect(issues.some((i) => i.includes('PORT'))).toBe(true);
  });

  it('masks secrets for display', () => {
    const env = parseEnv(SCHEMA, { API_URL: 'https://x.test', API_KEY: 'supersecret' });
    expect(maskSecrets(SCHEMA, env).API_KEY).toBe('********');
  });
});
