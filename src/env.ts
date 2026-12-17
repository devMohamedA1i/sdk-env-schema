export type EnvValue = string | number | boolean;

export interface FieldSpec {
  type: 'string' | 'number' | 'boolean' | 'url' | 'enum';
  required?: boolean;
  default?: EnvValue;
  secret?: boolean;
  choices?: string[];
  min?: number;
  max?: number;
}

export type EnvSchema = Record<string, FieldSpec>;
export type ParsedEnv<S extends EnvSchema> = {
  [K in keyof S]: S[K]['type'] extends 'number' ? number : S[K]['type'] extends 'boolean' ? boolean : string;
};

export class EnvConfigError extends Error {
  constructor(public issues: string[]) {
    super(`invalid environment configuration: ${issues.join('; ')}`);
    this.name = 'EnvConfigError';
  }
}

function coerce(name: string, spec: FieldSpec, raw: string, issues: string[]): EnvValue | undefined {
  switch (spec.type) {
    case 'number': {
      const n = Number(raw);
      if (Number.isNaN(n)) { issues.push(`${name} must be a number`); return undefined; }
      if (spec.min !== undefined && n < spec.min) { issues.push(`${name} must be >= ${spec.min}`); return undefined; }
      if (spec.max !== undefined && n > spec.max) { issues.push(`${name} must be <= ${spec.max}`); return undefined; }
      return n;
    }
    case 'boolean': {
      if (['true', '1', 'yes'].includes(raw.toLowerCase())) return true;
      if (['false', '0', 'no'].includes(raw.toLowerCase())) return false;
      issues.push(`${name} must be a boolean`);
      return undefined;
    }
    case 'url': {
      try { new URL(raw); return raw; } catch { issues.push(`${name} must be a valid URL`); return undefined; }
    }
    case 'enum': {
      if (spec.choices && !spec.choices.includes(raw)) {
        issues.push(`${name} must be one of ${spec.choices.join(', ')}`);
        return undefined;
      }
      return raw;
    }
    default:
      return raw;
  }
}

export function parseEnv<S extends EnvSchema>(schema: S, source: Record<string, string | undefined>): ParsedEnv<S> {
  const issues: string[] = [];
  const out: Record<string, EnvValue> = {};
  for (const [name, spec] of Object.entries(schema)) {
    const raw = source[name];
    if (raw === undefined || raw === '') {
      if (spec.default !== undefined) {
        out[name] = spec.default;
      } else if (spec.required) {
        issues.push(`${name} is required`);
      } else {
        out[name] = '';
      }
      continue;
    }
    const value = coerce(name, spec, raw, issues);
    if (value !== undefined) out[name] = value;
  }
  if (issues.length > 0) throw new EnvConfigError(issues);
  return out as ParsedEnv<S>;
}

export function maskSecrets<S extends EnvSchema>(schema: S, values: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...values };
  for (const [name, spec] of Object.entries(schema)) {
    if (spec.secret && name in out) out[name] = '********';
  }
  return out;
}

export function stringifyEnv<S extends EnvSchema>(schema: S, values: Record<string, unknown>): string {
  const masked = maskSecrets(schema, values);
  return Object.entries(masked).map(([k, v]) => `${k}=${String(v)}`).join('\n');
}
