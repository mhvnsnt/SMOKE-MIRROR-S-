// The Unreal cluster export must be the browser's cluster, node for node.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { exportCluster } from '../tools/look/export_cluster.mjs';

const onDisk = JSON.parse(fs.readFileSync(new URL('../data/generated/chrome-cluster-ue.json', import.meta.url), 'utf8'));

test('the committed Unreal cluster export matches the grammar today (no drift)', () => {
  assert.deepEqual(onDisk, JSON.parse(JSON.stringify(exportCluster())), 'run node tools/look/export_cluster.mjs');
});

test('every exported node is a proper rotation with positive size', () => {
  for (const n of onDisk.nodes) {
    const f = new THREE.Vector3(...n.forward), r = new THREE.Vector3(...n.right), u = new THREE.Vector3(...n.up);
    for (const v of [f, r, u]) assert.ok(Math.abs(v.length() - 1) < 1e-3);
    assert.ok(Math.abs(f.dot(r)) < 1e-3 && Math.abs(f.dot(u)) < 1e-3 && Math.abs(r.dot(u)) < 1e-3);
    // An unrotated UE actor has Forward (1,0,0), Right (0,1,0), Up (0,0,1), so
    // Forward x Right = Up. A node failing this would spawn mirrored.
    assert.ok(f.clone().cross(r).dot(u) > 0.999, `${n.role} axes are mirrored`);
    for (const s of n.scale) assert.ok(s > 0);
  }
});

test('the Unreal boxes cover the same space as the browser cluster', () => {
  // Rebuild each UE box's corners, map back to three, and compare the overall
  // bounds with the cluster's collision box in src/look/walkable.js terms.
  const back = ([X, Y, Z]) => new THREE.Vector3(Y / 100, Z / 100, -X / 100);
  const box = new THREE.Box3();
  for (const n of onDisk.nodes) {
    const c = new THREE.Vector3(...n.location_cm);
    const ax = [n.forward, n.right, n.up].map((a, i) => new THREE.Vector3(...a).multiplyScalar(n.scale[i] * 50));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1])
      box.expandByPoint(back(c.clone().addScaledVector(ax[0], sx).addScaledVector(ax[1], sy).addScaledVector(ax[2], sz).toArray()));
  }
  const p = onDisk.placement.position;
  assert.ok(box.min.z > p[2] - 3 && box.max.z < p[2] + 3, 'cluster stays at its placement depth');
  assert.ok(box.max.y < 10 && box.min.y > -1, 'cluster stays under the 10 m ceiling');
  assert.ok(box.max.y - box.min.y > 3, 'cluster still stands tall');
});
