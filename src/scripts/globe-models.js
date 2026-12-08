// Little low-poly 3D models that sit on the home globe: famous landmarks,
// mountain ranges and a few drifting clouds. Everything is built from basic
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

const eiffel = () =>
  group(
    cyl(0.17, 0.42, 0.32, 4, '#9C7A55', [0, 0, 0], [0, Math.PI / 4, 0]),
    box(0.4, 0.04, 0.4, '#7E6043', [0, 0.33, 0]),
    cyl(0.07, 0.16, 0.3, 4, '#9C7A55', [0, 0.35, 0], [0, Math.PI / 4, 0]),
    box(0.18, 0.03, 0.18, '#7E6043', [0, 0.66, 0]),
    cyl(0.015, 0.07, 0.3, 4, '#9C7A55', [0, 0.68, 0], [0, Math.PI / 4, 0]),
    cyl(0.008, 0.008, 0.08, 4, '#7E6043', [0, 0.98, 0])
  );

const liberty = () =>
  group(
    cyl(0.2, 0.24, 0.12, 4, STONE, [0, 0, 0], [0, Math.PI / 4, 0]),
    cyl(0.12, 0.14, 0.22, 4, STONE, [0, 0.12, 0], [0, Math.PI / 4, 0]),
    cyl(0.06, 0.13, 0.38, 7, '#77C2A8', [0, 0.34, 0]),
    mesh(new THREE.SphereGeometry(0.06, 7, 5), '#77C2A8', [0, 0.77, 0]),
    cyl(0.012, 0.012, 0.06, 5, '#77C2A8', [0, 0.82, 0]), // crown
    cyl(0.02, 0.025, 0.28, 5, '#77C2A8', [0.08, 0.62, 0], [0, 0, -0.25]), // raised arm
    mesh(new THREE.ConeGeometry(0.035, 0.08, 5), '#F6C445', [0.155, 0.95, 0]) // torch
  );

const colosseum = () => {
  const ring = new THREE.CylinderGeometry(0.42, 0.45, 0.28, 18, 1, true);
  const upper = new THREE.CylinderGeometry(0.42, 0.42, 0.12, 18, 1, true, 0, Math.PI * 1.25);
  const g = group(
    new THREE.Mesh(ring, new THREE.MeshLambertMaterial({ color: '#E2C08E', flatShading: true, side: THREE.DoubleSide })),
    new THREE.Mesh(upper, new THREE.MeshLambertMaterial({ color: '#D8B27C', flatShading: true, side: THREE.DoubleSide })),
    cyl(0.32, 0.32, 0.02, 14, '#CDB48A')
  );
  g.children[0].position.y = 0.14;
  g.children[1].position.y = 0.34;
  return g;
};

const pyramids = () =>
  group(
    mesh(new THREE.ConeGeometry(0.42, 0.55, 4), '#EBC67A', [0, 0.275, 0], [0, Math.PI / 4, 0]),
    mesh(new THREE.ConeGeometry(0.32, 0.42, 4), '#E2B968', [0.55, 0.21, 0.2], [0, Math.PI / 4, 0]),
    mesh(new THREE.ConeGeometry(0.2, 0.26, 4), '#EBC67A', [0.9, 0.13, 0.35], [0, Math.PI / 4, 0])
  );

const minaret = (x, z, color = WHITE, h = 0.55) =>
  group(cyl(0.025, 0.03, h, 6, color, [x, 0, z]), mesh(new THREE.ConeGeometry(0.035, 0.1, 6), '#8FA7BF', [x, h + 0.05, z]));

const hagiaSophia = () =>
  group(
    box(0.55, 0.2, 0.55, '#E8A495', [0, 0.1, 0]),
    cyl(0.2, 0.22, 0.07, 12, '#E8A495', [0, 0.2, 0]),
    dome(0.22, '#9DB4CC', [0, 0.27, 0]),
    minaret(0.36, 0.36, WHITE), minaret(-0.36, 0.36, WHITE), minaret(0.36, -0.36, WHITE), minaret(-0.36, -0.36, WHITE)
  );

const burjKhalifa = () =>
  group(
    cyl(0.1, 0.16, 0.45, 6, '#BFD6E6'),
    cyl(0.07, 0.1, 0.4, 6, '#CFE1EE', [0, 0.45, 0]),
    cyl(0.04, 0.07, 0.35, 6, '#BFD6E6', [0, 0.85, 0]),
    cyl(0.004, 0.04, 0.3, 6, '#DDEBF4', [0, 1.2, 0])
  );

const bigBen = () =>
  group(
    box(0.18, 0.7, 0.18, '#D9B77A', [0, 0.35, 0]),
    box(0.21, 0.16, 0.21, '#C9A462', [0, 0.78, 0]),
    box(0.12, 0.12, 0.22, WHITE, [0, 0.78, 0]),
    mesh(new THREE.ConeGeometry(0.15, 0.25, 4), '#6E8B7A', [0, 0.985, 0], [0, Math.PI / 4, 0])
  );

const parthenon = () => {
  const g = group(box(0.8, 0.06, 0.5, STONE, [0, 0.03, 0]), box(0.74, 0.05, 0.44, WHITE, [0, 0.36, 0]));
  for (let i = 0; i < 6; i++) {
    const x = -0.33 + i * 0.132;
    g.add(cyl(0.025, 0.03, 0.28, 6, WHITE, [x, 0.06, 0.18]));
    g.add(cyl(0.025, 0.03, 0.28, 6, WHITE, [x, 0.06, -0.18]));
  }
  const roof = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.76, 3), STONE, [0, 0.44, 0], [0, 0, Math.PI / 2]);
  roof.scale.set(1, 1, 0.5);
  roof.rotation.x = Math.PI / 2 + Math.PI; // ridge up
  g.add(roof);
  return g;
};

const tajMahal = () =>
  group(
    box(0.8, 0.05, 0.8, '#F2ECE3', [0, 0.025, 0]),
    box(0.4, 0.28, 0.4, WHITE, [0, 0.19, 0]),
    mesh(new THREE.SphereGeometry(0.17, 10, 8), WHITE, [0, 0.45, 0]),
    mesh(new THREE.ConeGeometry(0.04, 0.12, 8), '#E9C46A', [0, 0.66, 0]),
    minaret(0.34, 0.34, WHITE, 0.45), minaret(-0.34, 0.34, WHITE, 0.45),
    minaret(0.34, -0.34, WHITE, 0.45), minaret(-0.34, -0.34, WHITE, 0.45)
  );

const christRedeemer = () =>
  group(
    dome(0.32, '#5FA35F', [0, 0, 0]),
    box(0.12, 0.12, 0.12, STONE, [0, 0.36, 0]),
    cyl(0.05, 0.08, 0.42, 6, WHITE, [0, 0.42, 0]),
    box(0.55, 0.06, 0.06, WHITE, [0, 0.74, 0]),
    mesh(new THREE.SphereGeometry(0.045, 6, 5), WHITE, [0, 0.88, 0])
  );

const operaHouse = () => {
  const g = group(box(0.8, 0.06, 0.4, '#E5D3B3', [0, 0.03, 0]));
  [[-0.25, 0.32], [0, 0.4], [0.25, 0.28]].forEach(([x, h]) => {
    const shell = mesh(new THREE.SphereGeometry(0.2, 8, 6, 0, Math.PI, 0, Math.PI / 2), WHITE, [x, 0.06, 0], [0, Math.PI / 2, 0]);
    shell.scale.set(0.9, h / 0.2, 1);
    g.add(shell);
  });
  return g;
};

const goldenGate = () => {
  const RED = '#D4553D';
  return group(
    box(1.3, 0.04, 0.12, RED, [0, 0.22, 0]),
    box(0.06, 0.6, 0.06, RED, [-0.38, 0.3, 0.05]), box(0.06, 0.6, 0.06, RED, [-0.38, 0.3, -0.05]),
    box(0.06, 0.6, 0.06, RED, [0.38, 0.3, 0.05]), box(0.06, 0.6, 0.06, RED, [0.38, 0.3, -0.05]),
    box(0.06, 0.04, 0.14, RED, [-0.38, 0.55, 0]), box(0.06, 0.04, 0.14, RED, [0.38, 0.55, 0]),
    // cables
    box(0.8, 0.012, 0.012, RED, [0, 0.42, 0], [0, 0, 0]),
    box(0.33, 0.012, 0.012, RED, [-0.53, 0.42, 0], [0, 0, 0.8]),
    box(0.33, 0.012, 0.012, RED, [0.53, 0.42, 0], [0, 0, -0.8])
  );
};

export const LANDMARKS = [
  { name: 'Eiffel Tower', place: 'Paris', country: 'FRA', lat: 48.858, lng: 2.294, size: 1.15, build: eiffel },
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
  { name: 'Golden Gate Bridge', place: 'San Francisco', country: 'USA', lat: 37.82, lng: -122.478, size: 1.0, build: goldenGate },
];

// ---------------- mountains ----------------
const mountain = (h) => {
  const r = h * 0.75;
  return group(
    mesh(new THREE.ConeGeometry(r, h, 5), '#8C9A6B', [0, h / 2, 0]),
    mesh(new THREE.ConeGeometry(r * 0.38, h * 0.38, 5), '#FFFFFF', [0, h * 0.82, 0])
  );
};

// [lat, lng, relative height]
const PEAKS = [
  // Alps
  [46.5, 7.9, 0.7], [45.9, 6.9, 0.8], [46.8, 10.4, 0.6], [47.1, 12.7, 0.55],
  // Himalaya
  [27.99, 86.93, 1.2], [28.6, 83.8, 1.0], [30.4, 79.6, 0.9], [29.0, 89.5, 0.85], [35.9, 76.5, 1.0],
  // Rockies
  [39.1, -106.4, 0.8], [43.8, -110.8, 0.75], [51.4, -116.2, 0.8], [36.6, -118.3, 0.7], [58.5, -129, 0.6],
  // Andes
  [-32.65, -70.0, 1.0], [-15.5, -70.5, 0.9], [-9.1, -77.6, 0.85], [-1.47, -78.8, 0.75], [-24, -67.5, 0.85], [-45, -72, 0.6],
  // Atlas, Caucasus, Scandinavia, Turkey, Iran
  [31.06, -7.9, 0.55], [43.35, 42.44, 0.7], [61.6, 8.3, 0.5], [39.7, 44.3, 0.6], [35.95, 52.1, 0.6],
  // Africa & Asia icons
  [-3.07, 37.35, 0.85], [35.36, 138.73, 0.75], [63.07, -151.0, 0.8], [-43.6, 170.14, 0.6],
];
export const MOUNTAINS = PEAKS.map(([lat, lng, h], i) => ({
  name: 'mountain', lat, lng, size: h, build: () => mountain(1), seed: i,
}));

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
