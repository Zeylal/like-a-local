// Home page globe: illustrated Earth, little country flags, 3D landmarks,
// mountains and clouds. Clicking a flag (or a lit country) flies in and
// shows that country's places. Country data comes from the JSON block
// #globe-data rendered by src/pages/index.astro.
import Globe from 'globe.gl';
import { THREE, LANDMARKS, makeCloud, wrap } from './globe-models.js';

const el = document.getElementById('globe');
const visited = JSON.parse(document.getElementById('globe-data').textContent);

let focused = null; // ADM0_A3 code of the country we're zoomed into
let hovered = null;

// Countries are see-through so the illustrated texture shows; the hovered /
// selected one just gets a soft white glow.
const capColor = (d) => {
  const code = d.properties.ADM0_A3;
  if (code === focused) return 'rgba(255,255,255,0.28)';
  if (d === hovered && visited[code]) return 'rgba(255,255,255,0.18)';
  return 'rgba(0,0,0,0)';
};
const refreshColors = () => world.polygonCapColor((d) => capColor(d));

// Countries I haven't visited yet: fine grey diagonal hatching, drawn in screen
// space so the lines stay crisp and evenly spaced at every zoom.
const isVisited = (code) => !!visited[code] || (code === 'CYN' && !!visited.CYP);
const notYet = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: {
    uColor: { value: new THREE.Color('#7d838c') },
    uPx: { value: window.devicePixelRatio || 1 }, // device pixels per CSS pixel
  },
  vertexShader: `
    void main() {
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform vec3 uColor;
    uniform float uPx;
    void main() {
      float t = (gl_FragCoord.x + gl_FragCoord.y) / uPx;   // diagonal, in CSS px
      float d = abs(mod(t, 7.0) - 3.5);                     // 7px period
      float line = 1.0 - smoothstep(0.9, 1.9, d);           // ~2px soft line
      gl_FragColor = vec4(uColor, 0.10 + 0.45 * line);
    }`,
});

const world = Globe()(el)
  .backgroundColor('rgba(0,0,0,0)')
  // Illustrated texture made by scripts/make-globe-texture.py
  .globeImageUrl('/globe/earth-stylized.jpg')
  .bumpImageUrl('/globe/earth-relief.jpg')
  // lots of little faces so the surface can actually bulge into mountains
  .globeCurvatureResolution(0.5)
  .showAtmosphere(true)
  .atmosphereColor('#7FC8F8')
  .atmosphereAltitude(0.18)
  .polygonsTransitionDuration(250)
  .polygonAltitude(0.004)
  .polygonCapColor(capColor)
  .polygonCapMaterial((d) => (isVisited(d.properties.ADM0_A3) ? null : notYet))
  .polygonSideColor(() => 'rgba(0,0,0,0)')
  // borders are drawn by the paths layer below (thick lines); polygons only handle hover/click
  .polygonStrokeColor(() => false)
  .pathPointLat((p) => p[1])
  .pathPointLng((p) => p[0])
  .pathPointAlt(0.005)
  .pathStroke(1.5) // in screen pixels, so borders stay readable at every zoom
  .pathColor(() => 'rgba(255,255,255,0.9)')
  .pathTransitionDuration(0)
  .polygonLabel((d) => {
    const v = visited[d.properties.ADM0_A3];
    return pill(v ? v.label : d.properties.NAME);
  })
  .onPolygonHover((d) => {
    hovered = d;
    refreshColors();
    el.style.cursor = d && visited[d.properties.ADM0_A3] ? 'pointer' : 'grab';
  })
  .onPolygonClick((d) => {
    const code = d && d.properties.ADM0_A3;
    // clicks on a pin also land on the country beneath it - ignore those
    if (code && visited[code] && code !== focused) focusCountry(code, d);
  })
  .htmlElement((p) => {
    if (p.kind === 'flag') {
      const flag = document.createElement('button');
      flag.type = 'button';
      flag.className = 'globe-flag';
      flag.setAttribute('aria-label', `Zoom in on ${p.name}`);
      flag.innerHTML = `<img src="https://flagcdn.com/w40/${p.iso2}.png" alt="" loading="lazy">
        <span class="globe-flag__label">${p.label}</span>`;
      flag.addEventListener('click', () => focusCountry(p.code));
      return flag;
    }
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = p.crowded ? 'globe-pin globe-pin--crowded' : 'globe-pin';
    pin.dataset.i = p.i;
    pin.title = p.trip ? `${p.name} · ${p.trip}` : p.name;
    pin.innerHTML = `<span class="globe-pin__emoji">${p.emoji}</span><span class="globe-pin__name">${p.name}</span>`;
    pin.addEventListener('click', (e) => { e.stopPropagation(); focusPlace(p.i); });
    return pin;
  });

function pill(text) {
  return `<div style="font-family:'Quicksand',sans-serif;font-weight:700;font-size:.95rem;background:#fff;color:#6E4A3A;
            padding:5px 14px;border-radius:999px;box-shadow:0 6px 16px rgba(31,95,146,.25)">${text}</div>`;
}

world.globeMaterial().bumpScale = 2;

// ---------------- real 3D relief ----------------
// The globe's own surface is pushed outwards by an elevation map
// (scripts/make-globe-relief.py), so mountain ranges rise out of the Earth
// instead of being separate objects. Heights are exaggerated a lot (Everest
// would be ~0.14 units on a 100-unit globe) so they read at globe scale.
const RELIEF = 7;
new THREE.TextureLoader().load('/globe/earth-relief.jpg', (tex) => {
  const m = world.globeMaterial();
  m.displacementMap = tex;
  m.displacementScale = RELIEF;
  m.needsUpdate = true;
});
world.globeMaterial().shininess = 6;

// ---------------- 3D landmarks + mountains ----------------
// Models shrink as you zoom in so they stay cute instead of covering a country.
const BASE = 9; // globe radius is 100
const zoomScale = (alt) => 0.3 + 0.7 * Math.min(1, Math.max(0, (alt - 0.3) / 2.2));
const objects = [...LANDMARKS];

world
  .objectsData(objects)
  .objectLat('lat')
  .objectLng('lng')
  .objectAltitude(0.012) // a little above sea level so the 3D relief doesn't swallow the bases
  .objectThreeObject((d) => {
    const obj = wrap(d.build(), (d.base ?? BASE) * d.size * zoomScale(2.5));
    d.__obj = obj;
    return obj;
  })
  .objectLabel((d) => pill(`${d.name} · ${d.place}`))
  .onObjectHover((d) => {
    el.style.cursor = d && d.country && visited[d.country] ? 'pointer' : 'grab';
  })
  .onObjectClick((d) => {
    if (d.country && visited[d.country]) focusCountry(d.country);
  });

// ---------------- clouds ----------------
const clouds = new THREE.Group();
const CLOUD_SPOTS = [[55, -30], [10, -140], [-35, 20], [20, 160], [62, 100], [-10, 80], [35, -60], [-50, -100], [5, 0], [45, 60]];
CLOUD_SPOTS.forEach(([lat, lng], i) => {
  const c = makeCloud();
  const p = world.getCoords(lat, lng, 0.12);
  c.position.set(p.x, p.y, p.z);
  c.lookAt(0, 0, 0);
  c.scale.setScalar(7 + 2 * (i % 3));
  clouds.add(c);
});
world.scene().add(clouds);
(function drift() {
  clouds.rotation.y += 0.0003;
  requestAnimationFrame(drift);
})();

world.onZoom(({ altitude }) => {
  const s = zoomScale(altitude);
  objects.forEach((d) => d.__obj && d.__obj.userData.inner.scale.setScalar((d.base ?? BASE) * d.size * s));
  // clouds fade away as you fly in
  const o = Math.min(0.92, Math.max(0, (altitude - 0.9) / 0.8));
  clouds.visible = o > 0.01;
  clouds.children.forEach((c) => (c.userData.material.opacity = o));
});

// ---------------- flags + zoom into a country ----------------
const panel = document.getElementById('globe-panel');
const panelTitle = document.getElementById('globe-panel-title');
const panelPlaces = document.getElementById('globe-panel-places');
const panelLink = document.getElementById('globe-panel-link');
const panelInfo = document.getElementById('globe-panel-info');
const backBtn = document.getElementById('globe-back');
let worldView = null;
let placeMode = false; // zoomed in on one place inside the focused country

const flags = Object.entries(visited)
  .filter(([, v]) => v.flag)
  .map(([code, v]) => ({
    kind: 'flag', code, name: v.name, label: v.label, iso2: v.flag.iso2, lat: v.flag.at[0], lng: v.flag.at[1],
  }));
world.htmlLat((d) => d.lat).htmlLng((d) => d.lng).htmlAltitude(0.012).htmlElementsData(flags);

const bbox = (pts) => {
  const lats = pts.map((p) => p[1]);
  const lngs = pts.map((p) => p[0]);
  return { minLat: Math.min(...lats), maxLat: Math.max(...lats), minLng: Math.min(...lngs), maxLng: Math.max(...lngs) };
};
const polygonPoints = (feature) => {
  const g = feature.geometry;
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  // Biggest ring only, so far-off islands/territories don't skew the view
  return polys.map((poly) => poly[0]).sort((a, b) => b.length - a.length)[0];
};

function focusCountry(code, feature) {
  const v = visited[code];
  feature = feature || world.polygonsData().find((f) => f.properties.ADM0_A3 === code);
  if (!worldView) worldView = world.pointOfView();
  focused = code;
  world.controls().autoRotate = false;

  // Frame the pinned places if there are any, otherwise the country shape
  const pts = v.places.length
    ? v.places.map((p) => [p.lng, p.lat])
    : feature ? polygonPoints(feature) : [[v.flag.at[1], v.flag.at[0]]];
  const b = bbox(pts);
  const lat = (b.minLat + b.maxLat) / 2;
  const lng = (b.minLng + b.maxLng) / 2;
  const span = Math.max(b.maxLat - b.minLat, (b.maxLng - b.minLng) * Math.cos((lat * Math.PI) / 180));
  // Higher = further away. Keep some breathing room around the country.
  const altitude = Math.min(2, Math.max(0.45, span / 18 + 0.3));
  world.pointOfView({ lat, lng, altitude }, 1400);

  world.htmlElementsData(v.places.map((p, i) => ({ ...p, i })));
  refreshColors();

  placeMode = false;
  backBtn.textContent = '‹ back to the world';
  panelTitle.textContent = `${v.emoji} ${v.name}`;
  panelInfo.hidden = true;
  panelPlaces.hidden = false;
  panelPlaces.innerHTML = v.places.length
    ? v.places.map((p, i) => `<li><button type="button" data-i="${i}">${p.emoji} ${p.name}</button></li>`).join('')
    : '<li class="globe-panel__empty">No places pinned yet…</li>';
  panelLink.href = v.url;
  panelLink.textContent = `See more about ${v.name} ›`;
  panel.hidden = false;
}

// Click a place (pin or list item): fly in closer and show that place
function focusPlace(i) {
  const v = visited[focused];
  const p = v && v.places[i];
  if (!p) return;
  placeMode = true;
  world.pointOfView({ lat: p.lat - 0.4, lng: p.lng, altitude: 0.28 }, 1200);
  el.querySelectorAll('.globe-pin').forEach((pin) => pin.classList.toggle('is-active', pin.dataset.i === String(i)));

  backBtn.textContent = `‹ back to ${v.name}`;
  panelTitle.textContent = `${p.emoji} ${p.cityName ?? p.name}`;
  panelInfo.textContent =
    p.info || (p.trip ? `A stop on my "${p.trip}" trip.` : `On my ${v.name} list - notes coming soon.`);
  panelInfo.hidden = false;
  panelPlaces.hidden = true;
  if (p.guide) {
    panelLink.href = p.guide;
    panelLink.textContent = `Open the ${p.cityName ?? p.name} guide ›`;
  } else if (p.url) {
    panelLink.href = p.url;
    panelLink.textContent = 'Read the trip ›';
  } else {
    panelLink.href = v.url;
    panelLink.textContent = `See more about ${v.name} ›`;
  }
}
panelPlaces.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-i]');
  if (b) focusPlace(Number(b.dataset.i));
});
const goBack = () => (placeMode ? focusCountry(focused) : unfocus());

function unfocus() {
  focused = null;
  world.htmlElementsData(flags);
  refreshColors();
  panel.hidden = true;
  if (worldView) world.pointOfView(worldView, 1200);
}
backBtn.addEventListener('click', goBack);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && focused) goBack();
});

// ---------------- camera + data ----------------
// starting distance (globe.gl default is 2.5): a little closer on wide screens
world.pointOfView({ altitude: el.clientWidth < 700 ? 2.5 : 2.1 });
world.controls().autoRotate = true;
world.controls().autoRotateSpeed = 0.6;
world.controls().enableZoom = false;
el.addEventListener('pointerdown', () => (world.controls().autoRotate = false), { once: true });

const sizeGlobe = () => world.width(el.clientWidth).height(el.clientHeight);
window.addEventListener('resize', sizeGlobe);
sizeGlobe();

fetch('https://cdn.jsdelivr.net/gh/vasturiano/globe.gl/example/datasets/ne_110m_admin_0_countries.geojson')
  .then((res) => res.json())
  .then((geo) => {
    const features = geo.features.filter((f) => f.properties.ADM0_A3 !== 'ATA');
    world.polygonsData(features);
    // every country outline (outer rings) as a thick line
    const rings = features.flatMap((f) =>
      f.geometry.type === 'Polygon' ? [f.geometry.coordinates[0]] : f.geometry.coordinates.map((poly) => poly[0])
    );
    world.pathsData(rings);
  });

// exposed for debugging in the browser console
window.__world = world;
