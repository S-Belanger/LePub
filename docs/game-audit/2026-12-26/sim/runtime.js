// Headless harness for the 2026-12-26 design audit.
// Boots the real game in a Node vm context with a seeded Math.random, by reusing the
// runtime setup at the top of tests/smoke.js (everything before its first assert helper).
// Nothing here is loaded by the game.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = process.env.LEPUB_ROOT || path.resolve(__dirname, '../../../..');
const smoke = fs.readFileSync(path.join(ROOT, 'tests/smoke.js'), 'utf8');
const cut = smoke.indexOf('\nfunction assert(');
if (cut < 0) throw new Error('tests/smoke.js layout changed: cannot find the end of createRuntime()');
const src = smoke.slice(0, cut)
  .replace("const ROOT = path.resolve(__dirname, '..');", '')
  .replace(/^const (fs|path|vm) = require.*$/gm, '')
  .replace('    Math,\n', '    Math: SEEDED_MATH,\n')
  .replace('console,', 'console: QUIET_CONSOLE,');
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function boot(seed) {
  const SEEDED_MATH = Object.create(null);
  for (const k of Object.getOwnPropertyNames(Math)) SEEDED_MATH[k] = Math[k];
  SEEDED_MATH.random = mulberry32(seed);
  const QUIET_CONSOLE = { log() {}, warn() {}, error: console.error, info() {} };
  const fn = new Function('fs', 'path', 'vm', 'ROOT', 'SEEDED_MATH', 'QUIET_CONSOLE', src + '\nreturn createRuntime();');
  const rt = fn(fs, path, vm, ROOT, SEEDED_MATH, QUIET_CONSOLE);
  rt.run = (code) => vm.runInContext(code, rt.context);
  return rt;
}
module.exports = { boot };
