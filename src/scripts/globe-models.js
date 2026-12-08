// Little low-poly 3D models that sit on the home globe: famous landmarks
// and a few drifting clouds. (Mountains are part of the globe's surface -
// see the relief section in globe.js.) Everything is built from basic
// three.js shapes (no model files to download) and drawn "Y-up", 1 unit ≈
// the model's height; wrap() turns it so it stands up on the globe surface.
import * as THREE from 'three';

const matCache = {};
const mat = (color) =>
  (matCache[color] ??= new THREE.MeshLambertMaterial({ color, flatShading: true }));

const mesh = (geometry, color, [x = 0, y = 0, z = 0] = [], rot) => {
  const m = new THREE.Mesh(geometry, mat(color));
  m.position.set(x, y, z);
  if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
  return m;
};
const box = (w, h, d, color, pos, rot) => mesh(new THREE.BoxGeometry(w, h, d), color, pos, rot);
// frustum/cylinder; base sits at pos.y
const cyl = (rTop, rBot, h, seg, color, [x = 0, y = 0, z = 0] = [], rot) =>
  mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), color, [x, y + h / 2, z], rot);
const dome = (r, color, pos) =>
  mesh(new THREE.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), color, pos);
const group = (...children) => {
  const g = new THREE.Group();
  children.forEach((c) => g.add(c));
  return g;
};

// ---------------- landmarks ----------------
const STONE = '#E9D8B4';
const WHITE = '#F7F4EC';

// A tapered beam between two points (radius r0 at `a`, r1 at `b`)
const UP = new THREE.Vector3(0, 1, 0);
const beam = (a, b, r0, r1, color) => {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const dir = B.clone().sub(A);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, dir.length(), 5), mat(color));
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, dir.normalize());
  return m;
};

// Eiffel Tower, roughly to real proportions: four legs curving inward
// (half-width shrinks exponentially with height), the big arches between
// the feet, two platforms, a slim lattice-like top and the antenna.
const eiffel = () => {
  const IRON = '#8B6A4C';
  const DECK = '#6C5039';
  const TOP = '#A2825F';
  const w = (y) => 0.19 * Math.exp(-3.4 * y) + 0.012; // half-width at height y
  const g = new THREE.Group();
  const corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

  // legs, in three stretches: feet -> 1st floor -> 2nd floor -> top
  const stretches = [
    { ys: [0, 0.06, 0.12, 0.17], r: [0.034, 0.024] },
    { ys: [0.19, 0.27, 0.35], r: [0.02, 0.014] },
    { ys: [0.37, 0.5, 0.63, 0.75, 0.84], r: [0.012, 0.005] },
  ];
  for (const [sx, sz] of corners) {
    for (const { ys, r } of stretches) {
      for (let i = 0; i < ys.length - 1; i++) {
        const t0 = i / (ys.length - 1), t1 = (i + 1) / (ys.length - 1);
        g.add(beam(
          [sx * w(ys[i]), ys[i], sz * w(ys[i])],
          [sx * w(ys[i + 1]), ys[i + 1], sz * w(ys[i + 1])],
          r[0] + (r[1] - r[0]) * t0, r[0] + (r[1] - r[0]) * t1, IRON
        ));
      }
    }
  }

  // horizontal bracing rings so the upper part reads as a lattice
  for (const y of [0.27, 0.45, 0.56, 0.67, 0.77]) {
    const h = w(y);
    for (const [a, b] of [[[h, h], [h, -h]], [[h, -h], [-h, -h]], [[-h, -h], [-h, h]], [[-h, h], [h, h]]]) {
      g.add(beam([a[0], y, a[1]], [b[0], y, b[1]], 0.006, 0.006, IRON));
    }
  }

  // the four big arches between the feet
  for (let k = 0; k < 4; k++) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 4, 18, Math.PI), mat(IRON));
    arch.scale.set(1, 0.85, 1);
    const side = new THREE.Group();
    arch.position.z = 0.165;
    side.add(arch);
    side.rotation.y = (k * Math.PI) / 2;
    g.add(side);
  }

  // platforms
  const deck = (y, size, thick) => box(size, thick, size, DECK, [0, y, 0]);
  g.add(deck(0.18, 2 * w(0.18) + 0.05, 0.03));
  g.add(box(2 * w(0.18) + 0.02, 0.012, 2 * w(0.18) + 0.02, TOP, [0, 0.202, 0])); // railing band
  g.add(deck(0.36, 2 * w(0.36) + 0.035, 0.022));
  // top: little lantern, roof and antenna
  g.add(box(0.05, 0.035, 0.05, DECK, [0, 0.86, 0]));
  g.add(mesh(new THREE.ConeGeometry(0.03, 0.05, 4), TOP, [0, 0.9, 0], [0, Math.PI / 4, 0]));
  g.add(cyl(0.004, 0.006, 0.1, 4, DECK, [0, 0.92, 0]));
  return g;
};

// Material that renders both faces (for open shells, walls and bowls)
const matDS = (color) =>
  (matCache[color + ':ds'] ??= new THREE.MeshLambertMaterial({ color, flatShading: true, side: THREE.DoubleSide }));

// Open elliptical wall (radii a, b) of height h starting at y. Angles are
// measured from +Z (the side facing the viewer) like three.js cylinders.
const ellWall = (a, b, h, y, color, start = 0, len = Math.PI * 2, seg = 44) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, h, seg, 1, true, start, len), matDS(color));
  m.scale.set(a, 1, b);
  m.position.y = y + h / 2;
  return m;
};

// Slim minaret: base, shaft, balcony, pointed cap
const minaret = (x, z, h = 0.5, color = WHITE, cap = '#8FA7BF') =>
  group(
    cyl(0.03, 0.034, 0.05, 8, color, [x, 0, z]),
    cyl(0.017, 0.021, h, 8, color, [x, 0.05, z]),
    cyl(0.03, 0.03, 0.012, 8, color, [x, 0.05 + h * 0.72, z]),
    cyl(0.022, 0.022, 0.012, 8, color, [x, 0.05 + h, z]),
    mesh(new THREE.ConeGeometry(0.022, 0.12, 8), cap, [x, 0.05 + h + 0.072, z])
  );

// Onion dome from a lathe profile, base at pos.y
const onion = (r, color, [x = 0, y = 0, z = 0] = []) => {
  const prof = [[0, 0], [0.86, 0.04], [1, 0.3], [0.96, 0.56], [0.72, 0.82], [0.38, 1.02], [0.13, 1.18], [0, 1.32]];
  return mesh(new THREE.LatheGeometry(prof.map(([px, py]) => new THREE.Vector2(px * r, py * r)), 18), color, [x, y, z]);
};

const liberty = () => {
  const GREEN = '#6DB59C', GOLD = '#F3B83F', FORT = '#D9CBAE';
  const g = new THREE.Group();
  // 11-pointed star of Fort Wood
  const star = new THREE.Shape();
  for (let i = 0; i < 22; i++) {
    const r = i % 2 ? 0.2 : 0.3, a = (i / 22) * Math.PI * 2;
    i ? star.lineTo(r * Math.cos(a), r * Math.sin(a)) : star.moveTo(r * Math.cos(a), r * Math.sin(a));
  }
  const fort = new THREE.Mesh(new THREE.ExtrudeGeometry(star, { depth: 0.05, bevelEnabled: false }), mat(FORT));
  fort.rotation.x = -Math.PI / 2;
  g.add(fort);
  // pedestal
  g.add(cyl(0.11, 0.14, 0.08, 4, STONE, [0, 0.05, 0], [0, Math.PI / 4, 0]));
  g.add(box(0.15, 0.17, 0.15, STONE, [0, 0.215, 0]));
  g.add(box(0.18, 0.02, 0.18, FORT, [0, 0.31, 0]));
  // robed figure
  g.add(cyl(0.045, 0.075, 0.3, 9, GREEN, [0, 0.32, 0]));
  g.add(cyl(0.034, 0.045, 0.08, 9, GREEN, [0, 0.62, 0]));
  g.add(mesh(new THREE.SphereGeometry(0.032, 10, 8), GREEN, [0, 0.73, 0]));
  // crown with seven rays fanned across the top of the head
  for (let i = 0; i < 7; i++) {
    const a = -1.15 + (i * 2.3) / 6;
    g.add(beam([0, 0.75, 0.01], [Math.sin(a) * 0.08, 0.75 + Math.cos(a) * 0.07, 0.01], 0.007, 0.002, GREEN));
  }
  // raised right arm with the torch
  g.add(beam([0.03, 0.68, 0], [0.062, 0.87, 0], 0.015, 0.011, GREEN));
  g.add(cyl(0.014, 0.008, 0.035, 8, GOLD, [0.064, 0.87, 0]));
  g.add(mesh(new THREE.ConeGeometry(0.018, 0.05, 8), '#F6A23B', [0.065, 0.93, 0]));
  // left arm holding the tablet
  g.add(beam([-0.032, 0.67, 0], [-0.05, 0.58, 0.035], 0.013, 0.01, GREEN));
  g.add(box(0.035, 0.075, 0.012, GREEN, [-0.055, 0.6, 0.04], [0.25, 0, 0.15]));
  return g;
};

const colosseum = () => {
  const TRAV = '#E6CC9C', DARK = '#A8825A', SAND = '#E9D2A0', SEATS = '#D2AF7E';
  const A = 0.46, B = 0.37, TH = 0.12, N = 36;
  const STAND = Math.PI * 1.3; // arc where the outer wall still stands to full height
  const g = new THREE.Group();
  // arena floor and the seating bowl around it
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.06, 36), mat(SAND));
  floor.scale.set(A * 0.44, 1, B * 0.44);
  floor.position.y = 0.03;
  g.add(floor);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.42, 0.3, 44, 1, true), matDS(SEATS));
  bowl.scale.set(A, 1, B);
  bowl.position.y = 0.17;
  g.add(bowl);
  // dark inner wall so the arches read as openings
  g.add(ellWall(A * 0.93, B * 0.93, 0.44, 0, DARK, 0, STAND));
  g.add(ellWall(A * 0.93, B * 0.93, 0.24, 0, DARK, STAND, Math.PI * 2 - STAND));
  // three tiers of arches = piers with gaps, each capped by a cornice
  for (let k = 0; k < 3; k++) {
    const y = k * TH;
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2;
      if (k === 2 && t > STAND) continue;
      const p = box(0.026, TH - 0.02, 0.05, TRAV, [A * Math.sin(t), y + (TH - 0.02) / 2, B * Math.cos(t)]);
      p.rotation.y = Math.atan2(Math.sin(t) / A, Math.cos(t) / B); // face outwards
      g.add(p);
    }
    g.add(ellWall(A + 0.012, B + 0.012, 0.022, y + TH - 0.022, TRAV, 0, k === 2 ? STAND : Math.PI * 2));
  }
  // solid attic storey on the standing side, and the plinth
  g.add(ellWall(A + 0.006, B + 0.006, 0.08, 0.36, TRAV, 0, STAND));
  g.add(ellWall(A + 0.008, B + 0.008, 0.014, 0.44, '#D8BB88', 0, STAND));
  g.add(ellWall(A + 0.035, B + 0.035, 0.02, 0, '#D8BF90'));
  return g;
};

const pyramids = () =>
  group(
    box(1.3, 0.02, 0.8, '#E6CD94', [0.35, 0.01, 0.12]),
    mesh(new THREE.ConeGeometry(0.42, 0.55, 4), '#EBC67A', [0, 0.295, 0], [0, Math.PI / 4, 0]),
    mesh(new THREE.ConeGeometry(0.32, 0.42, 4), '#E2B968', [0.55, 0.23, 0.2], [0, Math.PI / 4, 0]),
    mesh(new THREE.ConeGeometry(0.2, 0.26, 4), '#EBC67A', [0.9, 0.15, 0.35], [0, Math.PI / 4, 0]),
    // the Sphinx keeping watch in front
    box(0.13, 0.04, 0.045, '#D3A962', [-0.24, 0.04, 0.42]),
    box(0.04, 0.055, 0.045, '#D3A962', [-0.19, 0.075, 0.42]),
    box(0.05, 0.02, 0.05, '#C79A55', [-0.185, 0.105, 0.42])
  );

const hagiaSophia = () => {
  const ROSE = '#DE9F86', ROSE2 = '#CB876E', LEAD = '#93A3B5';
  const g = group(
    box(0.52, 0.16, 0.42, ROSE, [0, 0.08, 0]),
    box(0.3, 0.06, 0.3, ROSE2, [0, 0.19, 0]),
    cyl(0.14, 0.15, 0.05, 20, ROSE, [0, 0.22, 0]),
    dome(0.15, LEAD, [0, 0.265, 0]),
    cyl(0.004, 0.006, 0.05, 4, '#E2B850', [0, 0.41, 0])
  );
  // half-domes stepping down to the east and west
  for (const s of [1, -1]) {
    const sd = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 7, 0, Math.PI, 0, Math.PI / 2), matDS(LEAD));
    sd.position.set(s * 0.15, 0.19, 0);
    sd.rotation.y = s * Math.PI / 2;
    g.add(sd);
  }
  // small buttress domes on the corners
  for (const [x, z] of [[0.15, 0.15], [-0.15, 0.15], [0.15, -0.15], [-0.15, -0.15]]) g.add(dome(0.045, LEAD, [x, 0.22, z]));
  for (const [x, z] of [[0.34, 0.28], [-0.34, 0.28], [0.34, -0.28], [-0.34, -0.28]]) g.add(minaret(x, z, 0.5, WHITE));
  return g;
};

const burjKhalifa = () => {
  const GLASS = '#B9D3E6', GLASS2 = '#D6E6F2';
  const g = new THREE.Group();
  g.add(cyl(0.035, 0.06, 1.0, 6, GLASS2));
  // three wings in a Y, each stepping back as the tower rises
  const steps = [[0.18, 0.3], [0.15, 0.48], [0.12, 0.64], [0.09, 0.78], [0.06, 0.9]];
  for (let w = 0; w < 3; w++) {
    const a = (w * 2 * Math.PI) / 3;
    steps.forEach(([reach, h], k) => {
      const b = box(0.07 - k * 0.009, h, reach, k % 2 ? GLASS : GLASS2, [(Math.sin(a) * reach) / 2, h / 2, (Math.cos(a) * reach) / 2]);
      b.rotation.y = a;
      g.add(b);
    });
  }
  g.add(cyl(0.003, 0.025, 0.34, 6, GLASS2, [0, 1.0, 0]));
  return g;
};

const bigBen = () => {
  const SAND = '#D8B47A', SAND2 = '#C69E62', ROOF = '#5F7A6E', GOLD = '#E2B850', INK = '#3E3431';
  const g = group(
    box(0.17, 0.62, 0.17, SAND, [0, 0.31, 0]),
    box(0.19, 0.03, 0.19, SAND2, [0, 0.635, 0]),
    box(0.2, 0.17, 0.2, SAND, [0, 0.735, 0]),
    box(0.21, 0.025, 0.21, SAND2, [0, 0.832, 0]),
    box(0.15, 0.09, 0.15, SAND, [0, 0.89, 0]),
    mesh(new THREE.ConeGeometry(0.105, 0.26, 4), ROOF, [0, 1.065, 0], [0, Math.PI / 4, 0]),
    cyl(0.003, 0.006, 0.07, 4, GOLD, [0, 1.19, 0])
  );
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    g.add(box(0.026, 0.62, 0.026, SAND2, [sx * 0.085, 0.31, sz * 0.085])); // corner ribs
    g.add(mesh(new THREE.ConeGeometry(0.013, 0.07, 4), ROOF, [sx * 0.075, 0.97, sz * 0.075])); // pinnacles
  }
  for (let k = 0; k < 4; k++) {
    const side = new THREE.Group();
    const face = mesh(new THREE.CircleGeometry(0.06, 24), WHITE, [0, 0, 0.101]);
    const rim = mesh(new THREE.RingGeometry(0.06, 0.072, 24), GOLD, [0, 0, 0.102]);
    side.add(face, rim, box(0.006, 0.045, 0.004, INK, [0, 0.018, 0.104]), box(0.034, 0.006, 0.004, INK, [0.014, 0, 0.104]));
    side.add(box(0.05, 0.44, 0.006, SAND2, [0, -0.43, 0.087])); // tall window panel below the clock
    side.position.y = 0.735;
    side.rotation.y = (k * Math.PI) / 2;
    g.add(side);
  }
  return g;
};

const parthenon = () => {
  const MARBLE = '#F1E9DA', MARBLE2 = '#E2D6C0';
  const L = 0.8, D = 0.42, y0 = 0.075, colH = 0.24;
  const g = group(
    box(L + 0.06, 0.025, D + 0.06, MARBLE2, [0, 0.0125, 0]),
    box(L + 0.03, 0.025, D + 0.03, MARBLE2, [0, 0.0375, 0]),
    box(L, 0.025, D, MARBLE, [0, 0.0625, 0]),
    box(L * 0.78, 0.22, D * 0.56, MARBLE2, [0, y0 + 0.11, 0]) // inner cella
  );
  const cols = [];
  for (let i = 0; i < 8; i++) {
    const x = -L / 2 + 0.04 + (i * (L - 0.08)) / 7;
    cols.push([x, D / 2 - 0.035], [x, -D / 2 + 0.035]);
  }
  for (let j = 1; j < 5; j++) {
    const z = -D / 2 + 0.035 + (j * (D - 0.07)) / 5;
    cols.push([L / 2 - 0.04, z], [-L / 2 + 0.04, z]);
  }
  for (const [x, z] of cols) {
    g.add(cyl(0.016, 0.021, colH, 10, MARBLE, [x, y0, z]));
    g.add(box(0.044, 0.012, 0.044, MARBLE, [x, y0 + colH + 0.006, z]));
  }
  g.add(box(L, 0.05, D, MARBLE, [0, y0 + colH + 0.037, 0])); // entablature
  // pediments + gently pitched roof
  const tri = new THREE.Shape();
  tri.moveTo(-D / 2, 0);
  tri.lineTo(D / 2, 0);
  tri.lineTo(0, 0.085);
  tri.lineTo(-D / 2, 0);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: L, bevelEnabled: false }), mat(MARBLE2));
  roof.rotation.y = Math.PI / 2;
  roof.position.set(-L / 2, y0 + colH + 0.062, 0);
  g.add(roof);
  return g;
};

const tajMahal = () => {
  const IVORY = '#F7F3EA', SHADOW = '#D6CDBD', GOLD = '#E2B850';
  const g = group(
    box(0.88, 0.06, 0.88, '#E8DCCB', [0, 0.03, 0]),
    cyl(0.25, 0.25, 0.26, 8, IVORY, [0, 0.06, 0], [0, Math.PI / 8, 0]), // octagonal hall
    cyl(0.12, 0.125, 0.06, 18, IVORY, [0, 0.32, 0]), // drum
    onion(0.14, IVORY, [0, 0.38, 0]),
    cyl(0.004, 0.008, 0.07, 6, GOLD, [0, 0.565, 0]),
    mesh(new THREE.SphereGeometry(0.01, 6, 5), GOLD, [0, 0.6, 0])
  );
  // tall arched alcove (iwan) on each face
  for (let k = 0; k < 4; k++) {
    const side = new THREE.Group();
    side.add(box(0.13, 0.17, 0.012, SHADOW, [0, 0.165, 0.228]));
    side.add(mesh(new THREE.CircleGeometry(0.065, 12, 0, Math.PI), SHADOW, [0, 0.25, 0.235]));
    side.rotation.y = (k * Math.PI) / 2;
    g.add(side);
  }
  // four little chhatri domes around the main one
  for (const [x, z] of [[0.15, 0.15], [-0.15, 0.15], [0.15, -0.15], [-0.15, -0.15]]) {
    g.add(cyl(0.035, 0.035, 0.05, 8, IVORY, [x, 0.32, z]));
    g.add(onion(0.04, IVORY, [x, 0.37, z]));
  }
  for (const [x, z] of [[0.4, 0.4], [-0.4, 0.4], [0.4, -0.4], [-0.4, -0.4]]) g.add(minaret(x, z, 0.42, IVORY, IVORY));
  return g;
};

const christRedeemer = () => {
  const ROCK = '#7FAF6A', ROCK2 = '#6C9A58', WHITE2 = '#F3EFE6';
  const g = group(
    mesh(new THREE.ConeGeometry(0.34, 0.36, 7), ROCK, [0, 0.18, 0]),
    mesh(new THREE.ConeGeometry(0.2, 0.2, 6), ROCK2, [0.2, 0.1, 0.06]),
    mesh(new THREE.ConeGeometry(0.16, 0.14, 6), ROCK2, [-0.22, 0.07, -0.04]),
    box(0.09, 0.06, 0.09, '#D8CDB8', [0, 0.38, 0]),
    cyl(0.03, 0.052, 0.27, 10, WHITE2, [0, 0.41, 0]),
    cyl(0.033, 0.03, 0.04, 10, WHITE2, [0, 0.68, 0]),
    mesh(new THREE.SphereGeometry(0.025, 10, 8), WHITE2, [0, 0.745, 0])
  );
  // arms stretched wide, tapering to the hands
  for (const s of [1, -1]) g.add(beam([0, 0.705, 0], [s * 0.19, 0.7, 0], 0.018, 0.009, WHITE2));
  return g;
};

const operaHouse = () => {
  const g = group(box(0.92, 0.07, 0.44, '#D9BFA0', [0, 0.035, 0]), box(0.82, 0.02, 0.36, '#E8D3B6', [0, 0.08, 0]));
  // nested sail shells in two rows, opening in opposite directions
  const shells = [
    [-0.3, 0.07, 0.21, 0], [-0.16, 0.07, 0.18, 0], [-0.04, 0.07, 0.13, 0],
    [0.1, -0.07, 0.2, Math.PI], [0.24, -0.07, 0.16, Math.PI], [0.35, -0.07, 0.12, Math.PI],
  ];
  for (const [x, z, r, f] of shells) {
    const s = mesh(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI, 0, Math.PI / 2), '#FBFAF6', [x, 0.09, z]);
    s.material = matDS('#FBFAF6');
    s.scale.set(0.6, 1.7, 1);
    s.rotation.y = f + Math.PI / 2;
    g.add(s);
  }
  return g;
};

const goldenGate = () => {
  const RED = '#C8462F', RED2 = '#B13C28', ROAD = '#5B5450';
  const g = new THREE.Group();
  const deckY = 0.2, topY = 0.62, T = 0.34;
  for (const x of [-T, T]) {
    for (const z of [0.045, -0.045]) g.add(box(0.035, topY, 0.03, RED, [x, topY / 2, z]));
    for (const y of [0.3, 0.43, 0.55, topY - 0.012]) g.add(box(0.035, 0.024, 0.12, RED2, [x, y, 0]));
    g.add(box(0.07, 0.04, 0.15, '#9C9086', [x, 0.02, 0])); // pier
  }
  g.add(box(1.4, 0.03, 0.1, RED, [0, deckY, 0]));
  g.add(box(1.4, 0.008, 0.085, ROAD, [0, deckY + 0.019, 0]));
  const sag = (x) => deckY + 0.04 + (topY - deckY - 0.04) * (x / T) ** 2;
  for (const z of [0.045, -0.045]) {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const x = -T + (2 * T * i) / 24;
      pts.push(new THREE.Vector3(x, sag(x), z));
    }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.006, 5), mat(RED)));
    for (const s of [-1, 1]) g.add(beam([s * T, topY, z], [s * 0.7, deckY + 0.01, z], 0.006, 0.006, RED));
    for (let i = 1; i < 12; i++) {
      const x = -T + (2 * T * i) / 12;
      g.add(beam([x, deckY + 0.015, z], [x, sag(x), z], 0.002, 0.002, RED));
    }
  }
  return g;
};

// Kilimanjaro: Kibo's broad, flat-topped cone in climate bands - rainforest
// skirt, moorland, alpine desert, then the glacier cap with its crater -
// and the jagged second summit, Mawenzi, off to the east.
const kilimanjaro = () => {
  const FOREST = '#5F8F45';
  const MOOR = '#B39B68';
  const ALPINE = '#8E7A66';
  const ROCK = '#76624F';
  const g = group(
    cyl(0.64, 0.82, 0.1, 10, FOREST),
    cyl(0.45, 0.64, 0.14, 10, MOOR, [0, 0.1, 0]),
    cyl(0.27, 0.45, 0.16, 10, ALPINE, [0, 0.24, 0]),
    cyl(0.2, 0.27, 0.07, 10, WHITE, [0, 0.4, 0]),
    cyl(0.12, 0.12, 0.012, 10, '#DCD6CC', [0, 0.465, 0]) // the crater
  );
  // glacier tongues running down the upper slopes
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const r = 0.27;
    g.add(beam([Math.sin(a) * 0.2, 0.44, Math.cos(a) * 0.2], [Math.sin(a) * r * 1.25, 0.31 - (i % 2) * 0.04, Math.cos(a) * r * 1.25], 0.035, 0.012, WHITE));
  }
  // Mawenzi: a craggy cluster of rock spires
  [[0.46, -0.16, 0.3, 0.17], [0.55, -0.08, 0.22, 0.12], [0.4, -0.27, 0.2, 0.11], [0.58, -0.24, 0.16, 0.09]].forEach(([x, z, h, r]) =>
    g.add(cyl(0, r, h, 5, ROCK, [x, 0.06, z], [0, x * 7, 0]))
  );
  // a few trees in the rainforest belt
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    g.add(cyl(0, 0.05, 0.11, 5, '#3F6E33', [Math.sin(a) * 0.76, 0, Math.cos(a) * 0.76]));
  }
  return g;
};

export const LANDMARKS = [
  { name: 'Eiffel Tower', place: 'Paris', country: 'FRA', lat: 48.858, lng: 2.294, size: 1.35, build: eiffel },
  { name: 'Statue of Liberty', place: 'New York', country: 'USA', lat: 40.689, lng: -74.044, size: 1.0, build: liberty },
  { name: 'Colosseum', place: 'Rome', country: 'ITA', lat: 41.89, lng: 12.492, size: 0.9, build: colosseum },
  { name: 'Pyramids of Giza', place: 'Cairo', country: 'EGY', lat: 29.979, lng: 31.134, size: 1.0, build: pyramids },
  { name: 'Hagia Sophia', place: 'Istanbul', country: 'TUR', lat: 41.008, lng: 28.98, size: 0.9, build: hagiaSophia },
  { name: 'Burj Khalifa', place: 'Dubai', country: 'ARE', lat: 25.197, lng: 55.274, size: 1.1, build: burjKhalifa },
  { name: 'Big Ben', place: 'London', country: 'GBR', lat: 51.5, lng: -0.124, size: 0.9, build: bigBen },
  { name: 'Parthenon', place: 'Athens', country: 'GRC', lat: 37.971, lng: 23.726, size: 0.85, build: parthenon },
  { name: 'Taj Mahal', place: 'Agra', country: 'IND', lat: 27.175, lng: 78.042, size: 1.0, build: tajMahal },
  { name: 'Christ the Redeemer', place: 'Rio de Janeiro', country: 'BRA', lat: -22.951, lng: -43.21, size: 1.0, build: christRedeemer },
  { name: 'Sydney Opera House', place: 'Sydney', country: 'AUS', lat: -33.857, lng: 151.215, size: 1.0, build: operaHouse },
  { name: 'Mount Kilimanjaro', place: 'Tanzania', country: 'TZA', lat: -3.067, lng: 37.356, size: 0.6, build: kilimanjaro },
  { name: 'Golden Gate Bridge', place: 'San Francisco', country: 'USA', lat: 37.82, lng: -122.478, size: 1.0, build: goldenGate },
];

// ---------------- clouds ----------------
export function makeCloud() {
  const m = new THREE.MeshLambertMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.92, flatShading: true });
  const g = new THREE.Group();
  [[0, 0, 0, 0.5], [0.45, -0.05, 0.05, 0.38], [-0.45, -0.07, 0, 0.35], [0.15, 0.22, 0, 0.36]].forEach(([x, y, z, r]) => {
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), m);
    s.position.set(x, y, z);
    g.add(s);
  });
  g.userData.material = m;
  return g;
}

// How far models lean back toward the north, like a pop-up book, so you see
// them from the side instead of straight from above (0 = standing straight up).
const POPUP_TILT = 0.85;

// Wraps a Y-up model so it stands on the globe (three-globe's objects layer
// points each object's local +Z away from the globe centre, +Y to the north).
export function wrap(model, scale) {
  const outer = new THREE.Group();
  const inner = new THREE.Group();
  inner.add(model);
  inner.rotation.x = Math.PI / 2 - POPUP_TILT;
  inner.scale.setScalar(scale);
  outer.add(inner);
  outer.userData.inner = inner;
  return outer;
}

export { THREE };
