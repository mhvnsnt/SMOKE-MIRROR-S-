// WHERE THE PLAYER CAN STAND. Analytic, not derived from what is drawn
// (README: collision never derives from visibility). Every room built in
// src/look/Sets.jsx is listed here with the same numbers, so a room you can
// see down the corridor is a room you can walk into.
//
// z runs negative into the world. Walls are 1 m thick; the player keeps
// about 0.4 m from any wall face.

export const ROOMS = [
  // the chamber (Act 0)
  { name: 'chamber', x: [-14.5, 14.5], z: [-14.5, 14.5] },
  { name: 'doorway', x: [-4.2, 4.2], z: [-17.6, -14.5] },
  // A: fixture corridor, inner wall faces at x = ±5.6, ends at the rings hall
  { name: 'corridor', x: [-5.2, 5.2], z: [-40.6, -17.5] },
  // the two side openings (gap z ±1.3) and the amber rooms behind them
  ...[-24, -33].flatMap((z) => [-1, 1].flatMap((s) => [
    { name: `opening_${s < 0 ? 'L' : 'R'}${-z}`, x: s < 0 ? [-6.9, -5.0] : [5.0, 6.9], z: [z - 0.9, z + 0.9] },
    { name: `sideroom_${s < 0 ? 'L' : 'R'}${-z}`, x: s < 0 ? [-9.1, -6.6] : [6.6, 9.1], z: [z - 1.8, z + 1.8] },
  ])),
  // B: rings hall, inner walls at ±9.0, entry and exit gaps |x| < 6.6
  { name: 'rings_hall', x: [-8.6, 8.6], z: [-59.4, -40.6] },
  { name: 'rings_exit', x: [-6.1, 6.1], z: [-60.6, -59.2] },
  // C: lattice, keep inside the first row of posts (x = ±6.2)
  { name: 'lattice', x: [-5.7, 5.7], z: [-75.2, -60.4] },
  // D: threshold, inner walls at ±5.8
  { name: 'threshold', x: [-5.3, 5.3], z: [-94.0, -75.0] },
  // the door (opening |x| < 2.1 in the wall at z = -94.5) and the burn behind it
  { name: 'door', x: [-1.7, 1.7], z: [-95.2, -93.8] },
  { name: 'burn', x: [-2.6, 2.6], z: [-96.5, -95.0] },
];

// things standing in the rooms
export const SOLIDS = [
  // the cluster at look-spec scale 0.45 measures x -1.45..1.57, z -9.65..-6.44;
  // this keeps about 0.45 m of air round it so the camera never clips chrome
  { name: 'chrome cluster', x: [-1.9, 2.0], z: [-10.1, -6.0] },
  ...[-80, -86].flatMap((z) => [
    { name: 'coil', x: [-5.4, -4.4], z: [z - 0.8, z + 0.8] },
    { name: 'coil', x: [4.4, 5.4], z: [z - 0.8, z + 0.8] },
  ]),
];

const inside = (b, x, z) => x >= b.x[0] && x <= b.x[1] && z >= b.z[0] && z <= b.z[1];

export function walkable(x, z) {
  for (const s of SOLIDS) if (inside(s, x, z)) return false;
  for (const r of ROOMS) if (inside(r, x, z)) return true;
  return false;
}

export function roomAt(x, z) {
  for (const r of ROOMS) if (inside(r, x, z)) return r.name;
  return null;
}
