import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

// Guard the owner's presentation-only boundary against accidental behavior edits.
const base = process.argv[2] || '898968d2c0e91553685883e812362439ebc04b44';
const original = (file) => execFileSync('git', ['show', `${base}:${file}`], { encoding: 'utf8' }).replaceAll('\r\n', '\n');
const current = (file) => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const cellFiles = ['app/site-app.tsx', 'app/management-center.tsx', 'app/operational-monitors.tsx', 'app/phase2-operations.tsx'];
let labels = 0;
for (const file of cellFiles) {
  const text = current(file);
  labels += [...text.matchAll(/ data-label="[^"]*"/g)].length;
  assert.equal(text.replace(/ data-label="[^"]*"/g, ''), original(file), `${file}: changes outside table presentation labels`);
}
assert.equal(current('app/layout.tsx').replace(/^import "\.\/(?:floor|admin|public)-remodel\.css";\n/gm, ''), original('app/layout.tsx'), 'Layout changed outside CSS imports');
const protectedFiles = ['app/demo-context.tsx', 'app/demo-data.ts', 'app/inventory-engine.ts', 'app/quantity-model.ts', 'app/warehouse-v3.tsx', 'app/monitor-model.ts', 'app/management-model.ts', '.openai/hosting.json', 'package.json', 'package-lock.json'];
for (const file of protectedFiles) assert.equal(current(file), original(file), `${file}: protected machinery changed`);
console.log(`Presentation boundary verified: ${labels} cell labels; 3 CSS imports; ${protectedFiles.length} protected files unchanged.`);
