// Home page globe: illustrated Earth, little country flags, 3D landmarks,
// mountains and clouds. Clicking a flag (or a lit country) flies in and
// shows that country's places. Country data comes from the JSON block
// #globe-data rendered by src/pages/index.astro.
import Globe from 'globe.gl';
import { THREE, LANDMARKS, makeCloud, wrap } from './globe-models.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';

const el = document.getElementById('globe');
const visited = JSON.parse(document.getElementById('globe-data').textContent);

let focused = null; // ADM0_A3 code of the country we're zoomed into
let hovered = null;

// Country polygons are invisible: they only catch hover/click. The "not
// visited yet" fading is painted into the globe surface itself (see
// greyUnvisited) - a separate overlay layer flickered against the 3D relief.
const capMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
const refreshColors = () => {};

const isVisited = (code) => !!visited[code] || (code === 'CYN' && !!visited.CYP);

const world = Globe()(el)
  .backgroundColor('rgba(0,0,0,0)')
  // Illustrated texture made by scripts/make-globe-texture.py
  .globeImageUrl('/globe/earth-stylized.jpg')
  .bumpImageUrl('/globe/earth-relief.jpg')
  // lots of little faces so the surface can actually bulge into mountains
  .globeCurvatureResolution(1)
  .showAtmosphere(true)
  .atmosphereColor('#7FC8F8')
  .atmosphereAltitude(0.18)
  .polygonsTransitionDuration(250)
  .polygonAltitude(0.004)
  .polygonCapMaterial(() => capMaterial)
  .polygonSideColor(() => 'rgba(0,0,0,0)')
  // borders are one merged thick-line mesh (see addBorders); polygons only handle hover/click
  .polygonStrokeColor(() => false)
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
    // every place gets the same little map-pin, so the zoomed-in country reads cleanly
    pin.innerHTML = `<span class="globe-pin__icon" aria-hidden="true"></span><span class="globe-pin__name">${p.name}</span>`;
    pin.addEventListener('click', (e) => { e.stopPropagation(); focusPlace(p.i); });
    return pin;
  });

function pill(text) {
  return `<div style="font-family:Inter,sans-serif;font-weight:600;font-size:.85rem;background:#fff;color:#1C1A18;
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
    obj.traverse((o) => (o.renderOrder = 10)); // in front of the borders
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
let onScreen = true;
(function drift() {
  if (onScreen) clouds.rotation.y += 0.0003;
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
    ? v.places.map((p, i) => `<li><button type="button" data-i="${i}"><span class="globe-panel__pin" aria-hidden="true"></span>${p.name}</button></li>`).join('')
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
  panelTitle.textContent = p.cityName ?? p.name;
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

// Performance: Retina screens would otherwise render 4x the pixels, and the
// globe doesn't need to redraw while it's scrolled out of view.
world.renderer().setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
new IntersectionObserver(([entry]) => {
  onScreen = entry.isIntersecting;
  if (onScreen) world.resumeAnimation();
  else world.pauseAnimation();
}).observe(el);

const sizeGlobe = () => world.width(el.clientWidth).height(el.clientHeight);
window.addEventListener('resize', sizeGlobe);
sizeGlobe();

fetch('https://cdn.jsdelivr.net/gh/vasturiano/globe.gl/example/datasets/ne_110m_admin_0_countries.geojson')
  .then((res) => res.json())
  .then((geo) => {
    const features = geo.features.filter((f) => f.properties.ADM0_A3 !== 'ATA');
    world.polygonsData(features);
    // every country outline (outer rings) as a thick line
    const outerRings = (f) =>
      f.geometry.type === 'Polygon' ? [f.geometry.coordinates[0]] : f.geometry.coordinates.map((poly) => poly[0]);
    // Collect every bit of land I haven't been to (incl. overseas parts of visited countries).
    const notYet = [];
    for (const f of geo.features) {
      const code = f.properties.ADM0_A3;
      for (const ring of outerRings(f)) {
        const yes = isVisited(code) && !(OVERSEAS[code] && OVERSEAS[code](centre(ring)));
        if (!yes) notYet.push(ring);
      }
    }
    addBorders(features.flatMap(outerRings), { color: 0xf6f6f2, width: 1.5, order: 1 });
    greyUnvisited(notYet);
  });

// Overseas parts of a visited country that I haven't actually been to: they
// stay on the map as that country, but look "not visited yet".
const OVERSEAS = {
  FRA: ([lng]) => lng < -30, // French Guiana (South America)
  NOR: ([, lat]) => lat > 74, // Svalbard
};
const centre = (ring) => [
  ring.reduce((s, p) => s + p[0], 0) / ring.length,
  ring.reduce((s, p) => s + p[1], 0) / ring.length,
];

// ---------------- "not visited yet" = a little greyer ----------------
// A world-map mask (white = keep colour, black = unvisited land) is drawn on a
// canvas in the same equirectangular layout as the globe texture, and the
// globe's own shader mixes those pixels part-way to grey. No extra geometry,
// so nothing can flicker.
const GREY = 0.8; // 0 = full colour, 1 = fully grey
function greyUnvisited(rings) {
  const W = 4096, H = 2048;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#000';
  for (const ring of rings) {
    // unwrap longitudes so rings crossing the date line stay in one piece
    let prev = ring[0][0];
    const pts = ring.map(([lng, lat]) => {
      while (lng - prev > 180) lng -= 360;
      while (lng - prev < -180) lng += 360;
      prev = lng;
      return [((lng + 180) / 360) * W, ((90 - lat) / 180) * H];
    });
    for (const shift of [-W, 0, W]) {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x + shift, y) : ctx.moveTo(x + shift, y)));
      ctx.fill();
    }
  }
  const mask = new THREE.CanvasTexture(cv);
  const m = world.globeMaterial();
  m.onBeforeCompile = (shader) => {
    shader.uniforms.visitedMask = { value: mask };
    shader.uniforms.greyAmount = { value: GREY };
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform sampler2D visitedMask;\nuniform float greyAmount;\nvoid main() {')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        #ifdef USE_MAP
          float keep = texture2D(visitedMask, vMapUv).r;
          float l = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          vec3 grey = mix(vec3(l * 0.62), vec3(0.36, 0.37, 0.39), 0.35); // a darker, slightly cool grey
          diffuseColor.rgb = mix(mix(diffuseColor.rgb, grey, greyAmount), diffuseColor.rgb, keep);
        #endif`
      );
  };
  m.customProgramCacheKey = () => 'grey-unvisited';
  m.needsUpdate = true;
}

// Every country outline as ONE thick-line mesh (a single draw call instead of
// one per country). linewidth is in screen pixels so borders read at any zoom.
function addBorders(rings, { color, width, order }) {
  const pos = [];
  for (const ring of rings) {
    for (let i = 0; i < ring.length - 1; i++) {
      const a = world.getCoords(ring[i][1], ring[i][0], 0.005);
      const b = world.getCoords(ring[i + 1][1], ring[i + 1][0], 0.005);
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  const geo = new LineSegmentsGeometry().setPositions(pos);
  // Borders skip the depth test so mountains in the relief can't hide bits of
  // them (that read as flicker while the globe turns). A tiny shader tweak
  // hides the segments on the far side of the globe instead.
  const mat = new LineMaterial({ color, linewidth: width, depthTest: false, depthWrite: false });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying float vFacing;\nvoid main() {')
      .replace(
        'vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );',
        `vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );
        vec3 globeCentre = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vFacing = dot(normalize(start.xyz - globeCentre), normalize(-start.xyz));`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'varying float vFacing;\nvoid main() {\nif (vFacing < 0.0) discard;');
  };
  mat.customProgramCacheKey = () => 'globe-border';
  const lines = new LineSegments2(geo, mat);
  lines.raycast = () => {}; // let clicks fall through to the countries
  // drawn after the globe (order 1-2) but before the 3D models (10), so
  // landmarks still sit in front of the borders
  lines.renderOrder = order;
  world.scene().add(lines);
}

// exposed for debugging in the browser console
window.__world = world;
