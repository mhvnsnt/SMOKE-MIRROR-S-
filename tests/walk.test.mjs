// Every room of the promo-look build can be walked into from the spawn point,
// and the walls hold. Pure geometry: runs in CI with no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { walkable, ROOMS, roomAt, SOLIDS } from '../src/look/walkable.js';

const SPAWN = [0, 2];
const STEP = 0.25;

function reachable() {
  const key = (i, k) => i + ',' + k;
  const seen = new Set([key(0, 8)]);
  const q = [[0, 8]];
  while (q.length) {
    const [i, k] = q.pop();
    for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di, nk = k + dk, kk = key(ni, nk);
      if (seen.has(kk)) continue;
      if (!walkable(ni * STEP, nk * STEP)) continue;
      seen.add(kk); q.push([ni, nk]);
    }
  }
  return seen;
}

test('spawn is walkable', () => assert.ok(walkable(...SPAWN)));

test('every room is reachable on foot from the spawn', () => {
  const seen = reachable();
  const rooms = new Set();
  for (const s of seen) { const [i, k] = s.split(',').map(Number); const r = roomAt(i * STEP, k * STEP); if (r) rooms.add(r); }
  const missing = ROOMS.map((r) => r.name).filter((n) => !rooms.has(n));
  assert.deepEqual(missing, [], 'rooms you can see but not reach: ' + missing.join(', '));
});

test('the walls hold', () => {
  const insideWalls = [
    [6.1, -20, 'corridor wall'], [-6.1, -36, 'corridor wall'],
    [9.5, -50, 'rings hall wall'], [7.8, -40.2, 'rings hall end piece'],
    [6.2, -66, 'lattice post row'], [6.3, -84, 'threshold wall'],
    [-4.6, -94.5, 'door wall'], [0, -97.5, 'behind the burn'],
    [0, -8, 'chrome cluster'], [15, 0, 'chamber wall'], [0, -100, 'past the end'],
  ];
  for (const [x, z, what] of insideWalls) assert.equal(walkable(x, z), false, `${what} at (${x}, ${z}) is walkable`);
});

test('a straight walk down the middle reaches the burning door', () => {
  for (let z = 2; z >= -96.4; z -= 0.1) {
    if (z < -4.2 && z > -11.4) continue; // the cluster stands in the middle; walk round it
    assert.ok(walkable(0, z), `blocked at z=${z.toFixed(1)}`);
  }
  for (let z = -3; z >= -12.5; z -= 0.1) assert.ok(walkable(-4.2, z), `cannot pass the cluster at z=${z.toFixed(1)}`);
});

// The cluster's collision box has to cover the chrome as it is placed in the
// look spec, or the camera walks into the sculpture.
test('the cluster collision box covers the placed cluster', async () => {
  const fs = await import('node:fs');
  const THREE = await import('three');
  const S = await import('../src/substrate/index.js');
  const j = (p) => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
  S.loadSubstrate({ palette: j('data/palette.json'), paletteDerived: j('data/palette-derived.json'), materialModel: j('data/substrate/material-model.json') });
  const d = j('data/substrate/shape-language.json').derivations.entries.find((e) => e.id === 'chrome_cluster');
  const out = S.deriveAccepted(d, d.gates || {}, {});
  const { position: off, scale: sc } = j('data/look-spec.json').shapes.cluster_placement;
  const bb = new THREE.Box3();
  for (const n of out.nodes) {
    if (n.kernel !== 'box' && n.kernel !== 'cylinder') continue;
    const s = n.kernel === 'box' ? n.size : [n.size.r * 2, n.size.h, n.size.r * 2];
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...n.transform.position),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...n.transform.rotation)), new THREE.Vector3(...(n.transform.scale || [1, 1, 1])));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      bb.expandByPoint(new THREE.Vector3(sx * s[0] / 2, sy * s[1] / 2, sz * s[2] / 2).applyMatrix4(m).multiplyScalar(sc).add(new THREE.Vector3(...off)));
    }
  }
  const box = SOLIDS.find((s) => s.name === 'chrome cluster');
  assert.ok(box.x[0] <= bb.min.x && box.x[1] >= bb.max.x, `x ${bb.min.x.toFixed(2)}..${bb.max.x.toFixed(2)} not inside ${box.x}`);
  assert.ok(box.z[0] <= bb.min.z && box.z[1] >= bb.max.z, `z ${bb.min.z.toFixed(2)}..${bb.max.z.toFixed(2)} not inside ${box.z}`);
});
