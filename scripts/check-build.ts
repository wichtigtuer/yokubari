#!/usr/bin/env node

// Build-hygiene gate (Presentation T14): the production bundle must not ship the test API
// (window.__pcTestApi, attached in test mode only) nor the PlayCanvas Inspector (dev-server only,
// See vite.config.ts). Runs `pnpm run build`, then scans the emitted JS.

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const DIST_ASSETS = path.join(process.cwd(), 'dist', 'assets');

// Strings that would prove a dev-only module leaked into the production bundle
const FORBIDDEN: readonly { marker: string; module: string }[] = [
    { marker: '__pcTestApi', module: 'src/test-api.ts' },
    { marker: 'attachTestApi', module: 'src/test-api.ts' },
    { marker: 'stepFrames', module: 'src/test-api.ts' },
    { marker: '@playcanvas/inspector', module: 'src/inspector.ts' }
];

const build = spawnSync('pnpm', ['run', 'build'], { env: process.env, stdio: 'inherit' });
if (build.status !== 0) {
    process.exit(build.status ?? 1);
}

const bundles = readdirSync(DIST_ASSETS)
    .filter((file) => file.endsWith('.js'))
    .map((file) => readFileSync(path.join(DIST_ASSETS, file), 'utf8'));

const leaks = FORBIDDEN.filter(({ marker }) => bundles.some((bundle) => bundle.includes(marker)));
if (leaks.length > 0) {
    for (const leak of leaks) {
        console.error(`✗ production bundle contains "${leak.marker}" from ${leak.module}`);
    }
    process.exit(1);
}

console.log('✓ build hygiene: no test API, no Inspector in the production bundle');
