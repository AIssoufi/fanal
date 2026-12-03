// Generates src/generated/tokens.ts from docs/design-system/tokens.json.
// Run with `pnpm --filter @fanal/tokens generate`; the apps run it before their build.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { GENERATED_MODULE_URL, TOKENS_SOURCE_URL } from './lib/constants.ts';
import { buildThemeValues, renderTokensModule } from './lib/tokens.ts';

const source: unknown = JSON.parse(readFileSync(TOKENS_SOURCE_URL, 'utf8'));

writeFileSync(GENERATED_MODULE_URL, renderTokensModule(buildThemeValues(source)));

console.log(`Design tokens written to ${fileURLToPath(GENERATED_MODULE_URL)}`);
