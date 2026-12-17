# sdk-env-schema

Type-safe runtime environment parser with coercion (number/boolean/url/enum), ranges, defaults, aggregated errors, and secret masking. Built with TypeScript for TypeScript SDK primitives, auth, telemetry, and developer tooling, it is zero-runtime-dependency and exercised entirely offline in tests.

## Problem

Ad-hoc `process.env` reads fail late and leak secrets in logs. This schema parser validates eagerly, reports every problem at once, and masks secrets for display.

## Quickstart

1. Install:

```bash
npm install
```

2. Use it:

```ts
import { parseEnv } from './src/index';
const env = parseEnv(schema, process.env);
```

3. Run checks:

```bash
npm run lint && npm test && npm run build
```

## Architecture

Each field declares type/required/default/min/max/choices. Parsing collects all issues into one `EnvConfigError`; `maskSecrets` replaces secret values before logging or stringifying.

## Usage

```ts
import { maskSecrets } from './src/index';
console.log(maskSecrets(schema, env));
```

## License

Apache-2.0. See [LICENSE](LICENSE).
