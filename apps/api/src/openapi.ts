/**
 * Writes apps/api/openapi.json without starting the HTTP server.
 * Run with `pnpm openapi`. The web app's typed client is generated from this file (T08),
 * and CI checks it is up to date.
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import { buildOpenApiDocument } from './swagger.js';

const app = await NestFactory.create(AppModule, { logger: false });
configureApp(app);
const document = buildOpenApiDocument(app);
const target = resolve(import.meta.dirname, '..', 'openapi.json');
writeFileSync(target, `${JSON.stringify(document, null, 2)}\n`);
await app.close();
// eslint-disable-next-line no-console -- CLI script output
console.log(`Wrote ${target}`);
