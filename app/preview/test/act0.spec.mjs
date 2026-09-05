// PREVIEW RUNTIME — Act 0 regression test.
// Verifies the harness reproduces the Act 0 beat sequence, the distance
// pacing gate, Law 4 (collision independent of visibility), and persistence.
// Run:  npm run dev   (in one shell)
//       node app/preview/test/act0.spec.mjs
// The harness has its own entry page. The repository-root index.html belongs
// to the React preview, which is a different surface and is not tested here.
// Requires playwright. This tests the PREVIEW, never the Unreal build.

import { chromium } from 'playwright';
// Use Playwright's own resolved browser. An explicit executablePath only
// applies where PLAYWRIGHT_BROWSERS_PATH points somewhere non-standard.
const EXE = process.env.PW_CHROMIUM || undefined;
const b = await chromium.launch(EXE ? { executablePath: EXE } : {});
const p = await b.newPage({ viewport: { width: 900, height: 600 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });

// This runner USED TO print FAIL and exit 0, so CI could report success while
// assertions were failing. It proved only that Node accepted the command.
let failures = 0;
const ok = (n, c) => { if (!c) failures++; console.log(`  ${c ? 'PASS' : 'FAIL'}  ${n}`); };

await p.goto('http://localhost:3000/app/preview/index.html', { waitUntil: 'networkidle' });
await p.evaluate(() => localStorage.clear());
await p.reload({ waitUntil: 'networkidle' });
await p.waitForFunction(() => window.__sm, { timeout: 10000 });

console.log('\n== LAW 4: collision independent of visibility ==');
const law4 = await p.evaluate(() => {
  const s = window.__sm;
  return { solid: s.solidAt(16.5, 23.5), light: s.lightAt(16.5, 23.5) };
});
ok('wall at (16.5,23.5) is SOLID', law4.solid === true);
ok(`same wall receives ~zero light (${law4.light.toFixed(4)})`, law4.light < 0.02);
console.log('  -> invisible AND solid. Law 4 holds.');

console.log('\n== ACT 0 LOOP ==');
ok('starts at DARKNESS', await p.evaluate(() => window.__sm.beat) === 'DARKNESS');

await p.evaluate(() => { window.__sm.face(20, 6.5); window.__sm.step(120); });
const d = await p.evaluate(() => window.__sm.distance);
ok(`pacing gate fires on DISTANCE (${d.toFixed(1)} m)`, await p.evaluate(() => window.__sm.beat) === 'SWITCH_VISIBLE');

await p.evaluate(() => {
  const s = window.__sm;
  for (let i=0;i<900;i++){
    const pl=s.player, dx=33.0-pl.x, dy=14.5-pl.y;
    if (Math.hypot(dx,dy)<1.2) break;
    s.face(33.0,14.5); s.step(1);
  }
});
const nearSwitch = await p.evaluate(() => { const pl=window.__sm.player; return Math.hypot(33.5-pl.x,14.5-pl.y); });
ok(`reached the switch (${nearSwitch.toFixed(2)} m away)`, nearSwitch < 1.7);

ok('interact returns "switch"', await p.evaluate(() => window.__sm.interact()) === 'switch');
ok('beat -> PRESSED', await p.evaluate(() => window.__sm.beat) === 'PRESSED');
await p.screenshot({ path: '/tmp/t-pressed.png' });

await p.waitForTimeout(1200);
ok('beat -> SILENCE (no immediate reward)', await p.evaluate(() => window.__sm.beat) === 'SILENCE');
await p.waitForTimeout(1800);
ok('beat -> WAKE', await p.evaluate(() => window.__sm.beat) === 'WAKE');
await p.waitForTimeout(4500);
ok('beat -> AMBER_DISTANT', await p.evaluate(() => window.__sm.beat) === 'AMBER_DISTANT');
ok('fixtures woke in sequence', await p.evaluate(() => window.__sm.lights) >= 4);
await p.screenshot({ path: '/tmp/t-wake.png' });

console.log('\n== PERSISTENCE ==');
await p.waitForTimeout(1700);
const before = await p.evaluate(() => window.__sm.beat);
await p.reload({ waitUntil: 'networkidle' });
await p.waitForFunction(() => window.__sm, { timeout: 10000 });
const after = await p.evaluate(() => window.__sm.beat);
ok(`world state survives reload (${before} -> ${after})`, after === before);
ok('lights still on after reload', await p.evaluate(() => window.__sm.lights) >= 4);

// Zero UNEXPECTED console errors. The harness page declares an inline favicon
// precisely so a /favicon.ico 404 is not permanently on this list.
const EXPECTED = [];
const unexpected = errs.filter(e => !EXPECTED.some(x => e.includes(x)));
console.log('\nconsole errors :', unexpected.length ? unexpected : 'none');
if (unexpected.length) { failures += unexpected.length; console.log(`  FAIL  ${unexpected.length} unexpected console error(s)`); }

await b.close();

console.log(failures ? `\nFAILED — ${failures} check(s) did not pass.` : '\nAll checks passed.');
process.exit(failures ? 1 : 0);
